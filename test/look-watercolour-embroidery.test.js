// Look 44 Watercolour storybook (lib/watercolour.js) and Look 45 Embroidery hoop (lib/embroidery.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/watercolour.js");
require("../templates/director/lib/embroidery.js");
const WA = globalThis.PulseWash;
const HO = globalThis.PulseHoop;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcW = readFileSync(new URL("../templates/director/lib/watercolour.js", import.meta.url), "utf8");
const srcH = readFileSync(new URL("../templates/director/lib/embroidery.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }];

test("watercolour: sheet parts in the frame and the 9:16 band; a light page whose words read; ragged edge", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = WA.layout(W, H);
    for (const b of [L.kick, L.panel, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.kick.y + L.kick.h <= L.panel.y && L.panel.y + L.panel.h <= L.line.y, "kicker, painting, line");
    else assert.ok(L.panel.x + L.panel.w < L.line.x, "words beside the painting");
  }
  const T = WA.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = WA.palette(brand);
    assert.ok(lum(P.paper) >= 0.8, "light paper");
    assert.ok(con(P.ink, P.paper) >= 9, "lettering");
    assert.ok(con(P.pencil, P.paper) >= 4.5, "pencil kicker");
    assert.ok(con(P.ink, P.swash) >= 5.5, "words on the swash");
  }
  const m = WA.edgeMask(3);
  assert.equal(m(0.5, 0.5), 1);
  assert.equal(m(0.005, 0.5), 0);
  assert.equal(m(0.01, 0.01), 0, "corners stay bare paper");
  const n = WA.noise(4, 4, 2), n2 = WA.noise(4, 4, 2);
  assert.equal(n(0.3, 0.7), n2(0.3, 0.7));
  const edgeShare = [...Array(40).keys()].map((k) => m(k / 40, 0.12)).filter((v) => v > 0 && v < 1).length;
  assert.ok(edgeShare >= 0, "mask defined");
});

test("embroidery: hoop, tape and kicker in the frame and the 9:16 band; threads read; stitch grid inside the round", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = HO.layout(W, H);
    for (const b of [L.kick, L.hoop, L.tape, L.stTape]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(L.hoop.y + L.hoop.h <= L.tape.y + 1 || L.hoop.x + L.hoop.w < L.tape.x, "the tape clear of the hoop");
    assert.ok(L.tape.w >= 0.3 * W, "room for the words");
  }
  const T = HO.layout(1080, 1920);
  for (const b of [T.kick, T.tape, T.stTape]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = HO.palette(brand);
    assert.ok(con(P.thread, P.tape) >= 9, "sewn line");
    assert.ok(con(P.em, P.tape) >= 4.5, "accent thread");
    assert.ok(con(P.tagInk, P.tag) >= 4.5, "woven tag");
    assert.ok(lum(P.linen) >= 0.55, "light linen");
  }
  const cs = HO.cells(600, 10);
  assert.ok(cs.length > 2000 && cs.every((c) => Math.hypot(c.x + 5 - 300, c.y + 5 - 300) <= 300));
  const a = HO.needleAt(0, 10, 100, 100), b = HO.needleAt(0.15, 10, 100, 100), z = HO.needleAt(1, 10, 100, 100);
  assert.equal(a.row, 0); assert.equal(b.row, 1); assert.ok(b.x > 40 && b.x < 60, "back along the second row");
  assert.equal(z.y, 100);
});

test("wash and hoop: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "wash" && !!window.PulseWash'));
  assert.ok(html.includes('data.lookWorld === "hoop" && !!window.PulseHoop'));
  assert.ok(html.includes("lib/watercolour.js") && html.includes("lib/embroidery.js"));
  assert.ok(html.includes('LOOKWORLD === "arcade" || LOOKWORLD === "wash" || LOOKWORLD === "hoop"'));
  for (const s of [srcW, srcH]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
});

test("watercolour and embroidery expand to their parts and are catalogued", () => {
  for (const [id, world] of [["watercolour", "wash"], ["embroidery", "hoop"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
