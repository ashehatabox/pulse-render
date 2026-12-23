// Video styles S26: how much a finished video asks of the eye and ear.
//
// Numbers only, measured on the finished MP4: cuts, light flashes, how much of the time the picture moves,
// colour changes, brightness, saturation, loudness jumps, bursts of sound on a cut, and how much quiet there is.
// The patterns come from an audit of child-facing videos (arXiv 2611.21637, ideas only). Pulse holds a calm video
// (for young children or for winding down) to limits; for every other video they are a record, never a verdict.
// Left out from the paper's twelve: how unlike the shots either side of a cut are, and build-then-drop in the
// sound (a narrator's own pauses read as one).
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { run } from "./render.js";

export const FPS = 15;
const W = 64; // the colour copy
const FLOW_W = 160; // the grey copy the motion is read from
const SCRIPT = fileURLToPath(new URL("./py/flow.py", import.meta.url));

/** The scene-change score (ffmpeg scdet) that counts as a cut. */
export const CUT_SCORE = 11;
/** A jump in mean lightness (L*, 0–100) between two samples inside a shot that reads as a flash. */
export const FLASH_STEP = 20;
/** Mean movement, as a share of the frame's width a second, above which the picture counts as moving. */
export const MOVING = 0.1;
const PALETTE_STEP = 10; // a*b* tile size
const PALETTE_SHARE = 0.01; // a tile counts once it holds this share of a second's pixels
const PALETTE_CHANGE = 0.45; // Jaccard distance between two seconds' tiles
const LOUD_JUMP = 6; // LU above the video's own loudness
const QUIET_BELOW = 10; // dB under the mean level

const r2 = (n) => Math.round(n * 100) / 100;
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

const LINEAR = Float64Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const f3 = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 / 116) * t + 16 / 116);

/** sRGB (0–255) → CIELAB (D65). */
export function toLab(r, g, b) {
  const [R, G, B] = [LINEAR[r], LINEAR[g], LINEAR[b]];
  const x = f3((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f3(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f3((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** Each rgb24 frame's mean lightness and saturation, and each second's colour tiles. */
export function colourStats(raw, size, fps = FPS) {
  const frames = Math.floor(raw.length / size);
  const light = [];
  const sat = [];
  const seconds = [];
  let tiles = new Map();
  for (let f = 0; f < frames; f++) {
    let L = 0;
    let S = 0;
    for (let i = f * size; i < (f + 1) * size; i += 3) {
      const [r, g, b] = [raw[i], raw[i + 1], raw[i + 2]];
      const lab = toLab(r, g, b);
      L += lab[0];
      const hi = Math.max(r, g, b);
      S += hi ? (hi - Math.min(r, g, b)) / hi : 0;
      const key = `${Math.floor(lab[1] / PALETTE_STEP)},${Math.floor(lab[2] / PALETTE_STEP)}`;
      tiles.set(key, (tiles.get(key) ?? 0) + 1);
    }
    const px = size / 3;
    light.push(L / px);
    sat.push(S / px);
    if ((f + 1) % fps === 0) {
      seconds.push(new Set([...tiles].filter(([, n]) => n >= PALETTE_SHARE * px * fps).map(([k]) => k)));
      tiles = new Map();
    }
  }
  return { light, sat, seconds };
}

/** Times (s) where the lightness jumps inside a shot; a cut within 0.1 s is a cut, not a flash. */
export function flashes(light, cuts, fps = FPS) {
  const out = [];
  for (let i = 1; i < light.length; i++) {
    const t = i / fps;
    if (Math.abs(light[i] - light[i - 1]) >= FLASH_STEP && !cuts.some((c) => Math.abs(c - t) <= 0.1)) out.push(r2(t));
  }
  return out;
}

/**
 * A white flash trips the scene detector twice (in and out), so it looks like two cuts. Two cuts within 0.4 s with the
 * same lightness before and after, and a jump between, are one flash.
 */
export function cutsAndFlashes(found, light, fps = FPS) {
  const at = (t) => light[Math.max(0, Math.min(light.length - 1, Math.round(t * fps)))] ?? 0;
  const cuts = [];
  const flash = [];
  for (let i = 0; i < found.length; i++) {
    const [a, b] = [found[i], found[i + 1]];
    const before = at(a - 2 / fps);
    if (b !== undefined && b - a <= 0.4 && Math.abs(at(b + 2 / fps) - before) < 8 && Math.abs(at((a + b) / 2) - before) >= FLASH_STEP) {
      flash.push(a);
      i++;
    } else cuts.push(a);
  }
  return { cuts, flash };
}

/** How often one second's colours aren't the last second's. */
export function paletteChanges(seconds) {
  let n = 0;
  for (let i = 1; i < seconds.length; i++) {
    const [a, b] = [seconds[i - 1], seconds[i]];
    const both = [...a].filter((k) => b.has(k)).length;
    const all = a.size + b.size - both;
    if (all && 1 - both / all > PALETTE_CHANGE) n++;
  }
  return n;
}

/** Moments the sound rises well above the video's own level, at most one a second. `track` is [{t, m}] (momentary LUFS). */
export function loudJumps(track, lufs) {
  const out = [];
  let above = false;
  for (const { t, m } of track) {
    const now = m >= lufs + LOUD_JUMP;
    if (now && !above && (!out.length || t - out.at(-1) >= 1)) out.push(r2(t));
    above = now;
  }
  return out;
}

/** The share of 100 ms blocks that are quiet: more than 10 dB under the mean level, or silent. `pcm` is mono s16. */
export function quietShare(pcm, rate) {
  const step = Math.round(rate / 10);
  const power = [];
  for (let i = 0; i + step <= pcm.length; i += step) {
    let e = 0;
    for (let k = i; k < i + step; k++) e += (pcm[k] / 32768) ** 2;
    power.push(e / step);
  }
  const heard = power.filter((p) => p > 1e-7);
  if (!power.length || !heard.length) return power.length ? 1 : null;
  const gate = mean(heard) / 10 ** (QUIET_BELOW / 10);
  return r2(power.filter((p) => p <= Math.max(gate, 1e-7)).length / power.length);
}

/**
 * Every change of picture: the hard cuts the detector found, plus the beats that came in through a dissolve or a wipe
 * (it sees neither). `beats` are the beats as rendered; one within 0.7 s of a found cut is that cut.
 */
export function pictureChanges(cuts, beats = []) {
  const starts = (beats ?? []).map((b) => Number(b?.start)).filter((t) => t > 0.1);
  return [...cuts, ...starts.filter((t) => !cuts.some((c) => Math.abs(c - t) <= 0.7))].sort((a, b) => a - b);
}

/** Everything measured → the profile (pure). A part that couldn't be measured is null. */
export function profile({ seconds, cuts: found, colour, flow, lufs = null, track = [], quiet = null, beats = [] }) {
  const perMinute = (n) => r2((n / Math.max(1, seconds)) * 60);
  const { cuts, flash } = cutsAndFlashes(found, colour.light);
  const changes = pictureChanges(cuts, beats);
  const at = [...flash, ...flashes(colour.light, found)].sort((a, b) => a - b);
  const jumps = lufs === null ? null : loudJumps(track, lufs);
  return {
    cutsPerMinute: perMinute(changes.length),
    flashesPerMinute: perMinute(at.length),
    ...(at.length ? { flashAt: at.slice(0, 8) } : {}),
    motionShare: flow?.length ? r2(flow.filter((v) => v * FPS >= MOVING).length / flow.length) : null,
    paletteChangesPerMinute: perMinute(paletteChanges(colour.seconds)),
    lightness: r2(mean(colour.light)),
    saturation: r2(mean(colour.sat)),
    loudJumpsPerMinute: jumps && perMinute(jumps.length),
    revealsPerMinute: jumps && perMinute(jumps.filter((t) => changes.some((c) => Math.abs(c - t) <= 0.2)).length),
    quietShare: quiet,
  };
}

/** scdet's metadata lines → cut times. */
export const parseCuts = (text) => [...String(text).matchAll(/lavfi\.scd\.time=([\d.]+)/g)].map((m) => r2(Number(m[1])));

/** ebur128's metadata lines → [{t, m}]. */
export function parseMomentary(text) {
  const out = [];
  let t = null;
  for (const line of String(text).split("\n")) {
    const at = line.match(/pts_time:\s*([\d.]+)/);
    if (at) t = Number(at[1]);
    const m = line.match(/lavfi\.r128\.M=(-?[\d.]+|-?inf|nan)/);
    if (m && t !== null && Number.isFinite(Number(m[1]))) out.push({ t: r2(t), m: Number(m[1]) });
  }
  return out;
}

function python(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3", args, { stdio: ["ignore", "pipe", "ignore"] });
    const chunks = [];
    const timer = setTimeout(() => child.kill("SIGKILL"), 120_000);
    child.stdout.on("data", (c) => chunks.push(c));
    child.on("error", (e) => (clearTimeout(timer), reject(e)));
    child.on("close", (code) => (clearTimeout(timer), code === 0 ? resolve(Buffer.concat(chunks).toString()) : reject(new Error(`flow exit ${code}`))));
  });
}

/** Measures one finished video; null when it can't be read (never fails a render). */
export async function stimulation(videoFile, info, lufs = null, beats = []) {
  const dir = await mkdtemp(join(tmpdir(), "pulse-stim-"));
  const ff = (...args) => run("ffmpeg", ["-hide_banner", "-nostats", "-y", ...args], { quiet: true, full: true });
  const even = (n) => Math.max(2, Math.round(n / 2) * 2);
  try {
    const ratio = info.height / info.width;
    const [h, fh] = [even(W * ratio), even(FLOW_W * ratio)];
    const rgb = join(dir, "c.rgb");
    const grey = join(dir, "g.raw");
    const cuts = parseCuts(await ff("-i", videoFile, "-map", "0:v:0", "-vf", `scale=270:-2,scdet=threshold=${CUT_SCORE},metadata=print:key=lavfi.scd.time:file=-`, "-f", "null", "-"));
    await ff("-i", videoFile, "-map", "0:v:0", "-vf", `fps=${FPS},scale=${W}:${h}:flags=area`, "-pix_fmt", "rgb24", "-f", "rawvideo", rgb);
    await ff("-i", videoFile, "-map", "0:v:0", "-vf", `fps=${FPS},scale=${FLOW_W}:${fh}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", grey);
    const flow = await python([SCRIPT, grey, String(FLOW_W), String(fh)]).then(JSON.parse).catch(() => null);
    let track = [];
    let quiet = null;
    if (info.hasAudio) {
      const pcmFile = join(dir, "a.s16");
      track = parseMomentary(await ff("-i", videoFile, "-map", "0:a:0", "-af", "ebur128=metadata=1,ametadata=print:key=lavfi.r128.M:file=-", "-f", "null", "-"));
      await ff("-i", videoFile, "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "s16le", pcmFile);
      const buf = await readFile(pcmFile);
      quiet = quietShare(new Int16Array(buf.buffer, buf.byteOffset, buf.length >> 1), 16000);
    }
    return profile({ seconds: info.durationSeconds, cuts, colour: colourStats(await readFile(rgb), W * h * 3), flow, lufs: info.hasAudio ? lufs : null, track, quiet, beats });
  } catch (e) {
    console.warn(`No stimulation profile: ${String(e?.message ?? e).slice(0, 200)}`);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
