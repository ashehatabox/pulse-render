// Video styles S39: flashes in part of the picture, and red flashes.
//
// The `no-strobe` gate reads each frame's average brightness, so a panel, a window or a screen that flashes while the
// rest stands still slips past it, and so does a red one, which is worse for the eye than it is bright. This reads the
// picture in small cells. The screen is WCAG 2.3.1's: more than three flashes within a second, over a quarter of the
// picture or more. A flash is a pair of opposite changes of relative luminance of 10% or more whose darker side is
// under 80%, or a pair of opposite changes to and from a saturated red.
// It is a screen, not a certified test (fine stripes and small flashing spots are not seen): a film for broadcast needs
// a proper one. The idea of gating every render comes from unparalleled-motion-design (MIT); the code is ours.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "./render.js";

const CELLS = 24; // cells across the short side
export const FLASH_SHARE = 0.25; // of the picture
/** This many opposite changes within a second is more than three flashes. */
export const FLASH_CHANGES = 7;
const LIGHT_STEP = 0.1;
const DARK_UNDER = 0.8;
const RED_SHARE = 0.8; // R / (R + G + B), linear, from which a red counts as saturated
const RED_STEP = 20; // on WCAG's (R − G − B) × 320 scale
const SPREAD = 0.07; // seconds a change may take to reach all its cells

const LINEAR = Float64Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const round = (n) => Math.round(n * 100) / 100;

/** Follows one value per cell and says which way each cell turned in this frame (1, −1 or 0). */
function turns(cells, step, counts) {
  const peak = new Float64Array(cells);
  const extra = new Uint8Array(cells);
  const dir = new Int8Array(cells);
  let first = true;
  return (value, mark, out) => {
    for (let c = 0; c < cells; c++) {
      out[c] = 0;
      if (first) {
        peak[c] = value[c];
        extra[c] = mark?.[c] ?? 0;
        continue;
      }
      const d = value[c] - peak[c];
      if (dir[c] !== 0 && Math.sign(d) === dir[c]) {
        // Still going the same way: the turning point moves along.
        peak[c] = value[c];
        extra[c] = mark?.[c] ?? 0;
      } else if (Math.abs(d) >= step && counts(value[c], peak[c], mark?.[c] ?? 0, extra[c])) {
        dir[c] = Math.sign(d);
        peak[c] = value[c];
        extra[c] = mark?.[c] ?? 0;
        out[c] = dir[c];
      }
    }
    first = false;
  };
}

/**
 * When a quarter of the picture or more turned the same way, [{t, dir}]. A cut or a pan turns some cells up and others
 * down at once, so the way that wins has to win clearly.
 */
function gather(cells, fps) {
  const window = Math.max(1, Math.round(SPREAD * fps));
  const recent = [];
  const out = [];
  return {
    add(f, turned) {
      recent.push(Int8Array.from(turned));
      if (recent.length > window) recent.shift();
      let up = 0;
      let down = 0;
      for (let c = 0; c < cells; c++) {
        let u = false;
        let d = false;
        for (const r of recent) {
          if (r[c] > 0) u = true;
          if (r[c] < 0) d = true;
        }
        up += u;
        down += d;
      }
      const dir = up >= down * 2 && up >= cells * FLASH_SHARE ? 1 : down >= up * 2 && down >= cells * FLASH_SHARE ? -1 : 0;
      if (dir && out.at(-1)?.dir !== dir) out.push({ t: f / fps, dir });
    },
    out,
  };
}

/** The start of every second that holds more than three flashes. */
export function tooMany(changes) {
  const out = [];
  for (let i = FLASH_CHANGES - 1; i < changes.length; i++) {
    const start = changes[i - FLASH_CHANGES + 1].t;
    // Seven changes over a full second are exactly three flashes, which is allowed.
    if (changes[i].t - start < 0.99 && (!out.length || start - out.at(-1) > 1)) out.push(round(start));
  }
  return out;
}

/** rgb24 frames of `cells` pixels → {light: [s], red: [s]}: where the light, or a saturated red, flashes too often. */
export function flashTimes(raw, cells, fps) {
  const size = cells * 3;
  const frames = Math.floor(raw.length / size);
  const y = new Float64Array(cells);
  const r = new Float64Array(cells);
  const isRed = new Uint8Array(cells);
  const turned = new Int8Array(cells);
  const light = { turn: turns(cells, LIGHT_STEP, (a, b) => Math.min(a, b) < DARK_UNDER), all: gather(cells, fps) };
  const red = { turn: turns(cells, RED_STEP, (_a, _b, now, before) => now || before), all: gather(cells, fps) };
  for (let f = 0; f < frames; f++) {
    for (let c = 0; c < cells; c++) {
      const i = f * size + c * 3;
      const [R, G, B] = [LINEAR[raw[i]], LINEAR[raw[i + 1]], LINEAR[raw[i + 2]]];
      y[c] = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      r[c] = Math.max(0, (R - G - B) * 320);
      isRed[c] = R > 0 && R / (R + G + B) >= RED_SHARE ? 1 : 0;
    }
    light.turn(y, null, turned);
    light.all.add(f, turned);
    red.turn(r, isRed, turned);
    red.all.add(f, turned);
  }
  return { light: tooMany(light.all.out), red: tooMany(red.all.out) };
}

/** Reads one finished video; null when it can't be read (never fails a render by itself). */
export async function findFlashes(videoFile, info) {
  const dir = await mkdtemp(join(tmpdir(), "pulse-flash-"));
  try {
    const short = Math.min(info.width, info.height);
    const [w, h] = [Math.round((info.width / short) * CELLS), Math.round((info.height / short) * CELLS)];
    const fps = 30;
    const file = join(dir, "f.rgb");
    await run("ffmpeg", ["-hide_banner", "-nostats", "-y", "-i", videoFile, "-map", "0:v:0", "-vf", `fps=${fps},scale=${w}:${h}:flags=area`, "-pix_fmt", "rgb24", "-f", "rawvideo", file], { quiet: true });
    return flashTimes(await readFile(file), w * h, fps);
  } catch (e) {
    console.warn(`No flash check: ${String(e?.message ?? e).slice(0, 200)}`);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
