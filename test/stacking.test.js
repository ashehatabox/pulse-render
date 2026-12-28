// What lies over what in the Director: photos under the cut-outs, the words and the end card, however many beats there are.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { captionGroups } from "../src/audio.js";

const read = (f) => readFile(new URL(`../templates/director/${f}`, import.meta.url), "utf8");

test("a photo's wrapper never takes its beat number as its height", async () => {
  // The track index is the beat's number plus one: the third photo covered the product cut-out, the eighth the headline,
  // the captions and the end card, in every video with a film stock or a planned camera move (stills, 2026-12-23).
  for (const f of ["index.html", "lib/shot-layer.js", "lib/treatment.js"]) {
    const src = await read(f);
    for (const line of src.split("\n").filter((l) => /track-index/.test(l) && /getAttribute/.test(l))) assert.doesNotMatch(line, /zIndex|const z =|var z =/, `${f}: ${line.trim().slice(0, 120)}`);
  }
  assert.doesNotMatch(await read("index.html"), /\.graded #shade[^{]*\{ z-index/);
});

test("a line without a full stop doesn't run on into the next beat's caption", () => {
  const words = ["Shaped", "by", "feel", "The", "crust", "sings"].map((w, i) => ({ w, start: i, end: i + 0.8, beat: i < 3 ? 0 : 1 }));
  const lines = (o) => captionGroups(words, 6, o).map((g) => g.words.map((w) => w.w).join(" "));
  assert.deepEqual(lines({ perBeat: true }), ["Shaped by feel", "The crust sings"]);
  // The owner's own talk runs on over its cuts as before.
  assert.deepEqual(lines({}), ["Shaped by feel The crust sings"]);
});

test("a cut that lifts, folds or crushes the old picture takes its planned shot along", async () => {
  // Inside the shot's own wrappers a z-index goes nowhere: with a planned camera move the next photo lay over the swing,
  // fold, melt, crumple, pinch, pleat, rings and disintegrate cuts from their first frame (stills, 2026-12-23).
  const src = await read("index.html");
  assert.doesNotMatch(src, /wrap(Of|It)\(prevMedia[,)]/);
  assert.doesNotMatch(src, /prevMedia\.parentNode\.insertBefore\((top|w|lay), prevMedia\)/);
  assert.doesNotMatch(src, /children\.length === 1\) top = top\.parentNode/);
  const body = src.slice(src.indexOf("const topOf = "), src.indexOf("// A copy of that wrapper"));
  const topOf = new Function(`${body}; return topOf;`)();
  const box = (id, cls, pics, parentNode) => ({ id, parentNode, classList: { contains: (c) => c === cls }, querySelectorAll: () => ({ length: pics }) });
  const root = box("root", "", 9, null);
  const shot = box("", "layer", 1, root);
  const move = box("", "layer", 1, shot);
  assert.equal(topOf(box("bi3", "pic", 0, move)), shot);
  // A frame that holds two pictures is the pattern's own: only the picture's part of it goes.
  const pair = box("", "layer", 2, root);
  const own = box("", "layer", 1, pair);
  assert.equal(topOf(box("bi3", "pic", 0, own)), own);
});

test("a photo is lifted by its wrapper, never inside it", async () => {
  // The grade wrapper is a world of its own: photo dump drew only its blank prints, and a before/after never showed the before.
  const src = await read("index.html");
  assert.doesNotMatch(src, /tl\.set\((pic|prevDump|prevMedia|media|node), \{[^}]*zIndex/);
  assert.doesNotMatch(src, /\b(pic|after)\.style\.zIndex = /);
});

test("the two halves of a split word and the two copies of an outlined line lie on each other", async () => {
  const src = await read("index.html");
  // The lower half is placed by hand, so it has to follow the mask's own padding (stills in Hindi, Arabic and English).
  assert.match(src, /#root\.marks \.mask \{ padding-top: 0\.26em/);
  assert.match(src, /#root\.marks \.mask\.split \.sh-bot \{ top: 0\.26em; \}/);
  assert.match(src, /\.mask:has\(em\) \{\s+padding-left: 0\.08em/);
  assert.match(src, /\.mask\.split:has\(em\) \.sh-bot \{ left: 0\.08em; \}/);
  assert.match(src, /\.headwrap \.head \{ display: flow-root; \}/);
});
