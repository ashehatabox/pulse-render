import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { lendPhotos } from "../src/text-cards.js";

const media = [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }, { id: "v0", kind: "video" }, { id: "logo", kind: "image" }];
const spec = (beats, lookWorld = "glass") => ({ template: "director", media, data: { lookWorld, beats } });
const card = (o = {}) => ({ visual: "text", recipe: "statement", media: null, onScreen: "Every oven lies", ...o });
const photo = (id, o = {}) => ({ visual: "photo", recipe: "drift", media: id, onScreen: "Look", ...o });
const end = { visual: "end", recipe: "end", media: null, onScreen: "Come by" };

test("a text card borrows the photo beside it, and stays a text card", () => {
  const s = spec([photo("p0"), card(), photo("p1", { focusX: 0.7, focusY: 0.4 }), card(), end]);
  const b = lendPhotos(s).data.beats;
  assert.deepEqual(b[1], { ...card(), media: "p1", focusX: 0.7, focusY: 0.4 });
  // Nothing after it: the one before.
  assert.equal(b[3].media, "p1");
  assert.equal(b[3].recipe, "statement");
  assert.equal(b[4], end);
  assert.equal(s.data.beats[1].media, null, "the spec it was given is untouched");
});

test("only photos are lent, only in the Looks that need one", () => {
  for (const s of [spec([card(), end]), spec([photo("v0", { visual: "stock" }), card(), end]), spec([photo("p0"), card()], "collage"), spec([photo("p0"), card()], null), spec([photo("p0"), card({ onScreen: "" })]), { ...spec([photo("p0"), card()]), template: "slideshow" }]) assert.equal(lendPhotos({ ...s, data: { ...s.data } }).data.beats, s.data.beats);
  assert.equal(lendPhotos(undefined), undefined);
});

test("the accent card of a words-only video stays out of the Looks that cover its colour", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(html, /if \(TEXTONLY && data\.lookWorld !== "collage" && !data\.sceneStyle\) \{/);
});
