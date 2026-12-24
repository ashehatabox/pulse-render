// Look 40 Red-figure vase (lib/red-figure.js) and Look 41 Isometric glow world (lib/iso-glow.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/red-figure.js");
require("../templates/director/lib/iso-glow.js");
const AM = globalThis.PulseAmphora;
const IS = globalThis.PulseIso;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/red-figure.js", import.meta.url), "utf8");
const srcI = readFileSync(new URL("../templates/director/lib/iso-glow.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }];

test("red-figure: frieze parts in the frame; 9:16 label and line inside the band; clay reads on the glaze", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = AM.layout(W, H);
    for (const b of [L.top, L.label, L.panel, L.line, L.stLine, L.bot]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(L.top.y + L.top.h <= L.label.y && L.line.y + L.line.h <= L.bot.y, "frieze between the key borders");
  }
  const T = AM.layout(1080, 1920);
  for (const b of [T.label, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  assert.ok(T.panel.y + T.panel.h <= T.line.y);
  for (const brand of BRANDS) {
    const P = AM.palette(brand);
    assert.ok(con(P.clay, P.glaze) >= 5.5, "clay figures stand off the glaze");
    assert.ok(con(P.light, P.glaze) >= 7, "the line reads");
    assert.ok(con(P.chipInk, P.clay) >= 4.5, "black-figure emphasis on its clay chip");
    assert.ok(lum(P.glaze) < 0.03, "the glaze is black");
  }
  assert.ok(/^M[\d. L]+M[\d. L]+$/.test(AM.keyPath(0, 30).trim()));
  assert.deepEqual(AM.cracks(3, 800, 600, 4), AM.cracks(3, 800, 600, 4));
  assert.notDeepEqual(AM.cracks(3, 800, 600, 4), AM.cracks(4, 800, 600, 4));
});

test("iso-glow: projection, route and layout; 9:16 words inside the band; glow and words read on the night", () => {
  const p = IS.iso(1, 0, 10);
  assert.ok(Math.abs(p.x - 8.66) < 0.01 && Math.abs(p.y - 5) < 1e-9);
  const r = IS.route(8, 5);
  assert.deepEqual(r, IS.route(8, 5));
  for (let k = 1; k < r.length; k++) assert.equal(Math.abs(r[k].gx - r[k - 1].gx) + Math.abs(r[k].gy - r[k - 1].gy), 6, "one step of six units along the grid");
  for (let k = 1; k < r.length; k++) assert.ok(IS.iso(r[k].gx, r[k].gy, 1).x > IS.iso(r[k - 1].gx, r[k - 1].gy, 1).x, "the route runs to the right");
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = IS.layout(W, H);
    for (const b of [L.chip, L.line, L.stLine, L.card]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.line.y + L.line.h <= L.card.y, "line above the card");
    else assert.ok(L.line.x + L.line.w <= L.card.x, "line beside the card");
  }
  const T = IS.layout(1080, 1920);
  for (const b of [T.chip, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = IS.palette(brand);
    assert.ok(con(P.glow, P.night) >= 5, "glow on the night");
    assert.ok(con(P.ink, P.night) >= 12, "words on the night");
    assert.ok(con(P.chipInk, P.glow) >= 3, "chip words");
  }
});

test("amphora and iso: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "amphora" && !!window.PulseAmphora'));
  assert.ok(html.includes('data.lookWorld === "iso" && !!window.PulseIso'));
  assert.ok(html.includes("lib/red-figure.js") && html.includes("lib/iso-glow.js"));
  assert.ok(html.includes('LOOKWORLD === "folio" || LOOKWORLD === "amphora" || LOOKWORLD === "iso"'));
  for (const s of [srcA, srcI]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "no timeline callbacks or yoyo: plain seekable tweens");
  }
});

test("red-figure and iso-glow expand to their parts and are catalogued", () => {
  for (const [id, world] of [["red-figure", "amphora"], ["iso-glow", "iso"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
