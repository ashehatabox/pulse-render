// The thing a photo is of, when nobody is in it (Video styles scout find S71, "eye trace").
//
// A wide photo in an upright frame shows about a third of its width, and the crop used to be its middle: a bowl on
// the right of the table, a phone at the edge or a burger beside its fries was cut in half. src/py/photo_subject.py
// reads how much of what the eye goes to stands in each upright strip of the photo, and the crop goes where most of it is:
//
//   - only sideways, and only when the crop holds clearly more than the middle did (`GAIN`); a photo that is fine stays
//     as it is. Up and down stays with the middle: on tested photos the best band often cut the top off a bottle or a glass;
//   - never all the way to the photo's edge (`EDGE`);
//   - among crops that hold about as much, the one that puts the subject nearest to where the eye was in the shot before;
//   - never over a focus the plan chose, and never on a photo of a person (photo-faces.js does those).
import { fileURLToPath } from "node:url";

export const SUBJECT_SCRIPT = fileURLToPath(new URL("./py/photo_subject.py", import.meta.url));

/**
 * How much more the moved crop has to hold than the middle one: 15% where the frame shows 3/8 of the photo (3:2 in 9:16),
 * less where it shows more of it (8% in a square). Tuned by eye on 48 stock photos (2026-12-24).
 */
export const GAIN = 0.15;
const worth = (best, middle, win) => best >= middle * (1 + (GAIN * Math.min(1, (1 - win) / 0.625))) || (best >= middle * 1.05 && 1 - best <= 0.65 * (1 - middle));
export const EDGE = 0.08;
/** Crops that hold at least this share of the best one count as just as good. */
const AS_GOOD = 0.96;

/** Looks that draw a ring, a magnifier or a second ink round the focus: there it has to be on the thing itself, up and down too. */
export const RINGED = new Set(["essay", "engrave", "blueprint"]);

const fix = (n) => Math.round(n * 1000) / 1000;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** What the strips of `cols` hold between two points (0..1) of the photo, and where its middle is. */
function held(cols, from, to) {
  let sum = 0;
  let mid = 0;
  cols.forEach((v, i) => {
    const a = Math.max(from, i / cols.length);
    const b = Math.min(to, (i + 1) / cols.length);
    if (b <= a) return;
    const part = v * (b - a) * cols.length;
    sum += part;
    mid += part * ((a + b) / 2);
  });
  return { sum, mid: sum > 0 ? mid / sum : (from + to) / 2 };
}

/**
 * Where to crop a photo with no person in it, or null when its middle is fine. `room` = how much wider the photo is than
 * the frame once it covers it; `eye` = where the subject of the shot before stood across the frame (0..1), if known.
 * `crop` is an object-position, `at` where the subject then stands across the frame.
 */
export function subjectCrop(cols, room, eye = null) {
  if (!Array.isArray(cols) || cols.length < 8 || !cols.every((n) => Number.isFinite(n) && n >= 0) || !(room > 1.02)) return null;
  const win = 1 / room;
  const crops = Array.from({ length: 85 }, (_, k) => EDGE + (k * (1 - 2 * EDGE)) / 84).map((crop) => {
    const from = crop * (1 - win);
    const h = held(cols, from, from + win);
    return { crop, sum: h.sum, at: clamp((h.mid - from) / win, 0, 1) };
  });
  const best = Math.max(...crops.map((c) => c.sum));
  const middle = held(cols, (1 - win) / 2, (1 + win) / 2).sum;
  if (!(best > 0) || !worth(best, middle, win)) return null;
  const good = crops.filter((c) => c.sum >= best * AS_GOOD);
  // With nothing to follow, the subject stands as near the middle of the frame as these crops allow.
  const want = Number.isFinite(eye) ? clamp(eye, 0.35, 0.65) : 0.5;
  const pick = good.reduce((a, b) => (Math.abs(b.at - want) < Math.abs(a.at - want) - 1e-9 ? b : a));
  return { crop: fix(pick.crop), at: fix(pick.at) };
}

/** Where the subject stands across the frame when the photo keeps its middle: what the next shot's crop follows. */
export function eyeAt(cols, room) {
  if (!Array.isArray(cols) || cols.length < 8) return null;
  const win = Math.min(1, 1 / Math.max(1, room));
  return fix(clamp((held(cols, (1 - win) / 2, (1 + win) / 2).mid - (1 - win) / 2) / win, 0, 1));
}

/**
 * The focus for a Look that rings it. In those Looks one number is both the photo's position and the ring's middle: a
 * photo at 70% shows its own 70% at 70% of the print, so the spot's place in the photo is the focus. `from` = the crop
 * chosen for the product, when the middle wasn't good enough. Null when there is nothing to move.
 */
export function ringFocus(spot, from = null) {
  if (Array.isArray(spot) && spot.length === 2 && spot.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)) return { focusX: fix(clamp(spot[0], 0.2, 0.8)), focusY: fix(clamp(spot[1], 0.2, 0.8)) };
  return from === null ? null : { focusX: from };
}
