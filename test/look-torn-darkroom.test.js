// Look 88 Torn window (lib/torn-window.js) and Look 89 Darkroom print (lib/darkroom.js) (run 141).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/torn-window.js");
require("../templates/director/lib/darkroom.js");
const Tw = globalThis.PulseTorn;
const Dr = globalThis.PulseDarkroom;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/torn-window.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/darkroom.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ accent: "#d99a4e" }, { accent: "#e4572e" }, { accent: "#2a3a8a" }, { accent: "#ffe066" }, { accent: "#7a1f3d" }, { accent: "#b5562b" }, { accent: "#e2b443" }, { accent: "#9fd8c8" }, {}];
const inside = (r, W, H) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5;

test("torn window: words on the slip and tab read for every brand; 9:16 words in 288-1248 px; the rag is seeded", () => {
  for (const br of BRANDS) {
    const P = Tw.palette(br);
    assert.ok(con(P.ink, P.slip) >= 9 && con(P.em, P.slip) >= 4.5 && con(P.tabInk, P.tab) >= 4.5 && con(P.ink, P.paper) >= 9, JSON.stringify(br));
  }
  const T = Tw.layout(1080, 1920);
  assert.ok(T.tab.y >= 288 && T.slip.y + T.slip.h <= 1248 && T.words.y >= 288 && T.words.y + T.words.h <= 1248);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Tw.layout(W, H); assert.ok(inside(M.slip, W, H) && inside(M.words, W, H), `${W}x${H}`); }
  const a = Tw.rag(500, 900, 300, 22, 56, 10), b = Tw.rag(500, 900, 300, 22, 56, 10), c = Tw.rag(500, 900, 300, 27, 56, 10);
  assert.deepEqual(a, b); assert.notDeepEqual(a, c); assert.equal(a.length, 56);
  const rs = a.map(([x, y]) => Math.hypot(x - 500, y - 900));
  assert.ok(Math.max(...rs) - Math.min(...rs) > 20, "a torn edge, not a circle");
  assert.ok(Tw.rag(0, 0, 0, 3, 56, 10).every(([x, y]) => Math.hypot(x, y) < 1e-9), "closed at the start");
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcA), "deterministic");
});

test("darkroom: wall words and type print read for every brand; the print develops and the tray rocks gently", () => {
  for (const br of BRANDS) {
    const P = Dr.palette(br);
    assert.ok(con(P.words, P.wall) >= 9 && con(P.em, P.wall) >= 4.5 && con(P.typeInk, P.paper) >= 9 && con(P.typeEm, P.paper) >= 4.5 && con(P.tapeInk, P.tape) >= 9, JSON.stringify(br));
  }
  const T = Dr.layout(1080, 1920);
  assert.ok(T.tape.y >= 288 && T.words.y + T.words.h <= 1248 && T.words.y + T.words.h < T.tray.y && inside(T.tray, 1080, 1920));
  assert.ok(T.line + T.hang.h + 20 < T.words.y, "hung prints stay above the words");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Dr.layout(W, H); assert.ok(M.tray.x + M.tray.w < M.words.x && inside(M.words, W, H) && inside(M.tray, W, H), `${W}x${H}`); }
  assert.equal(Dr.develop(0), 0); assert.equal(Dr.develop(5), 1);
  for (let s = 0; s < 1.1; s += 0.1) assert.ok(Dr.develop(s + 0.1) >= Dr.develop(s));
  for (let t = 0; t < 30; t += 0.05) assert.ok(Math.abs(Dr.rock(t)) <= 1.25);
  assert.equal(Dr.rock(3.3), Dr.rock(3.3));
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcB), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["torn-window"].world, "torn"); assert.equal(LOOKS["darkroom-print"].world, "darkroom");
  for (const [look, world] of [["torn-window", "torn"], ["darkroom-print", "darkroom"]]) {
    const spec = { template: "director", data: { look, beats: [{ start: 0, seconds: 3, onScreen: "x" }] } };
    assert.equal(applyLook(spec).data.lookWorld, world);
  }
  assert.ok(html.includes('src="lib/torn-window.js"') && html.includes('src="lib/darkroom.js"'));
  assert.ok(html.includes("window.PulseTorn.build") && html.includes("window.PulseDarkroom.build"));
  for (const id of ["look.torn-window", "look.darkroom-print"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food|shop|photograph(er|y)-studio/i.test(id + m.name), "never named after an industry");
  }
});

test("in square and wide the words end above the voice's captions (71% of the height); without a voice nothing moves", () => {
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) {
    const t = Tw.layout(W, H, true), d = Dr.layout(W, H, true);
    assert.ok(t.slip.y + t.slip.h <= 0.705 * H && t.tab.y > 0.3 * H && inside(t.slip, W, H), `torn ${W}x${H}`);
    assert.ok(d.words.y + d.words.h <= 0.705 * H && d.words.y === Dr.layout(W, H).words.y, `darkroom ${W}x${H}`);
    assert.equal(Tw.layout(W, H).slip.y, 0.62 * H);
  }
  assert.deepEqual(Tw.layout(1080, 1920, true), Tw.layout(1080, 1920));
  assert.deepEqual(Dr.layout(1080, 1920, true), Dr.layout(1080, 1920));
  for (const f of ["torn-window.js", "darkroom.js"]) assert.match(readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8"), /caps = \(!o\.data \|\| o\.data\.captions !== false\) && !!\(S\.audio && [^;]*L = layout\(W, H, caps\)/);
});
