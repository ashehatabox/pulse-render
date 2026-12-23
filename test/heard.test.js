import test from "node:test";
import assert from "node:assert/strict";
import { placeGraphics } from "../src/heard.js";

const beat = (start, from, seconds, graphic) => ({ start, from, seconds, visual: "footage", graphic });
const count = { kind: "count", text: "36 hours", value: 36, clipAt: 7.5, clipEnd: 8.1 };
const item = (n, clipAt) => ({ kind: "list", text: `Item ${n}`, n, items: ["Item 1", "Item 2"], clipAt, clipEnd: clipAt + 0.6 });

test("a graphic opens when its word plays in the video, not in the clip", () => {
  const [b] = placeGraphics([beat(4, 6, 5, count)]);
  assert.deepEqual([b.graphic.at, b.graphic.said, b.graphic.hold], [5.42, 6.1, 3.33]);
  assert.equal(b.graphic.text, "36 hours");
});

test("a moved cut moves it; a word that was cut away takes it off", () => {
  assert.equal(placeGraphics([beat(4, 6.3, 5, count)])[0].graphic.at, 5.12);
  for (const b of [beat(4, 7.9, 5, count), beat(4, 3, 5, count), beat(4, 6, 2.2, count)]) assert.equal("graphic" in placeGraphics([b])[0], false);
});

test("a list with a missing item goes as a whole", () => {
  const good = placeGraphics([beat(0, 0, 3, item(1, 0.2)), beat(3, 5, 3, item(2, 5.2))]);
  assert.deepEqual(good.map((b) => b.graphic.n), [1, 2]);
  const bad = placeGraphics([beat(0, 0, 3, item(1, 0.2)), beat(3, 6, 3, item(2, 5.2)), beat(6, 6, 5, count)]);
  assert.deepEqual(bad.map((b) => b.graphic?.kind), [undefined, undefined, "count"]);
});

test("videos without any are untouched, broken ones don't stop a render", () => {
  const beats = [{ start: 0, seconds: 2 }, null];
  assert.equal(placeGraphics(beats), beats);
  assert.equal("graphic" in placeGraphics([beat(0, 0, 3, { kind: "count", text: "x" })])[0], false);
});
