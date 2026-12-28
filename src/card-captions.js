// Voice captions on spoken text cards (Video styles run 20).
//
// The Director drops the captions while a text card is up, because the card carries the words. Often it doesn't: in the
// last live batch (2026-12-08) all 8 spoken cards had a voice line that says something else ("Hand-shaped, then cracked
// in the oven" on the card; "In steady heat, the hand-formed dough turns golden brown and cracks on top" in the voice).
// Watched without sound, as most people do, those lines are lost, and the card stands still while the voice talks, which
// the review keeps marking as identical frames.
//
// So a card whose voice line says more than it shows keeps its captions, when it leaves them room. A card that is read
// out as it stands still has none: the same words twice help nobody.

import { hasMarks } from "./lang.js";

/** Words that don't make a line say more. */
const SMALL = new Set("a an the and or but so of to in on at for with from by as is are was were be been it its it's this that these those we you i he she they our your my us them there here just then than very really".split(" "));
const words = (s) => String(s ?? "").toLowerCase().replace(/’/g, "'").split(/[^\p{L}\p{M}\p{N}'%$€£]+/u).map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean);
/** "shaped" and "shape", "crack" and "cracks": near enough the same word to a viewer. */
const same = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))) && Math.abs(a.length - b.length) <= 3);

/** At least two words that matter are heard and not shown. */
export function saysMore(card, voice) {
  const shown = words(card);
  const unseen = new Set(words(voice).filter((w) => !SMALL.has(w) && !shown.some((s) => same(s, w))));
  return unseen.size >= 2;
}

/** Looks that set a text card's words in the upper half, clear of their captions (stills and renders, upright and square, 2026-12-28). */
const HIGH_CARDS = new Set(["golden-hour", "lowpoly-world", "split-flap", "swiss-grid"]);

/**
 * Whether a card of this length ends above the caption row. Seen in stills of all 24 styles and 16 Looks (2026-12-23):
 * in the plain Director an upright card of five lines ends at 71% and the captions start at 76%; a square one has room
 * under three lines, a wide one too (run 33). The Looks put their captions higher, inside the apps' safe band, right across the card, so only
 * those in HIGH_CARDS qualify until the captions move down while a card is up. A whole-video pattern may draw down there too.
 */
export function cardRoom(spec, line) {
  const d = spec?.data ?? {};
  const text = String(line ?? "").replace(/\*/g, "").trim();
  const upright = spec.size === "9:16";
  if (HIGH_CARDS.has(d.look) && !d.pattern) return (upright || spec.size === "1:1") && !hasMarks(text) && !/^(ar|he|fa|ur)(-|$)/i.test(d.language ?? "") && text.length <= 48;
  if (d.look || d.lookWorld || d.captionSkin || d.pattern) return false;
  // Rows with marks above or below their letters stand a fifth taller: an upright card of four rows still ends above the captions, no longer one does.
  if (hasMarks(text) || /^(ar|he|fa|ur)(-|$)/i.test(d.language ?? "")) return upright && d.style !== "bold" && text.split(/\s+/).length <= 4 && text.length <= 32;
  // A wide card stands in the middle with the captions along the bottom edge: room under three rows, not under the four
  // of a four-word card. The film bars lift the captions, so there only a card of one or two rows leaves them room.
  if (spec.size === "16:9") {
    const n = text.split(/\s+/).length;
    return n !== 4 && text.length <= 48 && (d.style !== "cinematic" || n > 4) && (d.style !== "bold" || n <= 5);
  }
  // The bold style stacks its capitals almost one word a line; the cinematic bars cut a square frame's caption row.
  if (d.style === "bold") return upright && text.split(/\s+/).length <= 5;
  if (upright) return text.length <= 48;
  // Up to four words stand one to a row, larger: the fourth row of a square card is where the captions are.
  if (spec.size === "1:1" && text.split(/\s+/).length === 4) return false;
  return (spec.size === "1:1" || spec.size === "4:5") && d.style !== "cinematic" && text.length <= 30;
}

const isCard = (b) => b && b.visual !== "end" && (b.recipe === "statement" || (!b.recipe && !b.media)) && b.onScreen && b.voiceover && !b.chart && !b.map && !b.scene;

/** Marks the caption groups that may play over a text card (`overCard`). Pure. */
export function captionCards(full) {
  const groups = full?.audio?.groups;
  if (full?.template !== "director" || !Array.isArray(groups) || !groups.length) return full;
  // The language has no spaces to count words by: as before.
  if (/^(ja|zh|th)(-|$)/i.test(full.data?.language ?? "")) return full;
  const spans = (full.data?.beats ?? []).filter((b) => isCard(b) && saysMore(b.onScreen, b.voiceover) && cardRoom(full, b.onScreen)).map((b) => [Number(b.start) || 0, (Number(b.start) || 0) + (Number(b.seconds) || 0)]);
  if (!spans.length) return full;
  const on = (g) => spans.some(([a, z]) => g.start + 0.01 >= a && g.start + 0.01 < z);
  return { ...full, audio: { ...full.audio, groups: groups.map((g) => (on(g) ? { ...g, overCard: true } : g)) } };
}
