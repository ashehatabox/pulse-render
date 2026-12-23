import assert from "node:assert/strict";
import { test } from "node:test";

import { alike, captionAt, found, linesOf, plannedLines, readBack, readGate, readable, withoutCaption, wordsOf } from "../src/read-back.js";

/** Tesseract's TSV for lines of words: [[y (0-1), "words on it"], …]. */
const tsv = (lines, h = 1280) => ["level\tpage\tblock\tpar\tline\tword\tleft\ttop\twidth\theight\tconf\ttext", ...lines.flatMap(([y, text], l) => text.split(" ").map((w, i) => [5, 1, 1, 1, l + 1, i + 1, 10, Math.round(y * h) - 20, 80, 40, 90, w].join("\t")))].join("\n");

test("wordsOf: marks, case, accents and punctuation don't matter; one-letter words are left out, figures stay", () => {
  assert.deepEqual(wordsOf("Fold, then *wait* a day"), ["fold", "then", "wait", "day"]);
  assert.deepEqual(wordsOf("Crème brûlée: 3 left"), ["creme", "brulee", "3", "left"]);
  assert.deepEqual(wordsOf("hand-shaped"), ["hand", "shaped"]);
});

test("readable: only scripts the reader knows", () => {
  assert.equal(readable("Fold, then *wait*"), true);
  assert.equal(readable("خبز طازج"), false);
  assert.equal(readable("焼きたて"), false);
  assert.equal(readable(""), false);
  assert.equal(readable("Dirt"), false);
});

test("alike and found: a letter wrong, a word split or two joined still count; another word doesn't", () => {
  assert.equal(alike("gool", "cool") >= 0.74, true);
  assert.equal(alike("wait", "bake") >= 0.74, false);
  const lines = linesOf(tsv([[0.2, "LET ITCOOL"], [0.25, "FI RST"]]));
  assert.deepEqual(found(["let", "cool", "first"], lines), [true, true, true]);
  assert.deepEqual(found(["now", "stands"], lines), [false, false]);
});

test("the voice caption doesn't vouch for a headline that isn't there", () => {
  const groups = [{ start: 1, end: 2, words: [{ w: "the" }, { w: "dough" }, { w: "got" }, { w: "rushed." }] }];
  assert.equal(captionAt(groups, 1.5), "the dough got rushed.");
  assert.equal(captionAt(groups, 4), "");
  const words = wordsOf("The dough got *rushed*");
  const only = linesOf(tsv([[0.62, "the dough"], [0.66, "got rushed"]]));
  assert.equal(found(words, withoutCaption(only, captionAt(groups, 1.5))).some(Boolean), false);
  // With the headline up as well, only the caption goes.
  const both = linesOf(tsv([[0.2, "THE DOUGH GOT RUSHED"], [0.64, "the dough got rushed"]]));
  assert.equal(found(words, withoutCaption(both, captionAt(groups, 1.5))).every(Boolean), true);
  // A big line in the middle of the frame, with no caption up, stays.
  assert.equal(found(words, withoutCaption(only, "")).every(Boolean), true);
});

test("plannedLines: beats with a line, never the end card or another script", () => {
  const beats = [
    { start: 0, seconds: 2, visual: "photo", onScreen: "Why is it flat" },
    { start: 2, seconds: 2, visual: "photo", onScreen: "" },
    { start: 4, seconds: 2, visual: "text", onScreen: "خبز" },
    { start: 6, seconds: 3, visual: "end", onScreen: "Come by" },
  ];
  assert.deepEqual(plannedLines(beats).map((x) => x.beat), [0]);
  assert.deepEqual(plannedLines(undefined), []);
});

test("readGate: a note that names the moment, never a failure of the video", () => {
  assert.equal(readGate(null), null);
  assert.equal(readGate([]), null);
  assert.deepEqual(readGate([{ beat: 0, at: 1, share: 1 }]), { id: "lines-shown", pass: true, soft: true });
  const g = readGate([{ beat: 0, at: 1.2, share: 1 }, { beat: 1, at: 4.5, share: 0.25 }]);
  assert.equal(g.pass, false);
  assert.equal(g.soft, true);
  assert.deepEqual(g.at, [4.5]);
  assert.match(g.note, /4\.5s \(25% of its words\)/);
  assert.match(readGate([{ beat: 0, at: 1, share: 0 }, { beat: 1, at: 2, share: 0 }]).note, /None of the lines/);
});

test("readBack: looks again later in the beat, adds up what it sees, and says nothing without a reader", async () => {
  const beats = [
    { start: 0, seconds: 4, visual: "photo", onScreen: "Fold then wait" },
    { start: 4, seconds: 4, visual: "text", onScreen: "Ovens lie" },
  ];
  const seen = [];
  let at = 0;
  const runImpl = async (cmd, args) => {
    if (cmd === "ffmpeg") {
      at = Number(args[args.indexOf("-ss") + 1]);
      seen.push(at);
      return "";
    }
    // The first line comes in word by word; the second never shows.
    return tsv(at >= 4 ? [[0.5, "xx"]] : at > 3 ? [[0.2, "then wait"]] : [[0.2, "Fold"]]);
  };
  const read = await readBack("v.mp4", beats, { runImpl, ready: async () => true });
  assert.deepEqual(read, [{ beat: 0, at: 2.48, share: 1 }, { beat: 1, at: 6.48, share: 0 }]);
  assert.ok(seen.includes(3.28));
  assert.equal(await readBack("v.mp4", beats, { runImpl, ready: async () => false }), null);
  assert.equal(await readBack("v.mp4", beats, { runImpl: async () => { throw new Error("no"); }, ready: async () => true }), null);
});

test("readBack: a line on a card that is gone by a quarter of a long beat is still found", async () => {
  let at = 0;
  const runImpl = async (cmd, args) => {
    if (cmd === "ffmpeg") {
      at = Number(args[args.indexOf("-ss") + 1]);
      return "";
    }
    return tsv(at < 11.3 ? [[0.4, "Pick up Sunday"]] : [[0.5, "xx"]]);
  };
  const line = (seconds) => [{ start: 10, seconds, visual: "photo", onScreen: "Pick up Sunday" }];
  assert.equal((await readBack("v.mp4", line(7), { runImpl, ready: async () => true }))[0].share, 1);
});
