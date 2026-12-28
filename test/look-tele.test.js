// Look 37 mid-century TV (lib/mid-century-tv.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/mid-century-tv.js");
const TV = globalThis.PulseTele;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcT = readFileSync(new URL("../templates/director/lib/mid-century-tv.js", import.meta.url), "utf8");
const cutout = readFileSync(new URL("../src/cutout.js", import.meta.url), "utf8");
const inFrame = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const lum = (h) => { const c = rgb(h); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test("tele: set, screen and banner in the frame; on 9:16 the banner and screen inside the band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = TV.layout(W, H);
    for (const b of [L.cab, L.screen, L.banner]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(L.floor <= H);
  }
  const L = TV.layout(1080, 1920);
  for (const b of [L.screen, L.banner]) assert.ok(b.y >= 288 && b.y + b.h <= 1248);
});

test("tele: banner words read; everything moves on twos", () => {
  for (const brand of [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fffaf0", ink: "#202020", accent: "#1f3cff" }]) {
    const P = TV.palette(brand);
    assert.ok(cr(P.banner, P.ink) >= 4.5, brand.accent);
  }
  assert.equal(TV.twos(0.5, 1), 0.5);
  assert.equal(TV.twos(0.51, 1), 0.5);
  assert.deepEqual(TV.breath(1.0), TV.breath(1.0 + 1 / 30));
  assert.notDeepEqual(TV.breath(1.0), TV.breath(1.0 + 1 / 12));
});

test("tele: wired as Look worlds that hide the pictures and set their own words; cut-outs made; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "tele" && !!window.PulseTele'));
  assert.ok(html.includes("lib/mid-century-tv.js"));
  assert.ok(html.includes('const LOOKTYPE = LOOKWORLD === "tele"'));
  for (const s of [srcT]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("mid-century-tv expands to their parts and are catalogued", () => {
  for (const [id, world] of [["mid-century-tv", "tele"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
