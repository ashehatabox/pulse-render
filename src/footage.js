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

/** A contact sheet of one clip: a frame every few seconds, for the plan and for review. */
export async function footageSheet(file, sheetFile, seconds, runImpl = run) {
  const frames = Math.min(12, Math.max(4, Math.round(seconds / 4)));
  const fps = (frames / Math.max(1, seconds)).toFixed(4);
  await runImpl("ffmpeg", ["-y", "-v", "error", "-i", file, "-vf", `fps=${fps},scale=240:-1,tile=6x2:padding=4:color=white`, "-frames:v", "1", "-q:v", "4", sheetFile], { quiet: true });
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

/** Cuts one beat's sound from its clip into a WAV (48 kHz stereo). */
export async function cutAudio(file, from, seconds, outFile, runImpl = run) {
  try {
    await runImpl("ffmpeg", ["-y", "-v", "error", "-ss", String(from), "-t", String(seconds), "-i", file, "-vn", "-ac", "2", "-ar", "48000", "-af", "afade=t=in:d=0.04,areverse,afade=t=in:d=0.08,areverse", outFile], { quiet: true });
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
