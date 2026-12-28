// Look 50 Pinscreen (lib/pinscreen.js) and Look 51 Crayon drawing (lib/crayon.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/pinscreen.js");
require("../templates/director/lib/crayon.js");
const PN = globalThis.PulsePins;
const CR = globalThis.PulseCrayon;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcP = readFileSync(new URL("../templates/director/lib/pinscreen.js", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/crayon.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }];

test("pinscreen: parts in the frame and the 9:16 band; words read on the board; heights and the press wave", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = PN.layout(W, H);
    for (const b of [L.kick, L.pic, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.kick.y + L.kick.h <= L.pic.y + 1 && L.pic.y + L.pic.h <= L.line.y + 1);
    else assert.ok(L.pic.x + L.pic.w < L.line.x, "words beside the field");
    assert.ok(L.rows * L.pitch <= L.pic.h + 0.5 && L.cols * L.rows >= 2500 && L.cols * L.rows <= 6000, "a few thousand pins");
  }
  const T = PN.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = PN.palette(brand);
    assert.ok(con(P.word, P.board) >= 7, "words"); assert.ok(con(P.emph, P.board) >= 4.5, "emphasis");
    assert.ok(lum(P.board) < 0.05, "a dark board");
  }
  const h = PN.heights([...Array(100).keys()]);
  assert.equal(h[0], 0); assert.equal(h[99], 1); assert.ok(h[50] > 0.4 && h[50] < 0.6);
  assert.equal(PN.press(0, 5, 0), 0, "before the wave"); assert.equal(PN.press(5, 5, 0), 1, "settled at the focus by the cut");
  assert.ok(PN.press(5, 5, 1) < 1 && PN.press(6, 5, 1) === 1, "the far corner later");
  assert.equal(PN.bump(0), 0); assert.ok(Math.abs(PN.bump(1)) < 1e-9); assert.ok(PN.bump(0.5) > 0.3);
  assert.ok(PN.fit("Wipe, oil each link, wipe *again*", 930, 190, 80, 2) > 30);
});

test("crayon: parts in the band; words read on the paper; five crayons by light; tooth seekable", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = CR.layout(W, H);
    for (const b of [L.sheet, L.kick, L.pic, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    for (const b of [L.kick, L.pic, L.line, L.stLine]) assert.ok(b.x >= L.sheet.x && b.y >= L.sheet.y && b.x + b.w <= L.sheet.x + L.sheet.w && b.y + b.h <= L.sheet.y + L.sheet.h, "on the sheet");
    if (L.tall || L.stack) assert.ok(L.pic.y + L.pic.h <= L.line.y + 1, "words under the drawing");
    else assert.ok(L.pic.x + L.pic.w < L.line.x);
  }
  const T = CR.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = CR.palette(brand);
    assert.ok(lum(P.paper) >= 0.6, "light paper");
    assert.ok(con(P.word, P.paper) >= 7, "crayon words"); assert.ok(con(P.emph, P.paper) >= 4.5, "emphasis crayon");
  }
  const px3 = []; for (let i = 0; i < 200; i++) { const v = (i % 5) * 60; px3.push(v, v, v); }
  const K = CR.crayons(Float32Array.from(px3), 5);
  assert.equal(K.colors.length, 5);
  for (let c = 1; c < 5; c++) assert.ok(K.colors[c][0] >= K.colors[c - 1][0], "darkest first");
  assert.equal(K.labels[0], 0); assert.equal(K.labels[4], 4);
  assert.equal(CR.waxy([100, 100, 100]), "#646464");
  for (const [x, y] of [[0, 0], [12.5, 99], [700, 300]]) { const t = CR.tooth(x, y); assert.ok(t >= 0 && t <= 1); assert.equal(t, CR.tooth(x, y)); }
  assert.equal(CR.hash(3, 4, 5), CR.hash(3, 4, 5));
  const D = CR.drawTimes(false); assert.ok(D.outline < D.fill[0] && D.fill.every((v, i) => i === 0 || v > D.fill[i - 1]), "outline first, then the crayons dark to light");
});

test("pins and crayon: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "pins" && !!window.PulsePins'));
  assert.ok(html.includes('data.lookWorld === "crayon" && !!window.PulseCrayon'));
  assert.ok(html.includes("lib/pinscreen.js") && html.includes("lib/crayon.js"));
  assert.ok(html.includes('LOOKWORLD === "inlay" || LOOKWORLD === "pins" || LOOKWORLD === "crayon"'));
  for (const s of [srcP, srcC]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
  assert.ok(srcP.includes("onUpdate: function () { draw(clock.t); }"), "the pins are drawn from the timeline's time");
});

test("pinscreen and crayon expand to their parts and are catalogued", () => {
  for (const [id, world] of [["pinscreen", "pins"], ["crayon", "crayon"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
