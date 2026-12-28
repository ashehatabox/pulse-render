// The owner's own footage (video engine V3).
//
// Two jobs:
//   1. Prepare: before a plan is written, each uploaded clip is made easy to
//      edit (H.264, short GOP, at most 1920 px on the long side, 30 fps, at
//      most 3 minutes) and read: its length, the words said in it with their
//      times, and where the shot changes. Pulse plans the edit from that.
//   2. Edit: footage beats play a part of a clip (`from` seconds in, for the
//      beat's length), and with `data.footageAudio` the clip's own sound plays
//      under that beat, so the owner is heard saying what they said.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { run } from "./render.js";

/** The longest piece of one clip Pulse keeps (seconds); a long video for shorts (type 4) may ask for up to 15 minutes. */
export const MAX_FOOTAGE_SECONDS = 180;
export const MAX_LONG_SECONDS = 900;

/** How much of each clip to keep: `data.maxSeconds` from Pulse, within the limits. */
export function keepSeconds(data = {}) {
  const n = Number(data?.maxSeconds);
  return Number.isFinite(n) && n > 0 ? Math.min(MAX_LONG_SECONDS, Math.round(n)) : MAX_FOOTAGE_SECONDS;
}

/** ffmpeg arguments that turn any phone clip into an easy-to-seek 30 fps H.264 file. */
export function normalizeArgs(input, output, maxSeconds = MAX_FOOTAGE_SECONDS) {
  return [
    "-y",
    "-v",
    "error",
    "-i",
    input,
    "-t",
    String(maxSeconds),
    "-vf",
    "scale='if(gt(iw,ih),min(1920,iw),-2)':'if(gt(iw,ih),-2,min(1920,ih))',fps=30,format=yuv420p",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "21",
    "-g",
    "15",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "48000",
    "-movflags",
    "+faststart",
    output,
  ];
}

/** Shot changes from ffmpeg's metadata print file: the times where the picture changes a lot. */
export function parseSceneTimes(text, minGap = 1) {
  const times = [...String(text).matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(Number(m[1]).toFixed(2)));
  const out = [];
  for (const t of times) if (t > 0.3 && (out.length === 0 || t - out.at(-1) >= minGap)) out.push(t);
  return out;
}

/** Where the shot changes in one clip. */
export async function sceneTimes(file, workDir, id, runImpl = run) {
  const out = join(workDir, `${id}-scenes.txt`);
  await runImpl("ffmpeg", ["-v", "error", "-i", file, "-vf", `select='gt(scene,0.32)',metadata=print:file=${out}`, "-an", "-f", "null", "-"], { quiet: true });
  return parseSceneTimes(await readFile(out, "utf8").catch(() => ""));
}

/**
 * How one clip's contact sheet is laid out: 4 to 12 frames, evenly spaced,
 * 6 across (Pulse numbers them the same way). Screen recordings (type 10)
 * get frames 560 px wide instead of 240, because Pulse looks at this sheet
 * to find the button or field each step is about, and at 240 px the words
 * on a recorded screen can't be read. One row when the frames fit in it.
 */
export function sheetLayout(seconds, type) {
  const frames = Math.min(12, Math.max(4, Math.round(seconds / 4)));
  return { frames, rows: Math.ceil(frames / 6), width: Number(type) === 10 ? 560 : 240, fps: (frames / Math.max(1, seconds)).toFixed(4) };
}

/** A contact sheet of one clip: a frame every few seconds, for the plan and for review. */
export async function footageSheet(file, sheetFile, seconds, runImpl = run, type = null) {
  const { rows, width, fps } = sheetLayout(seconds, type);
  await runImpl("ffmpeg", ["-y", "-v", "error", "-i", file, "-vf", `fps=${fps},scale=${width}:-2,tile=6x${rows}:padding=4:color=white`, "-frames:v", "1", "-q:v", "4", sheetFile], { quiet: true });
}

/**
 * The sound of each footage beat that plays its clip's own audio: cut from
 * the clip at `from`, as long as the beat, placed at the beat's start.
 */
export function footageVoices(beats = [], files = {}, kinds = {}) {
  return beats.flatMap((b, i) => {
    if (!b || !b.media || kinds[b.media] !== "video" || !files[b.media] || b.visual !== "footage") return [];
    const from = Math.max(0, Number(b.from) || 0);
    const seconds = Math.max(0.3, Number(b.seconds) || 0);
    return [{ beat: i, media: b.media, from, seconds, at: Math.max(0, Number(b.start) || 0) }];
  });
}

/**
 * The footage beats that open with a jump: a different clip, or a part of the
 * same clip that doesn't carry straight on from the beat before (more than
 * `gap` seconds apart). A caption shouldn't run across such a cut; a beat that
 * simply continues the same take (a punch-in) keeps its captions flowing.
 */
export function jumpBeats(footage = [], gap = 0.25) {
  const jumps = new Set();
  const list = [...footage].sort((a, b) => a.beat - b.beat);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1];
    const b = list[i];
    if (a.media !== b.media || Math.abs(a.from + a.seconds - b.from) > gap) jumps.add(b.beat);
  }
  return jumps;
}

/** Seconds of the clip around a beat that whisper also hears, so a word on the beat's edge is read whole. */
export const LISTEN_PAD = 1.5;

/** Where to listen for a beat's words: its slice of the clip with LISTEN_PAD on each side (never before 0). */
export function listenWindow(from, seconds, pad = LISTEN_PAD) {
  const start = Math.max(0, from - pad);
  return { start: Number(start.toFixed(3)), seconds: Number((from - start + seconds + pad).toFixed(3)), offset: Number((from - start).toFixed(3)) };
}

/**
 * The words heard in a padded listen window, moved onto the beat's own time:
 * a word belongs to the beat when its middle falls inside the beat, and its
 * times are kept inside the beat. So "sourdough" on a cut shows whole on the
 * beat that has most of it, and not as "sourd" + "ough".
 */
export function sliceWords(words = [], offset = 0, seconds = 0) {
  const fix = (n) => Number(n.toFixed(3));
  return words.flatMap((w) => {
    const a = w.start - offset;
    const b = w.end - offset;
    const mid = (a + b) / 2;
    if (mid < 0 || mid >= seconds) return [];
    const start = Math.max(0, a);
    return [{ ...w, start: fix(start), end: fix(Math.max(start + 0.05, Math.min(seconds, b))) }];
  });
}

/** Cuts one beat's sound from its clip into a WAV (48 kHz stereo). `fadeIn` / `fadeOut` = [seconds, curve]; `gainDb` lifts or lowers it (src/join-sound.js). */
export async function cutAudio(file, from, seconds, outFile, runImpl = run, { fadeIn = [0.04, "tri"], fadeOut = [0.08, "tri"], gainDb = 0 } = {}) {
  try {
    await runImpl("ffmpeg", ["-y", "-v", "error", "-ss", String(from), "-t", String(seconds), "-i", file, "-vn", "-ac", "2", "-ar", "48000", "-af", `${gainDb ? `volume=${gainDb}dB,` : ""}afade=t=in:d=${fadeIn[0]}:curve=${fadeIn[1]},areverse,afade=t=in:d=${fadeOut[0]}:curve=${fadeOut[1]},areverse`, outFile], { quiet: true });
  } catch {
    // A clip with no sound: silence for that beat, so the edit still renders.
    await runImpl("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", String(seconds), outFile], { quiet: true });
  }
}

/** Words whisper tends to "hear" in silence or music; a clip with only these said nothing. */
const PHANTOM = new Set(["you", "thank you", "thanks for watching", "bye", "music"]);

/** The words of a clip, or none when whisper only heard its usual phantoms in quiet or music. */
export function realWords(words = []) {
  const text = words.map((w) => w.w).join(" ").toLowerCase().replace(/[^a-z ]+/g, "").trim();
  return words.length <= 3 && PHANTOM.has(text) ? [] : words;
}
