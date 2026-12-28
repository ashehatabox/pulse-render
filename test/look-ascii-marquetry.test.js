// Look 48 ASCII type picture (lib/ascii-type.js) and Look 49 Marquetry (lib/marquetry.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/ascii-type.js");
require("../templates/director/lib/marquetry.js");
const AS = globalThis.PulseAscii;
const MQ = globalThis.PulseInlay;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/ascii-type.js", import.meta.url), "utf8");
const srcM = readFileSync(new URL("../templates/director/lib/marquetry.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }];

test("ascii: parts in the frame and the 9:16 band; type reads on the page; glyphs picked by shape", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = AS.layout(W, H);
    for (const b of [L.kick, L.pic, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.kick.y + L.kick.h <= L.pic.y + 1 && L.pic.y + L.pic.h <= L.line.y + 1);
    else assert.ok(L.pic.x + L.pic.w < L.line.x, "words beside the picture");
    const g = AS.grid(L.pic.w, L.pic.h, L.cols);
    assert.ok(g.rows * g.ch <= L.pic.h + 0.5 && g.cw * g.cols <= L.pic.w + 0.5 && g.fs >= 14);
  }
  const T = AS.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = AS.palette(brand);
    assert.ok(con(P.ink, P.ground) >= 12, "ink"); assert.ok(con(P.acc, P.ground) >= 4.5, "accent");
    assert.ok(con(P.accText, P.acc) >= 4.5, "reversed emphasis");
  }
  const A = [{ g: "/", v: [0, 1, 0.5, 0.5, 1, 0] }, { g: "\\", v: [1, 0, 0.5, 0.5, 0, 1] }, { g: "-", v: [0, 0, 1, 1, 0, 0] }, { g: " ", v: [0, 0, 0, 0, 0, 0] }];
  assert.equal(AS.nearest(A, [0.1, 0.9, 0.5, 0.4, 0.8, 0.1]), "/", "a rising edge prints as a slash");
  assert.equal(AS.nearest(A, [0.9, 0.1, 0.5, 0.5, 0.1, 0.9]), "\\");
  assert.equal(AS.nearest(A, [0.05, 0, 0, 0.05, 0, 0]), " ");
  assert.ok(Math.abs(AS.gammaFor(0.7) ** 1 - Math.log(0.35) / Math.log(0.7)) < 1e-9 && AS.gammaFor(0.99) === 3 && AS.gammaFor(0.01) === 0.7);
  assert.ok(AS.localTone(0.9, 0.9) < 0.8 && AS.localTone(0.2, 0.8) === 0, "flat light pulled down, a dark edge in a light field prints empty");
  assert.equal(AS.hash(3, 4, 5), AS.hash(3, 4, 5));
  assert.deepEqual(AS.typeTimes(3, 0.02), [0, 0.02, 0.04]);
  assert.ok(AS.fit("Wipe, oil each link, wipe *again*", 950, 200, 71, 2) > 30);
});

test("marquetry: parts in the band; words read on the walnut; four levels by the photo's own light; grain is seekable", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = MQ.layout(W, H);
    for (const b of [L.kick, L.pic, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (!L.tall) assert.ok(L.pic.x + L.pic.w < L.line.x);
  }
  const T = MQ.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = MQ.palette(brand);
    assert.equal(P.woods.length, 4);
    assert.ok(con(P.word, P.panel) >= 7, "maple words"); assert.ok(con(P.emph, P.panel) >= 4.5, "emphasis veneer");
    assert.ok(lum(P.woods[0].hi) < lum(P.woods[3].hi), "walnut darker than maple");
  }
  const th = MQ.levels([...Array(100).keys()]);
  assert.deepEqual(th, [30, 55, 78]);
  assert.deepEqual([0, 40, 60, 99].map((v) => MQ.levelOf(v, th)), [0, 1, 2, 3]);
  for (const [x, y] of [[0, 0], [123.4, 55.1], [900, 1700]]) { const g = MQ.grain(x, y, 0.4, 7); assert.ok(g >= 0 && g <= 1); assert.equal(g, MQ.grain(x, y, 0.4, 7)); }
  assert.ok(Math.abs(MQ.noise(2, 3) - MQ.noise(2, 3)) === 0 && MQ.noise(2.5, 3.5) >= 0 && MQ.noise(2.5, 3.5) <= 1);
  assert.deepEqual(MQ.layTimes(false), [0, 0.18, 0.36, 0.54]);
});

test("ascii and inlay: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "ascii" && !!window.PulseAscii'));
  assert.ok(html.includes('data.lookWorld === "inlay" && !!window.PulseInlay'));
  assert.ok(html.includes("lib/ascii-type.js") && html.includes("lib/marquetry.js"));
  assert.ok(html.includes('LOOKWORLD === "duo" || LOOKWORLD === "ascii" || LOOKWORLD === "inlay"'));
  for (const s of [srcA, srcM]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
  assert.ok(srcA.includes("tl.set(s, { opacity: 1 }"), "typed letters by opacity: a child set visible would show through its hidden page");
});

test("ascii-type and marquetry expand to their parts and are catalogued", () => {
  for (const [id, world] of [["ascii-type", "ascii"], ["marquetry", "inlay"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
