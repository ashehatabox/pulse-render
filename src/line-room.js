// Shots with no room for a line in square and wide videos (Video styles run 32).
//
// About twenty shots turn the photo into an object in the middle of the frame: a record sleeve, a coin, a served slice, a
// pool table. In 9:16 the line stands above it. In 1:1 and 16:9 the object reaches up to the line and the words run across
// its edge (all 22 "object" shots in stills, 2026-12-23). The catalog says so for each of them ("on square/wide (keep
// onScreen empty)"), but only in its prose, and nothing acted on it. Here a beat that has a line gets the plain drift
// instead; one without a line keeps its object.
import { readFileSync } from "node:fs";

const SAYS = [/\b(?:square|wide)\b[^.;]*?\bkeep (?:onScreen|it) (?:short or )?empty\b/i, /\bkeep (?:onScreen|it) (?:short or )?empty on square\b/i];
/** Whether a catalog entry's limits keep a line off it in square and wide videos. Pulse reads the same words (line-room.ts). */
export const noLineWhenWide = (safe) => SAYS.some((r) => r.test(String(safe ?? "")));

/** The recipes the catalog says it of. A shot that carries words of its own (notes, mind) stays: a drift would lose them. */
export function crowdedShots(items) {
  return new Set(items.filter((m) => m.kind === "shot" && typeof m.use?.recipe === "string" && Object.keys(m.use).length === 1 && noLineWhenWide(m.safe)).map((m) => m.use.recipe));
}

let known;
const shots = () => (known ??= crowdedShots(JSON.parse(readFileSync(new URL("./motion-catalog.json", import.meta.url), "utf8")).items));

/** Objects that stand clear of a line in 1:1 and 16:9 (or carry no such limit) but not of a long one in 4:5. */
const TALL_IN_45 = ["turntable", "memory"];
/** In 4:5 a line of this many words has two rows even at its smallest, and those reach the object (stills, 2026-12-24). */
export const LONG_LINE = 5;
/** Between the film bars of a wide frame the line stands lower, and a third row reaches these two. */
const LOW_IN_BARS = ["turntable", "stamp"];
const wordsIn = (line) => String(line ?? "").trim().split(/\s+/).filter(Boolean).length;

/** As the templates decide it: 4:5 still has the room of a tall frame. */
export const isWide = (spec) => Number(spec?.width) >= Number(spec?.height) * 0.9;

/** The spec with a plain drift where a line and an object would share too little room. Pure. */
export function giveLineRoom(spec, crowded = shots()) {
  const beats = spec?.data?.beats;
  if (spec?.template !== "director" || !Array.isArray(beats)) return spec;
  // Upright, the template takes the line down in size until it stands above the object (sheet-fit.js); 4:5 is too short for that.
  const short = !isWide(spec) && Number(spec.height) / Number(spec.width) < 1.4;
  if (!isWide(spec) && !short) return spec;
  const barred = isWide(spec) && spec.data.style === "cinematic";
  const long = (b) => wordsIn(b.onScreen) >= LONG_LINE;
  let moved = false;
  const out = beats.map((b) => {
    if (!b?.media || !String(b.onScreen ?? "").trim() || !(crowded.has(b.recipe) || (short && TALL_IN_45.includes(b.recipe)) || (barred && long(b) && LOW_IN_BARS.includes(b.recipe))) || (short && !long(b))) return b;
    moved = true;
    return { ...b, recipe: "drift" };
  });
  return moved ? { ...spec, data: { ...spec.data, beats: out } } : spec;
}

// Cards of the picture's own that reach down to the captions in a square frame, and in a wide one (stills, 2026-12-24: the
// "Join in" button, the call's two buttons and the player's controls stood behind the voice's words).
const LOW_CARDS = { square: ["call", "addYours", "player"], wide: ["call", "addYours"] };

/** The spec without a card that would stand under the captions: the words the voice says come first. Pure. */
export function giveCaptionRoom(spec) {
  const beats = spec?.data?.beats;
  if (spec?.template !== "director" || !Array.isArray(beats) || !isWide(spec) || spec.data.captions === false) return spec;
  const low = LOW_CARDS[Number(spec.width) < Number(spec.height) * 1.2 ? "square" : "wide"];
  // Captions follow a made voice or the owner's own (`footageAudio`).
  const spoken = (b) => Boolean(String(b?.voiceover ?? "").trim() && spec.data.voice) || Boolean(spec.data.footageAudio && b?.visual === "footage");
  if (!beats.some((b) => spoken(b) && low.some((k) => b[k]))) return spec;
  return { ...spec, data: { ...spec.data, beats: beats.map((b) => (spoken(b) ? Object.fromEntries(Object.entries(b).filter(([k]) => !low.includes(k))) : b)) } };
}
