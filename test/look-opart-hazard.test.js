// Look 60 Op art (lib/op-art.js) and Look 61 Industrial poster (lib/hazard-poster.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/op-art.js");
require("../templates/director/lib/hazard-poster.js");
const OP = globalThis.PulseOpart;
const HZ = globalThis.PulseHazard;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcO = readFileSync(new URL("../templates/director/lib/op-art.js", import.meta.url), "utf8");
const srcH = readFileSync(new URL("../templates/director/lib/hazard-poster.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const inside = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];

test("op art: label and words in the frame and the 9:16 band; ink and accent read; line coverage is anti-aliased", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = OP.layout(W, H);
    for (const b of [L.pic, L.label, L.kick, L.line, L.stBox]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(inside(L.kick, L.label) && inside(L.line, L.label), "words on the label");
    assert.ok(L.spacing >= 14, "lines at least 14 px apart");
  }
  const T = OP.layout(1080, 1920);
  assert.ok(T.label.y >= 288 && T.label.y + T.label.h <= 1248 && T.stBox.y >= 288 && T.stBox.y + T.stBox.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = OP.palette(br);
    assert.ok(con(P.ink, P.paper) >= 12, "ink lines on the ground"); assert.ok(con(P.accent, P.label) >= 4.5, "accent words read");
  }
  assert.equal(OP.cover(0.25, 0.5, 20), 1, "middle of a line is ink");
  assert.equal(OP.cover(0.75, 0.5, 20), 0, "middle of a gap is ground");
  const edge = OP.cover(0.5, 0.5, 20); assert.ok(edge > 0.3 && edge < 0.7, "edges are soft");
  assert.equal(OP.cover(1.25, 0.5, 20), OP.cover(0.25, 0.5, 20), "repeats every spacing");
  const b = { x: 0, y: 0, w: 100, h: 100 };
  assert.equal(OP.feather(50, 50, b, 10), 1); assert.equal(OP.feather(-1, 50, b, 10), 0); assert.ok(OP.feather(5, 50, b, 10) < 1);
  // flash safety: the creep (0.25 spacing a second) plus the full morph (under 1 spacing in 0.9 s) stays under 3 crossings a second
  assert.ok(/phase = 0\.25 \* T/.test(srcO) && /\/ 0\.9/.test(srcO));
});

test("industrial poster: plate, tag, block and bands in the frame and the 9:16 band; two colours that read like a sign", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = HZ.layout(W, H);
    for (const b of [L.bandT, L.bandB, L.plate, L.tag, L.block, L.line, L.panel, L.stLine, L.stTag]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(inside(L.line, L.block) && inside(L.stLine, L.panel) && inside(L.stTag, L.panel), "words in their ink block");
  }
  const T = HZ.layout(1080, 1920);
  assert.ok(T.tag.y >= 288 && T.block.y + T.block.h <= 1248 && T.panel.y >= 288 && T.panel.y + T.panel.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = HZ.palette(br);
    assert.ok(con(P.sig, P.ink) >= 7, "ink on the signal ground"); assert.ok(con(P.title, P.ink) >= 12, "title reversed out of ink");
    assert.ok(con(P.emph, P.ink) >= 4.5 && con(P.kick, P.ink) >= 4.5, "emphasis and kicker read on ink");
  }
  assert.ok(HZ.tone(0) === 0 && HZ.tone(1) === 1 && HZ.tone(0.3) < 0.3 && HZ.tone(0.7) > 0.7, "a steep print curve");
  assert.equal(HZ.hash(3, 4), HZ.hash(3, 4));
  assert.ok(HZ.stripes(HZ.palette(BRANDS[0]), 12).includes("-45deg"));
});

test("op art and industrial poster: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "opart" && !!window.PulseOpart'));
  assert.ok(html.includes('data.lookWorld === "hazard" && !!window.PulseHazard'));
  assert.ok(html.includes("lib/op-art.js") && html.includes("lib/hazard-poster.js"));
  assert.ok(html.includes('LOOKWORLD === "opart" || LOOKWORLD === "hazard"'));
  assert.ok(html.includes(".look-opart .pic") && html.includes(".look-hazard .pic"));
  for (const s of [srcO, srcH]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
    assert.ok(!/visibility = [^;]*"visible"/.test(s), "children inherit their layer's visibility");
  }
});

test("op-art and industrial-poster expand to their parts and are catalogued", () => {
  for (const [id, world] of [["op-art", "opart"], ["industrial-poster", "hazard"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
