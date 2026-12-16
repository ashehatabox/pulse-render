// Sound effects (earshot): small sounds on the picture's own moments.
//
//   earshot (github.com/Leonxlnx/earshot, MIT) makes each sound in code on the
//   runner's CPU: no model, no network, no key. Sounds it renders are free to
//   use commercially without credit.
//
//   The spec turns it on with `data.sfx`:
//     "auto"                          a sting on the end card, and a cut sound only where the picture
//                                     visibly cuts hard (a whip, zoom, glitch… transition), at most two,
//                                     and none under a voice
//     { kit: "soft" | "crisp" | "bold" }   the same, in another kit
//     { cues: [{ beat: 2, sound: "pop/soft" }, { at: 4.2, sound: "sparkle/burst" }] }
//   Off when missing or false, so older specs render exactly as before.
//
//   A sound is placed so its loudest moment lands on the cut (earshot reports
//   where each sound peaks). If earshot isn't installed or a sound fails, the
//   video renders without sound effects; it never fails the render.

import { spawn } from "node:child_process";
import { join } from "node:path";

export const EARSHOT = process.env.EARSHOT_BIN || "earshot";

/** Kits: one sound for the cuts, one for the end card. Ids come from `earshot sounds`. */
export const KITS = {
  soft: { cut: "whoosh/soft", end: "sting/soft" },
  crisp: { cut: "whoosh/fast", end: "sting/reveal" },
  bold: { cut: "swoosh/in", end: "logo/bag" },
};

const MAX_CUES = 12;
const MIN_GAP = 3; // seconds between two automatic sounds
const MAX_CUT_SOUNDS = 2; // the same whoosh on every change sounds like a template

/**
 * Transitions that make a hard, visible move on the beat (the picture whips, zooms, shakes or breaks), where a sound
 * lands on something the eye sees. Dissolves, fades, light leaks, smoke and the like change slowly: a whoosh there
 * plays over nothing and sounds out of sync, as do cuts to and from text cards (the words fade through an empty gap).
 */
export const HIT_TRANSITIONS = new Set(["whip", "zoom", "bounce", "swing", "spin", "glitch", "shake", "stutter", "flicker", "blink", "switch", "pixel", "shatter", "burn", "peel", "tiles", "blinds", "clock", "blackout", "crumple", "shred", "fold", "twirl", "swirl", "pinch", "ink"]);
const SOUND_ID = /^[a-z0-9_]+\/[a-z0-9_]+$/;
const fix = (n) => Number(n.toFixed(3));

/** Reads `data.sfx` into { kit, cues } or null (off). */
export function sfxOptions(sfx) {
  if (!sfx) return null;
  if (sfx === "auto" || sfx === true) return { kit: "soft", cues: null };
  if (typeof sfx === "object") {
    const kit = KITS[sfx.kit] ? sfx.kit : "soft";
    const cues = Array.isArray(sfx.cues) ? sfx.cues : null;
    return { kit, cues };
  }
  return null;
}

/**
 * The moments that get a sound, from the (already retimed) beats.
 * Returns [{ at, sound, role }] sorted by time, at most 12.
 */
export function planSfx(beats = [], sfx, duration = Infinity, o = {}) {
  const opts = sfxOptions(sfx);
  if (!opts) return [];
  const starts = beats.map((b) => Number(b.start) || 0);
  let cues;
  if (opts.cues) {
    cues = opts.cues
      .map((c) => {
        const at = Number.isFinite(Number(c.at)) ? Number(c.at) : Number.isInteger(c.beat) && starts[c.beat] !== undefined ? starts[c.beat] : NaN;
        return { at, sound: String(c.sound ?? ""), role: "cue" };
      })
      .filter((c) => Number.isFinite(c.at) && SOUND_ID.test(c.sound));
  } else {
    const kit = KITS[opts.kit];
    cues = [];
    let last = -Infinity;
    let cutSounds = 0;
    const endAt = beats.findIndex((b) => b && (b.visual === "end" || b.recipe === "end"));
    const endIdx = endAt > 0 ? endAt : starts.length > 2 ? starts.length - 1 : -1;
    starts.forEach((at, i) => {
      if (i === 0) return; // frame 0 is the hook; no sound before anything has happened
      if (i === endIdx) {
        cues.push({ at, sound: kit.end, role: "end" });
        last = at;
        return;
      }
      // Under a voice, whooshes fight the words: only the end card gets its sting.
      if (o.voiced || cutSounds >= MAX_CUT_SOUNDS || at - last < MIN_GAP) return;
      if (!HIT_TRANSITIONS.has(beats[i]?.transition)) return;
      cues.push({ at, sound: kit.cut, role: "cut" });
      cutSounds += 1;
      last = at;
    });
  }
  return cues
    .filter((c) => c.at >= 0 && c.at < duration)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_CUES)
    .map((c) => ({ ...c, at: fix(c.at) }));
}

function earshotMake(sound, file) {
  return new Promise((resolve, reject) => {
    const p = spawn(EARSHOT, ["make", "--sound", sound, "-o", file, "--json"], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => {
      if (code !== 0) return reject(new Error(`earshot ${sound}: ${err.trim().split("\n").pop() || `exit ${code}`}`));
      try {
        const take = JSON.parse(out).takes?.[0] ?? {};
        resolve({ seconds: Number(take.dur_s) || 0, peak: Number(take.peak_s) || 0 });
      } catch {
        resolve({ seconds: 0, peak: 0 });
      }
    });
  });
}

/**
 * Makes the planned sounds (each sound once) and places them.
 * Returns { sfx: [{ file, at, seconds, sound, role }], warning }.
 */
export async function renderSfx(cues, dir, deps = {}) {
  if (!cues.length) return { sfx: [], warning: null };
  const make = deps.make ?? earshotMake;
  const made = new Map();
  try {
    for (const sound of new Set(cues.map((c) => c.sound))) {
      const file = join(dir, `sfx-${sound.replace("/", "-")}.wav`);
      made.set(sound, { file, ...(await make(sound, file)) });
    }
  } catch (e) {
    return { sfx: [], warning: `No sound effects: ${e.message}` };
  }
  const sfx = cues.map((c) => {
    const m = made.get(c.sound);
    return { file: m.file, at: fix(Math.max(0, c.at - m.peak)), seconds: m.seconds, sound: c.sound, role: c.role, cut: c.at };
  });
  return { sfx, warning: null };
}
