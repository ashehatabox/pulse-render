// Look 92 Marbled paper (lib/marbled-paper.js) and Look 93 LED board (lib/led-board.js) (run 144).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/marbled-paper.js");
require("../templates/director/lib/led-board.js");
const Mb = globalThis.PulseMarbling;
const Ld = globalThis.PulseLed;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/marbled-paper.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/led-board.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ accent: "#d99a4e" }, { accent: "#e4572e" }, { accent: "#2a3a8a" }, { accent: "#ffe066" }, { accent: "#7a1f3d" }, { accent: "#b5562b" }, { accent: "#e2b443" }, { accent: "#9fd8c8" }, { accent: "#1f9e8a", ground: "#0f1c24", ink: "#eef3f1" }, { accent: "#d99a4e", ground: "#fbf6ec", ink: "#33241b" }, {}];
const inside = (r, W, H) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5;

test("marbled paper: label and tab words read for every brand; 9:16 words inside 288-1248 px; layouts in the frame", () => {
  for (const br of BRANDS) {
    const P = Mb.palette(br);
    assert.ok(con(P.ink, P.label) >= 9 && con(P.em, P.label) >= 4.5 && con(P.tabInk, P.tab) >= 4.5, JSON.stringify(br));
    assert.equal(P.inks.length, 6);
  }
  const T = Mb.layout(1080, 1920);
  assert.ok(T.tab.y >= 288 && T.label.y >= 288 && T.label.y + T.label.h <= 1248 && T.solo.y >= 288 && T.solo.y + T.solo.h <= 1248);
  assert.ok(T.label.y + T.label.h < T.sheet.y, "the label stays above the print");
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const caps of [false, true]) {
    const M = Mb.layout(W, H, caps);
    assert.ok(inside(M.label, W, H) && inside(M.sheet, W, H) && inside(M.solo, W, H), `${W}x${H}`);
    if (!M.tall) assert.ok(M.sheet.x + M.sheet.w < M.label.x && (!caps || M.label.y + M.label.h <= 0.71 * H), `${W}x${H} caps ${caps}`);
  }
});

test("marbled paper: the bath is seeded drops and tine-line comb strokes; every stroke drags the pattern", () => {
  const h = 16 / 9, D = Mb.drops(h, 7, 16);
  assert.deepEqual(D, Mb.drops(h, 7, 16)); assert.notDeepEqual(D, Mb.drops(h, 8, 16));
  assert.ok(D.every((d) => d.r > 0 && d.c >= 0 && d.c < 6));
  const C0 = Mb.comb(0, 7), C1 = Mb.comb(1, 7), C4 = Mb.comb(4, 7);
  assert.ok(C0.down && !C1.down, "strokes alternate down and across");
  assert.ok(C4.sp < C0.sp, "finer each time");
  // the inverse of a downward stroke moves a point straight up by at most z, most at a tine
  const pts = []; for (let y = 0.2; y < 1.6; y += 0.11) for (let x = 0.03; x < 1; x += 0.07) pts.push([x, y]);
  const before = pts.map(([x, y]) => Mb.sample(x, y, D, [C0]));
  const after = pts.map(([x, y]) => Mb.sample(x, y, D, [C0, C1]));
  assert.ok(before.some((v, i) => v !== after[i]), "a new stroke changes the bath");
  assert.ok(pts.every(([x, y]) => Mb.sample(x, y, D, [C0]) === Mb.sample(x, y, D, [C0])), "pure");
  // a point far from every drop still falls inside one once enough rings are dropped: the bath is covered
  const bare = pts.filter(([x, y]) => Mb.sample(x, y, D, []) < 0).length;
  assert.ok(bare / pts.length < 0.25, `bath mostly covered (${bare} of ${pts.length} bare)`);
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcA), "deterministic");
});

test("LED board: words and kicker read on the black panel for every brand; fields inside the frame and the band", () => {
  for (const br of BRANDS) {
    const P = Ld.palette(br);
    assert.ok(con(P.words, P.panel) >= 12 && con(P.em, P.panel) >= 5.5 && con(P.kick, P.panel) >= 5.5, JSON.stringify(br));
  }
  const T = Ld.layout(1080, 1920);
  assert.ok(T.msg.y >= 288 && T.msg.y + T.msg.h <= 1248 && T.msg.y + T.msg.h < T.pic.y);
  assert.ok(T.pitch >= 14 && T.tpitch === T.pitch / 2, "coarse picture lamps, finer message lamps");
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const caps of [false, true]) {
    const M = Ld.layout(W, H, caps);
    assert.ok(inside(M.pic, W, H) && inside(M.msg, W, H), `${W}x${H}`);
    if (!M.tall) assert.ok(M.pic.x + M.pic.w < M.msg.x && (!caps || M.msg.y + M.msg.h <= 0.71 * H), `${W}x${H} caps ${caps}`);
  }
});

test("LED board: the refresh scan writes whole rows in steps; lamps keep dark dark and light light", () => {
  assert.equal(Ld.scanRows(0, 100), 0); assert.equal(Ld.scanRows(1, 100), 100);
  let last = 0; for (let p = 0; p <= 1.0001; p += 0.01) { const r = Ld.scanRows(p, 101, 3); assert.ok(r >= last && (r % 3 === 0 || r === 101)); last = r; }
  assert.equal(Ld.lamp(0), 0); assert.equal(Ld.lamp(255), 255);
  for (let v = 0; v < 255; v += 5) assert.ok(Ld.lamp(v + 5) >= Ld.lamp(v));
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcB), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["marbled-paper"].world, "marbling"); assert.equal(LOOKS["led-board"].world, "led");
  for (const [look, world] of [["marbled-paper", "marbling"], ["led-board", "led"]]) {
    const spec = { template: "director", data: { look, beats: [{ start: 0, seconds: 3, onScreen: "x" }] } };
    assert.equal(applyLook(spec).data.lookWorld, world);
  }
  assert.ok(html.includes('src="lib/marbled-paper.js"') && html.includes('src="lib/led-board.js"'));
  assert.ok(html.includes("window.PulseMarbling.build") && html.includes("window.PulseLed.build"));
  for (const id of ["look.marbled-paper", "look.led-board"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food|shop|restaurant|cafe/i.test(id + m.name), "never named after an industry");
  }
});
