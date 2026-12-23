// Look 15 liquid-glass (lib/liquid-glass.js): frosted glass panes over full-frame photos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/liquid-glass.js");
const GL = globalThis.PulseGlass;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = readFileSync(new URL("../templates/director/lib/liquid-glass.js", import.meta.url), "utf8");

test("glass: panes stay inside the frame and, on 9:16, inside the 288-1248 px safe band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    for (let k = 0; k < 4; k++) for (const st of [false, true]) {
      const b = GL.paneBox(W, H, k, st);
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, `${W}x${H} ${k} ${st}`);
    }
  }
  for (let k = 0; k < 2; k++) {
    const b = GL.paneBox(1080, 1920, k, false);
    assert.ok(b.y >= 288 && b.y + b.h <= 1248);
  }
  assert.notEqual(GL.paneBox(1080, 1920, 0, false).x, GL.paneBox(1080, 1920, 1, false).x);
});

test("glass: the flow starts and ends on the panes and pinches into a pill in between", () => {
  const a = GL.paneBox(1080, 1920, 0, false), b = GL.paneBox(1080, 1920, 1, false);
  const s = GL.flow(a, b, 0), e = GL.flow(a, b, 1), m = GL.flow(a, b, 0.5);
  for (const k of ["x", "y", "w", "h"]) { assert.ok(Math.abs(s[k] - a[k]) < 0.01); assert.ok(Math.abs(e[k] - b[k]) < 0.01); }
  assert.ok(m.w < Math.min(a.w, b.w) && m.r > a.r && m.r <= Math.min(m.w, m.h) / 2 + 1e-9);
  assert.deepEqual(GL.flow(a, b, 0.37), GL.flow(a, b, 0.37));
});

test("glass: the push is a gentle pure ease from 1.07 to 1", () => {
  assert.equal(GL.push(0), 1.07);
  assert.ok(Math.abs(GL.push(1) - 1) < 1e-9);
  assert.ok(GL.push(0.3) > GL.push(0.6));
});

test("glass: wired as a Look world that hides the pictures and sets its own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "glass" && !!window.PulseGlass'));
  assert.ok(html.includes(".look-glass .pic, .look-glass .vid"));
  assert.ok(html.includes("lib/liquid-glass.js"));
  assert.ok(html.includes('LOOKWORLD === "board" || LOOKWORLD === "glass"'));
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(src));
});

test("liquid-glass expands to its parts and is catalogued", () => {
  const a = applyLook({ template: "director", data: { look: "liquid-glass", beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
  assert.equal(a.data.lookWorld, "glass");
  assert.equal(a.data.beats[0].recipe, "drift");
  assert.ok(LOOKS["liquid-glass"]);
  const e = MOTION.find((m) => m.id === "look.liquid-glass");
  assert.ok(e && e.kind === "look" && e.use.look === "liquid-glass" && !e.retired && e.engine && e.renderCost);
});

test("drawn-scene fixes: worried lifts the inner brows, angry lowers them; scene Looks say they show scenes", () => {
  const d = readFileSync(new URL("../templates/director/lib/drawn-scene.js", import.meta.url), "utf8");
  assert.ok(d.includes('case "worried": return eye(42) + eye(58) + brow(42, 2.5) + brow(58, -2.5)'));
  assert.ok(d.includes('case "angry": return eye(42) + eye(58) + brow(42, -3.5) + brow(58, 3.5)'));
  for (const id of ["pov-doodle", "neon-silhouette", "pixel-world"]) assert.equal(MOTION.find((m) => m.id === "look." + id).use.scenes, true);
});
