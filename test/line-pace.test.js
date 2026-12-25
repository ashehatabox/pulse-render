import assert from "node:assert/strict";
import { test } from "node:test";

import { lineSpeed } from "../src/line-pace.js";

const beat = (intent, voiceover = "Her name means light.") => ({ voiceover, energy: { intent, level: 60 } });

test("the lines that should land are read slower, a list a little quicker", () => {
  assert.equal(lineSpeed(0.95, beat("turn")), 0.817);
  assert.equal(lineSpeed(0.95, beat("payoff")), 0.855);
  assert.equal(lineSpeed(0.95, beat("list")), 0.997);
  assert.equal(lineSpeed(0.95, beat("declare")), 0.95);
});

test("nothing changes without an intent, in a calm video, or for a long line", () => {
  assert.equal(lineSpeed(0.95, { voiceover: "Hello" }), 0.95);
  assert.equal(lineSpeed(0.88, beat("turn"), { calm: true }), 0.88);
  assert.equal(lineSpeed(0.95, beat("turn", "one two three four five six seven eight nine ten eleven twelve thirteen")), 0.95);
  assert.equal(lineSpeed(undefined, undefined), 0.95);
});

test("it stays inside what the voice can do", () => {
  assert.equal(lineSpeed(0.86, beat("linger")), 0.8);
  assert.equal(lineSpeed(1.1, beat("list")), 1.1);
});
