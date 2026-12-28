import assert from "node:assert/strict";
import { test } from "node:test";

import { MIN_CONTRAST, letterContrast, textBoxes, tooFaint } from "../src/text-contrast.js";

/** A 40 x 20 picture of one colour, with a bar of another in the middle standing in for a letter. */
const picture = (back, front) => {
  const px = new Uint8Array(40 * 20 * 4);
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 40; x++) px.set([...(front && x >= 10 && x < 20 && y >= 5 && y < 15 ? front : back), 255], (y * 40 + x) * 4);
  return px;
};
const box = { x: 0, y: 0, w: 40, h: 20 };
const cream = [251, 246, 236];

test("letters are measured against what is really behind them", () => {
  assert.ok(letterContrast(picture(cream, [17, 17, 17]), picture(cream), 40, box) > 15);
  const pink = letterContrast(picture(cream, [217, 145, 139]), picture(cream), 40, box);
  assert.ok(pink > 2 && pink < MIN_CONTRAST, String(pink));
});

test("no letter in the box is not a faint letter", () => {
  assert.equal(letterContrast(picture(cream), picture(cream), 40, box), null);
});

test("a word counts at its best moment, and the faintest comes first", () => {
  const f = (text, contrast, extra = {}) => ({ text, line: `the ${text}`, by: ".x", at: 1, contrast, ...extra });
  assert.deepEqual(tooFaint([f("loaf", 1.4), f("loaf", 6), f("crust", 2.6), f("crumb", 1.8), f("gone", null)]).map((x) => x.text), ["crumb", "crust"]);
  assert.equal(tooFaint([{ ...f("→", 1.2), line: "→" }]).length, 0);
});

test("the reader carries everything it needs into the page", () => {
  assert.doesNotMatch(textBoxes.toString(), /\b(MIN_CONTRAST|SEE_THROUGH|letterContrast)\b/);
});
