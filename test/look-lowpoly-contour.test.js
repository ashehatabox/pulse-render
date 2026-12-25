// Look 82 Low-poly world (lib/lowpoly.js) and Look 83 Contour map (lib/contour-map.js) (run 137).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/lowpoly.js");
require("../templates/director/lib/contour-map.js");
const Lp = globalThis.PulsePs1;
const Tp = globalThis.PulseTopo;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcL = readFileSync(new URL("../templates/director/lib/lowpoly.js", import.meta.url), "utf8");
const srcT = readFileSync(new URL("../templates/director/lib/contour-map.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];

test("low-poly: 9:16 panel inside 288-1248 px; frame buffer a quarter wide; snap, dither and 15-bit colour; orbit keeps its distance", () => {
  const L = Lp.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.box.y + L.box.h <= 1248 && L.textBox.y + L.textBox.h <= 1248);
  assert.equal(L.lw, 240); assert.ok(L.cy * 1920 > L.box.y + L.box.h, "the board's centre under the words");
  assert.equal(Lp.snap(3.4), 3); assert.equal(Lp.snap(3.6), 4);
  const th = new Set(); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) th.add(Lp.bayer(x, y));
  assert.equal(th.size, 16); assert.equal(Lp.bayer(1, 2), Lp.bayer(5, 6));
  for (let v = 0; v <= 255; v += 17) assert.equal(Lp.quant(v, 0) % 8 === 0 || Lp.quant(v, 0) === 255, true);
  const st = { x: 0, z: 0, y: 1, cy: 5, face: 0.3, dir: 1 };
  for (const p of [0, 0.5, 1]) { const c = Lp.orbit(st, p, 6.5, false); const d = Math.hypot(c.x - st.x, c.z - st.z); assert.ok(d > 6 && d < 7, String(d)); }
  for (const br of BRANDS) { const P = Lp.palette(br); assert.ok(con(P.words, P.panelTop) >= 7 && con(P.emph, P.panelTop) >= 4.5, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcL), "deterministic");
});

test("contour map: 9:16 legend inside 288-1248 px above the face; marching squares closes a ring; index every fifth; colours read", () => {
  const L = Tp.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.box.y + L.box.h <= 1248 && L.textBox.y + L.textBox.h <= 1248 && L.box.y + L.box.h < L.face.y);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Tp.layout(W, H); assert.ok(M.face.x + M.face.w < M.box.x, `${W}x${H} legend beside the face`); }
  const lv = Tp.levels(35); assert.equal(lv.length, 34); assert.deepEqual(lv.filter((x) => x.index).length, 6);
  const g = 7, h = new Float32Array(g * g); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) h[y * g + x] = 1 - Math.hypot(x - 3, y - 3) / 4;
  const seg = Tp.isoSegments(h, g, g, 0.5); assert.ok(seg.length >= 16 && seg.length % 4 === 0, "a hill makes one closed ring of segments");
  assert.deepEqual(Tp.refs(6, 6).cols, ["A", "B", "C", "D", "E", "F"]);
  for (const br of BRANDS) { const P = Tp.palette(br); assert.ok(con(P.words, P.paper) >= 7 && con(P.emph, P.paper) >= 4.5 && con(P.line, P.tints[3]) >= 2.2, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcT), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["lowpoly-world"].world, "ps1"); assert.equal(LOOKS["contour-map"].world, "topo");
  assert.ok(html.includes('src="lib/lowpoly.js"') && html.includes('src="lib/contour-map.js"'));
  assert.ok(html.includes("window.PulsePs1.build") && html.includes("window.PulseTopo.build"));
  for (const id of ["look.lowpoly-world", "look.contour-map"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food/i.test(id + m.name), "never named after an industry");
  }
});
