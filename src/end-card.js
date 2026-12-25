// The last card: the business name, the button and the web address. They stood at one fixed size, so a long word in a name
// ("Schwarzwaldkonditorei") ran off both sides, a long button touched the frame, and a button of four words left its last
// word alone on a second row (stills with owners' real names, 2026-12-25). The sizes are worked out from the letters, not
// measured on the page, and go in as a few lines of CSS, so every template follows the same rule.
import { fitLine, rowsAt, wordEms } from "./plain-cards.js";

/** [name, button, address] in units of the frame's short side / 100, and the button's padding, as in each template's CSS. */
const BASE = { director: { name: 9.4, cta: 6.4, url: 4.8, pad: 6.5 }, plain: { name: 5, cta: 7.2, url: 4.6, pad: 6 } };
/** The card's own padding left and right. */
const SIDE = 8;
/** A button stays on one row down to this size (the Director's; 56 px on a phone frame), else it takes two even rows. */
const ONE_ROW = 5.2;

/** The largest size down to `least` at which the whole text stands on one row; null when none does. */
const oneRow = (line, base, least, width) => {
  for (let s = base; s >= least - 1e-9; s = Number((s - 0.1).toFixed(1))) if (rowsAt(line, s, width) === 1) return s;
  return null;
};

/** The sizes that differ from the template's own. Null for a template with no such card. */
export function endSizes(full) {
  if (!full?.template || /smoke-test|prepare/.test(full.template)) return null;
  const base = full.template === "director" ? BASE.director : BASE.plain;
  const width = full.width / (Math.min(full.width, full.height) / 100) - 2 * SIDE;
  const name = String(full.data?.endName || full.brand?.name || "").trim();
  const cta = String(full.data?.cta || full.brand?.cta || "").trim();
  const url = String(full.brand?.url || "").trim();
  const out = {};
  if (name) {
    // Two rows, three for a long one; and never a word wider than the card.
    let size = fitLine(name, { base: base.name, least: base.name * 0.72, width, room: 2 * 1.1 * base.name, tall: 1.1 });
    const widest = Math.max(...name.split(/\s+/).map(wordEms)) + 0.02 * Math.max(...name.split(/\s+/).map((w) => w.length));
    if (widest * size > width) size = Math.max(3.6, Math.floor((width / widest) * 10) / 10);
    if (size < base.name) out.name = size;
  }
  if (cta) {
    const room = width - 2 * base.pad;
    const one = oneRow(cta, base.cta, Math.min(ONE_ROW, base.cta), room);
    const size = one ?? fitLine(cta, { base: base.cta, least: 3.8, width: room, room: 2 * 1.1 * base.cta, tall: 1.1 });
    if (size < base.cta) out.cta = size;
    if (one === null) out.even = true;
  }
  if (url) {
    const size = oneRow(url, base.url, 3, width) ?? 3;
    if (size < base.url) out.url = size;
  }
  return Object.keys(out).length ? out : null;
}

/** The other templates mask their words like the Director does (its `accents` rule): room for a capital's accent. */
export function accentCss(full) {
  if (!full?.template || full.template === "director" || full.data?.marks || full.data?.rtl) return "";
  const words = (full.data?.beats ?? []).map((b) => `${b?.onScreen ?? ""} ${b?.kicker ?? ""}`).join(" ");
  return /\p{Script=Latin}\p{Mn}/u.test(words.normalize("NFD")) ? "      .mask { padding-top: 0.24em; margin-top: -0.24em; }\n" : "";
}

export function endCss(full) {
  const s = endSizes(full);
  if (!s) return "";
  const font = (id, v) => (v ? `      .end #${id} { font-size: calc(var(--unit) * ${v}); }\n` : "");
  return font("name", s.name) + font("cta", s.cta) + (s.even ? "      .end #cta { text-wrap: balance; }\n" : "") + font("url", s.url) + (s.url ? "      .end #url { overflow-wrap: anywhere; }\n" : "");
}
