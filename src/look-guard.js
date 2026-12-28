// A Look with its own picture world draws copies of the PHOTOS (torn prints, cards, a drawn room) over the normal
// picture layer. A clip has no copy there, so the owner's own footage or a stock clip came out as an empty card
// (rendered 2026-12-23: cut-paper over a talking clip). Every Look also swaps the shots it doesn't know for a plain
// drift, which lost the 3D move of "Photo brought to life" and, in a before/after, left the "before" photo standing
// where the "after" was meant to appear.
//
// So before a Look is applied, what the video is made of is held against what the Look keeps. A Look that would hide
// or change it is left off: the plain Director shows everything. Pulse makes the same check when it picks the Look
// (look-picker.ts); this is the net under a hand-set Look, an older plan and a Pulse that isn't published yet.
//
// A Look says what it keeps with `keeps: ["clips", "footage", "depth", "compare", "slides"]` in LOOKS (src/looks.js).
import { hasMarks } from "./lang.js";
import { LOOKS } from "./looks.js";

/** What today's Looks keep, seen in local renders; a Look's own `keeps` wins. */
// Kinetic type prints its big words over a speaker's face, so it takes stock clips but not the owner's own footage.
const KEEPS = {
  "analog-film": ["clips", "footage", "rtl"],
  "kinetic-type": ["clips"],
  "cut-paper": ["rtl"],
  "hand-drawn": ["rtl"],
  "pov-doodle": ["rtl"],
  "neon-silhouette": ["rtl"],
};
/**
 * Looks that set an Arabic line well: read in stills of one plan in every Look, 9:16 and 1:1 (2026-12-23), once the whole
 * page runs right to left. Left out: neobrutalist-poster, risograph, bold-minimal, bento-grid and fast-cut cut the tops or
 * the tails off the letters; poster-reel and memphis-80s run a second row into the number or the photo; scifi-hud's cursor
 * covers the last letter; liquid-glass slants the word; showcase-3d wasn't looked at.
 */
for (const id of ["blueprint-explainer", "cinemagraph", "designed-board", "documentary", "engraved-documentary", "frutiger-aero", "ink-cartoon", "kinetic-type", "museum-catalogue", "picture-book", "pixel-world", "receipt-flipbook", "shader-worlds", "silent-film", "video-essay"]) KEEPS[id] = [...(KEEPS[id] ?? []), "rtl"];
const RTL = /^(ar|he|fa|ur)(-|$)/i;

/** Looks that show nothing, or an empty first card, when no beat has a picture (seen in stills of every Look, 2026-12-23). */
const NEEDS_PHOTOS = new Set(["liquid-glass", "showcase-3d", "documentary"]);

/** Looks that lose the words of a plain text card between photos: poster-reel sets every other one in cream on cream paper (stills of a live plan, 2026-12-23). `keeps: ["cards"]` lifts it. */
// Audit 30 (2026-12-24, stills of all 67 Looks on two brands): showcase-3d's hall has a plinth for every photo and none for a
// words-only card, so the last product and its line stood through the card and the card's words never showed.
const BLANK_CARDS = new Set(["poster-reel", "showcase-3d"]);

/**
 * Looks whose own big words fill the band where the time ladder (template.time-ladder, `beat.rung`) draws its rail and
 * rolling label on the left edge: the label pill printed over "INTO THE OVEN" (stills of all 37 Looks with a ladder,
 * audit 25, 2026-12-23). `keeps: ["ladder"]` lifts it. The lab dashboard and the repeat tag were clear in every Look.
 */
const LADDER_CLASH = new Set(["kinetic-type", "fast-cut", "bold-minimal", "poster-reel"]);

export const NEEDS = ["clips", "footage", "depth", "compare", "slides", "story", "rtl", "words", "cards", "ladder"];

/** What this video can't do without. */
export function lookNeeds(spec = {}) {
  const data = spec.data ?? {};
  const beats = (Array.isArray(data.beats) ? data.beats : []).filter((b) => b && typeof b === "object");
  const kinds = Object.fromEntries((spec.media ?? []).map((m) => [m.id, m.kind]));
  const needs = new Set();
  // A story film is its own whole-video style.
  if (data.pattern === "story-film") needs.add("story");
  if (beats.some((b) => b.media && kinds[b.media] === "video")) needs.add("clips");
  if (beats.some((b) => b.visual === "footage" && b.media)) needs.add("footage");
  // Only where the 3D move is the video itself (type 1); a slideshow's one 3D shot may drift instead.
  if (Number(spec.type) === 1 && beats.some((b) => b.recipe === "depth")) needs.add("depth");
  if (beats.some((b) => b.recipe === "sweep" || b.recipe === "split" || b.media === "after")) needs.add("compare");
  // A designed slide is shown whole, with its own words.
  if (beats.some((b) => b.fit === "contain")) needs.add("slides");
  // Words only: no beat has a photo or a clip.
  if (beats.length && !beats.some((b) => b.media && b.visual !== "end" && b.recipe !== "end")) needs.add("words");
  // A text card is a statement beat or a "text" visual with no photo of its own.
  if (beats.some((b) => (b.recipe === "statement" || b.visual === "text") && !b.media && b.visual !== "end")) needs.add("cards");
  if (typeof data.language === "string" && RTL.test(data.language)) needs.add("rtl");
  if (data.devices !== false && beats.some((b) => b.rung && typeof b.rung === "object" && b.visual !== "end")) needs.add("ladder");
  return NEEDS.filter((n) => needs.has(n));
}

/** What a Look would hide or change in this video (empty: it fits). */
export function lookLoses(spec, look = spec?.data?.look, looks = LOOKS) {
  if (!look) return [];
  const entry = typeof look === "string" ? looks[look] : look;
  const id = typeof look === "string" ? look : look?.id;
  const keeps = Array.isArray(entry?.keeps) ? entry.keeps : (KEEPS[id] ?? []);
  return lookNeeds(spec).filter((n) => !keeps.includes(n) && (n !== "words" || NEEDS_PHOTOS.has(id)) && (n !== "cards" || BLANK_CARDS.has(id)) && (n !== "ladder" || LADDER_CLASH.has(id)));
}

/** The spec without a Look that would hide part of the video; `data.lookLeftOff` says why. Pure. */
export function guardLook(spec, looks = LOOKS, log = console.log) {
  if (!spec || spec.template !== "director" || !spec.data?.look) return spec;
  const loses = [...lookLoses(spec, spec.data.look, looks), ...losesMarks(spec, spec.data.look, looks)];
  if (!loses.length) return spec;
  const { look, ...data } = spec.data;
  const name = typeof look === "string" ? look : (look.id ?? "inline");
  log(`look ${name} left off: it doesn't keep this video's ${loses.join(", ")}`);
  return { ...spec, data: { ...data, lookLeftOff: { look: name, loses } } };
}

/**
 * Looks whose own words are masked or packed for Latin letters: they cut the marks off Hindi, Thai or Vietnamese words, or
 * lay one row over the marks of the next, and the word reads as another one ("नहीं" as "नहा"; stills of a Hindi plan in
 * every Look, 2026-12-23). `keeps: ["marks"]` lifts it.
 */
const CUTS_MARKS = new Set(["bold-minimal", "kinetic-type", "neobrutalist-poster", "risograph", "ink-cartoon"]);

function losesMarks(spec, look, looks) {
  const id = typeof look === "string" ? look : look?.id;
  const keeps = (typeof look === "string" ? looks[look] : look)?.keeps ?? [];
  return CUTS_MARKS.has(id) && !keeps.includes("marks") && (spec.data.beats ?? []).some((b) => hasMarks(`${b?.onScreen ?? ""} ${b?.kicker ?? ""}`)) ? ["marks"] : [];
}
