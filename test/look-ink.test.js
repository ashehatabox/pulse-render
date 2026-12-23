// Look 26 ink cartoon (lib/ink-cartoon.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/ink-cartoon.js");
const IK = globalThis.PulseInk;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcI = readFileSync(new URL("../templates/director/lib/ink-cartoon.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;

test("ink: five cel tones from dark to light; tables per channel; long shadow; boil holds three drawings", () => {
  const P = IK.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" });
  assert.equal(P.tones.length, 5);
  assert.equal(P.tones[2], "#e4572e");
  assert.equal(IK.table(["#000000", "#ffffff"], 0), "0.000 1.000");
  assert.equal(IK.longShadow(3, "#111111"), "1px 1px 0 #111111, 2px 2px 0 #111111, 3px 3px 0 #111111");
  assert.equal(IK.boilSeed(0), 1);
  assert.equal(IK.boilSeed(0.05), 1);
  assert.equal(IK.boilSeed(1 / 12 + 0.01), 2);
  assert.ok([0, 0.3, 0.7, 2.25, 9.9].every((t) => [1, 2, 3].includes(IK.boilSeed(t))));
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = IK.layout(W, H, photo);
    for (const b of [L.panel, L.cap].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
  }
  const L = IK.layout(1080, 1920, true);
  for (const b of [L.panel, L.cap]) assert.ok(b.y >= 288 && b.y + b.h <= 1248);
});

test("ink: wired as a Look world that hides the pictures and sets its own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "ink" && !!window.PulseInk'));
  assert.ok(html.includes("lib/ink-cartoon.js"));
  assert.ok(html.includes('LOOKWORLD === "blueprint" || LOOKWORLD === "ink"'));
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcI));
});

test("ink-cartoon expands to its parts and is catalogued", () => {
  const a = applyLook({ template: "director", data: { look: "ink-cartoon", beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
  assert.equal(a.data.lookWorld, "ink");
  assert.ok(LOOKS["ink-cartoon"]);
  const e = MOTION.find((m) => m.id === "look.ink-cartoon");
  assert.ok(e && e.kind === "look" && e.use.look === "ink-cartoon" && !e.retired && e.engine && e.renderCost);
});
