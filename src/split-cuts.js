// Split cuts (Video styles scout find S22, worker side).
//
// Editors rarely cut sound and picture at the same instant. On an L-cut the
// next picture arrives while the last words of a line still play; on a J-cut
// the next line starts and its picture follows. The brain asks for one with
// `beat.seam.av` { kind: straight | j | l, offset: 0.3–0.8 } on the beat being
// cut into; this module moves only the PICTURE cut. No sound moves, so the
// voice, captions, ducking and the video's length stay exactly as they were.
//
//   - the cut lands between two spoken words, never inside one, and a real
//     little pause near the asked offset wins over a tight word gap;
//   - an on-screen word keeps its picture: an L-cut waits until the outgoing
//     beat's last shown word has been said, a J-cut comes before the incoming
//     beat's first shown word;
//   - an L-cut needs a line that runs to the cut: a beat that stands on after its
//     line, so its words can be read, isn't cut back to where the voice stopped;
//   - a beat with a drawing to read on it (a list, tags, a date, a place) keeps
//     its whole time;
//   - a named transition keeps its own timing around the beat, so it stays straight;
//   - when no clean place exists the cut stays straight.
//
// A moved beat carries `split` { kind, from, to }: where the cut was and is.
// Based on the ideas in "Micro-Edits" (arXiv 2610.40653, CC BY 4.0).
import { noSpaces } from "./lang.js";

const fix = (n) => Math.round(n * 1000) / 1000;

/** Transitions whose picture changes on the beat itself (the plain dissolve and the brand wipe). */
const PLAIN = new Set(["", "dissolve", "wipe"]);

/** Offsets in seconds; `reach` is how far from the asked offset a word gap may be. */
export const SPLIT = { min: 0.3, max: 0.8, fallback: 0.45, reach: 0.25, keep: 1.2, lockLead: 0.1, tail: 0.7 };

/** Something on the photo that takes the beat's whole time to draw and read. */
const reads = (b) => Boolean(b.checklist || b.chips || b.calendar || b.pin || b.timeline || b.leader || b.define || b.ask || b.poll || b.badge || b.credits);

/** The asked split of a beat, or null for a straight cut. */
export function splitOf(beat) {
  const av = beat?.seam?.av;
  if (!av || (av.kind !== "j" && av.kind !== "l")) return null;
  const asked = Number(av.offset);
  return { kind: av.kind, offset: Math.min(SPLIT.max, Math.max(SPLIT.min, asked > 0 ? asked : SPLIT.fallback)) };
}

/** The places between spoken words where a cut is clean: [{ t, gap }]. */
export function wordGaps(words = []) {
  const out = [];
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    if (gap < -0.001) continue; // the words overlap: any cut here is inside one
    if (words[i].guess || words[i - 1].guess) continue; // where this word starts or ends was worked out, not heard
    out.push({ t: fix(words[i - 1].end + gap / 2), gap: fix(Math.max(0, gap)) });
  }
  return out;
}

/** The gap nearest the target inside [lo, hi]; a longer pause counts as up to 0.15 s nearer. */
function nearest(gaps, target, lo, hi) {
  let best = null;
  let cost = Infinity;
  for (const g of gaps) {
    if (g.t < lo || g.t > hi || Math.abs(g.t - target) > SPLIT.reach) continue;
    const c = Math.abs(g.t - target) - Math.min(0.15, g.gap * 0.5);
    if (c < cost) {
      cost = c;
      best = g;
    }
  }
  return best;
}

/**
 * Moves the picture cuts that ask for it. `beats` are timed and carry their
 * `locks` (word-locks.js); `words` carry their `beat`. `guessed` is the set of
 * beats whose word times are spread by length rather than heard: a cut there
 * could land inside a word, so they stay straight, as do languages without
 * spaces, a cut already snapped to the music, and the end card.
 */
export function splitCuts(beats = [], words = [], { language = "", guessed = new Set() } = {}) {
  if (noSpaces(language)) return beats;
  const out = beats.map((b) => ({ ...b }));
  for (let i = 1; i < out.length; i++) {
    const ask = splitOf(out[i]);
    if (!ask || out[i].onBeat || out[i].visual === "end" || !PLAIN.has(String(out[i].transition ?? ""))) continue;
    const prev = out[i - 1];
    const cur = out[i];
    const speaker = ask.kind === "l" ? i - 1 : i;
    if (guessed.has(speaker)) continue;
    const said = words.filter((w) => w.beat === speaker);
    if (said.length < 2 || reads(ask.kind === "l" ? prev : cur)) continue;
    if (ask.kind === "l" && cur.start - said.at(-1).end > SPLIT.tail) continue;
    const end = cur.start + cur.seconds;
    let lo = prev.start + SPLIT.keep;
    let hi = end - SPLIT.keep;
    let target;
    if (ask.kind === "l") {
      target = said.at(-1).end - ask.offset;
      hi = Math.min(hi, cur.start);
      for (const l of prev.locks ?? []) lo = Math.max(lo, l.end);
    } else {
      target = said[0].start + ask.offset;
      lo = Math.max(lo, cur.start);
      for (const l of cur.locks ?? []) hi = Math.min(hi, l.at - SPLIT.lockLead);
    }
    const at = nearest(wordGaps(said), target, lo, hi);
    if (!at) continue;
    out[i] = { ...cur, start: at.t, seconds: fix(end - at.t), split: { kind: ask.kind, from: fix(cur.start), to: at.t } };
    out[i - 1] = { ...prev, seconds: fix(at.t - prev.start) };
  }
  return out;
}
