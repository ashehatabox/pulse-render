// Text cards inside Looks that are built on photos (Video styles run 19).
//
// Liquid glass and 3D showcase go through the beats that have a photo of their own and draw a line on each. A plain text
// card has none, so it was skipped: the photo before it stayed up with its old words while the voice said the next line,
// and captions are off on text cards, so that line was nowhere on screen (full render, 2026-12-23). Both Looks do know
// what to do with a text card that has a photo: a frosted room, or a view down the hall, with the line large in the
// middle. So a card without one borrows the photo beside it.
//
// A video with no photo at all can't be helped this way; look-guard.js keeps these Looks off it.

/** Looks (by their `world`) that only draw beats with a photo. Take one out once it draws a bare card itself. */
const PHOTO_ONLY = new Set(["glass", "stage"]);

/** The spec with a neighbour's photo behind every bare text card, for the Looks that need one. Pure. */
export function lendPhotos(spec) {
  const beats = spec?.data?.beats;
  if (spec?.template !== "director" || !PHOTO_ONLY.has(spec.data?.lookWorld) || !Array.isArray(beats)) return spec;
  const images = new Set((spec.media ?? []).filter((m) => m.kind === "image" && !["logo", "frame"].includes(m.id)).map((m) => m.id));
  const own = beats.map((b) => (b && b.recipe !== "end" && b.visual !== "end" && images.has(b.media) ? b : null));
  let lent = false;
  const out = beats.map((b, i) => {
    if (!b || b.media || b.recipe !== "statement" || b.visual === "end" || !b.onScreen) return b;
    // The next photo first: the one before has just been seen in full.
    const from = own.slice(i + 1).find(Boolean) ?? own.slice(0, i).findLast(Boolean);
    if (!from) return b;
    lent = true;
    const { media, focusX, focusY } = from;
    return { ...b, media, ...(Number.isFinite(focusX) ? { focusX } : {}), ...(Number.isFinite(focusY) ? { focusY } : {}) };
  });
  return lent ? { ...spec, data: { ...spec.data, beats: out } } : spec;
}
