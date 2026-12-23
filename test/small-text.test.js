import assert from "node:assert/strict";
import { test } from "node:test";

import { FEED_MIN, readTexts, tooSmall } from "../src/small-text.js";

const t = (text, px, extra = {}) => ({ text, px, opacity: 1, by: ".x", ...extra });

test("text under 28 px on a 1080-wide frame is named once, smallest first", () => {
  const got = tooSmall([t("Our notes, 2026", 26), t("Our notes, 2026", 24), t("Step 2", 18), t("The sour arrives", 90), t("Fine", FEED_MIN)]);
  assert.deepEqual(got.map((x) => [x.text, x.px]), [["Step 2", 18], ["Our notes, 2026", 26]]);
});

test("a line read at full size and then left behind by the camera is fine", () => {
  assert.deepEqual(tooSmall([t("4 hours", 48), t("4 hours", 21)]), []);
});

test("a small label isn't hidden by the headline beside it", () => {
  assert.deepEqual(tooSmall([t("4 hours Slowly", 90), t("4 hours Slowly", 20, { by: ".kicker" })]).map((x) => x.by), [".kicker"]);
});

test("faint words, single signs and half-size frames are read as they look", () => {
  assert.deepEqual(tooSmall([t("texture", 12, { opacity: 0.2 }), t("→", 12), t("7", 12)]), []);
  assert.equal(tooSmall([t("Step 2", 18)], 540).length, 0);
  assert.equal(tooSmall([t("Step 2", 18)], 720)[0].px, 27);
});

test("the reader carries everything it needs into the page", () => {
  assert.doesNotMatch(readTexts.toString(), /\b(SEEN|FEED_MIN|tooSmall)\b/);
});
