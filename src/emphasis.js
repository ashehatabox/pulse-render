// The *emphasis* word of an on-screen line, in the one shape every drawing reads.
//
// The plan marks the word that matters with asterisks. The Looks and most text animations go through a line word by
// word and know `*word*` with . , ! ? ; : after it, nothing else. So two marked words ("Can I just *walk in*?", seen in
// past renders) or a mark next to other characters ("*loaf*'s", "(*fresh*)", the Arabic question mark) printed their
// asterisks on screen in kinetic type, bold minimal, designed board and the video essay, and lost the emphasis on the
// plain cards. Effects like the circle and the highlight draw round one word, so one word is what they get.
// Done here, once, so it holds for every Look and for plans made before it.

/** The shape the drawings read. */
const READS = /^\*([^*]+)\*[.,!?;:]*$/;
/** Scripts written without spaces: a "word" there is the whole line, so a mark inside one can't be drawn. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const letters = (w) => (w.match(/[\p{L}\p{N}\p{M}]/gu) ?? []).length;

/** The word of a marked phrase that carries it: one with a number, else the longest (the later one when equal). */
function carrier(words) {
  let best = 0;
  const weight = (w) => letters(w) + (/\p{N}/u.test(w) ? 100 : 0);
  words.forEach((w, i) => {
    if (weight(w) >= weight(words[best])) best = i;
  });
  return best;
}

/** One line with each mark on a single whole word, or without it where no drawing could show it. Pure. */
export function tidyEmphasis(line) {
  if (typeof line !== "string" || !line.includes("*")) return line;
  // A marked phrase keeps its mark on the word that carries it; a lone asterisk is nobody's emphasis.
  const one = line.replace(/\*([^*]*)\*|\*/g, (_all, phrase) => {
    if (!phrase?.trim()) return phrase ?? "";
    const parts = phrase.split(/(\s+)/);
    const at = parts.map((p, i) => (letters(p) ? i : -1)).filter((i) => i >= 0);
    if (!at.length) return phrase;
    const k = at[carrier(at.map((i) => parts[i]))];
    return parts.map((p, i) => (i === k ? `*${p}*` : p)).join("");
  });
  return one
    .split(/(\s+)/)
    .map((w) => {
      if (!w.includes("*") || READS.test(w)) return w;
      const plain = w.replace(/\*/g, "");
      const marked = /\*([^*]+)\*/.exec(w)?.[1] ?? "";
      // "*loaf*'s", "(*fresh*)" and "*word*؟" take the whole word; a mark deep inside a longer one is dropped.
      if (UNSPACED.test(plain) && plain !== marked) return plain;
      // One half of a joined word ("hand-*scored*") is the whole word too: it stands as one on screen.
      const half = /[-\u2010\u2011\u2013/]\*[^*]+\*|\*[^*]+\*[-\u2010\u2011\u2013/]/u.test(w);
      if (!half && letters(plain) - letters(marked) > 3) return plain;
      const [, body, end] = /^(.*?)([.,!?;:]*)$/su.exec(plain);
      return body ? `*${body}*${end}` : plain;
    })
    .join("");
}

/** The spec with every beat's line tidied (the same spec when nothing needed it). Pure. */
export function tidyLines(spec) {
  const beats = spec?.data?.beats;
  if (!Array.isArray(beats)) return spec;
  let changed = false;
  const out = beats.map((b) => {
    if (!b || typeof b.onScreen !== "string") return b;
    const onScreen = tidyEmphasis(b.onScreen);
    if (onScreen === b.onScreen) return b;
    changed = true;
    return { ...b, onScreen };
  });
  return changed ? { ...spec, data: { ...spec.data, beats: out } } : spec;
}
