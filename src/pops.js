// Video styles §6.9: a thing that shows for a frame or three and is gone again.
//
// A word, a photo or a whole wrong picture that pops in between two others reads as a glitch, and no still taken every
// half second catches it. Told from a cut or a fast move like this: a pixel counts only while it is clearly brighter or
// darker than it is both just before and just after, so a cut (new and stays), a dissolve (in between the two) and a
// steady picture count for nothing. A word flying past does light up pixels like that, but frame after frame, so a pop
// also has to stand out from the frames around it. A picture that flickers on purpose (old film, a neon sign) does it
// all the time and is left alone.
// Reading only: a soft note, never a failure. Grey levels only, so a pop between two colours of one brightness is missed.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "./render.js";

const SHORT = 180; // the grey copy's short side
const FPS = 30;
/** How long a pop lasts at most, in frames. Longer is short, but seen. */
export const POP_FRAMES = 3;
const LEVELS = 36; // of 255: how far a pixel leaves both its before and its after
/** Of the picture. A short word in a headline is about that much; the edges of a word that swells for a moment are less. */
export const POP_SHARE = 0.0045;
const STANDS_OUT = 3; // times the frames around it
const AROUND = 6; // frames looked at on each side
/** More pops than this in ten seconds is a look that flickers, not a mistake. */
const BY_DESIGN = 4;

const round = (n) => Math.round(n * 100) / 100;

/** The share of pixels that, for the `len` frames from f, lie clearly outside what frames f−1 and f+len show. */
function outside(raw, size, f, len) {
  const [a, z] = [(f - 1) * size, (f + len) * size];
  let n = 0;
  for (let i = 0; i < size; i++) {
    const before = raw[a + i];
    const after = raw[z + i];
    const hi = Math.max(before, after) + LEVELS;
    const lo = Math.min(before, after) - LEVELS;
    let up = true;
    let down = true;
    for (let k = 0; k < len && (up || down); k++) {
      const v = raw[(f + k) * size + i];
      up &&= v > hi;
      down &&= v < lo;
    }
    if (up || down) n += 1;
  }
  return n / size;
}

/** Grey frames of `size` pixels → [{t, frames, share}], each a moment something was there and gone. */
export function findPops(raw, size, fps = FPS) {
  const frames = Math.floor(raw.length / size);
  const shares = Array.from({ length: POP_FRAMES }, (_, k) => Array.from({ length: frames }, (_, f) => (f > 0 && f + k + 1 < frames ? outside(raw, size, f, k + 1) : 0)));
  const found = [];
  shares.forEach((share, k) => {
    const len = k + 1;
    for (let f = 1; f + len < frames; f++) {
      if (share[f] < POP_SHARE) continue;
      // A pop starts and stops everywhere at once. A panel or a word that crosses the picture lights up other pixels on
      // the frames beside this one, for longer or shorter as it speeds up or slows down, so every length counts.
      const near = shares.flatMap((s, m) => s.slice(Math.max(0, f - AROUND), f + 1 + AROUND).filter((_, d) => m !== k || Math.max(0, f - AROUND) + d !== f));
      if (share[f] < STANDS_OUT * Math.max(0, ...near)) continue;
      found.push({ f, frames: len, share: share[f] });
    }
  });
  return found.sort((x, y) => x.f - y.f).map((p) => ({ t: round(p.f / fps), frames: p.frames, share: Math.round(p.share * 1000) / 1000 }));
}

/** Seconds either side of a cut in which a named transition (a whip, a blackout, a fold) moves on purpose. */
const CUT_ROOM = 0.6;

/** Near any other cut the brand's panels cross and a new line comes in, so only a pop this large is told there: a wrong picture. */
const NEAR_CUT = 0.4;
const WHOLE_PICTURE = 0.25;

/** The word the voice stresses swells for a moment on purpose, a block behind it more than thin letters: its edges come and go within a third of a second. */
const SWELL = [0.05, 0.35];
const SWELL_EDGES = 0.03; // seen: 0.005 to 0.018
const swells = (p, b) => Number.isFinite(b?.stress?.at) && p.t >= b.stress.at - SWELL[0] && p.t <= b.stress.at + SWELL[1] && p.share < SWELL_EDGES;

/**
 * The gate, or null when the picture couldn't be read. A named transition is made of pictures that last a frame or two,
 * so what happens in it doesn't count.
 */
export function popGate(all, seconds, beats = []) {
  if (!all) return null;
  const cuts = (beats ?? []).filter((b) => Number.isFinite(b?.start) && b.start > 0);
  const named = (b) => b.transition && b.transition !== "dissolve";
  const pops = all.filter((p) => !(beats ?? []).some((b) => swells(p, b)) && !cuts.some((b) => (named(b) ? Math.abs(p.t - b.start) <= CUT_ROOM : Math.abs(p.t - b.start) <= NEAR_CUT && p.share < WHOLE_PICTURE)));
  const flickers = pops.length > Math.max(BY_DESIGN, (BY_DESIGN * seconds) / 10);
  const pass = !pops.length || flickers;
  return { id: "no-pops", pass, ...(pass ? {} : { note: `Something shows for a blink and is gone at ${pops.map((p) => `${p.t}s`).join(", ")}.`, at: pops.map((p) => p.t) }), soft: true };
}

/** Reads one finished video; null when it can't be read (never fails a render by itself). */
export async function readPops(videoFile, info) {
  const dir = await mkdtemp(join(tmpdir(), "pulse-pops-"));
  try {
    const short = Math.min(info.width, info.height);
    const [w, h] = [Math.round((info.width / short) * SHORT), Math.round((info.height / short) * SHORT)];
    const file = join(dir, "f.gray");
    await run("ffmpeg", ["-hide_banner", "-nostats", "-y", "-i", videoFile, "-map", "0:v:0", "-vf", `fps=${FPS},scale=${w}:${h}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", file], { quiet: true });
    return findPops(await readFile(file), w * h);
  } catch (e) {
    console.warn(`No pop check: ${String(e?.message ?? e).slice(0, 200)}`);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
