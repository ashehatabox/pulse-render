// Text too small to read on a phone (Video styles plan §5 and §6.9: nothing under 28 px on a 1080-wide frame).
//
// `readTexts` runs inside the page at one moment and lists every piece of text on it with the size it is drawn at
// (its font size times every scale above it). `tooSmall` says which of them a viewer can't read. Used by
// scripts/look-stills.js --small; a finished MP4 no longer knows its font sizes.
export const FEED_MIN = 28;
/** Fainter than this a word is texture or on its way in or out. */
const SEEN = 0.35;

/** In the page: [{ text, px, opacity, x, y, by }] for the text on screen. Self-contained, so it can be sent to the browser. */
export function readTexts() {
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.nodeValue.replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    if (!text || !el || el.closest("script,style,noscript,template,[aria-hidden=true]")) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
    let opacity = 1;
    let scale = 1;
    let shown = true;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || (e === el && s.visibility !== "visible")) shown = false;
      opacity *= Number(s.opacity);
      if (s.transform && s.transform !== "none") {
        const m = new DOMMatrixReadOnly(s.transform);
        scale *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 0;
      }
    }
    if (!shown) continue;
    // Words split into letters or spans are told by the line they stand in.
    let line = el;
    while (line.parentElement && getComputedStyle(line).display.startsWith("inline") && line.parentElement !== document.body) line = line.parentElement;
    // Drawn text is sized in its drawing's own units; the browser knows the way to the screen.
    const ctm = el.ownerSVGElement && el.getScreenCTM?.();
    if (ctm) scale = Math.sqrt(Math.abs(ctm.a * ctm.d - ctm.b * ctm.c)) || 0;
    out.push({ text: line.textContent.replace(/\s+/g, " ").trim().slice(0, 60) || text, px: parseFloat(getComputedStyle(el).fontSize) * scale, opacity, x: Math.round(r.left), y: Math.round(r.top), by: el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : el.tagName.toLowerCase() });
  }
  return out;
}

/**
 * The lines a viewer never gets at a readable size, smallest first. A line counts at its largest over all the moments
 * given, so a camera pulling back over a board it has already read out is fine. `short` = the frame's shorter side.
 */
export function tooSmall(texts, short = 1080, min = FEED_MIN) {
  const best = new Map();
  for (const t of texts) {
    const px = Math.round((t.px * 1080) / short);
    // One sign on its own (an arrow, a dot, a corner mark) is drawing, not reading.
    if (t.opacity < SEEN || px < 1 || !/[\p{L}\p{N}]{2}/u.test(t.text)) continue;
    // A small label and the headline it stands in are two sizes of one line, so the drawn part counts too.
    const key = `${t.by}|${t.text}`;
    if (px > (best.get(key)?.px ?? 0)) best.set(key, { text: t.text, px, by: t.by });
  }
  return [...best.values()].filter((x) => x.px < min).sort((a, b) => a.px - b.px);
}
