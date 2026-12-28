// A Look that writes over a full photo stays off people's faces too (run 60; face-room.js does the plain Director).
//
// Liquid glass lays its line on a pane of frosted glass about a third down the frame: on seven of eight stock portraits
// in 9:16 it stood on the eyes, and in square on four (stills, 2026-12-24). The pane has three places now: its usual
// one, a flatter one higher up and a flatter one under the face; and where the photo is taller than the frame, the photo
// can move behind it. The choice is made here, where the face and the photo's size are known, and travels as
// `beat.pane` [top, height] (shares of the frame), which lib/liquid-glass.js reads. Without it the pane stands where it did.

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const fix = (n) => Math.round(n * 1000) / 1000;
const over = ([a, b], [c, d]) => Math.max(0, Math.min(b, d) - Math.max(a, c));

/** How much better another place has to be before the pane or the photo moves. */
const WORTH = 0.1;

/** The voice captions of a Look's own caption skin (lib/caption-skins.js: its foot 35% up in an upright frame, 10% elsewhere; two rows). */
export const skinCaptions = (W, H) => (H > W * 1.5 ? [0.54, 0.65] : H > W * 1.2 ? [0.49, 0.65] : W > H * 1.2 ? [0.79, 0.9] : [0.71, 0.9]);

/** Where a line under a face ends when the captions are a skin's: above their second row (index.html: .skincaps .card.under). */
export const SKIN_FOOT = 0.67;

/** The pane's places, [top, height] in shares of the frame: the usual one first (paneBox in lib/liquid-glass.js). */
export function panePlaces(W, H) {
  if (W >= H * 0.9) return [[0.07, 0.28], [0.03, 0.21], W > H * 1.2 ? [0.55, 0.21] : [0.49, 0.2]];
  return H / W > 1.5 ? [[0.165, 0.205], [0.075, 0.155], [0.67, 0.155]] : [[0.165, 0.205], [0.05, 0.17], [0.67, 0.17]];
}

/**
 * Where the pane stands and how the photo is cropped so the glass is off the face: {pane?, focusY?}, or null to leave
 * both. `face` {x, y, w, h, ey} in shares of the photo (facesTogether); `at` the photo's focus {x, y}; `free` when the
 * plan chose none; `side` 0 for a pane on the left, 1 on the right. Pure.
 */
export function paneRoom(face, at, { width: W, height: H, roomX = 1, roomY = 1, spoken = false, free = true, side = 0 }) {
  const u = Math.min(W, H) / 100;
  const w = (W >= H * 0.9 ? 0.66 : 0.8) * W;
  const paneX = side ? [(W - w - 6 * u) / W, 1 - (6 * u) / W] : [(6 * u) / W, (6 * u + w) / W];
  const zoom = 1.035; // the middle of the photo's slow push
  const seen = (p, room, f) => f + zoom * (p * room - f * (room - 1) - f);
  const across = [seen(face.x, roomX, at.x), seen(face.x + face.w, roomX, at.x)];
  const beside = over(paneX, across) / (across[1] - across[0]);
  const weigh = (place, fy) => {
    const y = (p) => seen(p, roomY, fy);
    const head = [y(face.y - 0.15 * face.h), y(face.y + face.h)];
    const size = head[1] - head[0];
    const eyes = [y(face.ey - 0.1 * face.h), y(face.ey + 0.14 * face.h)];
    const band = [place[0], place[0] + place[1] + 0.01];
    const words = ((over(band, head) / size) * 1.2 + (over(band, eyes) / (eyes[1] - eyes[0])) * 1.2) * beside;
    const captions = spoken ? (over(skinCaptions(W, H), head) / size) * 1.4 : 0;
    const cut = (Math.max(0, -head[0]) * 2 + Math.max(0, head[1] - 0.98) * 2.5) / size;
    return words + captions + cut + (free ? Math.abs(fy - at.y) * 0.1 : 0);
  };
  const places = panePlaces(W, H);
  const now = weigh(places[0], at.y);
  let best = { cost: now, place: 0, fy: at.y };
  const heights = free && roomY > 1.02 ? Array.from({ length: 21 }, (_, k) => k / 20) : [at.y];
  places.forEach((place, k) => {
    for (const fy of [at.y, ...heights]) {
      const cost = weigh(place, fy) + (k ? 0.04 * k : 0);
      if (cost < best.cost - 1e-9) best = { cost, place: k, fy };
    }
  });
  if (now - best.cost < WORTH) return null;
  return { ...(best.place ? { pane: places[best.place].map(fix) } : {}), ...(best.fy !== at.y ? { focusY: fix(clamp(best.fy, 0, 1)) } : {}) };
}
