// Look 6 shader-worlds (lib/float-world.js + the "silk" WebGL ground) and Look 20 pixel-world (drawn-scene "pixel").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/drawn-scene.js");
require("../templates/director/lib/float-world.js");
const SC = globalThis.PulseScene;
const FL = globalThis.PulseFloat;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const gpu = readFileSync(new URL("../templates/director/lib/gpu-ground.js", import.meta.url), "utf8");

test("float: the card sits under the 9:16 headline and inside the frame on every size", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const c = FL.cardBox(W, H);
    assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= W && c.y + c.h <= H, `${W}x${H}`);
  }
  const t = FL.cardBox(1080, 1920);
  assert.ok(t.y >= 0.29 * 1920 && t.y + t.h <= 0.8 * 1920);
});

test("float: the bob is small, pure in time and differs per card", () => {
  assert.deepEqual(FL.bob(1.3, 2), FL.bob(1.3, 2));
  for (let t = 0; t < 10; t += 0.37) { const b = FL.bob(t, 1); assert.ok(Math.abs(b.y) <= 1.2 && Math.abs(b.r) <= 0.6); }
  assert.notDeepEqual(FL.bob(1, 0), FL.bob(1, 1));
});

test("float: wired as a Look world that hides the full-frame pictures; silk ground registered", () => {
  assert.ok(html.includes('data.lookWorld === "float" && !!window.PulseFloat'));
  assert.ok(html.includes(".look-float .pic, .look-float .vid"));
  assert.ok(html.includes("lib/float-world.js"));
  assert.ok(gpu.includes("silk: FRAG_SILK"));
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(readFileSync(new URL("../templates/director/lib/float-world.js", import.meta.url), "utf8")));
});

test("pixel: a side-scroller per beat, deterministic, the photo on the billboard, moves with reasons, no boil", () => {
  for (let i = 0; i < 6; i++) {
    const a = SC.autoScene("pixel", { media: "m", onScreen: "x" }, i);
    assert.deepEqual(a, SC.autoScene("pixel", { media: "m", onScreen: "x" }, i));
    assert.equal(a.boil, false);
    assert.ok(a.props.some((p) => p.kind === "photo"));
    assert.ok(SC.MOVES.includes(a.camera.move) && a.camera.why.length > 8);
    const s = SC.autoScene("pixel", { visual: "statement", recipe: "statement", onScreen: "x" }, i);
    assert.ok(!s.props.some((p) => p.kind === "photo"));
    assert.equal(s.camera.move, "hold");
  }
  assert.ok(SC.STYLES.includes("pixel"));
  const src = readFileSync(new URL("../templates/director/lib/drawn-scene.js", import.meta.url), "utf8");
  assert.ok(src.includes('feMorphology in="samp" operator="dilate"'));
});

test("shader-worlds and pixel-world expand to their parts and are catalogued", () => {
  const a = applyLook({ template: "director", data: { look: "shader-worlds", beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
  assert.equal(a.data.lookWorld, "float");
  assert.equal(a.data.ground.shader, "silk");
  assert.equal(a.data.beats[0].recipe, "drift");
  const b = applyLook({ template: "director", data: { look: "pixel-world", beats: [] } });
  assert.equal(b.data.sceneStyle, "pixel");
  for (const id of ["shader-worlds", "pixel-world"]) {
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
  const g = MOTION.find((m) => m.id === "ground.silk");
  assert.ok(g && g.kind === "ground" && g.engine === "webgl");
});
