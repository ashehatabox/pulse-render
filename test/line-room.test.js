import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { crowdedShots, giveCaptionRoom, giveLineRoom, noLineWhenWide } from "../src/line-room.js";
import { normalizeSpec } from "../src/spec.js";

const { items } = JSON.parse(await readFile(new URL("../src/motion-catalog.json", import.meta.url), "utf8"));
const beat = (o = {}) => ({ visual: "photo", recipe: "vinyl", media: "p0", onScreen: "But ours are *shaped* by hand", ...o });
const spec = (size, beats) => ({ template: "director", ...{ "9:16": { width: 1080, height: 1920 }, "4:5": { width: 1080, height: 1350 }, "1:1": { width: 1080, height: 1080 }, "16:9": { width: 1920, height: 1080 } }[size], data: { beats } });

test("the catalog's own limits name the shots, in each of the ways it words them", () => {
  const found = crowdedShots(items);
  // Seen running into the line in stills.
  for (const r of ["vinyl", "serve", "coin", "cradle", "screensaver", "billiards", "rolypoly"]) assert.ok(found.has(r), r);
  // Worded differently: "keep it empty on square", "short or empty on square".
  for (const r of ["layers", "popup", "maze", "bracket"]) assert.ok(found.has(r), r);
  for (const r of ["drift", "macro", "depth", "hero", "arch", "stamp", "quarter", "whack", "notes", "mind"]) assert.ok(!found.has(r), r);
  assert.equal(noLineWhenWide("Keep onScreen empty (the header is the beat's text) and no sticker"), false);
  assert.equal(noLineWhenWide(undefined), false);
});

test("in square and wide a line gets the plain shot, a beat with no line keeps its object", () => {
  for (const size of ["1:1", "16:9"]) {
    const s = spec(size, [beat(), beat({ onScreen: "" }), beat({ recipe: "macro" })]);
    assert.deepEqual(giveLineRoom(s).data.beats.map((b) => b.recipe), ["drift", "vinyl", "macro"], size);
    assert.equal(s.data.beats[0].recipe, "vinyl", "the spec it was given is untouched");
  }
  const tall = spec("9:16", [beat(), beat({ recipe: "turntable" })]);
  assert.equal(giveLineRoom(tall), tall, "upright, the template fits the line itself");
  const portrait = spec("4:5", [beat(), beat({ onScreen: "Made by *hand*" }), beat({ recipe: "turntable" }), beat({ recipe: "arch" })]);
  assert.deepEqual(giveLineRoom(portrait).data.beats.map((b) => b.recipe), ["drift", "vinyl", "drift", "arch"]);
  const bars = spec("16:9", [beat({ recipe: "turntable" }), beat({ recipe: "stamp", onScreen: "By *hand*" })]);
  assert.deepEqual(giveLineRoom({ ...bars, data: { ...bars.data, style: "cinematic" } }).data.beats.map((b) => b.recipe), ["drift", "stamp"]);
  assert.equal(giveLineRoom(bars), bars);
  const other = { ...spec("1:1", [beat()]), template: "slideshow" };
  assert.equal(giveLineRoom(other), other);
  assert.equal(giveLineRoom(undefined), undefined);
});

test("a spec as Pulse sends it carries the frame's size by the time this runs", async () => {
  const raw = JSON.parse(await readFile(new URL("./fixtures/director-spec.json", import.meta.url), "utf8"));
  const s = normalizeSpec({ ...raw, size: "1:1", media: [{ id: "p0", kind: "image" }], data: { ...raw.data, beats: [beat({ start: 0, seconds: 5, recipe: "coin" }), ...raw.data.beats] } });
  assert.ok(s.data.beats.some((b) => b.recipe === "coin"));
  assert.ok(!giveLineRoom(s).data.beats.some((b) => b.recipe === "coin"));
});

test("a card that reaches the captions is left out of a spoken square or wide beat", () => {
  const cards = { call: "The bakery", player: "Morning bake", addYours: "Your loaf", pin: "Queen Street" };
  const make = (size, over = {}, data = {}) => {
    const s = spec(size, [beat({ ...cards, voiceover: "Come on in.", ...over })]);
    return { ...s, data: { ...s.data, voice: { engine: "kokoro" }, ...data } };
  };
  const left = (s) => Object.keys(giveCaptionRoom(s).data.beats[0]).filter((k) => k in cards).sort();
  assert.deepEqual(left(make("1:1")), ["pin"]);
  assert.deepEqual(left(make("16:9")), ["pin", "player"]);
  for (const s of [make("9:16"), make("1:1", { voiceover: "" }), make("1:1", {}, { voice: null }), make("1:1", {}, { captions: false })]) assert.equal(giveCaptionRoom(s), s);
});
