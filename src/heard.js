// Graphics made of the owner's own spoken words (Video styles S32; Pulse's heard-graphics.ts picks them).
//
// Pulse knows when a word is said in the owner's clip, not when it plays in the video: cuts move (clean-cuts.js) and
// beats are retimed to the sound. So `beat.graphic` arrives with clip times and leaves with video times, once the
// beats are final:
//
//   in   beat.graphic { kind count|list|name|callout, text, label?, value?, n?, items?, clipAt, clipEnd }
//   out  the same, plus { at, said, hold }   at = video seconds it opens, said = when its words end,
//                                            hold = seconds it may stay (to just before the beat leaves)
//
// A graphic whose words were cut away, or that can no longer be read, is taken off; a list goes as a whole.
const LEAD = 0.08; // opens a hair before the word
const TAIL = 0.25; // clear of the cut
const READ = { list: 0.6, other: 1 }; // a list stays up over the beats that say it
const fix = (n) => Math.round(n * 1000) / 1000;

export function placeGraphics(beats = []) {
  if (!beats.some((b) => b?.graphic)) return beats;
  const placed = beats.map((b) => {
    const g = b?.graphic;
    if (!g || typeof g.text !== "string" || !g.text) return null;
    const from = Number(b.from) || 0;
    const start = Number(b.start) + Number(g.clipAt) - from;
    const said = Number(b.start) + Number(g.clipEnd) - from;
    const end = Number(b.start) + Number(b.seconds);
    if (![start, said, end].every(Number.isFinite)) return null;
    // The word itself has to be in the cut; the beat's first word may start a few hundredths before it.
    if (start < Number(b.start) - 0.15 || said > end + 0.05) return null;
    const at = Math.max(Number(b.start), start - LEAD);
    const hold = end - TAIL - at;
    return hold >= (g.kind === "list" ? READ.list : READ.other) ? { ...g, at: fix(at), said: fix(said), hold: fix(hold) } : null;
  });
  const brokenList = beats.some((b, i) => b?.graphic?.kind === "list" && !placed[i]);
  return beats.map((b, i) => {
    if (!b?.graphic) return b;
    const { graphic: _g, ...rest } = b;
    const g = placed[i];
    return g && !(g.kind === "list" && brokenList) ? { ...rest, graphic: g } : rest;
  });
}
