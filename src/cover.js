// Video styles E22: the cover frame.
//
// The poster used to be whatever was on screen at 1.5 s, often a line halfway
// through its entrance. Now the finished video is measured at the moments its
// lines have settled, and the best three frames from different beats are kept:
// the first is the poster, the other two are alternatives for the owner.
//
// Measured, never guessed: sharpness (ffmpeg blurdetect), tonal range
// (signalstats), and stillness (the change between two close frames, so a
// frame inside a cut or an entrance never wins). The plan adds what a frame
// can't say: whether the beat shows a picture and a line, and whether it's the
// hook. A failure here means the old 1.5 s frame, never a failed render.

import { run } from "./render.js";

export const COVERS = 3;
export const COVER_GAP = 0.8; // covers are at least this far apart
const EDGE = 0.35; // keep clear of the cut on both sides
const FLAT = 10; // luma range (0–255) under which a frame is one flat colour
const DARK = 24; // average luma under which a feed thumbnail reads as black
// Two frames 0.12 s apart (fps 25/3) are compared for movement.
const MOVING = 6; // average luma change over 0.12 s that means a cut or an entrance is under way

const round = (n, k = 100) => Math.round(n * k) / k;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

/** Moments worth measuring: each beat once its line has settled, clear of the cuts. Evenly spaced without beats. */
export function coverTimes(durationSeconds, beats = [], max = 16) {
  const d = Number(durationSeconds) || 0;
  if (d <= 0) return [];
  const usable = (beats ?? []).map((b, beat) => ({ beat, b })).filter(({ b }) => Number.isFinite(b?.start) && Number(b?.seconds) > 0 && b.start < d - 0.2);
  if (!usable.length) return [0.2, 0.4, 0.6, 0.8].map((k) => ({ t: round(d * k), beat: null }));
  const out = [];
  for (const { beat, b } of usable) {
    const end = Math.min(d, b.start + b.seconds);
    const lo = b.start + EDGE;
    const hi = end - EDGE;
    if (hi <= lo) {
      out.push({ t: round((b.start + end) / 2), beat });
      continue;
    }
    for (const k of [0.55, 0.8]) out.push({ t: round(Math.min(hi, Math.max(lo, b.start + (end - b.start) * k))), beat });
  }
  const seen = new Set();
  const unique = out.filter((c) => !seen.has(c.t) && seen.add(c.t));
  if (unique.length <= max) return unique;
  // Long videos: keep the spread, always with the first beat.
  return Array.from({ length: max }, (_, k) => unique[Math.floor((k * unique.length) / max)]);
}

/** ffmpeg's metadata prints for two close frames → what the picker reads (null when a frame is missing). */
export function parseFrame(text) {
  const all = (key) => [...String(text).matchAll(new RegExp(`lavfi\\.${key}=(-?[\\d.]+|nan)`, "g"))].map((m) => Number(m[1]));
  const min = all("signalstats\\.YMIN")[0];
  const max = all("signalstats\\.YMAX")[0];
  const avg = all("signalstats\\.YAVG");
  const blur = all("blur")[0];
  // signalstats' YDIF is the average change from the frame before; the second frame carries it.
  const dif = all("signalstats\\.YDIF")[1];
  if (![min, max, avg[0]].every(Number.isFinite)) return null;
  return { range: max - min, avg: avg[0], blur: Number.isFinite(blur) ? blur : null, moving: Number.isFinite(dif) ? dif : null };
}

const words = (s) => String(s ?? "").replace(/[*_]/g, "").trim().split(/\s+/).filter(Boolean).length;
const PICTURE = new Set(["photo", "slide", "stock", "before", "after", "footage", "clip"]);

/** 0–1, or null for a frame that can't be a cover (flat, black, or in the middle of a cut). */
export function coverScore(frame, beat, { first = false, sharpest = null, softest = null } = {}) {
  if (!frame || frame.range < FLAT || frame.avg < DARK) return null;
  if (frame.moving !== null && frame.moving > MOVING) return null;
  // blurdetect: lower is sharper. Compared within this video only, since it depends on the picture.
  const span = (softest ?? 0) - (sharpest ?? 0);
  const sharp = frame.blur === null || span <= 0 ? 0.5 : clamp01((softest - frame.blur) / span);
  const tone = clamp01(frame.range / 200);
  const still = frame.moving === null ? 0.5 : clamp01(1 - frame.moving / MOVING);
  const n = words(beat?.onScreen);
  // A short line reads at thumbnail size; a long one doesn't.
  const line = n === 0 ? 0 : n <= 6 ? 1 : n <= 10 ? 0.6 : 0.3;
  const picture = PICTURE.has(beat?.visual) || beat?.media ? 1 : 0;
  const s = 0.25 * sharp + 0.15 * tone + 0.15 * still + 0.2 * line + 0.15 * picture + (first ? 0.1 : 0);
  return round(Math.max(0, beat?.visual === "end" ? s - 0.25 : s), 1000);
}

/** The best frames, one per beat, apart from each other: [{t, beat, score}], best first. */
export function pickCovers(candidates, beats = [], count = COVERS) {
  const blurs = candidates.map((c) => c.frame?.blur).filter((b) => Number.isFinite(b));
  const range = blurs.length ? { sharpest: Math.min(...blurs), softest: Math.max(...blurs) } : {};
  const scored = candidates
    .map((c) => ({ t: c.t, beat: c.beat, score: coverScore(c.frame, c.beat === null ? null : beats[c.beat], { first: c.beat === 0, ...range }) }))
    .filter((c) => c.score !== null)
    .sort((a, b) => b.score - a.score || a.t - b.t);
  const out = [];
  for (const c of scored) {
    if (out.length >= count) break;
    if (out.some((o) => (c.beat !== null && o.beat === c.beat) || Math.abs(o.t - c.t) < COVER_GAP)) continue;
    out.push(c);
  }
  return out;
}

async function measure(videoFile, t, runImpl) {
  const out = await runImpl("ffmpeg", ["-hide_banner", "-nostats", "-ss", t.toFixed(2), "-i", videoFile, "-map", "0:v:0", "-vf", `scale=540:-2,fps=25/3,signalstats,blurdetect,metadata=print`, "-frames:v", "2", "-f", "null", "-"], { quiet: true });
  return parseFrame(out);
}

/**
 * Writes the poster (best frame) and up to two alternatives. Returns
 * [{t, beat, score, file}], best first; [] when nothing could be measured or
 * no frame qualifies, and then the poster already there stays.
 */
export async function makeCovers(videoFile, posterFile, durationSeconds, beats = [], runImpl = run) {
  const candidates = [];
  for (const c of coverTimes(durationSeconds, beats)) {
    candidates.push({ ...c, frame: await measure(videoFile, c.t, runImpl).catch(() => null) });
  }
  const picks = pickCovers(candidates, beats ?? []);
  const out = [];
  for (const [k, p] of picks.entries()) {
    const file = k === 0 ? posterFile : posterFile.replace(/\.jpg$/, `-${k + 1}.jpg`);
    await runImpl("ffmpeg", ["-y", "-v", "error", "-ss", p.t.toFixed(2), "-i", videoFile, "-frames:v", "1", "-q:v", "2", file], { quiet: true });
    out.push({ ...p, file });
  }
  return out;
}
