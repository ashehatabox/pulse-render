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

test("looks: every Look id and its catalog entry (when it has one) are named by visual grammar, never an industry", async () => {
  const { MOTION } = await import("../src/motion-catalog.js");
  const INDUSTRY = /bak|food|cafe|restaurant|bike|cycl|fashion|real-estate|fitness|beauty|retail|shop/i;
  assert.ok(LOOKS["kinetic-type"] && LOOKS["analog-film"]);
  for (const id of Object.keys(LOOKS)) {
    assert.ok(!INDUSTRY.test(id), id);
    // a Look reaches Pulse's picker (E6) only through an active catalog entry, added once its showcase scores 8+
    const entry = MOTION.find((m) => m.kind === "look" && m.use && m.use.look === id && !m.retired);
    if (entry) assert.ok(!INDUSTRY.test(entry.id), entry.id);
  }
});

test("looks: analog-film expands into a stock, a 24 fps camera, the vignette and the film layer", () => {
  const s = base();
  s.data.look = "analog-film";
  const o = applyLook(s);
  assert.equal(o.data.shotBible.stock, "tungsten-500");
  assert.equal(o.data.shotBible.cadence, 24);
  assert.equal(o.data.style, "cinematic");
  assert.deepEqual(o.data.film, { grain: 0.5, flicker: 0.04, weave: 1 });
  assert.ok(o.data.layers.some((l) => l.vendor === "vignette"));
});

test("looks: kinetic-type keeps cuts crisp (whip / zoom) and swaps recipes outside its whitelist for drift", () => {
  const s = base();
  s.data.look = "kinetic-type";
  s.data.beats = [{ start: 0, seconds: 2, media: "a", recipe: "snap" }, { start: 2, seconds: 2, media: "b", recipe: "kaleido" }, { start: 4, seconds: 2, media: "c" }];
  const o = applyLook(s);
  assert.equal(o.data.style, "bold");
  assert.equal(o.data.beats[0].recipe, "snap");
  assert.equal(o.data.beats[1].recipe, "drift");
  assert.ok(["whip", "zoom"].includes(o.data.beats[1].transition));
  assert.equal(o.data.film, undefined);
});
