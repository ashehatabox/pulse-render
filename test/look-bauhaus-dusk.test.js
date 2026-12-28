// Look 80 Bauhaus grid (lib/bauhaus.js) and Look 81 Golden hour (lib/golden-hour.js) (run 136).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/bauhaus.js");
require("../templates/director/lib/golden-hour.js");
const Bh = globalThis.PulseBauhaus;
const D = globalThis.PulseDusk;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/bauhaus.js", import.meta.url), "utf8");
const srcD = readFileSync(new URL("../templates/director/lib/golden-hour.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];

test("bauhaus: 9:16 words inside 288-1248 px above the photo; words-only circle under its words; slides only on rows or columns", () => {
  const L = Bh.layout(1080, 1920);
  assert.ok(L.rule.y >= 288 && L.box.y + L.box.h <= 1248);
  assert.ok(L.box.y + L.box.h <= L.photo.cy - L.photo.r, "the line above the photo");
  assert.ok(L.textBox.y >= 288 && L.textBox.y + L.textBox.h <= 1248);
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const M = Bh.layout(W, H), c = Bh.wordsCircle(W, H, M);
    assert.ok(c.cy - c.r >= M.textBox.y + M.textBox.h, `${W}x${H} words-only circle below the words`);
    if (!M.tall) assert.ok(M.photo.cx + M.photo.r <= M.box.x && M.photo.cx - M.photo.r >= 0, `${W}x${H} photo beside the words`);
  }
  for (let k = 0; k < 6; k++) for (let j = 0; j < 6; j++) { const s = Bh.slideOf(k, j); assert.equal(Math.abs(s.x) + Math.abs(s.y), 1, "never on a slant"); }
  assert.deepEqual([0, 1, 2, 3].map(Bh.frameOf), ["circle", "square", "circle", "square"]);
  for (const br of BRANDS) { const P = Bh.palette(br); assert.ok(con(P.words, P.paper) >= 12 && con(P.emph, P.paper) >= 4.5 && con(P.shape, P.paper) >= 2.2 && con(P.counter, P.paper) >= 2.2, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcB), "deterministic");
});

test("golden hour: 9:16 words inside 288-1248 px and above the sun's bloom; square words beside it; sway stepped; colours read", () => {
  const L = D.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.box.y + L.box.h <= 1248 && L.textBox.y + L.textBox.h <= 1248);
  assert.ok(Math.max(L.box.y + L.box.h, L.textBox.y + L.textBox.h) <= L.sun.cy - L.bloom, "words above the bloom");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = D.layout(W, H); assert.ok(M.box.x + M.box.w <= M.sun.cx - M.bloom || M.box.y + M.box.h <= M.sun.cy - M.bloom, `${W}x${H}`); assert.ok(M.textBox.x + M.textBox.w <= M.sun.cx - M.bloom, `${W}x${H} words-only`); }
  assert.equal(D.sway(1.0, 0), D.sway(1.05, 0), "twelve steps a second");
  for (let t = 0; t < 20; t += 0.13) assert.ok(Math.abs(D.sway(t, 2)) <= 3.1);
  assert.equal(D.dusk(0, 5), 0); assert.equal(D.dusk(4, 5), 1); assert.equal(D.dusk(0, 1), 0);
  for (const br of BRANDS) { const P = D.palette(br); assert.ok(con(P.words, P.under) >= 7 && con(P.emph, P.under) >= 6 && con(P.kick, P.top) >= 6, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcD), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["bauhaus-grid"].world, "bauhaus"); assert.equal(LOOKS["golden-hour"].world, "dusk");
  assert.ok(html.includes('src="lib/bauhaus.js"') && html.includes('src="lib/golden-hour.js"'));
  assert.ok(html.includes("window.PulseBauhaus.build") && html.includes("window.PulseDusk.build"));
  for (const id of ["look.bauhaus-grid", "look.golden-hour"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food/i.test(id + m.name), "never named after an industry");
  }
});
