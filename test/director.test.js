import { test } from "node:test";
import assert from "node:assert/strict";
import { cutouts, fillTemplate } from "../src/build.js";
import { directorCutouts } from "../src/cutout.js";
import { normalizeSpec } from "../src/spec.js";

const base = (beats, extra = {}) => ({
  template: "director",
  durationSeconds: 12,
  media: [
    { id: "p0", kind: "image" },
    { id: "p1", kind: "image" },
    { id: "logo", kind: "image" },
  ],
  files: { p0: "assets/media/p0.jpg", p1: "assets/media/p1.jpg", logo: "assets/media/logo.png" },
  data: { beats, ...extra },
  brand: {},
});

test("cutouts: one image per beat with a cut-out, plus the end cut-out and the logo", () => {
  const spec = base([{ start: 0, seconds: 3 }, { start: 3, seconds: 3, cutout: "p1" }], { endCutout: "p0" });
  spec.brand.logo = "logo";
  const html = cutouts(spec);
  assert.match(html, /id="co1"[^>]+src="assets\/media\/p1.jpg"[^>]+data-start="2.8"[^>]+data-duration="3.2"/);
  assert.match(html, /id="coend"[^>]+data-start="0" data-duration="12"/);
  assert.match(html, /id="logo"/);
  assert.doesNotMatch(html, /id="co0"/);
});

test("fillTemplate writes the cut-outs where the template asks", () => {
  const spec = { ...base([{ start: 0, seconds: 3, cutout: "p0" }]), width: 1080, height: 1920 };
  const out = fillTemplate('<script src="spec.js"></script><!--__CUTOUTS__-->', spec);
  assert.match(out, /id="co0"/);
});

test("directorCutouts makes a cut-out for hero beats and the end card", async () => {
  const calls = [];
  const run = async (py, args) => {
    calls.push(args);
    return '{"ok": true, "cover": 0.2}';
  };
  const out = await directorCutouts(base([{ start: 0, seconds: 3, recipe: "macro", media: "p0" }, { start: 3, seconds: 3, recipe: "hero", media: "p1" }], { endCutout: "auto" }), "/w", { run, log: () => {} });
  assert.equal(calls.length, 1);
  assert.equal(out.data.beats[1].cutout, "cut_p1");
  assert.equal(out.data.endCutout, "cut_p1");
  assert.equal(out.files.cut_p1, "assets/media/cut_p1.png");
  assert.ok(out.media.some((m) => m.id === "cut_p1" && m.kind === "image"));
});

test("directorCutouts: a photo that can't be cut out plays as a drifting photo", async () => {
  const run = async () => '{"ok": false, "error": "no product found"}';
  const out = await directorCutouts(base([{ start: 0, seconds: 3, recipe: "hero", media: "p0" }], { endCutout: "auto" }), "/w", { run, log: () => {} });
  assert.equal(out.data.beats[0].recipe, "drift");
  assert.equal(out.data.endCutout, undefined);
});

test("directorCutouts: a word-behind shot gets a whole-frame cut-out and the subject's top edge in the frame", async () => {
  // A 1264x843 photo in a 1080x1920 frame (cover): the photo's height fills the frame, so top 0.33 stays 0.33.
  const run = async () => '{"ok": true, "cover": 0.3, "width": 1264, "height": 843, "top": 0.33, "lum": 0.87}';
  const spec = { ...base([{ start: 0, seconds: 3, recipe: "behind", media: "p0", word: "BAKED" }]), width: 1080, height: 1920 };
  const out = await directorCutouts(spec, "/w", { run, log: () => {} });
  const b = out.data.beats[0];
  assert.equal(b.cutout, "lift_p0");
  assert.equal(b.lift, true);
  assert.equal(b.behindTop, 0.33);
  assert.equal(b.behindLum, 0.87);
  // A subject whose top edge is too close to the top of the frame plays as a drift.
  const high = await directorCutouts(spec, "/w", { run: async () => '{"ok": true, "cover": 0.3, "width": 1264, "height": 843, "top": 0.1, "lum": 0.5}', log: () => {} });
  assert.equal(high.data.beats[0].recipe, "drift");
});

test("directorCutouts leaves other templates alone", async () => {
  const spec = { ...base([{ start: 0, seconds: 3, recipe: "hero", media: "p0" }]), template: "slideshow" };
  assert.equal(await directorCutouts(spec, "/w", { run: async () => { throw new Error("no"); } }), spec);
});

test("normalizeSpec keeps the headline font and the logo id", () => {
  const s = normalizeSpec({ version: 1, template: "director", brand: { headFont: "Libre Caslon Text", logo: "logo" } });
  assert.equal(s.brand.headFont, "Libre Caslon Text");
  assert.equal(s.brand.logo, "logo");
});

import { customMotionProblem, checkCustomBeats } from "../src/custom-motion.js";

test("custom shots: plain animation code passes, anything reaching outside the page is refused", () => {
  assert.equal(customMotionProblem("const { tl, photo, t0 } = api; tl.fromTo(photo, { scale: 1.3 }, { scale: 1, duration: 1 }, t0);"), null);
  assert.match(customMotionProblem("fetch('https://x.y')"), /may not/);
  assert.match(customMotionProblem("api.layer.innerHTML = '<img>'"), /may not/);
  assert.match(customMotionProblem("tl.to(x, {"), /unbalanced/);
  assert.match(customMotionProblem("Math.random()"), /may not/);
});

test("checkCustomBeats turns refused custom shots into drifts", () => {
  const out = checkCustomBeats({ data: { beats: [{ recipe: "custom", media: "p0", code: "fetch('x')" }, { recipe: "custom", code: "api.tl.set(api.layer, { opacity: 1 }, api.t0);" }] } }, () => {});
  assert.equal(out.data.beats[0].recipe, "drift");
  assert.equal(out.data.beats[0].code, undefined);
  assert.equal(out.data.beats[1].recipe, "custom");
});

import { speedUpFor } from "../src/audio.js";

test("speedUpFor: a dragging line is brought closer to its beat, never past 1.25x", () => {
  assert.equal(speedUpFor(3, 3.5), 1);
  assert.equal(speedUpFor(6, 3), 1.25);
  assert.ok(speedUpFor(4, 3.3) > 1 && speedUpFor(4, 3.3) <= 1.25);
  assert.equal(speedUpFor(4, 0), 1);
});
