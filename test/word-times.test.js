import { test } from "node:test";
import assert from "node:assert/strict";
import { beatLocks, lockWords, normWord, sameWord, screenWords, speechPauses, stressOf } from "../src/word-locks.js";

// Word times as the sound layer records them (faster-whisper laid on the script), two beats.
const WORDS = [
  { w: "Every", start: 0.15, end: 0.42, beat: 0 },
  { w: "loaf", start: 0.42, end: 0.71, beat: 0 },
  { w: "is", start: 0.71, end: 0.8, beat: 0 },
  { w: "scored", start: 0.8, end: 1.18, beat: 0 },
  { w: "by", start: 1.18, end: 1.3, beat: 0 },
  { w: "hand.", start: 1.3, end: 1.72, beat: 0 },
  { w: "We", start: 3.25, end: 3.4, beat: 1 },
  { w: "bake", start: 3.4, end: 3.66, beat: 1 },
  { w: "12", start: 3.66, end: 4.05, beat: 1 },
  { w: "loaves", start: 4.05, end: 4.5, beat: 1 },
  { w: "before", start: 4.5, end: 4.8, beat: 1 },
  { w: "dawn.", start: 4.8, end: 5.3, beat: 1 },
];

test("normWord and sameWord: punctuation, case, possessive and plural", () => {
  assert.equal(normWord("Noon?"), "noon");
  assert.equal(normWord("baker's"), "baker");
  assert.equal(normWord("*golden*."), "golden");
  assert.ok(sameWord("loaf", "loaf"));
  assert.ok(sameWord("bun", "buns") === true);
  assert.ok(sameWord("box", "boxes"));
  assert.ok(!sameWord("a", "as"));
  assert.ok(!sameWord("loaf", "loaves"), "irregular plurals don't match (never guessed)");
});

test("screenWords: drops joining and short words, keeps numbers, marks the *accent*", () => {
  const w = screenWords("Scored by *hand*.", "en");
  assert.deepEqual(w.map((x) => [x.text, x.accent]), [["Scored", false], ["hand", true]]);
  assert.deepEqual(screenWords("12 loaves before *the first light*", "en").map((x) => [x.n, x.accent]), [["12", false], ["loaves", false], ["before", false], ["first", true], ["light", true]]);
  assert.deepEqual(screenWords("今日のパン", "ja"), [], "languages without spaces get no locks for now");
});

test("beatLocks: on-screen words lock to the time they are heard, in order", () => {
  const locks = beatLocks({ onScreen: "Scored by *hand*.", kicker: "Every loaf" }, WORDS.filter((w) => w.beat === 0), "en");
  assert.deepEqual(locks, [
    { text: "Every", w: "Every", at: 0.15, end: 0.42, kind: "word", from: "kicker" },
    { text: "loaf", w: "loaf", at: 0.42, end: 0.71, kind: "word", from: "kicker" },
    { text: "Scored", w: "scored", at: 0.8, end: 1.18, kind: "word", from: "onScreen" },
    { text: "hand", w: "hand.", at: 1.3, end: 1.72, kind: "accent", from: "onScreen" },
  ]);
});

test("beatLocks: a word on screen that is never said gets no lock (nothing invented)", () => {
  const locks = beatLocks({ onScreen: "Sourdough since 1998" }, WORDS.filter((w) => w.beat === 1), "en");
  assert.deepEqual(locks, []);
});

test("stressOf: a number first, then the accent word, then the longest word", () => {
  assert.deepEqual(stressOf([{ text: "loaves", w: "loaves", at: 4.05, end: 4.5, kind: "word" }, { text: "12", w: "12", at: 3.66, end: 4.05, kind: "number" }]), { w: "12", at: 3.66, end: 4.05 });
  assert.deepEqual(stressOf([{ text: "Scored", w: "scored", at: 0.8, end: 1.18, kind: "word" }, { text: "hand", w: "hand.", at: 1.3, end: 1.72, kind: "accent" }]), { w: "hand.", at: 1.3, end: 1.72 });
  assert.deepEqual(stressOf([{ text: "bake", w: "bake", at: 3.4, end: 3.66, kind: "word" }, { text: "before", w: "before", at: 4.5, end: 4.8, kind: "word" }]), { w: "before", at: 4.5, end: 4.8 });
  assert.equal(stressOf([]), null);
});

test("lockWords: every beat gets locks, stress and its spoken span; a silent beat gets none", () => {
  const beats = [
    { start: 0, seconds: 3, onScreen: "Scored by *hand*." },
    { start: 3, seconds: 3, onScreen: "12 loaves before dawn" },
    { start: 6, seconds: 2.5, visual: "end", onScreen: "Order ahead" },
  ];
  const out = lockWords(beats, WORDS, "en");
  assert.equal(out.length, 3);
  assert.deepEqual(out[1].locks.map((l) => [l.text, l.at, l.kind]), [["12", 3.66, "number"], ["loaves", 4.05, "word"], ["before", 4.5, "word"], ["dawn", 4.8, "word"]]);
  assert.deepEqual(out[1].stress, { w: "12", at: 3.66, end: 4.05 });
  assert.deepEqual(out[1].said, { start: 3.25, end: 5.3 });
  assert.deepEqual(out[2], { ...beats[2], locks: [], stress: null, said: null });
  assert.equal(out[0].start, 0, "the beat's own fields are kept");
  // Each lock lands inside its beat.
  for (const [i, b] of out.entries()) for (const l of b.locks) assert.ok(l.at >= b.start && l.at < b.start + b.seconds, `beat ${i} lock ${l.text}`);
});

test("lockWords: the same word twice on screen locks to two different heard words", () => {
  const words = [
    { w: "Bake,", start: 0.1, end: 0.4, beat: 0 },
    { w: "rest,", start: 0.6, end: 0.9, beat: 0 },
    { w: "bake", start: 1.1, end: 1.4, beat: 0 },
  ];
  const [b] = lockWords([{ start: 0, seconds: 2, onScreen: "Bake, rest, bake" }], words, "en");
  assert.deepEqual(b.locks.map((l) => l.at), [0.1, 0.6, 1.1]);
});

test("speechPauses: gaps of 0.35 s or more between words are natural cut points", () => {
  assert.deepEqual(speechPauses(WORDS), [{ start: 1.72, end: 3.25, seconds: 1.53 }]);
  assert.deepEqual(speechPauses(WORDS, 2), []);
  assert.deepEqual(speechPauses([]), []);
});
