// A line stays off a person's face (Video styles 4b E11 "no text over a face", run 57).
//
// The line over a photo stands at the top, and a portrait's eyes were aimed at a little above the middle: in an upright
// frame a third row ran across the forehead, in a square one the words stood on the eyes themselves (ten stock portraits
// in stills, 2026-12-24). The photo and the line can both give way:
//
//   - the photo: where it is taller than the frame, the crop moves so the face stands clear of the words and the captions;
//   - the line: in upright and square frames it may stand under the face instead, above the captions (`beat.under`);
//   - and a line that has to stay above the eyes comes down in size until it ends at the brow (`beat.above`).
//
// Both are weighed here with one count: how much of the face words would cover. What is there today wins unless the
// other is clearly better. Sizes are the Director template's own (index.html: .card, .card.under, .cap), in hundredths of
// the frame's short side; the template measures the real line and takes it down in size if it still reaches the face.
import { readFileSync } from "node:fs";

/** Shares of the frame's height: where a line under a face ends, and the row of the voice captions below it. */
export const UNDER_FOOT = 0.73;
const CAPTIONS = [0.75, 0.84];
/** How much less of the face has to be covered before the line or the photo moves. */
const WORTH = 0.08;
/** The smallest a line under a face gets, of its usual size (sheet-fit.js: 7.4 of about 10.2 units). */
const SMALLER = 0.72;

/** Card styles that lay a paper, a plate or a label behind the words: it stands about this much higher and lower together (8 units). */
export const PLATES = new Set(["chalk", "doily", "enamel", "gingham", "kraft", "marble", "pastel", "scrapbook", "tile", "watercolour", "zine"]);

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const fix = (n) => Math.round(n * 1000) / 1000;

/** Rows a line takes, counted from its letters (as the template's `rowsOf`; the bold style's capitals are wider). */
export function rowsIn(text, bold, wide) {
  const room = bold ? (wide ? 15 : 11) : wide ? 22 : 18;
  let n = 0;
  let len = 0;
  for (const w of String(text ?? "").replace(/\*/g, "").split(/\s+/).filter(Boolean)) {
    if (len && len + 1 + w.length <= room) len += 1 + w.length;
    else {
      n += 1;
      len = w.length;
    }
  }
  return n;
}

let own;
/** What a beat may carry that draws something of its own: every field the catalog's items set, but the ones that only change the words. */
const extras = () => (own ??= new Set(JSON.parse(readFileSync(new URL("./motion-catalog.json", import.meta.url), "utf8")).items.filter((m) => ["text", "overlay", "shot"].includes(m.kind)).flatMap((m) => Object.keys(m.use ?? {})).filter((k) => !["recipe", "media", "style", "look", "captions", "details", "kicker", "onScreen", "textFx", "focus", "focusX", "focusY", "zoom", "shot"].includes(k))));

/** Whether a beat is a plain photo with a line, in a video whose frame nothing else shares: only there may the line move. */
export function plainLine(b, data = {}) {
  if (!["drift", "macro", undefined].includes(b?.recipe) || !String(b?.onScreen ?? "").trim()) return false;
  if (data.look || data.lookWorld || data.sceneStyle || data.pattern || data.loading || data.walk || data.routine || (data.beats ?? []).some((x) => x?.time)) return false;
  return b.textFx !== "echo" && !["custom", "graphic", "telop", "count", "frame"].some((k) => b[k]) && ![...extras()].some((k) => b[k]);
}

/**
 * Whole-video patterns that keep the photo on the whole frame and the Director's own line over it (stills of 21 patterns on five
 * portraits, 2026-12-24). In a square frame that line stood on the eyes there too. Where a pattern keeps its own furniture
 * in the lower part of the frame (or its shade over the photo), the line stays at the top and only the photo and the line's size
 * give way; in the ones marked `true` it may also go under the face.
 */
export const FULL_PHOTO = { ascend: false, collect: false, colorwalk: false, comeback: true, crescendo: true, daylight: false, encore: true, hop: false, ranking: false, refrain: false, spell: false, stages: false, stories: true, tally: false, velocity: true, wins: false, wishes: false };

/** Whether a beat is a plain photo with a line in one of those patterns. */
export const patternLine = (b, data = {}) => Object.hasOwn(FULL_PHOTO, String(data.pattern)) && plainLine(b, { ...data, pattern: undefined });

/**
 * Looks that draw no picture world of their own: the Director's card over the full photo. In an upright frame their voice
 * captions stand higher (lib/caption-skins.js), where a line under a face would be, so there the line stays at the top.
 */
export const CARD_LOOKS = new Set(["analog-film"]);
export const cardLook = (b, data = {}) => CARD_LOOKS.has(data.look) && !data.pattern && plainLine(b, { ...data, look: undefined });

const over = ([a, b], [c, d]) => Math.max(0, Math.min(b, d) - Math.max(a, c));

/**
 * The crop's height (0..1, or null to leave it), whether the line stands under the face (`under`, the chin's height) and the
 * height it has to end at when it stays on top (`above`, the brow's); null when nothing has to change.
 * `face` {y, h, x, w, ey} in shares of the photo; `at` = {crop, focus} as the aim left them; `shape` = {width, height, bold,
 * bars, spoken, tall (a portrait), roomX, roomY, zoom, cropX, startAt (where the line begins, when not at its usual place), reachAt (how far across it goes, when that is known)}. Pure.
 */
export function clearOf(face, line, at, shape) {
  const { width: W, height: H, bold = false, bars = false, spoken = false, tall = true, roomX = 1, roomY = 1, zoom = 1.1, cropX = 0.5, kicker = false, plate = false, topOnly = false, captionBand = CAPTIONS, foot = UNDER_FOOT, startAt = null, reachAt = null } = shape;
  const u = Math.min(W, H) / 100 / H;
  const wide = W >= H * 1.2;
  const rows = rowsIn(line, bold, wide);
  const deep = (rows * 10.8 + (kicker ? 6.3 : 0) + (plate ? 8 : 0)) * u;
  const start = startAt ?? (bars ? 0.09 : 0) + (wide ? 10 : 14) * u - (bars ? 6 * u : 0);
  // Under a face a long line comes down in size (sheet-fit.js, `least`), so it asks for three rows at most.
  const low = Math.min(deep, (3 * 10.8 + (kicker ? 6.3 : 0) + (plate ? 8 : 0)) * u);
  /** The line's own band, for a face that ends at `chin`: under it, it gives up to three tenths of its height to stay clear. */
  const bandOf = (place, chin) => (place === "top" ? [start, start + deep] : [foot - clamp(foot - chin - 0.01, SMALLER * low, low), foot]);
  // In a wide frame the line keeps to the left: a face beside it is clear of it.
  const reach = wide ? reachAt ?? Math.min(0.6, ((8 + (bold ? 15 * 7 : 22 * 5)) * Math.min(W, H)) / 100 / W) : 1;
  const across = wide ? (() => {
    const left = face.x * roomX - cropX * (roomX - 1);
    const w = face.w * roomX;
    return clamp((reach - left) / w, 0, 1);
  })() : 1;
  const weigh = (place, crop) => {
    const shift = (crop ?? 0) * (roomY - 1);
    const eye = face.ey * roomY - shift;
    const fo = tall ? clamp(eye, 0.15, 0.7) : 0.5;
    const see = (p) => fo + zoom * (p * roomY - shift - fo);
    // The reader's box starts in the middle of the forehead.
    const core = [see(face.y - 0.15 * face.h), see(face.y + face.h)];
    const size = core[1] - core[0];
    const band = bandOf(place, core[1]);
    // In a wide frame a face takes most of the height, so a line over its forehead beats a mouth behind the captions.
    const words = (over(band, core) / size) * across * (wide ? 0.7 : 1.5) + (place === "under" ? 0.3 * (1 - (band[1] - band[0]) / low) : 0);
    const captions = spoken ? (over(captionBand, core) / size) * 1.4 : 0;
    // Hair may leave the frame, as in any close portrait; a forehead or a chin may not.
    const cut = ((Math.max(0, 0.18 * size - core[0]) * 0.5 + Math.max(0, -core[0]) * 2 + Math.max(0, core[1] - 0.98) * 2.5) / size);
    return { cost: words + captions + cut + (crop === null ? 0 : Math.abs(crop - at) * (tall ? 0.1 : 0.35)), eye, chin: core[1], brow: see(face.ey - 0.13 * face.h) };
  };
  const free = roomY > 1.02 && Number.isFinite(at);
  const now = weigh("top", free ? at : null);
  let best = { place: "top", crop: free ? at : null, ...now };
  for (const place of wide || topOnly ? ["top"] : ["top", "under"]) {
    for (const crop of free ? Array.from({ length: 21 }, (_, k) => k / 20) : [null]) {
      const w = weigh(place, crop);
      const cost = w.cost + (place === "under" ? 0.03 : 0);
      if (cost < best.cost - 1e-9) best = { place, crop, ...w, cost };
    }
  }
  const moved = now.cost - best.cost >= WORTH;
  if (!moved) best = { place: "top", crop: free ? at : null, ...now };
  // A line that stays at the top and still reaches the eyes comes down in size until it ends at the brow.
  const above = best.place === "top" && across > (reachAt === null ? 0 : 0.2) && start + deep > best.brow && best.brow > start ? fix(best.brow) : null;
  if (!moved && above === null) return null;
  return { crop: moved && best.crop !== null ? fix(best.crop) : null, eye: fix(best.eye), under: best.place === "under" ? fix(clamp(best.chin, 0.3, foot - 0.12)) : null, above };
}

/** The small drawings that say something of their own on a photo, with the fields each one reads (index.html marks them `dataset.beat`). */
export const DRAWINGS = ["checklist", "poll", "define", "badge", "chips", "credits", "leader", "timeline", "pin", "calendar", "ask", "answer"];
const DRAWN = new Set(DRAWINGS);

/** Whether a beat is a plain photo with a line and one of those drawings, and nothing else in the frame. */
export function drawnLine(b, data = {}) {
  if (!DRAWINGS.some((k) => b?.[k])) return false;
  return plainLine(Object.fromEntries(Object.entries(b).filter(([k]) => !DRAWN.has(k))), data);
}

/**
 * A portrait behind a drawing (run 59). The line stays on top and the drawing has the middle of the frame, so the face goes as
 * high as the line allows: whatever is left under the chin is room for the drawing. Returns the crop's height (or null), the
 * eyes' height, `above` as in `clearOf`, and `box`: where the face ends up, [left, top, right, bottom] in shares of the frame,
 * at the camera's closest. The template measures the drawing against it (<off the face>). Same `face`, `at` and `shape` as `clearOf`.
 */
export function drawnRoom(face, line, at, shape) {
  const { width: W, height: H, bold = false, bars = false, tall = true, roomX = 1, roomY = 1, zoom = 1.1, cropX = 0.5, focusX = 0.5, kicker = false, plate = false } = shape;
  const u = Math.min(W, H) / 100 / H;
  const wide = W >= H * 1.2;
  const start = (bars ? 0.09 : 0) + (wide ? 10 : 14) * u - (bars ? 6 * u : 0);
  const foot = start + (rowsIn(line, bold, wide) * 10.8 + (kicker ? 6.3 : 0) + (plate ? 8 : 0)) * u;
  const place = (crop) => {
    const shift = (crop ?? 0) * (roomY - 1);
    const eye = face.ey * roomY - shift;
    const fo = tall ? clamp(eye, 0.15, 0.7) : 0.5;
    const see = (p) => fo + zoom * (p * roomY - shift - fo);
    return { eye, top: see(face.y - 0.15 * face.h), chin: see(face.y + face.h), brow: see(face.ey - 0.13 * face.h) };
  };
  const free = roomY > 1.02 && Number.isFinite(at);
  // A wide frame has no room under a face: there the photo and the line go where they would without a drawing.
  const now = wide ? clearOf(face, line, at, shape) : null;
  let crop = free ? (now?.crop ?? at) : null;
  let best = place(crop);
  // A line over somebody's hair is fine; over the brow it isn't.
  if (free && !wide) {
    for (let k = 0; k <= 20; k++) {
      const p = place(k / 20);
      const ok = p.brow >= foot;
      const was = best.brow >= foot;
      if (ok ? !was || p.chin < best.chin - 1e-9 : !was && p.brow > best.brow + 1e-9) [crop, best] = [k / 20, p];
    }
  }
  const across = (p) => focusX + zoom * (p * roomX - cropX * (roomX - 1) - focusX);
  const box = [across(face.x), best.top, across(face.x + face.w), best.chin].map((n) => fix(clamp(n, 0, 1)));
  if (box[2] - box[0] < 0.02 || box[3] - box[1] < 0.02) return null;
  return { crop: free && Math.abs(crop - at) > 0.02 ? fix(crop) : null, eye: fix(best.eye), above: wide ? (now?.above ?? null) : foot > best.brow && best.brow > start ? fix(best.brow) : null, box };
}
