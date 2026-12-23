import { spawn } from "node:child_process";
import { mkdtemp, readFile, rename, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const HYPERFRAMES = process.env.HYPERFRAMES_VERSION ?? "hyperframes@0.9.86";

/** Runs a command, streams its output, and resolves with the last lines (for error messages). */
/**
 * Runs a program. Resolves with the end of its output (for logs), or with
 * all of its stdout when `full` is set: a program that answers in JSON (the
 * whisper words of a long clip run to tens of kilobytes on one line) must
 * not lose the start of its answer.
 */
export function run(cmd, args, opts = {}) {
  const { quiet, full, ...spawnOpts } = opts;
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...spawnOpts });
    const tail = [];
    const stdout = [];
    const keep = (chunk) => {
      const s = chunk.toString();
      if (!quiet) process.stdout.write(s);
      tail.push(s);
      while (tail.join("").length > 6000) tail.shift();
    };
    child.stdout.on("data", (chunk) => {
      if (full) stdout.push(chunk);
      keep(chunk);
    });
    child.stderr.on("data", keep);
    child.on("error", reject);
    child.on("close", (code, signal) => {
      const out = tail.join("");
      if (code === 0) resolve(full ? Buffer.concat(stdout).toString() : out);
      else reject(new Error(`${cmd} ${args.find((a) => !a.startsWith("-")) ?? ""} failed (${signal ? `killed by ${signal}` : `exit ${code}`}): ${out.slice(signal ? -5000 : -1500)}`));
    });
  });
}

const HF_ENV = { ...process.env, CI: "true", HYPERFRAMES_AGENT: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1" };

export async function renderProject(workDir, outFile, quality) {
  await run("npx", ["-y", HYPERFRAMES, "lint"], { cwd: workDir, env: HF_ENV });
  await run("npx", ["-y", HYPERFRAMES, "render", "--quality", quality, "--output", outFile], { cwd: workDir, env: HF_ENV });
}

/** Over this many megabits a second the video is encoded once more; the second pass keeps under the cap. */
export const HEAVY_MBPS = 14;
export const CAP_MBPS = 12;

/** Whether a finished video is too heavy to post: film grain redrawn on every frame made a 32 s one 61 MB (posting stops at 100 MB). */
export const isHeavy = ({ bytes, durationSeconds }) => durationSeconds > 0 && (bytes * 8) / durationSeconds / 1e6 > HEAVY_MBPS;

/** Encodes a heavy video again at a bounded bit rate, in place. Keeps the first file if that fails or doesn't help. */
export async function capBitrate(file, log = console.log) {
  const before = await probe(file);
  if (!isHeavy(before)) return false;
  const out = `${file}.capped.mp4`;
  try {
    await run("ffmpeg", ["-y", "-v", "error", "-i", file, "-map", "0", "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-maxrate", `${CAP_MBPS}M`, "-bufsize", `${CAP_MBPS * 2}M`, "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", out], { quiet: true });
    const after = await stat(out);
    if (!(after.size > 0 && after.size < before.bytes)) throw new Error("no smaller");
    await rename(out, file);
    log(`Heavy video (${(before.bytes / 1e6).toFixed(0)} MB) encoded again at up to ${CAP_MBPS} Mbps: ${(after.size / 1e6).toFixed(0)} MB.`);
    return true;
  } catch (e) {
    await rm(out, { force: true });
    log(`Kept the ${(before.bytes / 1e6).toFixed(0)} MB video: ${String(e?.message ?? e).slice(0, 200)}`);
    return false;
  }
}

export async function probe(file) {
  const out = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height", "-of", "json", file], { quiet: true, full: true });
  const j = JSON.parse(out);
  const video = (j.streams ?? []).find((s) => s.codec_type === "video") ?? {};
  const hasAudio = (j.streams ?? []).some((s) => s.codec_type === "audio");
  return { durationSeconds: Number(Number(j.format?.duration ?? 0).toFixed(2)), width: video.width ?? 0, height: video.height ?? 0, hasAudio, bytes: (await stat(file)).size };
}

/**
 * When to take the contact sheet's 12 frames. With the beats as rendered: one frame per beat once its words
 * have settled (about three quarters in), so the review sees what a viewer reads, not a word halfway through
 * its entrance; spare frames go evenly over the video. Without beats: evenly spaced.
 */
export function sheetTimes(durationSeconds, beats = [], frames = 12) {
  const d = Math.max(0.5, durationSeconds);
  const clamp = (t) => Math.min(Math.max(0, d - 0.2), Math.max(0, t));
  const even = (n) => Array.from({ length: n }, (_, k) => clamp(((k + 0.5) * d) / n));
  const usable = (beats ?? []).filter((b) => Number.isFinite(b?.start) && Number(b?.seconds) > 0 && b.start < d);
  if (!usable.length) return even(frames);
  let picks = usable.map((b) => clamp(b.start + Math.min(Math.max(b.seconds * 0.75, Math.min(1.1, b.seconds - 0.1)), b.seconds - 0.1)));
  if (picks.length > frames) picks = Array.from({ length: frames }, (_, k) => picks[Math.floor((k * picks.length) / frames)]);
  const all = [...picks, ...even(frames - picks.length)].map((t) => Number(t.toFixed(2)));
  return all.sort((a, b) => a - b);
}

/** A poster frame (JPEG) and a contact sheet of 12 frames for review (see sheetTimes). */
export async function stills(videoFile, posterFile, sheetFile, durationSeconds, beats = []) {
  const at = Math.min(1.5, durationSeconds / 2).toFixed(2);
  await run("ffmpeg", ["-y", "-v", "error", "-ss", at, "-i", videoFile, "-frames:v", "1", "-q:v", "3", posterFile], { quiet: true });
  const times = sheetTimes(durationSeconds, beats);
  const dir = await mkdtemp(join(tmpdir(), "pulse-sheet-"));
  for (const [k, t] of times.entries()) {
    await run("ffmpeg", ["-y", "-v", "error", "-ss", String(t), "-i", videoFile, "-frames:v", "1", "-vf", "scale=240:-1", "-q:v", "4", join(dir, `s${String(k).padStart(2, "0")}.jpg`)], { quiet: true });
  }
  await run("ffmpeg", ["-y", "-v", "error", "-framerate", "1", "-i", join(dir, "s%02d.jpg"), "-vf", "tile=6x2:padding=4:color=white", "-frames:v", "1", "-q:v", "4", sheetFile], { quiet: true });
  await rm(dir, { recursive: true, force: true });
}

/** Integrated loudness (LUFS) and true peak, or null when there's no sound. */
export async function loudness(videoFile) {
  const out = await run("ffmpeg", ["-hide_banner", "-i", videoFile, "-af", "ebur128=peak=true", "-f", "null", "-"], { quiet: true });
  const i = out.match(/I:\s+(-?[\d.]+) LUFS/g);
  const p = out.match(/Peak:\s+(-?[\d.]+) dBFS/g);
  if (!i) return null;
  return { lufs: Number(i.at(-1).match(/-?[\d.]+/)[0]), truePeak: p ? Number(p.at(-1).match(/-?[\d.]+/)[0]) : null };
}

export async function readBytes(file) {
  return readFile(file);
}
