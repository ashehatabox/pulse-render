// Look 70 VHS home tape (lib/vhs-tape.js) and Look 71 Art Deco poster (lib/deco-poster.js) (run 129).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/vhs-tape.js");
require("../templates/director/lib/deco-poster.js");
const V = globalThis.PulseVhs;
const D = globalThis.PulseDeco;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcV = readFileSync(new URL("../templates/director/lib/vhs-tape.js", import.meta.url), "utf8");
const srcD = readFileSync(new URL("../templates/director/lib/deco-poster.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];
const box = (R) => ({ y0: R.cy - R.h / 2, y1: R.cy + R.h / 2, x0: R.cx - R.w / 2, x1: R.cx + R.w / 2 });

test("vhs tape: OSD and title inside the 9:16 band and the frame; colours read; a real counter, never a date", () => {
  const T = V.layout(1080, 1920);
  for (const R of [T.title, T.blue]) { const b = box(R); assert.ok(b.y0 >= 288 && b.y1 <= 1248 && b.x0 >= 0 && b.x1 <= 1080); }
  assert.ok(T.osd.y >= 288, "OSD inside the band");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const L = V.layout(W, H); for (const R of [L.title, L.blue]) { const b = box(R); assert.ok(b.y0 >= 0 && b.y1 <= H && b.x0 >= 0 && b.x1 <= W, `${W}x${H}`); } }
  for (const br of BRANDS) { const P = V.palette(br); assert.ok(con(P.osd, P.box) >= 12 && con(P.emph, P.box) >= 5 && con(P.osd, P.blue) >= 7 && con(P.blueEm, P.blue) >= 3, JSON.stringify(br)); }
  assert.equal(V.counter(0), "0:00:00"); assert.equal(V.counter(75.9), "0:01:15");
  for (let n = 0; n < 200; n++) assert.ok(Math.abs(V.jitter(n, 10.8)) <= 0.7 * 10.8 + 1e-9);
  assert.ok(V.fit("Check it before it wears the cassette", 900, 280, 80, 3) > 30);
  assert.ok(!/Math\.random|Date\.now|performance\.now|new Date/.test(srcV), "deterministic, no clock or date");
});

test("deco poster: symmetric stepped window, plaque in the band, fan wipe closes and opens; metal reads", () => {
  const T = D.layout(1080, 1920);
  for (const R of [T.plaque, T.stPlaque, T.kick]) { const b = box(R); assert.ok(b.y0 >= 288 && b.y1 <= 1248, "words inside 288-1248 px"); }
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = D.layout(W, H), w = L.win;
    assert.ok(Math.abs(w.x + w.w / 2 - W / 2) < 1, "window centred");
    assert.ok(w.y + w.h < L.plaque.cy - L.plaque.h / 2, "window above the plaque");
    const pts = D.stepped(w.x, w.y, w.w, w.h, L.step);
    assert.equal(pts.length, 16);
    for (let i = 0; i < 7; i++) assert.ok(Math.abs(pts[i][0] - w.x + (pts[13 - i][0] - w.x - w.w)) < 1e-6, "mirror symmetric");
  }
  assert.ok(D.fanClip(0, 0, 10, 0).startsWith("polygon(") && D.fanClip(0, 0, 10, 1).split(",").length > D.fanClip(0, 0, 10, 0.5).split(",").length - 1);
  for (const br of BRANDS) { const P = D.palette(br); assert.ok(con(P.metal, P.wall) >= 5.2 && con(P.words, P.plaque) >= 10 && con(P.emph, P.plaque) >= 4.5, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcD), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["vhs-tape"].world, "vhs"); assert.equal(LOOKS["deco-poster"].world, "deco");
  assert.ok(html.includes('src="lib/vhs-tape.js"') && html.includes('src="lib/deco-poster.js"'));
  assert.ok(html.includes("window.PulseVhs.build") && html.includes("window.PulseDeco.build"));
  for (const id of ["look.vhs-tape", "look.deco-poster"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
  }
});
