// The three templates that aren't the Director: the audio clip (type 13), the screen demo (type 10) and the narrated one
// (type 12, and the AI-clip types). They set a line at one fixed size, so a hook of eight words ran over the owner's
// recording or into the wave, a long caption stood on the headline, and white words went on a yellow button (seen side by
// side on 2026-12-24). The sizes are worked out here from the letters, not measured on the page, so every machine agrees.
import { hasMarks } from "./lang.js";
import { luminance } from "./spec.js";

export const PLAIN = new Set(["audiogram", "screen-demo", "faceless-narrated"]);

const RTL = /^(ar|he|fa|ur)\b/i;
const WIDE_LETTER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
/** Mixed toward: how far apart two colours read (WCAG). */
export const apart = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0");
const mix = (a, b, k) => `#${[1, 3, 5].map((i) => hex2(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)).join("")}`;

/** The button's words: the brand's ground when it reads on the accent, else plain dark or white (the Director's rule). */
export function inkOn(accent, ground) {
  const plain = apart(accent, "#141414") >= apart(accent, "#ffffff") ? "#141414" : "#ffffff";
  return apart(accent, ground) >= Math.min(4.5, apart(accent, plain)) ? ground : plain;
}

/** The accent as a word, a wave or a rule on the brand's own ground: moved toward the ink until it stands 3.4:1 off it (the glow behind the wave takes a little of that). */
export function markOn(accent, ground, ink) {
  for (let k = 0; k <= 1; k += 0.05) {
    const c = mix(accent, ink, k);
    if (apart(c, ground) >= 3.4) return c;
  }
  return ink;
}

/** A word's width in ems, from its letters, a little on the wide side (marks above and below take none; Hindi's vowel signs beside a letter do). */
export const wordEms = (w) => [...String(w).replace(/[*\p{Mn}]/gu, "")].reduce((n, c) => n + (WIDE_LETTER.test(c) ? 1.02 : /\p{Mc}/u.test(c) ? 0.34 : /[MWmw@%]/.test(c) ? 0.9 : /[iljtfrI1.,:;'’!|]/.test(c) ? 0.38 : /\p{Script=Devanagari}/u.test(c) ? 0.66 : 0.61), 0);

/** How many rows a line takes at a size, in a box that wide (all in units of the frame's short side / 100). */
export function rowsAt(line, size, width, gap = 0.22) {
  const words = String(line).split(/\s+/).filter(Boolean);
  let rows = 1;
  let x = 0;
  for (const w of words) {
    const e = wordEms(w) * size;
    if (e > width) return WIDE_LETTER.test(w) ? Math.ceil(e / width) : Infinity;
    if (x && x + gap * size + e > width) {
      rows += 1;
      x = e;
    } else x += (x ? gap * size : 0) + e;
  }
  return rows;
}

/** The largest size from `base` down to `least` at which a line fits its room. */
export function fitLine(line, { base, least, width, room, tall = 1.06 }) {
  for (let s = base; s > least; s -= 0.2) if (rowsAt(line, s, width) * s * tall <= room) return Number(s.toFixed(1));
  return least;
}

/** Where a line stands in each template: `[base size, width, height it may take]`, as laid out in the template's own CSS. */
export function lineBox(template, shape, H, { first, photo, green = false, W = 100 }) {
  if (template === "audiogram") {
    if (shape === "wide") return [7.6, W - 20, photo ? 15 : 34];
    if (shape === "square") return [7.2, 86, H * 0.52 - (photo ? H * 0.06 + 28 : H * 0.14 + 1) - 1];
    return [9.2, 86, H * 0.53 - (photo ? H * 0.11 + 37 : H * 0.22) - 2];
  }
  if (template === "screen-demo") {
    if (shape === "wide") return [first ? 7 : 6.4, W - 14, 8.6];
    if (shape === "square") return [first ? 7 : 6.4, 86, H * 0.27 - 11];
    return [first ? 10 : 7.4, 86, H * 0.25 - 18.5];
  }
  // In front of a picture (type 12) the line has a band of plain ground above it (src/greenscreen.js), less what the slow push takes.
  if (green) {
    if (shape === "tall") return [first ? 10 : 7.4, 86, H * 0.19 - 15.5];
    if (H > W) return [first ? 8 : 7, 86, H * 0.19 - 8];
    return [first ? 10 : 7.4, shape === "wide" ? W * 0.6 - 7 : 86, H * (shape === "wide" ? 0.34 : 0.355) - 12.5];
  }
  if (shape === "wide") return [first ? 10 : 7.4, W * 0.6 - 7, 32];
  if (shape === "square") return [first ? 10 : 7.4, 86, H * 0.3];
  return [first ? 10 : 7.4, 86, 33];
}

/** The captions' box: `[base size, width]`; more than two rows brings the size down (to 3.6 units, 39 px, at the least). */
export function captionBox(template, shape, W, green, H = W) {
  if (green) return shape === "square" && W < H ? [4.2, 84] : shape === "tall" ? [5.6, 84] : [5.2, W * 0.58 - 8];
  return [shape === "square" || (template === "screen-demo" && shape === "wide") ? 5 : 5.6, (shape === "wide" ? W - 40 : 88) - 4];
}

export function plainCards(full) {
  if (!PLAIN.has(full?.template)) return full;
  const unit = Math.min(full.width, full.height) / 100;
  const W = full.width / unit;
  const H = full.height / unit;
  const shape = W > H ? "wide" : H / W < 1.4 ? "square" : "tall";
  const beats = full.data?.beats ?? [];
  const words = [...beats.map((b) => b?.onScreen), full.brand?.name, full.data?.cta].join(" ");
  const rtl = RTL.test(full.data?.language ?? "");
  const marks = hasMarks(words);
  const tall = rtl || marks ? 1.34 : 1.06;
  const photo = Boolean(full.files?.photo);
  const green = Boolean(full.data?.greenScreen);
  const b = full.brand;
  const [capBase, capWidth] = captionBox(full.template, shape, W, green, H);
  const groups = full.audio?.groups?.map((g) => {
    const line = g.words.map((w) => w.w).join(" ");
    let size = capBase;
    while (size > 3.6 && rowsAt(line, size, capWidth, 0.3) > 2) size = Number((size - 0.2).toFixed(1));
    return size < capBase ? { ...g, size } : g;
  });
  return {
    ...full,
    brand: { ...b, ctaInk: inkOn(b.accent, b.ground), mark: markOn(b.accent, b.ground, b.ink) },
    ...(groups && { audio: { ...full.audio, groups } }),
    data: {
      ...full.data,
      ...(rtl && { rtl }),
      ...(marks && { marks }),
      beats: beats.map((x, i) => {
        if (!x?.onScreen || x.visual === "end") return x;
        // A card with no clip under it stands alone in the middle.
        const alone = full.template !== "audiogram" && x.visual === "text";
        const [base, width, room] = alone ? [10.5, W - 14, H * 0.45] : lineBox(full.template, shape, H, { first: i === 0, photo, green, W });
        return { ...x, size: fitLine(x.onScreen, { base, least: 4.6, width, room, tall }) };
      }),
    },
  };
}
