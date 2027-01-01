// The voice's captions printed over a line of the picture (Video styles plan §6.9).
//
// Many Looks set their line where the captions play. The layout check doesn't say so: a caption lies on top on purpose, and
// its box hides what is under it (torn window passed with a caption across every slip, 2026-12-30). So the rows of both
// are compared here, and only words that can be seen without the caption count. Used by scripts/look-stills.js --clash.
// Words a Look draws on a canvas (the split-flap board) have no boxes and aren't found: look at those stills.

/** How much of a row's height a caption may touch: the box of a row is taller than its letters. */
export const TOUCH = 0.12;

/** In the page: { captions: [row], words: [{ text, by, ...row }] }, a row being { x, y, w, h }. Self-contained, so it can be sent to the browser. */
export function captionRows() {
  const captions = [];
  const words = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.nodeValue.replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    if (!text || !el || el.closest("script,style,noscript,template")) continue;
    let opacity = 1;
    let shown = getComputedStyle(el).visibility === "visible";
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none") shown = false;
      opacity *= Number(s.opacity);
    }
    if (!shown || opacity < 0.5) continue;
    const caption = !!el.closest("#caps");
    // Letters cut out of a background (chrome, gradients) don't go away when text is made see-through, so they can't be tested for being seen.
    let cut = false;
    for (let e = el; e && e !== document.body && !cut; e = e.parentElement) cut = /text/.test(getComputedStyle(e).webkitBackgroundClip || getComputedStyle(e).backgroundClip || "");
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const x = Math.max(0, r.left);
      const y = Math.max(0, r.top);
      const w = Math.min(innerWidth, r.right) - x;
      const h = Math.min(innerHeight, r.bottom) - y;
      if (w < 4 || h < 4) continue;
      const row = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
      if (caption) captions.push(row);
      else words.push({ text, ...(cut && { cut }), by: el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : el.tagName.toLowerCase(), ...row });
    }
  }
  return { captions, words };
}

/** The rows of words a caption stands on. Pure. */
export function captionClash({ captions, words }) {
  return words.filter((r) => /[\p{L}\p{N}]/u.test(r.text) && captions.some((c) => {
    const across = Math.min(c.x + c.w, r.x + r.w) - Math.max(c.x, r.x);
    const down = Math.min(c.y + c.h, r.y + r.h) - Math.max(c.y, r.y);
    return across > 2 && down > TOUCH * Math.min(c.h, r.h);
  }));
}
