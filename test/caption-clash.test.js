import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { captionClash } from "../src/caption-clash.js";

const cap = { x: 300, y: 820, w: 480, h: 90 };
const row = (y, o = {}) => ({ text: "minutes after baking", by: ".tornline", x: 100, y, w: 700, h: 70, ...o });

test("a caption across a row of the line is named, one above, below or beside it isn't", () => {
  assert.deepEqual(captionClash({ captions: [cap], words: [row(700), row(840), row(930)] }).map((r) => r.y), [840]);
  assert.deepEqual(captionClash({ captions: [cap], words: [row(840, { x: 800, w: 200 })] }), []);
  assert.deepEqual(captionClash({ captions: [], words: [row(840)] }), []);
});

test("boxes that only touch, and signs that aren't words, are left alone", () => {
  assert.deepEqual(captionClash({ captions: [cap], words: [row(755)] }), []);
  assert.deepEqual(captionClash({ captions: [cap], words: [row(840, { text: "→" })] }), []);
});

test("the labels that ran out of a square frame are fitted to their place, and a long blueprint line ends above its detail circle", () => {
  const lib = (n) => readFileSync(new URL(`../templates/director/lib/${n}.js`, import.meta.url), "utf8");
  for (const [name, fits] of [["cave-wall", "kc.scrollWidth > L.kick.w"], ["duotone-cut", "kc.offsetWidth > L.kick.w"], ["pinscreen", "pl.offsetWidth > (L.tall ? 0.8 * W : L.kick.w)"], ["rubber-hose", "k2.scrollWidth > inR.w"], ["blueprint", "ln.scrollHeight > L.detail.y - L.detail.r - T.y"]]) assert.ok(lib(name).includes(fits), name);
});
