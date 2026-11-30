import { test } from "node:test";
import assert from "node:assert/strict";

import { sheetTimes } from "../src/render.js";

test("sheet frames: evenly spaced without beats", () => {
  const t = sheetTimes(12);
  assert.equal(t.length, 12);
  assert.equal(t[0], 0.5);
  assert.ok(t.every((x, i) => i === 0 || x > t[i - 1]));
});

test("sheet frames: one per beat once its words have settled, spare frames spread out", () => {
  const beats = [
    { start: 0, seconds: 2 },
    { start: 2, seconds: 1.5 },
    { start: 3.5, seconds: 3 },
  ];
  const t = sheetTimes(6.5, beats);
  assert.equal(t.length, 12);
  // Each beat's frame comes after its entrance (~1 s) and before it ends.
  assert.ok(t.includes(1.5));
  assert.ok(t.includes(3.13));
  assert.ok(t.includes(5.75));
  assert.ok(t.every((x) => x >= 0 && x <= 6.3));
});

test("sheet frames: more beats than frames keeps 12, spread over the beats", () => {
  const beats = Array.from({ length: 20 }, (_, k) => ({ start: k, seconds: 1 }));
  const t = sheetTimes(20, beats);
  assert.equal(t.length, 12);
  assert.ok(t[0] < 1 && t[11] > 15);
});
