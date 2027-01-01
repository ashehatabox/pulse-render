// Look 90 Sky collage (lib/sky-collage.js) and Look 91 Word props (lib/word-props.js) (run 142).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/sky-collage.js");
require("../templates/director/lib/word-props.js");
const Sk = globalThis.PulseSky;
const Pr = globalThis.PulseProps;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const cutout = readFileSync(new URL("../src/cutout.js", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/sky-collage.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/word-props.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ accent: "#d99a4e" }, { accent: "#e4572e" }, { accent: "#2a3a8a" }, { accent: "#ffe066" }, { accent: "#7a1f3d" }, { accent: "#b5562b" }, { accent: "#e2b443" }, { accent: "#9fd8c8" }, { accent: "#2f7de1" }, {}];
const inside = (r, W, H) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5;

test("sky collage: paper words, emphasis band and kicker read for every brand; 9:16 words in 288-1248 px; seeded scissor cuts", () => {
  for (const br of BRANDS) {
    const P = Sk.palette(br);
    assert.ok(con(P.ink, P.paper) >= 9 && con(P.bandInk, P.band) >= 4.5 && con(P.kickInk, P.kick) >= 9, JSON.stringify(br));
  }
  const T = Sk.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.panel.y >= 288 && T.panel.y + T.panel.h <= 1248 && T.words.y >= 288 && T.words.y + T.words.h <= 1248);
  assert.ok(T.panel.y + T.panel.h < T.obj.y, "the cut-out floats below the words on 9:16");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Sk.layout(W, H); assert.ok(inside(M.panel, W, H) && inside(M.obj, W, H) && inside(M.words, W, H) && M.panel.x + M.panel.w <= M.obj.x + 1, `${W}x${H}`); }
  const a = Sk.scissor(100, 100, 400, 300, 9, 9), b = Sk.scissor(100, 100, 400, 300, 9, 9), c = Sk.scissor(100, 100, 400, 300, 13, 9);
  assert.deepEqual(a, b); assert.notDeepEqual(a, c); assert.equal(a.length, 9);
  assert.ok(a.every(([x, y]) => x >= 99 && x <= 501 && y >= 99 && y <= 401), "the cut stays inside its rect");
  assert.equal(Sk.rise(0, 1920, 1), 0); assert.ok(Sk.rise(2, 1920, 1.35) > Sk.rise(2, 1920, 1) && Sk.rise(2, 1920, 1) > Sk.rise(2, 1920, 0.45), "near layers pass faster");
  assert.ok(/lookWorld === "sky"/.test(cutout), "the worker cuts out the products for this world");
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcA), "deterministic");
});

test("word props: faces read on the wall for every brand; 9:16 words in 288-1248 px; the drop lands with a squash", () => {
  for (const br of BRANDS) {
    const P = Pr.palette(br);
    assert.ok(con(P.face, P.wall) >= 9 && con(P.em, P.wall) >= 4.5 && con(P.kickInk, P.kick) >= 4.5, JSON.stringify(br));
  }
  const T = Pr.layout(1080, 1920);
  assert.ok(T.words.y >= 288 && T.table <= 1248 && T.solo.y >= 288 && T.kick.y >= 288, "words stand inside the band");
  assert.ok(T.print.y + T.print.h < T.words.y, "the print hangs above the words");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Pr.layout(W, H); assert.ok(inside(M.print, W, H) && inside(M.words, W, H) && M.print.x + M.print.w < M.words.x && M.table <= H, `${W}x${H}`); }
  const V = Pr.layout(1080, 1920, true);
  assert.ok(V.table <= 0.54 * 1920 && V.words.y + V.words.h <= V.table + 1 && V.solo.y >= 288, "with a voice the upright table stands above the captions");
  assert.ok(V.print.y + V.print.h < V.words.y - 5.5 * V.u && /layout\(W, H, caps\)/.test(srcB), "and the small label fits between the print and the words");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) assert.deepEqual(Pr.layout(W, H, true), Pr.layout(W, H), "beside the print they are clear already");
  assert.equal(Pr.squash(0), 1); assert.equal(Pr.squash(1), 1); assert.ok(Pr.squash(0.75) < 0.9, "the landing squashes");
  const sh = Pr.extrude(20, "#884422", 12);
  assert.equal((sh.match(/#[0-9a-f]{6}/g) || []).length, 12, "twelve steps of the side");
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcB), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["sky-collage"].world, "sky"); assert.equal(LOOKS["word-props"].world, "props");
  for (const [look, world] of [["sky-collage", "sky"], ["word-props", "props"]]) {
    const spec = { template: "director", data: { look, beats: [{ start: 0, seconds: 3, onScreen: "x" }] } };
    assert.equal(applyLook(spec).data.lookWorld, world);
  }
  assert.ok(html.includes('src="lib/sky-collage.js"') && html.includes('src="lib/word-props.js"'));
  assert.ok(html.includes("window.PulseSky.build") && html.includes("window.PulseProps.build"));
  for (const id of ["look.sky-collage", "look.word-props"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food|shop|photograph(er|y)-studio/i.test(id + m.name), "never named after an industry");
  }
});

test("audit 34: the sky panel keeps its corners, so the words' box (pad + 4% of the short side) is inside the cut", () => {
  for (const [w, h] of [[907, 355], [886, 576], [432, 432], [806, 864]])
    for (const seed of [51, 58, 65, 72, 79]) {
      const p = Sk.panelCut(w, h, seed), m = Math.min(w, h), e = 0.041 * m;
      assert.deepEqual(p, Sk.panelCut(w, h, seed), "seeded");
      assert.ok(p.length >= 8 && p.every(([x, y]) => x >= -0.01 && x <= w + 0.01 && y >= -0.01 && y <= h + 0.01), "inside its rect");
      // every point is within 4% of the short side of the rect's edge: the polygon holds the inset rect
      assert.ok(p.every(([x, y]) => Math.min(x, w - x, y, h - y) <= e), JSON.stringify([w, h, seed]));
    }
  assert.ok(/var pp = panelCut\(box\.w, box\.h/.test(srcA) && /0\.04 \* Math\.min\(box\.w, box\.h\)/.test(srcA));
});
