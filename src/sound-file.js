// Is the sound in the finished file whole? (Video styles S84: the picture and the sound are the same length, and the
// sound isn't silent; the idea is from NVIDIA's nano-code2video skill, Apache-2.0; our own code and numbers.)
//
// The mix is made and measured before it goes into the video, and the file used to be asked only whether it has a
// sound track. A track that is silent, stops early or drops out in the middle passed. Read here from the MP4 itself:
//   sound        a sound track that can be heard at all (hard)
//   sound-whole  it runs as long as the picture, and never drops out while a line is said or music plays (soft)
import { spawn } from "node:child_process";

const RATE = 8000;
const STEP = 0.05;
/** Below this nobody hears anything, on any speaker. */
export const SILENT_DB = -60;
/** The sound may end this much before or after the picture (an AAC frame, a fade that has run out). */
export const LENGTH_OFF = 0.25;
/** Silence this long with music planned reads as a dropout; the quiet before a key line is planned and much shorter. */
export const HOLE = 1.2;

/** Loudness of each 0.05 s, in dB, from −1…1 samples. */
export function levels(samples, rate = RATE) {
  const n = Math.round(rate * STEP);
  const out = [];
  for (let i = 0; i + n / 2 <= samples.length; i += n) {
    let s = 0;
    const end = Math.min(samples.length, i + n);
    for (let k = i; k < end; k++) s += samples[k] * samples[k];
    out.push(10 * Math.log10(Math.max(s / (end - i), 1e-10)));
  }
  return out;
}

/** Stretches of silence → [{start, end}] in seconds. */
export function silences(db) {
  const out = [];
  let from = -1;
  for (let i = 0; i <= db.length; i++) {
    const quiet = i < db.length && db[i] < SILENT_DB;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      out.push({ start: from * STEP, end: i * STEP });
      from = -1;
    }
  }
  return out;
}

/** A track's own quiet way in, longer than this, is skipped: the first second of a video decides who stays. */
const LEAD_KEEP = 0.25;
/** Never further into a track than this: past it, the quiet is the music. */
const LEAD_MOST = 4;

/**
 * Seconds of near-silence before a music track is really heard (30 dB under its loud parts), or 0 when it starts at
 * once. "Happy Home" and "Discover" open on 1.7 and 1.8 s of nothing, so their videos opened without music.
 */
export function leadIn(db) {
  const loud = [...db].sort((a, b) => a - b)[Math.floor(db.length * 0.9)] ?? -100;
  if (loud < SILENT_DB) return 0;
  const first = db.findIndex((x) => x >= loud - 30);
  const at = first * STEP - STEP;
  return at > LEAD_KEEP && at <= LEAD_MOST ? r(at) : 0;
}

const r = (n) => Math.round(n * 100) / 100;

/**
 * The two gates. `db` from `levels`, `video` and `audio` the streams' lengths, `words` the words with their times,
 * `music` whether music was planned, `hush` {start, end} the planned quiet.
 */
export function soundGates({ db, video, audio, words = [], music = false, hush = null }) {
  const heard = db.some((x) => x >= SILENT_DB);
  const sound = { id: "sound", pass: heard, ...(heard ? {} : { note: "The video has a sound track, but nothing can be heard in it." }) };
  const whole = { id: "sound-whole", pass: true, soft: true };
  if (!heard) return [sound];
  const quiet = silences(db);
  // Everything after the last sound: with no music a video may end on a silent end card.
  const tail = quiet.find((q) => q.end >= db.length * STEP - STEP / 2);
  const said = (a, b) => words.some((w) => !w.guess && w.end > a + 0.1 && w.start < b - 0.1);
  const short = Number.isFinite(audio) && Number.isFinite(video) ? video - audio : 0;
  if (Math.abs(short) > LENGTH_OFF) {
    return [sound, { ...whole, pass: false, note: short > 0 ? `The sound stops ${r(short)}s before the picture does.` : `The sound runs ${r(-short)}s past the picture.`, at: [r(Math.min(video, audio))] }];
  }
  const holes = quiet.filter((q) => {
    const seconds = q.end - q.start;
    // The way in fades up from nothing, the way out down to it.
    if (q.start < STEP / 2) return seconds > HOLE && music;
    if (q === tail) return seconds > HOLE + 0.8 && music;
    if (hush && q.start >= hush.start - 0.6 && q.end <= hush.end + 0.9) return false;
    return seconds >= HOLE && music;
  });
  if (holes.length) return [sound, { ...whole, pass: false, note: `Nothing can be heard at ${holes.map((q) => `${r(q.start)}–${r(q.end)}s`).join(", ")}, though music should play there.`, at: holes.map((q) => r(q.start)) }];
  const mute = quiet.find((q) => q.end - q.start >= 0.5 && said(q.start, q.end));
  if (mute) return [sound, { ...whole, pass: false, note: `The voice is silent at ${r(mute.start)}–${r(mute.end)}s, in the middle of its words.`, at: [r(mute.start)] }];
  return [sound, whole];
}

const read = (cmd, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "ignore"] });
    const chunks = [];
    child.stdout.on("data", (c) => chunks.push(c));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error(`${cmd} stopped with ${code}`))));
  });

export const samplesOf = async (file, ...more) => {
  const pcm = await read("ffmpeg", ["-v", "error", "-i", file, "-map", "0:a:0", ...more, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"]);
  return new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length - (pcm.length % 4))));
};

/** `leadIn` of a music file, from its first minute; 0 when it can't be read. */
export async function musicLeadIn(file) {
  return samplesOf(file, "-t", "60").then((x) => leadIn(levels(x)), () => 0);
}

/** Reads the finished video. Null when it can't be read (the plain "has a sound track" gate stands then). */
export async function checkSound(videoFile, { words = [], music = false, hush = null } = {}) {
  try {
    const streams = JSON.parse((await read("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,duration", "-of", "json", videoFile])).toString()).streams ?? [];
    const lengthOf = (kind) => Number(streams.find((s) => s.codec_type === kind)?.duration ?? NaN);
    const samples = await samplesOf(videoFile);
    if (!samples.length) return null;
    return soundGates({ db: levels(samples), video: lengthOf("video"), audio: lengthOf("audio"), words, music, hush });
  } catch {
    return null;
  }
}
