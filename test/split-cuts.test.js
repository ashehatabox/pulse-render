import { test } from "node:test";
import assert from "node:assert/strict";

import { beatImages } from "../src/build.js";
import { SPLIT, splitCuts, splitOf, wordGaps } from "../src/split-cuts.js";

const w = (beat, ...rows) => rows.map(([w, start, end]) => ({ w, start, end, beat }));
// Two 4 s beats, each with a spoken line; a real little pause after "rests".
const words = [
  ...w(0, ["The", 0.15, 0.3], ["dough", 0.3, 0.7], ["rests", 0.7, 1.2], ["all", 1.8, 2.1], ["night", 2.1, 2.5], ["in", 2.62, 2.75], ["the", 2.75, 2.9], ["cold", 2.9, 3.4]),
  ...w(1, ["And", 4.15, 4.35], ["then", 4.4, 4.65], ["it", 4.7, 4.8], ["goes", 4.8, 5.1], ["into", 5.1, 5.5], ["fire", 5.5, 6.2]),
];
const beats = (av, o = {}) => [
  { start: 0, seconds: 4, visual: "photo", locks: o.prevLocks ?? [] },
  { start: 4, seconds: 4, visual: "photo", locks: o.locks ?? [], seam: { kind: "curve", dir: "left", av }, ...(o.beat ?? {}) },
];
const inWord = (t) => words.some((x) => t > x.start + 0.001 && t < x.end - 0.001);
const total = (bs) => bs.at(-1).start + bs.at(-1).seconds;

test("splitOf: only j and l count, the offset stays within 0.3 to 0.8 s", () => {
  assert.equal(splitOf({}), null);
  assert.equal(splitOf({ seam: { av: { kind: "straight", offset: 0 } } }), null);
  assert.deepEqual(splitOf({ seam: { av: { kind: "j", offset: 2 } } }), { kind: "j", offset: SPLIT.max });
  assert.deepEqual(splitOf({ seam: { av: { kind: "l" } } }), { kind: "l", offset: SPLIT.fallback });
});

test("wordGaps: overlapping words leave no clean place", () => {
  assert.deepEqual(wordGaps(w(0, ["a", 0, 1], ["b", 0.8, 1.4], ["c", 1.6, 2])), [{ t: 1.5, gap: 0.2 }]);
});

test("L-cut: the next picture arrives in a word gap while the line finishes; length and sound stay", () => {
  const out = splitCuts(beats({ kind: "l", offset: 0.8 }), words);
  assert.equal(out[1].start, 2.56);
  assert.ok(!inWord(out[1].start));
  assert.deepEqual(out[1].split, { kind: "l", from: 4, to: 2.56 });
  assert.equal(out[0].seconds, 2.56);
  assert.equal(total(out), 8);
});

test("J-cut: the next line starts over the old picture", () => {
  const out = splitCuts(beats({ kind: "j", offset: 0.5 }), words);
  assert.ok(out[1].start > 4.15 && out[1].start < 5.1);
  assert.ok(!inWord(out[1].start));
  assert.equal(out[1].split.kind, "j");
  assert.equal(total(out), 8);
});

test("a shown word keeps its picture: the cut stays straight when a lock is in the way", () => {
  const same = (o, kind) => assert.equal(splitCuts(beats({ kind, offset: 0.5 }, o), words)[1].start, 4);
  same({ prevLocks: [{ at: 2.9, end: 3.4 }] }, "l");
  same({ locks: [{ at: 4.15, end: 4.35 }] }, "j");
});

test("a beat that stands on after its line, or has a list to read, keeps its time", () => {
  // The line ends at 3.4 s. Up to a breath later the next picture may come in under it; a beat planned to 5.4 s was cut back by 2.8 s.
  const late = beats({ kind: "l", offset: 0.8 });
  late[0].seconds = 5.4;
  late[1].start = 5.4;
  assert.equal(splitCuts(late, words)[1].start, 5.4);
  for (const drawn of [{ checklist: ["Flour", "Salt"] }, { chips: ["a", "b"] }, { calendar: { month: "Dec", day: 6 } }, { pin: "Kitchener" }, { timeline: ["Mix", "Rest", "Bake"] }, { leader: [["Batard", "Daily"]] }, { define: { word: "Batard", means: "A loaf" } }]) {
    const l = beats({ kind: "l", offset: 0.8 });
    Object.assign(l[0], drawn);
    assert.equal(splitCuts(l, words)[1].start, 4);
    assert.equal(splitCuts(beats({ kind: "j", offset: 0.5 }, { beat: drawn }), words)[1].start, 4);
  }
});

test("a named transition keeps its own timing", () => {
  assert.equal(splitCuts(beats({ kind: "j", offset: 0.5 }, { beat: { transition: "whip" } }), words)[1].start, 4);
  assert.ok(splitCuts(beats({ kind: "j", offset: 0.5 }, { beat: { transition: "wipe" } }), words)[1].split);
});

test("beatImages: a split photo starts at its cut, with the one before it still under it", () => {
  const spec = { durationSeconds: 8, files: { p0: "a", p1: "b" }, media: [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }] };
  const at = (html) => [...html.matchAll(/data-start="([\d.]+)" data-duration="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const two = (split) => at(beatImages({ ...spec, data: { beats: [{ start: 0, seconds: 4, media: "p0" }, { start: 4, seconds: 4, media: "p1", ...split }] } }));
  assert.deepEqual(two({}), [[0, 4], [3.4, 4.6]]);
  assert.deepEqual(two({ split: { kind: "j" } }), [[0, 4.5], [3.9, 4.1]]);
});

test("straight cuts, guessed word times, music snaps, the end card, no-space languages and short beats don't move", () => {
  const j = { kind: "j", offset: 0.5 };
  assert.equal(splitCuts(beats({ kind: "straight", offset: 0 }), words)[1].start, 4);
  assert.equal(splitCuts(beats(j), words, { guessed: new Set([1]) })[1].start, 4);
  assert.equal(splitCuts(beats(j, { beat: { onBeat: true } }), words)[1].start, 4);
  assert.equal(splitCuts(beats(j, { beat: { visual: "end" } }), words)[1].start, 4);
  assert.equal(splitCuts(beats(j), words, { language: "ja" })[1].start, 4);
  assert.equal(splitCuts(beats(j, { beat: { seconds: 1.4 } }), words)[1].start, 4);
});

test("beats without a seam come back unchanged", () => {
  const plain = [{ start: 0, seconds: 4, locks: [] }, { start: 4, seconds: 4, locks: [] }];
  assert.deepEqual(splitCuts(plain, words), plain);
});
