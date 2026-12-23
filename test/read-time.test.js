import assert from "node:assert/strict";
import { test } from "node:test";

import { beatImages } from "../src/build.js";
import { LEAD, LEAD_MIN, holdLines, landsAt, readHold } from "../src/read-time.js";

const media = [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }, { id: "v0", kind: "video" }];
const files = { p0: "a.jpg", p1: "b.jpg", v0: "c.mp4" };
const full = (beats, data = {}) => ({ template: "director", durationSeconds: 20, media, files, data: { beats, ...data } });
// The opening of a live video of 2026-12-08 whose review said "the text is cut off at the top".
const opening = [
  { start: 0, seconds: 2, media: "p0", onScreen: "Team golden or team *amber* crust?" },
  { start: 2, seconds: 3, media: "p1", onScreen: "one *soft* middle" },
  { start: 5, seconds: 5, media: "p0", onScreen: "Yours" },
];

test("holdLines: a photo waits while the line before it is still being read", () => {
  const out = holdLines(full(opening)).data.beats;
  assert.equal(out[1].picLead, LEAD_MIN, "six words need more than a 2 s opening has");
  assert.equal(out[0].picLead, undefined);
  assert.ok(out[2].picLead > LEAD_MIN && out[2].picLead <= LEAD, "three words on 3 s need a little");
});

test("holdLines: a line said late in its beat stays until it has been said", () => {
  const b = { start: 10, seconds: 4, onScreen: "Hold *still*", locks: [{ text: "still", at: 12.6, end: 13, from: "onScreen" }] };
  assert.ok(Math.abs(landsAt(b, false) - 2.95) < 1e-9);
  assert.equal(landsAt({ ...b, locks: undefined }, true), 0, "the opening line is there from the first frame");
  assert.equal(readHold(7), 2);
});

test("holdLines: named transitions, split cuts, clips, Looks with their own world and patterns keep their timing", () => {
  const second = (x) => holdLines(full([opening[0], { ...opening[1], ...x }])).data.beats[1].picLead;
  assert.equal(second({ transition: "burn" }), undefined);
  assert.equal(second({ split: { kind: "j" } }), undefined);
  assert.equal(second({ media: "v0" }), undefined);
  assert.equal(second({ transition: "wipe" }), LEAD_MIN);
  assert.equal(holdLines(full([{ ...opening[0], media: "v0" }, opening[1]])).data.beats[1].picLead, undefined, "a clip can't be held under the next photo");
  for (const d of [{ lookWorld: "planes" }, { pattern: "list-panel" }]) assert.equal(holdLines(full(opening, d)).data.beats[1].picLead, undefined);
});

test("beatImages: a waiting photo starts later, over the photo before it", () => {
  const html = beatImages(holdLines(full(opening)));
  const at = (id, k) => Number(new RegExp(`id="${id}"[^>]*${k}="([\\d.]+)"`).exec(html)[1]);
  assert.equal(at("bi1", "data-start"), 1.85);
  assert.equal(at("bi0", "data-duration"), 2.45, "the opening photo stays under the late dissolve");
});
