// Puts what the voice said beside what was written, word by word.
//
// The word reader hears the same line in its own spelling: "24-hour" comes back as "24" and "hour", "Bake Book" as
// "Bakebook", "$4.50" in two pieces, "Twenty-four" as "24". One such word used to change the count, and then every word
// of that line got a guessed time (the line's length shared out by letters), so captions and the reveals that wait for a
// word ran beside the voice. On 45 lines read by two voices this was 27 of 90. Here the two are lined up instead: words
// that match keep the time they were heard at, and only a word with no match is guessed, between its neighbours.
//
// The same comparison says when the voice left a word out or said another one (a name, a figure): `misreadGate`.
import { noSpaces, splitWords } from "./lang.js";
import { alike } from "./read-back.js";

const fix = (n) => Number(n.toFixed(3));

// The reader mixes up breathed and plain Hindi consonants ("घंटे" came back as "गंटे", "सिर्फ" as "सिर्प"), and with its
// vowel signs off a short word is only two or three letters, so one mix-up lost it.
const BREATH = Object.fromEntries([..."खकघगछचझजठटढडथतधदफपभबशसषसणनवब".matchAll(/(.)(.)/gu)].map((m) => [m[1], m[2]]));
const letters = (s) => String(s ?? "").normalize("NFKD").replace(/\p{M}/gu, "").replace(/[ख-ष]/gu, (c) => BREATH[c] ?? c).toLowerCase().replace(/%/g, "percent").replace(/&/g, "and").replace(/[^\p{L}\p{N}]+/gu, "");

const UNITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
/** "twentyfour" → "24": the reader writes figures where the script may have words. Up to ninety-nine; longer ones are matched in pieces or guessed. */
const FIGURES = new Map([...UNITS.map((w, i) => [w, String(i)]), ...TENS.flatMap((t, i) => [[t, String((i + 2) * 10)], ...UNITS.slice(1, 10).map((u, k) => [t + u, String((i + 2) * 10 + k + 1)])])]);
const plain = (s) => FIGURES.get(s) ?? s;
const hasDigit = (s) => /\p{N}/u.test(s);

/** Joined words on one side and on the other: how surely they are the same, 0 to 1. Figures have to be exactly the same. */
export function likeness(a, b) {
  if (!a || !b) return 0;
  const [x, y] = [plain(a), plain(b)];
  if (x === y) return 1;
  if (hasDigit(x) || hasDigit(y)) return 0;
  return alike(x, y);
}

/** Two words of a line are taken as the same from here on. */
const SAME = 0.6;
/** At most this many words on one side stand for one on the other ("416" "-555" "-0199"). */
const PIECES = 4;

/**
 * Lines the written words up with the heard ones, in order: [{ from, to, start, end, sure }] where from–to are written
 * words (inclusive) and start/end the time they were heard. Written words in no pair were not recognised.
 */
export function pairWords(written, heard) {
  const w = written.map(letters);
  const h = heard.map((x) => letters(x.w));
  const [n, m] = [w.length, h.length];
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const step = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      let top = -1;
      let how = null;
      const take = (score, move) => {
        if (score > top + 1e-9) [top, how] = [score, move];
      };
      for (let a = 1; a <= PIECES && i + a <= n; a++) {
        for (let b = 1; b <= PIECES && j + b <= m; b++) {
          const [x, y] = [w.slice(i, i + a).join(""), h.slice(j, j + b).join("")];
          const s = likeness(x, y);
          // Several words for several only when the letters are the same ("5:30 a.m." / "5" ".30am").
          if (a > 1 && b > 1 && s < 1) continue;
          // A pair is worth the letters it explains, so "Bake Book" / "Bakebook" beats "Book" on its own, and a clean match beats one that swallows its neighbour.
          if (s >= SAME) take(best[i + a][j + b] + s * (x.length + y.length) - 0.1 * (a + b - 2), [a, b, s]);
        }
      }
      if (i < n) take(best[i + 1][j], [1, 0]);
      if (j < m) take(best[i][j + 1], [0, 1]);
      best[i][j] = top;
      step[i][j] = how;
    }
  }
  const pairs = [];
  for (let i = 0, j = 0; i < n || j < m; ) {
    const [a, b, s] = step[i][j];
    if (s) pairs.push({ from: i, to: i + a - 1, start: heard[j].start, end: heard[j + b - 1].end, sure: s, heard: [j, j + b - 1] });
    i += a;
    j += b;
  }
  return pairs;
}

/** Shares a stretch of time among words by their length. */
function share(words, from, to) {
  const weight = words.map((w) => [...w].length + 1);
  const sum = weight.reduce((a, b) => a + b, 0) || 1;
  let t = from;
  return words.map((w, i) => {
    const d = (Math.max(0, to - from) * weight[i]) / sum;
    const out = { w, start: t, end: t + d };
    t += d;
    return out;
  });
}

/** Below this share of matched words the reader heard something else altogether, and one even spread is the fairer guess. */
const ENOUGH = 0.4;

/**
 * The script's words with the times they were spoken: [{ w, start, end, guess? }]. `guess` marks a word that wasn't
 * recognised and stands between its neighbours. `lineSeconds` is the line's length, for a line nothing was heard in.
 */
export function placeWords(text, heard = [], lineSeconds = 0, language = "") {
  const words = splitWords(text, language);
  if (!words.length) return [];
  const spread = () => {
    const from = heard.length ? heard[0].start : 0;
    const to = heard.length ? heard.at(-1).end : lineSeconds || words.length * 0.4;
    return share(words, from, to).map((w) => ({ w: w.w, start: fix(w.start), end: fix(w.end), guess: true }));
  };
  if (!heard.length) return spread();
  // Words cut out of a line without spaces fall where the segmenter likes, not where the reader does.
  const pairs = noSpaces(language) ? [] : pairWords(words, heard);
  const matched = pairs.reduce((n, p) => n + p.to - p.from + 1, 0);
  if (matched < words.length * ENOUGH) {
    if (heard.length !== words.length) return spread();
    return words.map((w, i) => ({ w, start: fix(heard[i].start), end: fix(Math.max(heard[i].end, heard[i].start + 0.05)) }));
  }
  const out = [];
  let next = 0; // first written word not placed yet
  let used = 0; // first heard word not used yet
  const gap = (upTo, heardTo) => {
    if (next >= upTo) return;
    const some = words.slice(next, upTo);
    const between = heard.slice(used, heardTo);
    // Something else was heard there: as many words as are missing take those times, else they share the stretch.
    if (between.length === some.length) some.forEach((w, i) => out.push({ w, start: between[i].start, end: between[i].end, guess: true }));
    else {
      const from = between[0]?.start ?? (used ? heard[used - 1].end : 0);
      const to = between.at(-1)?.end ?? heard[heardTo]?.start ?? Math.max(from, lineSeconds || from);
      share(some, from, to).forEach((w) => out.push({ ...w, guess: true }));
    }
  };
  for (const p of pairs) {
    gap(p.from, p.heard[0]);
    share(words.slice(p.from, p.to + 1), p.start, p.end).forEach((w) => out.push(w));
    next = p.to + 1;
    used = p.heard[1] + 1;
  }
  gap(words.length, heard.length);
  // An address is one written word and up to eight spoken ones ("… dot C A slash menu"): it lasts until its last part is said.
  out.forEach((w, i) => {
    if (w.guess || !/[@/]|[\p{L}\p{N}]\.\p{L}/u.test(w.w)) return;
    const next = out[i + 1]?.start ?? Infinity;
    const said = heard.filter((h) => h.start >= w.end - 0.02 && h.end <= next + 0.02).at(-1);
    if (said) w.end = said.end;
  });
  // In order, and each on screen for at least a moment.
  let t = 0;
  return out.map((w) => {
    const start = Math.max(t, w.start);
    t = start;
    return { w: w.w, start: fix(start), end: fix(Math.max(w.end, start + 0.05)), ...(w.guess ? { guess: true } : {}) };
  });
}

/** The figures in a line as one run of digits, number words up to ninety-nine read as figures. */
const digitsOf = (words) => words.flatMap((w) => String(w).split(/[^\p{L}\p{N}]+/u)).map((p) => plain(letters(p)).replace(/\D+/g, "")).join("");

/**
 * What a made voice didn't say as written, or null: { kind, word?, at } with `at` in the line's own time. Only faults the
 * word reader can be trusted on: another line altogether, a line that stops early, words that aren't in the script (a voice
 * that reads its instructions aloud), and a figure nobody hears. One odd word is as likely the reader's ear as the voice's,
 * so names and single words are left alone. `spoken` is the line as the voice got it (sayable.js).
 */
export function misread(spoken, heard = [], language = "") {
  const words = splitWords(spoken, language);
  if (words.length < 3 || noSpaces(language)) return null;
  if (!heard.length) return { kind: "silent", at: 0 };
  const pairs = pairWords(words, heard);
  const matched = pairs.reduce((n, p) => n + p.to - p.from + 1, 0);
  // Right as far as it goes, then nothing: cut short, however early.
  const last = pairs.at(-1);
  if (last && matched >= 2 && words.length - 1 - last.to >= 3 && heard.length - 1 - last.heard[1] <= 1) return { kind: "short", word: words[last.to], at: fix(last.end) };
  if (matched < words.length * ENOUGH) return { kind: "other", at: fix(heard[0].start) };
  let used = -1;
  let from = -1;
  for (const p of [...pairs, { from: words.length, heard: [heard.length] }]) {
    const more = p.heard[0] - used - 1;
    const missing = p.from - from - 1;
    if (more >= 4 && more >= missing + 4) return { kind: "extra", word: heard.slice(used + 1, used + 4).map((h) => h.w).join(" "), at: fix(heard[used + 1].start) };
    used = p.heard[1];
    from = p.to;
  }
  const said = digitsOf(heard.map((h) => h.w));
  for (let i = 0; i < words.length; i++) {
    // "2-for-1" and "1st" come back in words; a bare figure doesn't change its value.
    if (!hasDigit(words[i]) || /\p{L}/u.test(words[i]) || pairs.some((p) => i >= p.from && i <= p.to)) continue;
    const want = digitsOf([words[i]]);
    if (!said.includes(want)) return { kind: "figure", word: words[i].replace(/[.,!?;:]+$/, ""), at: fix(pairs.filter((p) => p.to < i).at(-1)?.end ?? heard[0].start) };
  }
  return null;
}

const SAYS = {
  silent: () => "nothing is heard where the voice should speak",
  other: () => "the voice says something other than the line",
  short: (m) => `the voice stops after "${m.word}"`,
  extra: (m) => `the voice says words that aren't in the line ("${m.word}…")`,
  figure: (m) => `"${m.word}" isn't heard as written`,
};

/** The gate (a note, never a failure): `said` = [{ beat, at, kind, word? }], or null when no made voice was compared. */
export function saidGate(said) {
  if (!Array.isArray(said)) return null;
  if (!said.length) return { id: "voice-said", pass: true, soft: true };
  const note = said.slice(0, 3).map((m) => `${m.at}s ${SAYS[m.kind]?.(m) ?? "the voice differs from the line"}`).join("; ");
  return { id: "voice-said", pass: false, soft: true, note: `Listen to the voice: at ${note}.`, at: said.map((m) => m.at) };
}

/** The line can be heard as it was written or as the voice was given it (a phone number figure by figure): either is right. */
export function misreadLine(text, spoken, heard, language = "") {
  const asWritten = misread(text, heard, language);
  if (!asWritten || spoken === text) return asWritten;
  return misread(spoken, heard, language) && asWritten;
}
