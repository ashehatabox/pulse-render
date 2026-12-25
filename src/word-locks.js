// Word-locked beats (Video styles E13, worker side).
//
// The sound layer already knows when every word is spoken (`audio.words`,
// faster-whisper times laid onto the script). This module ties those times to
// what each beat shows, so the Director can land a stamp, label, number or
// highlight on the word that says it, instead of at a fixed offset:
//
//   beat.locks  [{ text, w, at, end, kind, from }]  on-screen words heard in the beat
//               (`at`/`end` in video seconds; kind number | accent | word; from onScreen | kicker)
//   beat.stress { w, at, end } | null               the one word a punch-in may land on
//   beat.said   { start, end } | null               first and last spoken word in the beat
//   audio.pauses [{ start, end, seconds }]           gaps in the speech: natural cut points
//
// Only words that are both on screen and heard become locks, so nothing is
// invented. A template that doesn't read these fields renders as before.
import { splitWords, noSpaces, joinWord } from "./lang.js";

const fix = (n) => Math.round(n * 1000) / 1000;
const MAX_LOCKS = 6;

// Vowel points a writer adds and a word reader leaves out (Arabic, Hebrew). Hindi's vowel signs are part of the word: without
// them "की", "का" and "कि" were one word, and "नहीं" was too short to wait for its moment.
const POINTS = /[\u0591-\u05C7\u0610-\u061A\u064B-\u065F\u0670]/g;

/** Lower-case letters and digits only; "loaves'" → "loaves", "noon?" → "noon". */
export function normWord(w = "") {
  const s = String(w).toLowerCase().normalize("NFKC").replace(/[\u2019']s$/u, "").replace(POINTS, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  return s;
}

/** Two words are the same when equal, or one is the other plus a plural "s" / "es". */
export function sameWord(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  return s.length >= 3 && (l === `${s}s` || l === `${s}es`);
}

const isNumber = (w) => /\p{N}/u.test(w);

/**
 * The words of an on-screen line, each with `accent` when it sits inside
 * `*…*` (the Director's accent word). Short joining words are dropped: they
 * make poor stamps and match too often.
 */
export function screenWords(text = "", language = "") {
  if (!text || noSpaces(language)) return [];
  const out = [];
  let accent = false;
  for (const raw of splitWords(String(text), language)) {
    const opens = raw.startsWith("*");
    const closes = raw.replace(/[.,!?;:…؟،؛。！？、]+$/u, "").endsWith("*");
    if (opens) accent = true;
    const n = normWord(raw);
    const keep = n && (isNumber(n) || (n.length >= 3 && !joinWord(n, language)));
    if (keep) out.push({ text: raw.replace(/\*/g, "").replace(/[.,!?;:…؟،؛。！？、]+$/u, ""), n, accent });
    if (closes) accent = false;
  }
  return out;
}

/**
 * Locks for one beat: each on-screen (then kicker) word is matched, in order,
 * to the first heard word of the beat with the same spelling after the last
 * match. Returns the locks sorted by time.
 */
export function beatLocks(beat = {}, spoken = [], language = "") {
  const heard = spoken.map((w) => ({ ...w, n: normWord(w.w) }));
  const locks = [];
  const used = new Set();
  for (const [from, text] of [["onScreen", beat.onScreen], ["kicker", beat.kicker]]) {
    let after = -1;
    for (const s of screenWords(text, language)) {
      const i = heard.findIndex((h, k) => k > after && !used.has(k) && sameWord(h.n, s.n));
      if (i < 0) continue;
      used.add(i);
      after = i;
      const kind = isNumber(s.n) ? "number" : s.accent ? "accent" : "word";
      locks.push({ text: s.text, w: heard[i].w, at: fix(heard[i].start), end: fix(heard[i].end), kind, from });
    }
  }
  return locks.sort((a, b) => a.at - b.at).slice(0, MAX_LOCKS);
}

/**
 * The one word a punch-in may land on (at most one per beat): a number, else
 * the accent word, else the longest on-screen word that is heard; null when
 * nothing on screen is said.
 */
export function stressOf(locks = []) {
  const pick = locks.find((l) => l.kind === "number") ?? locks.find((l) => l.kind === "accent") ?? [...locks].sort((a, b) => b.text.length - a.text.length || a.at - b.at)[0];
  return pick ? { w: pick.w, at: pick.at, end: pick.end } : null;
}

/** Gaps of at least `min` seconds between spoken words (and none at the very start). */
export function speechPauses(words = [], min = 0.35) {
  const out = [];
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    if (gap >= min) out.push({ start: fix(words[i - 1].end), end: fix(words[i].start), seconds: fix(gap) });
  }
  return out;
}

/**
 * Adds `locks`, `stress` and `said` to every beat from the video's word times
 * (each word carries the `beat` whose line or clip it was spoken in).
 */
export function lockWords(beats = [], words = [], language = "") {
  return beats.map((b, i) => {
    const spoken = words.filter((w) => w.beat === i);
    const locks = beatLocks(b, spoken, language);
    return {
      ...b,
      locks,
      stress: stressOf(locks),
      said: spoken.length ? { start: fix(spoken[0].start), end: fix(spoken.at(-1).end) } : null,
    };
  });
}
