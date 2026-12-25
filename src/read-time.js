// A line stays up long enough to be read (worker side).
//
// A photo starts to dissolve in 0.6 s before its beat, and the line of the beat
// before leaves before that. On a 2 s opening the hook was whole on screen for
// under a second, and on a 3 s beat the words had hardly landed when they left:
// "text cut off at the top" was the note the live reviews of 2026-12-08 gave
// most. So the next photo waits when the line before it still needs the time.
// Nothing gets longer: only the dissolve starts later, and the photo before it
// stays underneath (build.js beatImages).
import { noSpaces } from "./lang.js";

/** Seconds before its beat a photo starts to dissolve in, and the least it can wait down to. */
export const LEAD = 0.6;
export const LEAD_MIN = 0.15;
/**
 * A cut that was moved onto the music (`beat.onBeat`): the dissolve is half through on the beat itself. Started 0.6 s
 * early like the others, the picture had changed about half a second before the beat it was meant to land on.
 */
export const ON_BEAT_LEAD = 0.07;
/**
 * Looks whose pictures are their own copies, changing on the beat itself, over the Director's headline: the photo under
 * them is never seen, so waiting for its dissolve took the line away 0.95 s before anything on screen changed (stills of a
 * live plan, 2026-12-23: cut-paper stood without words for half a second of a 2 s opening).
 */
const ON_THE_BEAT = new Set(["collage", "drawn", "float"]);
/** The template starts to take a line away this long before the next photo comes in (leaveAt, then a 0.4 s exit). */
const EXIT = 0.45;
/** A line's words come in one after another: the first starts at 0.15 s, each takes about 0.75 s. */
const FIRST_IN = 0.9;
const WORD_IN = 0.075;
/** How the headline's words follow the voice (templates/director/lib/word-locks.js: LEAD, FIRST_WAIT, MAX_WAIT). */
const VOICE_LEAD = 0.18;
const FIRST_WAIT = 0.7;
const MAX_WAIT = 0.9;
/** Transitions whose picture changes on the beat itself; a named one keeps its own timing. */
const PLAIN = new Set(["", "dissolve", "wipe"]);

const wordsIn = (line, language) => {
  const t = String(line ?? "").replace(/\*/g, "").trim();
  if (!t) return 0;
  // Japanese, Chinese and Thai have no spaces: about two and a half letters are read like one word.
  return noSpaces(language) ? Math.ceil(t.replace(/\s/g, "").length / 2.5) : t.split(/\s+/).length;
};

/** How long a whole line should stand: a second, and a quarter more for each word after the third (at most 2.5 s). */
export const readHold = (words) => (words ? Math.min(2.5, 1 + 0.25 * Math.max(0, words - 3)) : 0);

/** Seconds into its beat at which the whole line is on screen. The opening line stands there from the first frame. */
export function landsAt(beat, first, language) {
  const n = wordsIn(beat.onScreen, language);
  // The words the line waits for (the same limits as the template's word-locks.js: one said later than that doesn't hold the line up).
  let said = 0;
  let before = null;
  for (const at of (beat.locks ?? []).filter((l) => l.from !== "kicker").map((l) => Number(l.at) - Number(beat.start) - VOICE_LEAD).filter(Number.isFinite).sort((a, b) => a - b)) {
    if (at > (before === null ? 0.15 + FIRST_WAIT + WORD_IN * Math.max(0, n - 1) : before + MAX_WAIT)) continue;
    before = at;
    said = at + VOICE_LEAD + 0.35;
  }
  return first ? 0 : Math.max(FIRST_IN + WORD_IN * Math.max(0, n - 1) + (beat.kicker ? 0.15 : 0), said);
}

/**
 * Shots that open as something else first (a jigsaw, a stamp, a crop box): the line waits until the picture stands, so many
 * seconds in. The same numbers as the template's. On a 4 s beat a line of five words then stood whole for barely a second.
 */
export const OPENS_SLOWLY = { puzzle: 1.7, stamp: 1.5, crop: 1.35, peekopen: 1.3, filmstrip: 1.2, reveal: 1, unwrap: 1 };
/** A little short of the full reading time is still read. */
const NEARLY = 0.25;

/** The plain shot where a slow one leaves its line too little time to be read; after the voice has set the lengths. */
export function readableShots(full) {
  const data = full?.data ?? {};
  if (full?.template !== "director" || data.lookWorld || data.pattern || !Array.isArray(data.beats)) return full;
  let moved = false;
  const beats = data.beats.map((b, i) => {
    const wait = OPENS_SLOWLY[b?.recipe];
    const n = wordsIn(b?.onScreen, data.language);
    // The opening line stands there from the first frame, whatever the shot does.
    if (!wait || !b.media || !n || i === 0) return b;
    const needs = landsAt(b, false, data.language) - 0.15 + wait + readHold(n) + EXIT;
    if (needs <= Number(b.seconds) + NEARLY) return b;
    moved = true;
    return { ...b, recipe: "drift" };
  });
  return moved ? { ...full, data: { ...data, beats } } : full;
}

/** The video's one hard cut (Pulse marks the turn); the same rule as TURNS in the Director template. */
export const isTurnCut = (b, prev) =>
  !!(b?.turnCut === true && !b.split && b.media && prev?.media && b.media !== prev.media && ["drift", "macro"].includes(b.recipe || "drift") && ["", "dissolve", "cut"].includes(String(b.transition ?? "")));

/** Gives a photo a later start (`picLead`) where the line before it would otherwise leave before it can be read. */
export function holdLines(full) {
  const data = full.data ?? {};
  const beats = data.beats ?? [];
  // The other picture worlds and a whole-video pattern draw and time their lines themselves.
  const onBeat = ON_THE_BEAT.has(data.lookWorld);
  if (full.template !== "director" || (data.lookWorld && !onBeat) || data.pattern) return full;
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  let moved = false;
  const out = beats.map((b, i) => {
    const prev = beats[i - 1];
    // The story's turn (beat.turnCut) is a hard cut: the photo starts on its beat, with a line before it or without one.
    if (!onBeat && isTurnCut(b, prev) && kinds[b.media] === "image" && kinds[prev.media] === "image") {
      moved = true;
      return { ...b, picLead: 0 };
    }
    // A cut on the music's beat, with a line before it or without one. (A clip lies over the next photo until its own end, so that cut is on the beat already.)
    if (!onBeat && b?.onBeat && prev?.media !== b.media && kinds[b.media] === "image" && kinds[prev?.media] !== "video" && !b.split && b.recipe !== "unwrap" && PLAIN.has(String(b.transition ?? ""))) {
      moved = true;
      return { ...b, picLead: ON_BEAT_LEAD };
    }
    if (!b || !prev?.onScreen || kinds[b.media] !== "image" || b.split || b.recipe === "unwrap") return b;
    if (!PLAIN.has(String(b.transition ?? "")) || kinds[prev.media] === "video") return b;
    // A running gag's frame again: the same photo, so it cuts on its beat and the line before it stays to the end.
    if (b.again && prev.again && b.media === prev.media) {
      moved = true;
      return { ...b, picLead: 0 };
    }
    if (onBeat) {
      moved = true;
      return { ...b, picLead: LEAD_MIN };
    }
    const spare = Number(prev.seconds) - EXIT - landsAt(prev, i === 1, data.language) - readHold(wordsIn(prev.onScreen, data.language));
    const lead = Math.round(Math.min(LEAD, Math.max(LEAD_MIN, spare)) * 100) / 100;
    if (!(lead < LEAD)) return b;
    moved = true;
    return { ...b, picLead: lead };
  });
  return moved ? { ...full, data: { ...data, beats: out } } : full;
}
