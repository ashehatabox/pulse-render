// The sound where the owner's clips meet (Video styles, owner clip handling, worker side).
//
// Every footage beat used to fade in over 0.04 s and out over 0.08 s on its
// own. Between two parts of one take (a punch-in) that dug a hole in the voice
// in the middle of a sentence. Between two clips it dropped to nothing, and a
// text card between them was dead silence after a room with a hum in it. Here:
//
//   - a beat that runs straight on in the same take crossfades with itself, so
//     the join can't be heard;
//   - a real cut is a short equal-power crossfade, with no click and no hole;
//   - clips where people speak at different levels (one phone close, one far)
//     are brought to one level, and a clip where nobody speaks stays under them;
//   - the room's own quiet sound runs on under a card between two clips, and
//     fades out after the last one.
//
// Nothing moves: captions, cuts and lengths stay as they were.
import { readFile, writeFile } from "node:fs/promises";

import { wavSamples } from "./clean-cuts.js";

/** Seconds, except the levels (dB). `half` is how far each side reaches over a join. */
export const JOIN = { half: 0.02, run: 0.05, fadeIn: 0.04, fadeOut: 0.08, up: 8, down: 10, least: 1, under: 6, words: 3 };
/** Room tone: seconds and dB. A stretch counts when it is steady and well under the voices. */
export const TONE = { stretch: 0.5, clear: 0.12, step: 0.05, steady: 2.2, below: 14, floor: -72, grain: 0.24, lap: 0.08, tail: 0.6, longest: 12 };

const fix = (n) => Math.round(n * 1000) / 1000;
const dB = (rms) => (rms > 0 ? 20 * Math.log10(rms) : -Infinity);

/**
 * How each footage beat's sound starts and ends: `lead` / `tail` = seconds of
 * the clip heard before / after the beat (under a fade), `in` / `out` = [fade
 * seconds, ffmpeg curve]. Two beats join when one follows the other directly.
 */
export function planJoins(footage = [], lengths = {}) {
  const list = [...footage].sort((a, b) => a.beat - b.beat);
  const kind = (a, b) => (!a || !b || a.beat + 1 !== b.beat ? null : a.media === b.media && Math.abs(a.from + a.seconds - b.from) <= JOIN.run ? "tri" : "qsin");
  return new Map(
    list.map((f, i) => {
      const before = kind(list[i - 1], f);
      const after = kind(f, list[i + 1]);
      const end = f.from + f.seconds;
      const spare = lengths[f.media] > 0 ? Math.max(0, lengths[f.media] - end) : JOIN.half;
      const lead = before ? fix(Math.min(JOIN.half, f.from)) : 0;
      const tail = after ? fix(Math.min(JOIN.half, spare)) : 0;
      return [f.beat, { lead, tail, in: before ? [fix(lead + JOIN.half), before] : [JOIN.fadeIn, "tri"], out: after ? [fix(tail + JOIN.half), after] : [JOIN.fadeOut, "tri"] }];
    }),
  );
}

/** Loudness (mean square) of the samples in [a, b) seconds; null when there are none. */
function power({ samples, rate }, a, b) {
  const from = Math.max(0, Math.round(a * rate));
  const to = Math.min(samples.length, Math.round(b * rate));
  if (to - from < 1) return null;
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i] * samples[i];
  return { sum, n: to - from };
}

/**
 * Per clip: how loud its speech is (`speech`, dB, null when fewer than three
 * words were heard) and how loud it is altogether. `parts` = [{media, wav,
 * offset, from, seconds, words}], words and offset in the clip's own time.
 */
export function clipLevels(parts = []) {
  const by = {};
  for (const p of parts) {
    if (!p.wav) continue;
    const m = (by[p.media] ??= { said: 0, saidN: 0, all: 0, allN: 0, words: 0 });
    const whole = power(p.wav, p.from - p.offset, p.from + p.seconds - p.offset);
    if (whole) [m.all, m.allN] = [m.all + whole.sum, m.allN + whole.n];
    for (const w of p.words ?? []) {
      const mid = (w.start + w.end) / 2;
      if (mid < p.from || mid >= p.from + p.seconds) continue;
      const x = power(p.wav, w.start - p.offset, w.end - p.offset);
      if (x) [m.said, m.saidN, m.words] = [m.said + x.sum, m.saidN + x.n, m.words + 1];
    }
  }
  return Object.fromEntries(Object.entries(by).map(([id, m]) => [id, { speech: m.words >= JOIN.words && m.said > 0 ? dB(Math.sqrt(m.said / m.saidN)) : null, level: m.all > 0 ? dB(Math.sqrt(m.all / m.allN)) : -Infinity, seconds: m.saidN }]));
}

/**
 * The gain per clip (dB; clips that need none are left out). Speech goes to the
 * level of the clip with the most of it, at most 8 dB up (more would lift the
 * room) or 10 dB down. A clip with no speech only ever comes down, to 6 dB
 * under the voices. One clip, or no speech at all: nothing changes.
 */
export function clipGains(levels = {}) {
  const spoken = Object.values(levels).filter((l) => l.speech !== null);
  if (!spoken.length || Object.keys(levels).length < 2) return {};
  const aim = spoken.reduce((a, b) => (b.seconds > a.seconds ? b : a)).speech;
  const out = {};
  for (const [id, l] of Object.entries(levels)) {
    const want = l.speech !== null ? aim - l.speech : Number.isFinite(l.level) ? Math.min(0, aim - JOIN.under - l.level) : 0;
    const g = Math.max(-JOIN.down, Math.min(JOIN.up, want));
    if (Math.abs(g) >= JOIN.least) out[id] = Math.round(g * 10) / 10;
  }
  return out;
}

/** The quietest steady half second of a recording between its words: {at, db} in the recording's own time, or null. */
export function roomTone(wav, words = [], speech = null) {
  if (!wav) return null;
  const n = Math.floor(wav.samples.length / wav.rate / TONE.step);
  const level = Array.from({ length: n }, (_, i) => {
    const p = power(wav, i * TONE.step, (i + 1) * TONE.step);
    return p ? Math.sqrt(p.sum / p.n) : 0;
  });
  const wide = Math.round(TONE.stretch / TONE.step);
  let best = null;
  // The first and last steps are inside the listening cut's own fades.
  for (let i = 2; i + wide <= n - 2; i++) {
    const [a, b] = [i * TONE.step, (i + wide) * TONE.step];
    if (words.some((w) => w.start - TONE.clear < b && Math.max(w.end, w.sound ?? 0) + TONE.clear > a)) continue;
    const here = level.slice(i, i + wide);
    const mean = Math.sqrt(here.reduce((s, x) => s + x * x, 0) / wide);
    if (Math.max(...here) > mean * TONE.steady) continue;
    if (!best || mean < best.mean) best = { at: fix(a), mean };
  }
  if (!best) return null;
  const db = dB(best.mean);
  return db < TONE.floor || (speech !== null && db > speech - TONE.below) ? null : { at: best.at, db };
}

/**
 * Where a room's sound should run on: under the beats between two footage beats
 * and for a moment after the last one. [{after (beat), at, seconds, tail}]
 */
export function toneGaps(footage = [], beats = []) {
  const list = [...footage].sort((a, b) => a.beat - b.beat);
  return list.flatMap((f, i) => {
    const next = list[i + 1];
    if (next?.beat === f.beat + 1) return [];
    const own = beats[f.beat];
    const end = own.start + own.seconds;
    const stop = next ? beats[next.beat].start : beats[f.beat + 1] ? end + TONE.tail : end;
    if (stop - end < 0.1 || stop - end > TONE.longest) return [];
    return [{ after: f.beat, at: fix(end), seconds: fix(stop - end), tail: !next }];
  });
}

/** `seconds` of room tone made from one stretch: short overlapping pieces from seeded places, so no loop is heard. */
export function spreadTone({ samples, rate }, at, seconds, seed = 1) {
  const grain = Math.round(TONE.grain * rate);
  const lap = Math.round(TONE.lap * rate);
  const from = Math.round(at * rate);
  const room = Math.max(1, Math.min(samples.length - from, Math.round(TONE.stretch * rate)) - grain);
  const out = new Float32Array(Math.round(seconds * rate));
  let s = seed >>> 0 || 1;
  for (let start = -lap; start < out.length; start += grain - lap) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const pick = from + Math.floor((s / 4294967296) * room);
    for (let i = 0; i < grain; i++) {
      const to = start + i;
      if (to < 0 || to >= out.length) continue;
      const edge = Math.min(1, (i + 0.5) / lap, (grain - i - 0.5) / lap);
      out[to] += (samples[pick + i] ?? 0) * Math.sin((edge * Math.PI) / 2);
    }
  }
  return out;
}

/** A 16-bit stereo WAV with the same sound on both sides. */
export function wavOf(samples, rate) {
  const buf = Buffer.alloc(44 + samples.length * 4);
  buf.write("RIFF", 0, "latin1");
  buf.writeUInt32LE(36 + samples.length * 4, 4);
  buf.write("WAVEfmt ", 8, "latin1");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "latin1");
  buf.writeUInt32LE(samples.length * 4, 40);
  samples.forEach((x, i) => {
    const v = Math.max(-32768, Math.min(32767, Math.round(x * 32767)));
    buf.writeInt16LE(v, 44 + i * 4);
    buf.writeInt16LE(v, 46 + i * 4);
  });
  return buf;
}

/** Reads a WAV; null when it can't be. */
export const readWav = (file) => readFile(file).then(wavSamples, () => null);

/** Writes the tone for one gap, a little longer on both sides so it meets the clips under their fades. Returns the mix's entry. */
export async function writeTone(gap, wav, tone, gainDb, file, seed) {
  const lap = Math.min(JOIN.fadeOut, gap.at);
  await writeFile(file, wavOf(spreadTone(wav, tone.at, gap.seconds + lap + (gap.tail ? 0 : JOIN.fadeIn), seed), wav.rate));
  return { file, at: fix(gap.at - lap), seconds: fix(gap.seconds + lap + (gap.tail ? 0 : JOIN.fadeIn)), tone: true, gainDb, in: lap, out: gap.tail ? gap.seconds : JOIN.fadeIn };
}
