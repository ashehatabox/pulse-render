// Look 24 engraved documentary (lib/engraved-doc.js) and Look 25 blueprint explainer (lib/blueprint.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/engraved-doc.js");
require("../templates/director/lib/blueprint.js");
const EN = globalThis.PulseEngrave;
const BP = globalThis.PulseBlueprint;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcE = readFileSync(new URL("../templates/director/lib/engraved-doc.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/blueprint.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;
const SIZES = [[1080, 1920], [1080, 1080], [1920, 1080]];

test("engrave: boxes in the frame; on 9:16 every word sits inside the 288-1248 px band", () => {
  for (const [W, H] of SIZES) for (const photo of [true, false]) {
    const L = EN.layout(W, H, photo);
    for (const b of [L.plate, L.text].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
  }
  for (const photo of [true, false]) {
    const L = EN.layout(1080, 1920, photo);
    assert.ok(L.text.y >= 288 && L.text.y + L.text.h <= 1248);
    if (L.kick) assert.ok(L.kick.y >= 288);
  }
});

test("engrave: one spot colour from the brand; hatching, stepped print-in and foxing are pure", () => {
  const P = EN.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  for (const k of ["paper", "ink", "rule", "spot"]) assert.match(P[k], /^#[0-9a-f]{6}$/);
  assert.notEqual(P.spot, P.ink);
  const [a, b] = EN.hatch(8);
  assert.ok(a.includes("28deg") && b.includes("-52deg"));
  assert.equal(EN.stepped(0.5, 7), 3 / 7);
  assert.equal(EN.stepped(1, 7), 1);
  assert.deepEqual(EN.foxing(3, 1080, 1920), EN.foxing(3, 1080, 1920));
});

test("blueprint: boxes in the frame and the band; the detail circle stays inside the drawing", () => {
  for (const [W, H] of SIZES) for (const photo of [true, false]) {
    const L = BP.layout(W, H, photo);
    for (const b of [L.title, L.draw, L.text].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
    if (L.detail) assert.ok(L.detail.x - L.detail.r >= 0 && L.detail.y + L.detail.r <= H);
  }
  for (const photo of [true, false]) {
    const L = BP.layout(1080, 1920, photo);
    assert.ok(L.title.y >= 288 && L.text.y >= 288 && L.text.y + L.text.h <= 1248);
  }
  const L = BP.layout(1080, 1920, true), D = L.draw;
  for (const [fx, fy] of [[0, 0], [1, 1], [0.5, 0.5]]) {
    const C = BP.callout(D, fx, fy, 10.8);
    assert.ok(C.cx - C.r >= D.x - 0.01 && C.cx + C.r <= D.x + D.w + 0.01 && C.cy - C.r >= D.y - 0.01 && C.cy + C.r <= D.y + D.h + 0.01);
  }
  const P = BP.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" });
  assert.match(P.sheet, /^#[0-9a-f]{6}$/);
});

test("engrave and blueprint: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "engrave" && !!window.PulseEngrave'));
  assert.ok(html.includes('data.lookWorld === "blueprint" && !!window.PulseBlueprint'));
  assert.ok(html.includes("lib/engraved-doc.js") && html.includes("lib/blueprint.js"));
  assert.ok(html.includes('LOOKWORLD === "engrave" || LOOKWORLD === "blueprint"'));
  for (const s of [srcE, srcB]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("engraved-documentary and blueprint-explainer expand to their parts and are catalogued", () => {
  for (const [id, world] of [["engraved-documentary", "engrave"], ["blueprint-explainer", "blueprint"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
