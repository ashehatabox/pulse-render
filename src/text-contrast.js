// Words that stand out too little from what is really behind them (Video styles plan §6.9).
//
// The colours in the CSS don't say it: a line can lie on a photo, on a drawn paper or on the brand's own page. So the
// same moment is photographed twice, once with the letters made see-through, and the two pictures are compared where the
// letters are. Used by scripts/look-stills.js --contrast, best with several brand kits (a cream page, a pale accent, a
// dark accent on a dark page): most faults of this kind showed with one kit and not with another.
/** WCAG's limit for large text. Nothing in a video is drawn small (see small-text.js). */
export const MIN_CONTRAST = 3;

/** Letters go, everything round them stays: boxes, shades, and the shadow a line throws for its own good. */
export const SEE_THROUGH = `*, *::before, *::after { -webkit-text-fill-color: transparent !important; -webkit-text-stroke-color: transparent !important; }
svg text, svg tspan, svg textPath { fill: transparent !important; stroke: transparent !important; }`;
/** A word can also be faint only against its own glow. This takes the glow away too; the better of the two counts. */
export const NO_GLOW = "*, *::before, *::after { text-shadow: none !important; }";

/** In the page: the box of every piece of text on it, with its line. Self-contained, so it can be sent to the browser. */
export function textBoxes() {
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.nodeValue.replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    if (!text || !el || el.closest("script,style,noscript,template,[aria-hidden=true]")) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    const x = Math.max(0, r.left);
    const y = Math.max(0, r.top);
    const w = Math.min(innerWidth, r.right) - x;
    const h = Math.min(innerHeight, r.bottom) - y;
    if (w < 4 || h < 4) continue;
    let opacity = 1;
    let shown = getComputedStyle(el).visibility === "visible";
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none") shown = false;
      opacity *= Number(s.opacity);
    }
    if (!shown || opacity < 0.9) continue;
    let line = el;
    while (line.parentElement && getComputedStyle(line).display.startsWith("inline") && line.parentElement !== document.body) line = line.parentElement;
    out.push({ text, line: line.textContent.replace(/\s+/g, " ").trim().slice(0, 60), by: el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : el.tagName.toLowerCase(), x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
  }
  return out;
}

const lum = (r, g, b) => {
  const c = [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

/**
 * How far the letters in `box` stand out, from the picture with them and the one without (RGBA bytes, `width` across).
 * Only the solid middle of the letters counts, not their soft edges. Null when no letter shows there at all (covered, or
 * still behind its mask): that is another check's business.
 */
export function letterContrast(withText, without, width, box) {
  const seen = [];
  let most = 0;
  for (let y = box.y; y < box.y + box.h; y++)
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = (y * width + x) * 4;
      const d = Math.abs(withText[i] - without[i]) + Math.abs(withText[i + 1] - without[i + 1]) + Math.abs(withText[i + 2] - without[i + 2]);
      if (d < 12) continue;
      if (d > most) most = d;
      seen.push([d, i]);
    }
  if (seen.length < 20) return null;
  const solid = seen.filter(([d]) => d >= most * 0.6).map(([, i]) => {
    const a = lum(withText[i], withText[i + 1], withText[i + 2]);
    const b = lum(without[i], without[i + 1], without[i + 2]);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }).sort((p, q) => p - q);
  return Number(solid[Math.floor(solid.length / 2)].toFixed(2));
}

/** The words that never stand out enough, faintest first. Each counts at its best over the moments given. */
export function tooFaint(found, min = MIN_CONTRAST) {
  const best = new Map();
  for (const f of found) {
    if (f.contrast === null || !/[\p{L}\p{N}]{2}/u.test(f.line)) continue;
    const key = `${f.by}|${f.line}|${f.text}`;
    if (f.contrast > (best.get(key)?.contrast ?? 0)) best.set(key, f);
  }
  return [...best.values()].filter((f) => f.contrast < min).sort((a, b) => a.contrast - b.contrast);
}
