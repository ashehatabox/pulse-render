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
