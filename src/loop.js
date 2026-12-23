// A short loop of the key beat (Video styles E22): a GIF for places a video
// can't play on its own, like a newsletter or a chat preview.
//
// The key beat is the one the best cover came from (src/cover.js), so it is a
// picture with a readable line. The loop plays forward and its last moments
// dissolve into its first, so it has no jump and words never run backwards.
// It is made only when Pulse sent an upload link (`loop`), and it is checked
// for size: smaller and slower versions are tried until it fits.
import { stat } from "node:fs/promises";
import { run } from "./render.js";

const fix = (n) => Math.round(n * 1000) / 1000;

export const LOOP = { seconds: 3, min: 1.4, edge: 0.35, settle: 0.8, fade: 0.4, maxBytes: 2 * 1024 * 1024 };
/** Tried in order until the file fits: width in px, frames a second, colours. */
export const LOOP_STEPS = [[480, 12, 128], [400, 10, 128], [320, 10, 96], [280, 8, 64]];

/**
 * Where the loop sits: inside one beat, clear of both cuts, after its line has
 * come in. Null when the beat is too short or there is no usable beat.
 */
export function loopWindow(beats = [], beat, durationSeconds = Infinity) {
  const b = Number.isInteger(beat) ? beats?.[beat] : null;
  if (!b || b.visual === "end" || !(b.seconds > 0)) return null;
  const end = Math.min(b.start + b.seconds, durationSeconds) - LOOP.edge;
  let start = Math.max(b.start + LOOP.settle, end - LOOP.seconds);
  if (end - start < LOOP.min) start = b.start + LOOP.edge;
  if (end - start < LOOP.min) return null;
  return { beat, start: fix(start), seconds: fix(end - start) };
}

/** ffmpeg filter: the tail dissolves into the head, then one palette for the whole loop. */
export function loopFilter(seconds, [width, fps, colors]) {
  const f = LOOP.fade;
  const body = fix(seconds - f);
  // [body] runs from `fade` to the end; [head] is the first `fade` seconds, dissolved over its end.
  return [
    `[0:v]fps=${fps},scale=${width}:-2:flags=lanczos,split=2[x][y]`,
    `[x]trim=start=${f},setpts=PTS-STARTPTS[body]`,
    `[y]trim=end=${f},setpts=PTS-STARTPTS[head]`,
    `[body][head]xfade=transition=fade:duration=${f}:offset=${fix(body - f)},split=2[p][q]`,
    `[p]palettegen=max_colors=${colors}:stats_mode=diff[pal]`,
    `[q][pal]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
  ].join(";");
}

/** Writes the GIF. Returns { beat, start, seconds, width, fps, bytes, file } or null when nothing fits. */
export async function makeLoop(videoFile, outFile, beats, beat, durationSeconds, { runImpl = run, sizeOf = async (f) => (await stat(f)).size } = {}) {
  const w = loopWindow(beats, beat, durationSeconds);
  if (!w) return null;
  for (const step of LOOP_STEPS) {
    await runImpl("ffmpeg", ["-y", "-v", "error", "-ss", String(w.start), "-t", String(w.seconds), "-i", videoFile, "-filter_complex", loopFilter(w.seconds, step), "-an", "-loop", "0", outFile], { quiet: true });
    const bytes = await sizeOf(outFile);
    if (bytes <= LOOP.maxBytes) return { ...w, width: step[0], fps: step[1], bytes, file: outFile };
  }
  return null;
}
