import { test } from "node:test";
import assert from "node:assert/strict";
import { applyLook, resolveLook, lookProblems, LOOKS } from "../src/looks.js";

const base = () => ({
  template: "director",
  brand: { name: "Demo", ground: "#111111", ink: "#ffffff", accent: "#ff8800" },
  data: {
    shotBible: { stock: "daylight-250", light: { setup: "window-key", side: "left" }, air: 1, cadence: 24, realism: 1, weight: "heavy" },
    beats: [
      { start: 0, seconds: 3, media: "a", recipe: "drift" },
      { start: 3, seconds: 3, media: "b", transition: "whip" },
      { start: 6, seconds: 6, media: "c", recipe: "kaleido" },
      { start: 12, seconds: 3, visual: "end", recipe: "end" },
    ],
  },
});

test("looks: no look, no change", () => {
  const s = base();
  assert.equal(applyLook(s), s);
  assert.equal(resolveLook("no-such-look"), null);
  assert.equal(typeof LOOKS, "object");
});

test("looks: an inline Look expands into plain fields; the brain keeps light, weather and weight", () => {
  const s = base();
  s.data.look = { id: "test", style: "cinematic", ground: "glowfield", layers: [{ vendor: "vignette", place: "top" }], stock: "tungsten-500", cadence: 24, air: 2, realism: 2, captionSkin: "pill", transitions: ["dissolve", "blackout"], recipes: ["macro"], pacing: { min: 2, max: 5 } };
  const o = applyLook(s);
  assert.equal(o.data.lookId, "test");
  assert.equal(o.data.style, "cinematic");
  assert.deepEqual(o.data.ground, { shader: "glowfield" });
  assert.deepEqual(o.data.layers, [{ vendor: "vignette", place: "top" }]);
  assert.equal(o.data.shotBible.stock, "tungsten-500");
  assert.equal(o.data.shotBible.air, 2);
  assert.deepEqual(o.data.shotBible.light, { setup: "window-key", side: "left" });
  assert.equal(o.data.shotBible.weight, "heavy");
  assert.equal(o.data.captionSkin, "pill");
  // whip isn't allowed: it takes the Look's first transition (the plain dissolve = no transition field)
  assert.equal(o.data.beats[1].transition, undefined);
  // kaleido isn't in the Look's motion whitelist: a drift
  assert.equal(o.data.beats[2].recipe, "drift");
  assert.equal(o.data.beats[2].transition, "blackout");
  assert.equal(o.data.beats[3].recipe, "end");
  assert.deepEqual(lookProblems(o), ["beat 2: 6s is longer than the Look's 5s"]);
  // the input spec is untouched
  assert.equal(s.data.beats[1].transition, "whip");
});

test("looks: the brand's own style and fonts win; a vendor ground goes under the pictures", () => {
  const s = base();
  s.data.style = "bold";
  s.brand.font = "Lora";
  s.data.look = { ground: "grain-field", typePair: { head: "Fraunces", body: "Inter" } };
  const o = applyLook(s);
  assert.equal(o.data.style, "bold");
  assert.equal(o.brand.font, "Lora");
  assert.equal(o.brand.headFont, "Fraunces");
  assert.deepEqual(o.data.layers[0], { vendor: "grain-field", place: "under" });
});

test("looks: only the director reads Looks", () => {
  const s = { ...base(), template: "slideshow" };
  s.data.look = { style: "bold" };
  assert.equal(applyLook(s), s);
});
