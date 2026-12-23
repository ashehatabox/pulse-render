// Measures a video the owner likes (Video styles E20).
//
// Only numbers are kept: how long its shots last, how much the picture moves
// inside them, its main colours, how many words sit on screen and where, how
// loud it is, whether someone speaks, and whether its cuts land on the music's
// beat. Pulse turns them into pacing and mood for a video made from the
// owner's own material. The video itself, its words, its music and its
// graphics are never kept, copied or sent back.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { whisperHeard } from "./audio.js";
import { parseSceneTimes } from "./footage.js";
import { measureBeats } from "./music-beats.js";
import { loudness, probe, run } from "./render.js";

export const MEASURE = "measure-reference";
/** Only the first minutes are read: a short video's style shows long before that. */
export const MAX_MEASURE_SECONDS = 180;

const FPS = 10;
const W = 36;
const H = 64;
const r2 = (n) => Math.round(n * 100) / 100;
const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Shots from the cut times: [{ start, end }], covering the whole video. */
export function shotsOf(cuts, seconds) {
  const marks = [0, ...cuts.filter((t) => t > 0.1 && t < seconds - 0.1), seconds];
  return marks.slice(0, -1).map((start, i) => ({ start: r2(start), end: r2(marks[i + 1]) }));
}

/** How much each small frame differs from the one before it (0–255 a channel, averaged); index 0 is 0. */
export function frameDiffs(raw, size = W * H * 3) {
  const n = Math.floor(raw.length / size);
  const out = n ? [0] : [];
  for (let f = 1; f < n; f++) {
    let d = 0;
    for (let k = 0, a = (f - 1) * size, b = f * size; k < size; k++) d += Math.abs(raw[b + k] - raw[a + k]);
    out.push(d / size);
  }
  return out;
}

/** Below this change a second the shot holds still; above the second number it is busy (small frames, 0–255). */
export const MOTION = { still: 6, busy: 60 };

/** Each shot's motion: the mean change a second between its own frames (the cut itself is left out), and its class. */
export function shotMotion(shots, diffs, fps = FPS) {
  return shots.map((s) => {
    const from = Math.ceil(s.start * fps) + 2;
    const to = Math.floor(s.end * fps) - 1;
    const part = diffs.slice(from, Math.max(from, to));
    const perSecond = part.length ? (part.reduce((a, b) => a + b, 0) / part.length) * fps : 0;
    return { perSecond: r2(perSecond), kind: perSecond < MOTION.still ? "still" : perSecond > MOTION.busy ? "busy" : "gentle" };
  });
}

/** The main colours (up to `max`) with their share: pixels grouped coarsely, close groups joined. */
export function mainColours(raw, max = 5) {
  const bins = new Map();
  for (let i = 0; i + 2 < raw.length; i += 3 * 5) {
    const key = ((raw[i] >> 5) << 6) | ((raw[i + 1] >> 5) << 3) | (raw[i + 2] >> 5);
    const b = bins.get(key) ?? [0, 0, 0, 0];
    b[0] += raw[i];
    b[1] += raw[i + 1];
    b[2] += raw[i + 2];
    b[3] += 1;
    bins.set(key, b);
  }
  const total = [...bins.values()].reduce((n, b) => n + b[3], 0);
  if (!total) return [];
  const groups = [];
  for (const b of [...bins.values()].sort((x, y) => y[3] - x[3])) {
    const c = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
    const near = groups.find((g) => Math.hypot(g.c[0] - c[0], g.c[1] - c[1], g.c[2] - c[2]) < 55);
    if (near) near.n += b[3];
    else groups.push({ c, n: b[3] });
  }
  return groups
    .sort((a, b) => b.n - a.n)
    .slice(0, max)
    .map((g) => ({ hex: `#${g.c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`, share: r2(g.n / total) }))
    .filter((g) => g.share >= 0.03);
}

/** Mean brightness, 0–1. */
export function brightness(raw) {
  let s = 0;
  let n = 0;
  for (let i = 0; i + 2 < raw.length; i += 3 * 7) {
    s += 0.2126 * raw[i] + 0.7152 * raw[i + 1] + 0.0722 * raw[i + 2];
    n += 1;
  }
  return n ? r2(s / n / 255) : 0;
}

/**
 * One frame's text from tesseract's TSV: how many words, and the middle of the
 * text down the frame (0 top, 1 bottom). The words themselves are counted and
 * dropped here. (Letter height isn't kept: its boxes are far off on boxed text.)
 */
export function readText(tsv, height) {
  const rows = String(tsv).split("\n").slice(1).map((l) => l.split("\t")).filter((c) => c.length >= 12 && Number(c[10]) >= 75 && /[\p{L}\p{N}]{2,}/u.test(c[11]) && Number(c[9]) >= height * 0.012);
  if (!rows.length) return { words: 0, at: null };
  return { words: rows.length, at: r2(median(rows.map((c) => (Number(c[7]) + Number(c[9]) / 2) / height))) };
}

/** The text look of a video from its sampled frames; null when no frame had words. */
export function textLook(frames) {
  const some = frames.filter((f) => f.words > 0);
  if (!some.length) return frames.length ? { share: 0, words: 0, band: null } : null;
  const at = median(some.map((f) => f.at));
  return { share: r2(some.length / frames.length), words: Math.round(median(some.map((f) => f.words))), band: at < 0.37 ? "top" : at > 0.63 ? "bottom" : "middle" };
}

/** The share of cuts within 0.12 s of a beat; null without a steady beat or with fewer than 3 cuts. */
export function cutsOnBeat(cuts, music) {
  if (!music?.beats?.length || cuts.length < 3) return null;
  return r2(cuts.filter((c) => music.beats.some((b) => Math.abs(b - c) <= 0.12)).length / cuts.length);
}

/** Everything measured, put together (pure). `null` parts are the ones that couldn't be measured. */
export function summary({ info, cuts, raw, text, heard, loud, music }) {
  const seconds = r2(info.durationSeconds);
  const shots = shotsOf(cuts, seconds);
  const lengths = shots.map((s) => s.end - s.start);
  const motion = shotMotion(shots, frameDiffs(raw));
  const count = (k) => r2(motion.filter((m) => m.kind === k).length / Math.max(1, motion.length));
  return {
    seconds,
    width: info.width,
    height: info.height,
    shots: { count: shots.length, median: r2(median(lengths)), shortest: r2(Math.min(...lengths)), longest: r2(Math.max(...lengths)), first: r2(lengths[0]) },
    motion: { perSecond: r2(median(motion.map((m) => m.perSecond))), still: count("still"), gentle: count("gentle"), busy: count("busy") },
    colours: mainColours(raw),
    brightness: brightness(raw),
    text,
    sound: info.hasAudio ? { lufs: loud?.lufs ?? null, wordsPerSecond: heard ? r2(heard.length / Math.max(1, seconds)) : null, bpm: music?.bpm ?? null, cutsOnBeat: cutsOnBeat(cuts, music) } : null,
  };
}

/** Whether tesseract is here; on a CI runner it is installed when missing (for the measuring job, and to read a render back). Never throws. */
export async function ensureReader({ runImpl = run, env = process.env } = {}) {
  const has = () => runImpl("tesseract", ["--version"], { quiet: true }).then(() => true, () => false);
  if (await has()) return true;
  if (env.CI !== "true") return false;
  const install = () => runImpl("timeout", ["120", "sudo", "apt-get", "install", "-y", "-qq", "--no-install-recommends", "tesseract-ocr"], { quiet: true });
  await install().catch(() => runImpl("timeout", ["120", "sudo", "apt-get", "update", "-qq"], { quiet: true }).then(install)).catch((e) => console.warn(`No text reading: ${String(e?.message ?? e).slice(0, 200)}`));
  return has();
}

/** Reads the words on screen at up to 10 moments (the middle of the longest shots); null when tesseract isn't there. */
async function onScreenText(file, shots, work, height, runImpl) {
  const at = [...shots].sort((a, b) => b.end - b.start - (a.end - a.start)).slice(0, 10).map((s) => (s.start + s.end) / 2);
  const out = [];
  if (!(await ensureReader({ runImpl }))) return null;
  try {
    for (const [i, t] of at.entries()) {
      const img = join(work, `text-${i}.png`);
      await runImpl("ffmpeg", ["-y", "-v", "error", "-ss", t.toFixed(2), "-i", file, "-frames:v", "1", "-vf", "scale=-2:1280,format=gray", img], { quiet: true });
      out.push(readText(await runImpl("tesseract", [img, "stdout", "--psm", "11", "tsv"], { quiet: true, full: true }), 1280));
    }
  } catch {
    return null;
  }
  return textLook(out);
}

/** Measures one file. A part that fails is null; only an unreadable video throws. */
export async function measureVideo(file, work, deps = {}) {
  const runImpl = deps.run ?? run;
  // One small working copy: the same frames for every measure, and at most MAX_MEASURE_SECONDS of them.
  const clip = join(work, "measure.mp4");
  await runImpl("ffmpeg", ["-y", "-v", "error", "-i", file, "-t", String(MAX_MEASURE_SECONDS), "-vf", "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))',fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", clip], { quiet: true });
  const info = await probe(clip);
  const scenes = join(work, "measure-scenes.txt");
  await runImpl("ffmpeg", ["-v", "error", "-i", clip, "-vf", `scale=320:-2,select='gt(scene,0.3)',metadata=print:file=${scenes}`, "-an", "-f", "null", "-"], { quiet: true });
  const cuts = parseSceneTimes(await readFile(scenes, "utf8").catch(() => ""), 0.25);
  const rawFile = join(work, "measure.rgb");
  await runImpl("ffmpeg", ["-y", "-v", "error", "-i", clip, "-an", "-vf", `fps=${FPS},scale=${W}:${H}:flags=area`, "-pix_fmt", "rgb24", "-f", "rawvideo", rawFile], { quiet: true });
  const raw = await readFile(rawFile);
  const text = await (deps.text ?? onScreenText)(clip, shotsOf(cuts, info.durationSeconds), work, info.height, runImpl);
  let heard = null;
  let loud = null;
  let music = null;
  if (info.hasAudio) {
    loud = await loudness(clip).catch(() => null);
    heard = await (deps.words ?? ((f) => whisperHeard(f, "auto").then((h) => h.words)))(clip).catch(() => null);
    const wav = join(work, "measure.wav");
    await runImpl("ffmpeg", ["-y", "-v", "error", "-i", clip, "-vn", "-ac", "2", "-ar", "44100", wav], { quiet: true });
    music = await (deps.beats ?? measureBeats)(wav, info.durationSeconds);
  }
  return summary({ info, cuts, raw, text, heard, loud, music });
}

/** The "measure-reference" job: each video in the spec, measured; nothing is uploaded. */
export async function measureReferences(spec, mediaUrls, fetchImpl, work, deps = {}) {
  const out = [];
  for (const m of spec.media.filter((x) => x.kind === "video").slice(0, 3)) {
    if (!mediaUrls[m.id]) throw new Error(`Video "${m.id}" has no download link.`);
    const res = await fetchImpl(mediaUrls[m.id]);
    if (!res.ok) throw new Error(`Couldn't download video "${m.id}" (HTTP ${res.status}).`);
    const file = join(work, `${m.id}-ref`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
    out.push({ id: m.id, ...(await measureVideo(file, work, deps)) });
  }
  if (!out.length) throw new Error("There is no video to measure.");
  return out;
}
