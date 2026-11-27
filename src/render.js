import { spawn } from "node:child_process";
import { readFile, stat } from "node:fs/promises";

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

export async function probe(file) {
  const out = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height", "-of", "json", file], { quiet: true, full: true });
  const j = JSON.parse(out);
  const video = (j.streams ?? []).find((s) => s.codec_type === "video") ?? {};
  const hasAudio = (j.streams ?? []).some((s) => s.codec_type === "audio");
  return { durationSeconds: Number(Number(j.format?.duration ?? 0).toFixed(2)), width: video.width ?? 0, height: video.height ?? 0, hasAudio, bytes: (await stat(file)).size };
}

/** A poster frame (JPEG) and a contact sheet of about 12 frames for review. */
export async function stills(videoFile, posterFile, sheetFile, durationSeconds) {
  const at = Math.min(1.5, durationSeconds / 2).toFixed(2);
  await run("ffmpeg", ["-y", "-v", "error", "-ss", at, "-i", videoFile, "-frames:v", "1", "-q:v", "3", posterFile], { quiet: true });
  const frames = 12;
  const fps = (frames / Math.max(1, durationSeconds)).toFixed(4);
  await run("ffmpeg", ["-y", "-v", "error", "-i", videoFile, "-vf", `fps=${fps},scale=240:-1,tile=6x2:padding=4:color=white`, "-frames:v", "1", "-q:v", "4", sheetFile], { quiet: true });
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
