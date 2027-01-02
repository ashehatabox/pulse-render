// The audio layer (video engine V1): voiceover, music, the mix and word timings.
//
//   1. Voiceover: one line per beat that has `voiceover`. Kokoro voices run on
//      the runner through `hyperframes tts` (free, no key). When the workspace
//      chose Gemini, Pulse makes the lines on the workspace's own key and sends
//      them as audio media `vo<beat>`; the worker never holds an AI key.
//   2. Timing: a beat is stretched when its line is longer than the beat, so
//      nothing is cut off; the video gets longer instead.
//   3. Music: a free-for-commercial Mixkit track for the mood (src/music.json),
//      picked from the render id so a re-render keeps the same track.
//   4. Mix: lines placed on their beats, music ducked about 9 dB under the
//      voice (keyed to the line times), fades, two-pass loudnorm to -14 LUFS
//      and -1.5 dB true peak.
//   5. Sound effects (optional, `data.sfx`): earshot sounds on the cuts, see src/sfx.js.
//   6. Words: faster-whisper word times, laid onto the script's own words, so
//      captions show what was written and light up when it is spoken.

import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { run, HYPERFRAMES } from "./render.js";
import { cutAudio, footageVoices, jumpBeats, listenWindow, realWords, sliceWords } from "./footage.js";
import { endsClause, endsSentence, goesOn, joinWord, lang, noSpaces, tailWord } from "./lang.js";
import { lockWords, speechPauses } from "./word-locks.js";
import { countCuts, cutTo, measureBeats, snapCuts } from "./music-beats.js";
import { cleanCuts, edgeWindows, readFaces, soundEndsIn } from "./clean-cuts.js";
import { answers, hands, readScreens, stayForAnswers } from "./screen-steps.js";
import { clipGains, clipLevels, planJoins, readWav, roomTone, toneGaps, writeTone } from "./join-sound.js";
import { splitCuts } from "./split-cuts.js";
import { misreadLine, placeWords } from "./heard-line.js";
import { sayable, videoWords } from "./sayable.js";
import { lineSpeed } from "./line-pace.js";
import { musicLeadIn } from "./sound-file.js";
import { breath, hushUntil, levelGain, peakCut, startFor, stepExpression } from "./music-lift.js";
import { extraDuck, PHONE, quieter, readStems, roomLeft, wordMargins } from "./voice-room.js";
import { planSfx, renderSfx, sfxOptions } from "./sfx.js";

const HERE = dirname(fileURLToPath(import.meta.url));
export const MUSIC = JSON.parse(readFileSync(join(HERE, "music.json"), "utf8"));
export const KOKORO_VOICES = ["af_heart", "af_bella", "bf_emma", "am_michael", "bm_george"];

const round = (n, step = 0.01) => Math.round(n / step) * step;
const fix = (n) => Number(n.toFixed(3));

/** A small stable hash, so the same render id always picks the same track. */
export function seedOf(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** `pick` is the video's own number (`data.music.pick`): every version of a video keeps its track, and a brand's next video gets the next one. */
export function pickTrack(mood, seed = "", pick = null) {
  const list = MUSIC.moods[mood];
  if (!list || list.length === 0) return null;
  const t = list[(Number.isInteger(pick) && pick >= 0 ? pick : seedOf(seed)) % list.length];
  return { ...t, mood, url: MUSIC.url.replaceAll("{id}", String(t.id)) };
}

/** The lines to speak: one per beat with a voiceover. */
export function voiceLines(beats = []) {
  return beats.flatMap((b, i) => (b && typeof b.voiceover === "string" && b.voiceover.trim() ? [{ beat: i, id: `vo${i}`, text: b.voiceover.trim() }] : []));
}

/** The longest quiet a beat may ask for after its line. */
const BREATH_MAX = 1.5;

/**
 * Stretches beats whose line runs longer than the beat (plus a short breath),
 * and recomputes every start. A beat may ask for a longer one (`beat.breath`,
 * seconds of quiet after its line, e.g. before the payoff). Returns the new
 * beats and the total length.
 */
export function retime(beats = [], lineSeconds = {}, breath = 0.35) {
  let t = 0;
  const out = beats.map((b, i) => {
    const said = lineSeconds[i];
    const rest = Math.max(breath, Math.min(BREATH_MAX, Number(b.breath) || 0));
    const need = said ? Math.ceil((said + rest) * 10) / 10 : 0;
    const seconds = fix(Math.max(Number(b.seconds) || 0, need));
    const beat = { ...b, start: fix(t), seconds };
    t += seconds;
    return beat;
  });
  return { beats: out, total: fix(t) };
}

/** The longest piece of the owner's own audio a video uses (type 13). */
export const MAX_OWN_SECONDS = 60;

/**
 * Type 13: the owner's audio plays from the start; its beats share the audio's
 * length in proportion to their planned seconds, and the end beats follow it.
 */
export function fitToAudio(beats = [], audioSeconds, endMin = 2.5) {
  const isEnd = (b) => b?.visual === "end";
  const body = beats.filter((b) => !isEnd(b));
  const planned = body.reduce((a, b) => a + Math.max(0.5, Number(b.seconds) || 0), 0) || 1;
  let t = 0;
  const out = beats.map((b) => {
    const seconds = isEnd(b) ? Math.max(endMin, Number(b.seconds) || 0) : (audioSeconds * Math.max(0.5, Number(b.seconds) || 0)) / planned;
    const beat = { ...b, start: fix(t), seconds: fix(seconds) };
    t += seconds;
    return beat;
  });
  const total = body.length ? t : audioSeconds + endMin;
  return { beats: out, total: fix(Math.max(total, audioSeconds)) };
}

/**
 * Loudness per frame (fps a second) from mono samples, 0..1. The 98th
 * percentile maps to 1, so one loud cough doesn't flatten the rest, and a
 * gentle curve lifts quiet speech without pinning every word at the top.
 */
export function levelsFromSamples(samples, rate, fps = 30) {
  const step = Math.max(1, Math.round(rate / fps));
  const raw = [];
  for (let i = 0; i < samples.length; i += step) {
    let sum = 0;
    const end = Math.min(samples.length, i + step);
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    raw.push(Math.sqrt(sum / Math.max(1, end - i)));
  }
  if (raw.length === 0) return [];
  const sorted = [...raw].sort((a, b) => a - b);
  const top = sorted[Math.floor(sorted.length * 0.98)] || sorted.at(-1) || 1;
  return raw.map((v) => Math.round(Math.min(1, (v / (top || 1)) ** 0.75) * 100) / 100);
}

/** Decodes a file to 8 kHz mono float samples with ffmpeg and returns its levels. */
export function audioLevels(file, fps = 30, maxSeconds = MAX_OWN_SECONDS) {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-v", "error", "-t", String(maxSeconds), "-i", file, "-ac", "1", "-ar", "8000", "-f", "f32le", "-"], { stdio: ["ignore", "pipe", "pipe"] });
    const chunks = [];
    let err = "";
    child.stdout.on("data", (c) => chunks.push(c));
    child.stderr.on("data", (c) => (err += c));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`Couldn't read the audio: ${err.slice(-400)}`));
      const buf = Buffer.concat(chunks);
      const samples = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
      resolve(levelsFromSamples(samples, 8000, fps));
    });
  });
}

/**
 * Puts the heard word times onto the script's own words (heard-line.js): words
 * the reader recognised keep their time, and only the others are guessed.
 */
export const alignWords = placeWords;

/** Letters that fit on one caption line in a tall video, by the templates' caption size (the `letters` option below). */
export const LINE_LETTERS = { "9:16": 27, "4:5": 27, "1:1": 30, "16:9": 40 };

/** Letters a line shows: combining marks (Hindi vowel signs, Arabic harakat) take no width of their own. */
const lineWidth = (g) => [...g.map((w) => w.w).join(" ").normalize("NFC").replace(/\p{Mn}/gu, "")].length;

/**
 * Splits a caption too long for one line into the fewest even lines, so a
 * subtitle never wraps (E15). A break after a comma is preferred, and a line
 * never opens on a helping verb that belongs to the one before, and one word
 * alone is avoided when the lines stay near even.
 */
function oneLine(group, letters, language) {
  const width = lineWidth(group);
  if (width <= letters || group.length < 2) return [group];
  let best = null;
  for (let i = 1; i < group.length; i++) {
    const [a, b] = [lineWidth(group.slice(0, i)), lineWidth(group.slice(i))];
    const cost = Math.max(a, b) + (Math.max(a, b) > letters && width <= letters * 2 ? 20 : 0) - (endsClause(group[i - 1].w) ? 5 : 0) + (tailWord(group[i].w, language) ? 12 : 0) + (group.length > 3 && (i === 1 || i === group.length - 1) ? 4 : 0);
    if (!best || cost < best.cost) best = { i, cost };
  }
  return [...oneLine(group.slice(0, best.i), letters, language), ...oneLine(group.slice(best.i), letters, language)];
}

/**
 * Caption groups: break at a sentence end or after `max` words; a one-word
 * leftover joins the group before it. Each group stays up at least 0.7 s,
 * never past the next group's start (holdCaptions then keeps it up in the pause after it). Languages without spaces (Chinese,
 * Japanese, Thai…) group by characters instead: up to `maxChars` per line.
 * `cuts` (a Set of beat numbers) marks beats that open with a hard cut to other
 * footage: a caption never runs across one (words carry their `beat`).
 * In English a full line never ends on a joining word ("and", "the"…): it opens
 * the next line instead. `letters` keeps every caption on one line of that
 * many letters (translated and other non-English videos).
 */
export function captionGroups(words = [], max = 6, { language = "", maxChars = 14, cuts = null, letters = null, perBeat = false } = {}) {
  const byChars = noSpaces(language);
  const size = (g) => (byChars ? [...g.map((w) => w.w).join("")].length : g.length);
  const limit = byChars ? maxChars : max;
  const groups = [];
  let cur = [];
  // "Dec." before "24" isn't the end of a sentence.
  const stops = new Set(words.filter((w, i) => endsSentence(w.w) && !goesOn(w.w, words[i + 1]?.w, language)));
  const close = () => {
    if (cur.length) groups.push(cur);
    cur = [];
  };
  // Across a hard cut: the word after it opens a new caption.
  // `perBeat`: every beat has a line of its own, so a line written without a full stop doesn't run into the next one's picture.
  const across = (a, b) => Boolean(a && b && a.beat !== b.beat && (perBeat || cuts?.has(b.beat)));
  words.forEach((w, i) => {
    if (cur.length && across(cur.at(-1), w)) close();
    else if (byChars && cur.length && size([...cur, w]) > limit) close();
    // A long line breaks after a comma rather than leaving a short tail ("パンはどれも、" / "前の晩から始まります。").
    else if (cur.length && endsClause(cur.at(-1).w) && size(cur) >= limit / 2) close();
    cur.push(w);
    // A full line still takes the next word when that word ends the clause, so a verb's last
    // word doesn't open the next caption alone (Hindi "बनाते | हैं," → "… बनाते हैं,").
    const next = words[i + 1]?.w;
    const tail = !byChars && cur.length === max && !stops.has(w) && !endsClause(w.w) && !across(w, words[i + 1]) && (stops.has(words[i + 1]) || endsClause(next) || tailWord(next, language));
    if (stops.has(w)) close();
    else if (!byChars && cur.length >= max && !tail) {
      // English: a full line doesn't end on a joining word ("… rye and" / "… because the");
      // up to two of them open the next line, unless a cut comes right after.
      const carry = [];
      while (carry.length < 2 && cur.length > 3 && joinWord(cur.at(-1).w, language) && words[i + 1] && !across(cur.at(-1), words[i + 1])) carry.unshift(cur.pop());
      close();
      cur = carry;
    }
  });
  close();
  // A helping verb that still opens a caption goes back to the line it finishes.
  for (let i = 1; i < groups.length; i++) {
    const prev = groups[i - 1];
    if (groups[i].length > 1 && tailWord(groups[i][0].w, language) && !stops.has(prev.at(-1)) && !across(prev.at(-1), groups[i][0])) prev.push(groups[i].shift());
  }
  for (let i = groups.length - 1; i > 0; i--) {
    const prev = groups[i - 1];
    const small = byChars ? size(groups[i]) <= 2 && size([...prev, ...groups[i]]) <= limit + 2 : groups[i].length === 1 && prev.length < max + 2;
    if (small && !stops.has(prev.at(-1)) && !across(prev.at(-1), groups[i][0])) {
      prev.push(...groups[i]);
      groups.splice(i, 1);
    }
  }
  const lines = letters && !byChars ? groups.flatMap((g) => oneLine(g, letters, language)) : groups;
  return lines.map((g, i) => {
    const next = lines[i + 1]?.[0]?.start ?? Infinity;
    const start = g[0].start;
    const end = Math.min(next, Math.max(g.at(-1).end, start + 0.7));
    return { start: fix(start), end: fix(end), words: g.map((w) => ({ ...w })) };
  });
}

/** A caption can be read at about this many letters a second; in a script without spaces every letter is a word or half of one. */
export const READ_RATE = 15;
const READ_RATE_DENSE = 7;
/** A gap this short between two captions of one beat reads as a flicker: the first one stays until the second. */
const SMALL_GAP = 0.5;
/** What every template adds to a caption's end before it takes it down. */
const CAPTION_TAIL = 0.25;

/**
 * A caption stays until it can be read, in the pause after its line. The free voice says about 22 letters a second,
 * faster than a caption is read, and each one used to leave with its last word, so the screen stood empty in the very
 * pause that would have let you finish it. It never runs into the next caption or past its own beat's picture, and
 * never gets shorter. `beats` null: the words belong to no beat (the owner's own recording).
 */
export function holdCaptions(groups = [], beats = null, { language = "", duration = Infinity } = {}) {
  const rate = noSpaces(language) ? READ_RATE_DENSE : READ_RATE;
  return groups.map((g, i) => {
    const next = groups[i + 1];
    const beat = g.words[0]?.beat;
    const cut = beats ? (beats[beat + 1]?.start ?? duration) : duration;
    const room = Math.min(next?.start ?? Infinity, cut - CAPTION_TAIL);
    const letters = [...g.words.map((w) => w.w).join(noSpaces(language) ? "" : " ").replace(/\p{M}/gu, "")].length;
    let end = Math.min(room, g.start + Math.max(1, letters / rate) - CAPTION_TAIL);
    const together = next && (!beats || next.words[0]?.beat === beat);
    if (together && next.start - Math.max(end, g.end) < SMALL_GAP + CAPTION_TAIL && next.start <= room) end = next.start;
    return end > g.end ? { ...g, end: fix(end) } : g;
  });
}

/**
 * The music gain over time: 1 normally, `duck` while a line is spoken, with
 * short ramps (0.25 s down before a line, 0.4 s back up after it).
 */
export function duckExpression(spans = [], duckDb = 9) {
  if (spans.length === 0 || duckDb <= 0) return "1";
  const g = round(10 ** (-duckDb / 20), 0.001);
  return `1-${fix(1 - g)}*${speakingExpression(spans)}`;
}

/**
 * Video styles E21: room for the voice inside the music. While a line is
 * spoken the music is also dipped gently where speech sits (about 1–3 kHz),
 * so words stay clear without turning the bed down further.
 */
export const VOICE_DIP = { hz: 1800, octaves: 1.6, db: 3.5 };
/** Evens out a made voice (Kokoro, Gemini) so quiet word endings stay over the music. Not used on an owner's recording: it would lift the room noise. */
export const VOICE_EVEN = "acompressor=threshold=-22dB:ratio=2.5:attack=8:release=140:knee=6";

/** 1 while a line is spoken, 0 elsewhere, with the duck's own ramps. */
export function speakingExpression(spans = []) {
  if (!spans.length) return "0";
  return spans
    .map(([a, b]) => `max(0,min(1,min((t-${fix(a - 0.25)})/0.25,(${fix(b + 0.4)}-t)/0.4)))`)
    .reduce((acc, p) => (acc ? `max(${acc},${p})` : p), "");
}

/** The music leaves just before the key line and comes back after it (E21: `data.music.hush`). */
export const HUSH = { lead: 0.15, down: 0.45, up: 0.7, maxSeconds: 6 };

/**
 * The stretch the music is silent for: around the line spoken on the beat the
 * plan names. Null without a line there, for a line long enough to leave a
 * hole, or on the first beat (the music has only just come in).
 */
export function hushSpan(voices = [], beat) {
  if (!Number.isInteger(beat) || beat < 1) return null;
  const v = voices.find((x) => x.beat === beat);
  if (!v || !(v.seconds > 0) || v.seconds > HUSH.maxSeconds) return null;
  return [fix(Math.max(0, v.at - HUSH.lead)), fix(v.at + v.seconds)];
}

/** The gain for that stretch: 1, down to 0 by its start, back to 1 after its end. */
export function hushExpression([a, b], up = HUSH.up) {
  return `1-max(0,min(1,min((t-${fix(a - HUSH.down)})/${HUSH.down},(${fix(b + up)}-t)/${up})))`;
}

/**
 * ffmpeg -filter_complex for the mix (before loudnorm). Inputs: the voice
 * files in order, then the music (if any). Output label [mix].
 */
export function mixGraph({ voices = [], music = null, sfx = [], duration, duckDb = 9, fadeIn = 0.8, fadeOut = 2, sfxVolume = 0.35, sfxDuckDb = 6, evenVoice = false, hush = null, hushUp = HUSH.up, stems = false }) {
  const D = fix(duration);
  const f = [];
  voices.forEach((v, i) => {
    // `lead`: the bit of the clip heard before the beat, under the crossfade. Room tone brings its own level and fades.
    const ms = Math.max(0, Math.round((v.at - (v.lead ?? 0)) * 1000));
    const tone = v.tone ? `volume=${v.gainDb}dB,afade=t=in:d=${fix(v.in)}:curve=qsin,afade=t=out:st=${fix(v.seconds - v.out)}:d=${fix(v.out)}:curve=qsin,` : "";
    f.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,${tone}${evenVoice ? `${VOICE_EVEN},` : ""}adelay=${ms}|${ms}[v${i}]`);
  });
  let vo = null;
  if (voices.length) {
    const ins = voices.map((_, i) => `[v${i}]`).join("");
    f.push(`${ins}amix=inputs=${voices.length}:normalize=0:dropout_transition=0,apad=whole_dur=${D},atrim=end=${D}[vo]`);
    vo = "[vo]";
  }
  let m = null;
  if (music) {
    const k = voices.length;
    const spans = voices.filter((v) => !v.tone).map((v) => [v.at, v.at + v.seconds]);
    const out = Math.max(0, D - fadeOut);
    // Under a voice the bed is two copies crossfaded: plain in the pauses, dipped where speech sits while a line plays.
    let bed = `[${k}:a]`;
    if (spans.length) {
      const on = speakingExpression(spans);
      f.push(
        `[${k}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[bp][bd]`,
        `[bp]volume='1-${on}':eval=frame[bplain]`,
        `[bd]equalizer=f=${VOICE_DIP.hz}:t=o:w=${VOICE_DIP.octaves}:g=-${VOICE_DIP.db},volume='${on}':eval=frame[bdip]`,
        `[bplain][bdip]amix=inputs=2:normalize=0:dropout_transition=0[bed]`,
      );
      bed = "[bed]";
    }
    f.push(
      `${bed}aresample=48000,aformat=channel_layouts=stereo,atrim=end=${D},asetpts=N/SR/TB,apad=whole_dur=${D},volume=${round(music.volume, 0.01)},volume='${duckExpression(spans, duckDb)}':eval=frame,${hush ? `volume='${hushExpression(hush, hushUp)}':eval=frame,` : ""}${music.step ? `volume='${stepExpression(music.step)}':eval=frame,` : ""}afade=t=in:st=0:d=${fadeIn},afade=t=out:st=${fix(out)}:d=${fadeOut}[mus]`,
    );
    m = "[mus]";
  }
  // Sound effects (src/sfx.js): each on its moment, under the voice and music, a little lower while a line is spoken.
  let fx = null;
  if (sfx.length) {
    const k = voices.length + (music ? 1 : 0);
    const spans = voices.filter((v) => !v.tone).map((v) => [v.at, v.at + v.seconds]);
    sfx.forEach((s, i) => {
      const ms = Math.max(0, Math.round(s.at * 1000));
      f.push(`[${k + i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[s${i}]`);
    });
    const ins = sfx.map((_, i) => `[s${i}]`).join("");
    f.push(`${ins}amix=inputs=${sfx.length}:normalize=0:dropout_transition=0,apad=whole_dur=${D},atrim=end=${D},volume=${fix(round(sfxVolume, 0.01))},volume='${duckExpression(spans, sfxDuckDb)}':eval=frame[fx]`);
    fx = "[fx]";
  }
  const parts = [vo, m, fx].filter(Boolean);
  if (parts.length === 0) return null;
  if (stems) {
    // The voice on the left, everything under it on the right, as a phone plays them (src/voice-room.js).
    const under = [m, fx].filter(Boolean);
    if (!vo || !under.length) return null;
    f.push(`${vo}${PHONE}[vp]`, under.length === 2 ? `[mus][fx]amix=inputs=2:normalize=0:dropout_transition=0,${PHONE}[up]` : `${under[0]}${PHONE}[up]`, `[vp][up]join=inputs=2:channel_layout=stereo:map=0.0-FL|1.0-FR,atrim=end=${D}[mix]`);
    return f.join(";");
  }
  if (parts.length === 1) f.push(`${parts[0]}anull[mix]`);
  else f.push(`${parts.join("")}amix=inputs=${parts.length}:normalize=0:dropout_transition=0,atrim=end=${D}[mix]`);
  return f.join(";");
}

function inputsFor(voices, music, sfx = []) {
  return [...voices.flatMap((v) => ["-i", v.file]), ...(music ? ["-i", music.file] : []), ...sfx.flatMap((s) => ["-i", s.file])];
}

/**
 * The limiter ceiling (linear) after loudnorm: 1 dB under the true-peak target,
 * so music-only mixes with sharp hits stay under it after the AAC encode too.
 */
export function ceiling(truePeak = -1.5) {
  return Math.min(1, Math.max(0.0625, Number((10 ** ((truePeak - 1) / 20)).toFixed(3))));
}

/** Two-pass loudnorm into a 48 kHz stereo WAV, then a peak limiter. Returns the measured first pass. */
export async function renderMix(plan, outFile, { lufs = -14, truePeak = -1.5 } = {}, runImpl = run) {
  const graph = mixGraph(plan);
  if (!graph) return null;
  const ins = inputsFor(plan.voices, plan.music, plan.sfx);
  const target = `I=${lufs}:TP=${truePeak}:LRA=11`;
  const pass1 = await runImpl("ffmpeg", ["-hide_banner", "-nostats", ...ins, "-filter_complex", `${graph};[mix]loudnorm=${target}:print_format=json[o]`, "-map", "[o]", "-f", "null", "-"], { quiet: true });
  const json = pass1.slice(pass1.lastIndexOf("{"), pass1.lastIndexOf("}") + 1);
  const m = JSON.parse(json);
  const measured = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  await runImpl("ffmpeg", ["-y", "-hide_banner", "-v", "error", ...ins, "-filter_complex", `${graph};[mix]loudnorm=${target}:${measured},aresample=48000,alimiter=limit=${ceiling(truePeak)}:level=false:attack=5:release=60[o]`, "-map", "[o]", "-ac", "2", "-c:a", "pcm_s16le", outFile], { quiet: true });
  return m;
}

/**
 * How clearly each word stands above the music and effects of this mix, or []
 * when there is only a voice or only music.
 */
export async function measureRoom(plan, words, outFile, runImpl = run) {
  const graph = mixGraph({ ...plan, stems: true });
  if (!graph) return [];
  await runImpl("ffmpeg", ["-y", "-hide_banner", "-v", "error", ...inputsFor(plan.voices, plan.music, plan.sfx), "-filter_complex", graph, "-map", "[mix]", "-ac", "2", "-c:a", "pcm_s16le", outFile], { quiet: true });
  const { voice, under } = readStems(outFile);
  return wordMargins(voice, under, words);
}

export async function seconds(file, runImpl = run) {
  const out = await runImpl("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { quiet: true });
  return Number(Number(out.trim()).toFixed(3));
}

const HF_ENV = { ...process.env, CI: "true", HYPERFRAMES_AGENT: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1" };

/** Kokoro through HyperFrames (needs kokoro-onnx in HYPERFRAMES_PYTHON's Python). */
export async function kokoro(text, voice, speed, outFile) {
  const v = KOKORO_VOICES.includes(voice) ? voice : "af_heart";
  const s = Math.min(1.1, Math.max(0.8, Number(speed) || 0.95));
  await run("npx", ["-y", HYPERFRAMES, "tts", text, "--voice", v, "--speed", String(s), "--output", outFile], { env: HF_ENV, quiet: true });
}

/** faster-whisper word times for one file (src/py/words.py). */
/** The whisper model for a language: the English model for English, the multilingual one for the rest. */
export function whisperModel(language) {
  // "auto": the owner didn't say what language their video is in, so whisper works it out.
  if (typeof language === "string" && language.trim().toLowerCase() === "auto") return { model: process.env.WHISPER_MULTI_MODEL ?? "base", language: "" };
  const l = lang(language) || "en";
  if (l === "en") return { model: process.env.WHISPER_MODEL ?? "base.en", language: "" };
  // Hindi: the base model writes Hindi speech in Urdu script; small writes Devanagari (checked 2026-11-28).
  if (l === "hi") return { model: process.env.WHISPER_HINDI_MODEL ?? "small", language: l };
  return { model: process.env.WHISPER_MULTI_MODEL ?? "base", language: l };
}

/**
 * Whisper sometimes hears a pause as a word of its own ("-", "—", "...") or
 * splits a comma off. A caption word with no letter or digit is never shown
 * alone: dashes and dots are dropped, other marks join the word before them.
 */
export function tidyWords(words = []) {
  const out = [];
  for (const w of words) {
    const text = String(w?.w ?? "").trim();
    if (!text) continue;
    if (/[\p{L}\p{N}]/u.test(text)) {
      out.push({ ...w, w: text });
      continue;
    }
    if (/^[-–—.…\s]+$/u.test(text) || !out.length) continue;
    const prev = out[out.length - 1];
    out[out.length - 1] = { ...prev, w: prev.w + text, end: Math.max(prev.end, Number(w.end) || prev.end) };
  }
  return out;
}

/** The words in a file and the language they were read in (the one given, or the one whisper heard for "auto"). */
export async function whisperHeard(file, language = "en") {
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  const w = whisperModel(language);
  const out = await run(py, [join(HERE, "py", "words.py"), file, w.model, w.language], { quiet: true, full: true });
  const line = out.trim().split("\n").filter((l) => l.startsWith("{")).at(-1);
  const r = JSON.parse(line);
  return { words: tidyWords(r.words), language: heardLanguage(r.language, language) };
}

/** The language a clip was read in: what whisper reports, else what was asked, else English. */
export function heardLanguage(reported, asked) {
  return lang(reported) || lang(asked) || "en";
}

export async function whisperWords(file, language = "en") {
  return (await whisperHeard(file, language)).words;
}

async function download(url, file, fetchImpl) {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`Couldn't download the music (HTTP ${res.status}).`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

/** How much to speed up a line that runs well past its planned beat: 1 (no change) up to 1.25. */
export function speedUpFor(lineSeconds, plannedSeconds) {
  if (!(plannedSeconds > 0) || !(lineSeconds > 0)) return 1;
  const ratio = lineSeconds / (plannedSeconds - 0.3);
  if (ratio <= 1.15) return 1;
  return Math.round(Math.min(1.25, ratio / 1.1) * 100) / 100;
}

/** Looks at the owner's clips around the planned cuts and moves the ones that aren't clean (clean-cuts.js). */
async function tidyCuts(footage, heard, full, workDir, dir, deps, runImpl) {
  const screen = full.template === "screen-demo";
  const files = {};
  const lengths = {};
  for (const id of new Set(footage.map((f) => f.media))) {
    files[id] = join(workDir, full.files[id]);
    lengths[id] = await (deps.clipSeconds ?? seconds)(files[id], runImpl).catch(() => 0);
  }
  // Nobody is in a screen recording: its cuts follow the words, and a step stays until the screen has answered.
  if (screen) {
    const { footage: clean, moved } = cleanCuts(footage, { heard, lengths });
    const { changes = {}, moves = {} } = await (deps.screens ?? readScreens)(clean, files, full.sizes, runImpl).catch(() => ({}));
    const stay = stayForAnswers(clean, { changes, heard, lengths });
    for (const m of stay.moved) {
      const same = moved.find((x) => x.beat === m.beat);
      if (same) same.tail = fix(same.tail + m.tail);
      else moved.push({ beat: m.beat, head: 0, tail: m.tail });
    }
    const seen = answers(stay.footage, changes);
    return { footage: stay.footage, moved, answers: seen, hands: hands(stay.footage, moves, seen) };
  }
  const looks = await (deps.faces ?? readFaces)(edgeWindows(footage), files, dir, { runImpl }).catch((e) => {
    console.warn(`Cuts follow the words only: ${String(e?.message ?? e).slice(0, 160)}`);
    return {};
  });
  return cleanCuts(footage, { heard, looks, lengths });
}

/**
 * Makes the sound for a project already built in workDir (media downloaded,
 * `full.files` filled). Returns the updated spec (beats retimed, `audio` with
 * words, caption groups and the track) and the mix file, or mix null when the
 * video has no sound at all.
 */
export async function prepareAudio(full, workDir, deps = {}) {
  const tts = deps.tts ?? kokoro;
  const words = deps.words ?? whisperWords;
  const fetchImpl = deps.fetch ?? fetch;
  const runImpl = deps.run ?? run;
  const data = full.data ?? {};
  let beats = Array.isArray(data.beats) ? data.beats : [];
  const voice = data.voice ?? null;
  // What a joined name is made of, and how the owner says a name (sayable.js).
  const ear = { words: videoWords(full), says: data.says };
  const dir = join(workDir, "assets");

  // The owner's own audio (type 13): it is the voice, from the start.
  const own = full.type === 13 ? full.media.find((m) => m.kind === "audio" && !/^vo\d+$/.test(m.id)) : null;

  // The owner's footage with its own sound (type 7): each footage beat plays the part of the clip it shows.
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  let footage = !own && data.footageAudio ? footageVoices(beats, full.files, kinds) : [];

  const voices = [];
  const lineSeconds = {};
  let joins = null; // how the owner's clips meet: the level of each and the room under a card
  let tones = async () => [];
  if (footage.length) {
    // Whisper hears a little more than each beat plays, so words on a cut aren't read in halves.
    const heard = {};
    const listened = {};
    for (const f of footage) {
      const win = listenWindow(f.from, f.seconds);
      const listen = join(dir, `fl${f.beat}.wav`);
      await (deps.cut ?? cutAudio)(join(workDir, full.files[f.media]), win.start, win.seconds, listen, runImpl);
      listened[f.beat] = { wav: await readWav(listen), offset: win.start };
      // The words in the clip's own time.
      heard[f.beat] = await soundEndsIn(listen, realWords(await words(listen, data.language)).map((w) => ({ ...w, start: w.start + win.start, end: w.end + win.start })), win.start);
    }
    // S22: an edge that clips a word or lands in a blink moves a few frames; a screen demo's step waits for its answer.
    if (data.cleanCuts !== false) {
      const { footage: clean, moved, answers: seen = {}, hands: pointed = {} } = await tidyCuts(footage, heard, full, workDir, dir, deps, runImpl).catch((e) => {
        console.warn(`Cuts left as planned: ${String(e?.message ?? e).slice(0, 160)}`);
        return { footage, moved: [] };
      });
      if (moved.length) {
        console.log(`Clean cuts: ${moved.map((m) => `beat ${m.beat} start ${m.head} s, end ${m.tail} s`).join("; ")}.`);
        footage = clean;
        beats = beats.map((b, i) => {
          const f = clean.find((x) => x.beat === i);
          const m = moved.find((x) => x.beat === i);
          return m ? { ...b, from: f.from, seconds: f.seconds, nudged: { head: m.head, tail: m.tail } } : b;
        });
      }
      beats = beats.map((b, i) => (seen[i] || pointed[i] ? { ...b, ...(seen[i] ? { answer: seen[i] } : {}), ...(pointed[i] && !b.focus && i > 0 ? { focus: pointed[i] } : {}) } : b));
    }
    // The beats' sounds overlap a little where they meet, at one level, and the room runs on under a card between them.
    const parts = footage.map((f) => ({ ...f, ...listened[f.beat], words: heard[f.beat] }));
    const levels = clipLevels(parts);
    const gains = clipGains(levels);
    const lengths = {};
    for (const id of new Set(footage.map((f) => f.media))) lengths[id] = await seconds(join(workDir, full.files[id]), runImpl).catch(() => 0);
    const meet = planJoins(footage, lengths);
    for (const f of footage) {
      const file = join(dir, `fa${f.beat}.wav`);
      const m = meet.get(f.beat);
      await (deps.cut ?? cutAudio)(join(workDir, full.files[f.media]), fix(f.from - m.lead), fix(f.seconds + m.lead + m.tail), file, runImpl, { fadeIn: m.in, fadeOut: m.out, gainDb: gains[f.media] ?? 0 });
      voices.push({ beat: f.beat, file, at: f.at, lead: m.lead, seconds: f.seconds, text: null, heard: sliceWords(heard[f.beat], f.from, f.seconds) });
    }
    joins = { gains, tone: [] };
    tones = async (timedBeats) => {
      const out = [];
      for (const gap of toneGaps(footage, timedBeats)) {
        const p = parts.find((x) => x.beat === gap.after);
        const tone = roomTone(p.wav, p.words.map((w) => ({ ...w, start: w.start - p.offset, end: w.end - p.offset, ...(w.sound ? { sound: w.sound - p.offset } : {}) })), levels[p.media]?.speech ?? null);
        if (!tone) continue;
        out.push(await writeTone(gap, p.wav, tone, gains[p.media] ?? 0, join(dir, `tone${gap.after}.wav`), seedOf(`${full.renderId}:${gap.after}`)));
        joins.tone.push({ after: gap.after, seconds: gap.seconds });
      }
      return out;
    };
  } else if (own) {
    const file = join(workDir, full.files[own.id]);
    const s = Math.min(await seconds(file, runImpl), MAX_OWN_SECONDS);
    voices.push({ beat: 0, file, at: 0, seconds: s, text: null });
  } else if (voice) {
    for (const line of voiceLines(beats)) {
      const given = full.files[line.id];
      let file;
      if (given) file = join(workDir, given);
      else if (voice.engine === "gemini") throw new Error(`The Gemini voiceover for beat ${line.beat + 1} is missing.`);
      else {
        file = join(dir, `${line.id}.wav`);
        // The free voice reads short forms by their letters ("Dec." as "deck"); the caption keeps what was written.
        await tts(sayable(line.text, data.language, ear), voice.voice, lineSpeed(voice.speed, beats[line.beat], { calm: data.calm === true }), file);
      }
      let s = await seconds(file, runImpl);
      // A line read much slower than its beat was planned for (some voices drag) is brought
      // closer to the plan, at most 1.25x, so a 20-second video doesn't become 40.
      const planned = Number(beats[line.beat]?.seconds) || 0;
      // Only voices made elsewhere (Gemini); the free voice is read at the speed the plan chose.
      const k = given ? speedUpFor(s, planned) : 1;
      if (k > 1) {
        const fast = join(dir, `${line.id}-fit.wav`);
        await runImpl("ffmpeg", ["-y", "-hide_banner", "-v", "error", "-i", file, "-filter:a", `atempo=${k}`, fast], { quiet: true });
        file = fast;
        s = await seconds(file, runImpl);
      }
      lineSeconds[line.beat] = s;
      voices.push({ beat: line.beat, file, at: 0, seconds: s, text: line.text });
    }
  }

  const planned = own ? fitToAudio(beats, voices[0].seconds) : footage.length ? retime(beats, {}) : retime(beats, lineSeconds);
  const mood = data.music?.mood ?? "none";
  let music = null;
  let track = null;
  let slid = null; // the cut the track's own lift lands on
  if (mood !== "none" && (data.music?.volume ?? 0.45) > 0) {
    track = pickTrack(mood, full.renderId || full.text?.title || "", data.music?.pick);
    if (track) {
      let file = join(dir, `music-${track.id}.mp3`);
      if (deps.musicFile) await runImpl("cp", [deps.musicFile, file], { quiet: true });
      else await download(track.url, file, fetchImpl);
      // A track that opens on silence starts where it is first heard; its beats are measured from there too.
      let lead = Math.max(await (deps.leadIn ?? musicLeadIn)(file), track.from + planned.total <= track.until ? track.from : 0);
      // Plan 6.8: with a lift of its own, it starts where that lift lands on the video's peak. Cuts that follow the beat move after this, so not there.
      if (data.music?.snap !== true && !own && !footage.length && data.calm !== true) {
        const lines = voices.map((v) => ({ ...v, at: fix(planned.beats[v.beat].start + 0.15) }));
        const cut = peakCut(planned.beats, planned.total, hushSpan(lines, data.music?.hush));
        const start = cut ? startFor(track, cut.at, planned.total) : null;
        if (start !== null) [lead, slid] = [start, cut.at];
      }
      if (lead) {
        const whole = file;
        file = join(dir, `music-${track.id}.wav`);
        await runImpl("ffmpeg", ["-y", "-hide_banner", "-v", "error", "-ss", String(lead), "-i", whole, "-c:a", "pcm_s16le", file], { quiet: true });
      }
      music = { file, volume: Number(data.music?.volume ?? 0.45) * Math.pow(10, levelGain(track) / 20), id: track.id };
    }
  }

  // E3: the music's beats, downbeats, sections and bar energy (null for a track with no steady beat).
  const beatTimes = music ? await (deps.beats ?? measureBeats)(music.file, Infinity, runImpl) : null;
  // Cuts move onto a beat only when the spec asks, and never on the owner's own sound or footage. Under a voice they only
  // move later, so every line keeps its room; with nothing said each goes to its nearest beat.
  const snap = beatTimes && data.music?.snap === true && !own && !footage.length;
  const timed = snap ? { beats: voices.length ? snapCuts(planned.beats, beatTimes) : countCuts(planned.beats, beatTimes, data.cut), total: 0 } : planned;
  if (snap) timed.total = Math.max(planned.total, fix(timed.beats.at(-1).start + timed.beats.at(-1).seconds));
  const duration = own ? timed.total : beats.length ? Math.max(timed.total, 2) : full.durationSeconds;
  // A line starts a beat after a short lead-in, so the cut lands first. Footage sound stays on its picture.
  for (const v of voices) v.at = own ? v.at : footage.length ? fix(timed.beats[v.beat].start) : fix(timed.beats[v.beat].start + 0.15);
  // The music opens on the peak's cut; a line right on top of it would push it down again before it is heard.
  if (music && !own && !footage.length && data.calm !== true) {
    const cut = peakCut(timed.beats, duration, hushSpan(voices, data.music?.hush));
    const line = cut && voices.find((v) => timed.beats[v.beat].start === cut.at);
    if (line) line.at = fix(line.at + breath(timed.beats[line.beat], line));
  }

  const allWords = [];
  const guessed = new Set(); // beats whose word times are all spread by length, not heard
  const misreads = []; // where a made voice didn't say the line as written
  for (const v of voices) {
    // Captions in the video's language (a translated video speaks its new language).
    const heard = v.heard ?? (await words(v.file, data.language));
    const placed = v.text ? placeWords(v.text, heard, v.seconds, data.language) : heard.map((w) => ({ w: w.w, start: w.start, end: w.end }));
    if (v.text && placed.every((w) => w.guess)) guessed.add(v.beat);
    const wrong = v.text ? misreadLine(v.text, sayable(v.text, data.language, ear), heard, data.language) : null;
    if (wrong) misreads.push({ beat: v.beat, ...wrong, at: fix(v.at + wrong.at) });
    for (const w of placed) if (w.start < duration) allWords.push({ w: w.w, start: fix(v.at + w.start), end: fix(Math.min(duration, v.at + w.end)), beat: v.beat, ...(w.guess ? { guess: true } : {}) });
  }

  // E13: each beat learns when its on-screen words are said (locks, stress, said).
  // S22: then the picture cuts that asked for a J- or L-cut move onto a word gap; the sound stays put.
  const locked = lockWords(timed.beats, allWords, data.language);
  const cutBeats = own || footage.length ? locked : splitCuts(locked, allWords, { language: data.language, guessed });

  const spec = {
    ...full,
    durationSeconds: fix(duration),
    data: { ...data, beats: cutBeats },
    audio: {
      words: allWords,
      pauses: speechPauses(allWords),
      music: beatTimes ? cutTo(beatTimes, duration) : null,
      groups: data.captions === false ? [] : holdCaptions(captionGroups(allWords, 6, { language: data.language, cuts: footage.length ? jumpBeats(footage) : null, letters: singleLine(full), perBeat: !own && !footage.length }), own ? null : cutBeats, { language: data.language, duration: fix(duration) }),
      ...(voices.some((v) => v.text) ? { misreads } : {}),
      track: track ? { id: track.id, title: track.title, mood } : null,
      ...(joins ? { joins } : {}),
      voice: own ? "own" : footage.length ? "footage" : voice ? `${voice.engine}:${voice.voice}` : null,
    },
  };
  // The waveform reads these; a template can't analyse sound itself.
  if (own) spec.audio.levels = await (deps.levels ?? audioLevels)(voices[0].file, 30, voices[0].seconds);

  // Sound effects on the beats' cuts (earshot, free, on the runner). Off unless the spec asks.
  const cues = planSfx(cutBeats, data.sfx, duration, { voiced: voices.length > 0 || footage.length > 0 });
  const { sfx, warning } = await renderSfx(cues, dir, deps.sfx ?? {});
  if (warning) console.warn(warning);
  if (cues.length) spec.audio.sfx = { kit: sfxOptions(data.sfx)?.kit ?? null, cues: sfx.map((s) => ({ sound: s.sound, role: s.role, cut: s.cut })), warning };

  if (voices.length === 0 && !music && sfx.length === 0) return { spec, mix: null };
  const mixFile = join(dir, "mix.wav");
  spec.audio.mix = "assets/mix.wav";
  const loud = data.loudness ?? {};
  // Never on the owner's own sound or footage.
  const hush = music && !own && !footage.length ? hushSpan(voices, data.music?.hush) : null;
  // The music opens on the peak's cut: by its own lift, by coming back there after the key line, or by one step up.
  const opens = music && !own && !footage.length && data.calm !== true ? peakCut(timed.beats, duration, hush) : null;
  const back = opens?.back ? hushUntil(hush, opens.at) : null;
  if (opens && !opens.back && slid === null) music.step = opens.at;
  if (opens) spec.audio.lift = { at: opens.at, by: slid !== null ? "track" : opens.back ? "return" : "step" };
  if (hush) spec.audio.hush = { start: hush[0], end: back ? back.span[1] : hush[1] };
  const room = await tones(cutBeats).catch((e) => {
    console.warn(`No room tone: ${String(e?.message ?? e).slice(0, 160)}`);
    return [];
  });
  let plan = { voices: [...voices, ...room], music, sfx, duration, duckDb: Number(data.music?.duckDb ?? 9), evenVoice: !own && !footage.length, hush: back?.span ?? hush, ...(back ? { hushUp: back.up } : {}) };
  // The tracks aren't equally loud and an owner may speak softly: the music goes down until every word stands clear of it.
  if (allWords.length && (music || sfx.length)) {
    try {
      const measure = (p) => (deps.room ?? measureRoom)(p, allWords, join(dir, "room.wav"), runImpl);
      let margins = await measure(plan);
      const lower = music ? extraDuck(margins) : 0;
      if (lower) {
        plan = quieter(plan, lower);
        margins = await measure(plan);
      }
      if (margins.length) spec.audio.room = { lower, ...roomLeft(margins) };
    } catch (e) {
      console.warn(`The voice wasn't compared with the music: ${String(e?.message ?? e).slice(0, 160)}`);
    }
  }
  await renderMix(plan, mixFile, { lufs: loud.lufs ?? -14, truePeak: loud.truePeak ?? -1.5 }, runImpl);
  return { spec, mix: mixFile };
}

/** One-line captions for a video in another language than English (its words are often longer); English keeps its two-line captions. */
export function singleLine(spec = {}) {
  const l = lang(spec.data?.language);
  return l && l !== "en" ? (LINE_LETTERS[spec.size] ?? LINE_LETTERS["9:16"]) : null;
}

/** Puts the mix on the rendered (silent) video without re-encoding the picture. */
export async function muxAudio(videoFile, mixFile, outFile, runImpl = run, gainDb = 0, limitDb = null) {
  const filters = [];
  if (gainDb) filters.push(`volume=${gainDb.toFixed(2)}dB`);
  // A sample-peak limiter a little under the true-peak target: catches the few transients the AAC encode pushes over, without turning the whole mix down.
  if (limitDb !== null) filters.push(`alimiter=limit=${Math.pow(10, limitDb / 20).toFixed(4)}:attack=1:release=50:level=disabled`);
  const gain = filters.length ? ["-af", filters.join(",")] : [];
  await runImpl("ffmpeg", ["-y", "-hide_banner", "-v", "error", "-i", videoFile, "-i", mixFile, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", ...gain, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", outFile], { quiet: true });
}

/**
 * The AAC encode can push a peak back up past the limiter (it did once on CI,
 * to -0.2 dBTP). When the finished file is over the target, the gain that
 * brings it 0.5 dB under; otherwise 0.
 */
export function peakTrim(measuredTp, targetTp = -1.5) {
  if (!Number.isFinite(measuredTp) || measuredTp <= targetTp) return 0;
  return Number((targetTp - 0.5 - measuredTp).toFixed(2));
}

/** The limiter's next ceiling when the finished file is still over: lower by what it was over and 0.6 dB, at most 3 dB (more would be heard). */
export function lowerCeiling(ceiling, measuredTp, targetTp = -1.5) {
  return Number((ceiling - Math.min(3, Math.max(0, measuredTp - targetTp) + 0.6)).toFixed(2));
}

/**
 * The gain that brings a finished file back to its loudness: down when the
 * peak is over the target (peakTrim), up when a short mix with long pauses
 * came out more than 0.7 LU quiet (it did on CI, -15.9 LUFS), as far as the
 * peak allows (0.5 dB under the target). 0 when it's fine.
 */
export function levelTrim(loud, lufs = -14, truePeak = -1.5) {
  if (!loud || !Number.isFinite(loud.lufs)) return 0;
  const down = peakTrim(loud.truePeak, truePeak);
  if (down) return down;
  if (loud.lufs >= lufs - 0.7) return 0;
  const room = Number.isFinite(loud.truePeak) ? truePeak - 0.5 - loud.truePeak : 0;
  const up = Math.min(lufs - loud.lufs, room);
  return up > 0.2 ? Number(up.toFixed(2)) : 0;
}
