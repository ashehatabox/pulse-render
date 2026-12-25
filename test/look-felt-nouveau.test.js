// Look 74 Letter board (lib/letterboard.js) and Look 75 Art Nouveau poster (lib/art-nouveau.js) (run 132).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/letterboard.js");
require("../templates/director/lib/art-nouveau.js");
const F = globalThis.PulseFelt;
const N = globalThis.PulseNouveau;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcF = readFileSync(new URL("../templates/director/lib/letterboard.js", import.meta.url), "utf8");
const srcN = readFileSync(new URL("../templates/director/lib/art-nouveau.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];

test("letter board: the 9:16 board's letters inside 288-1248 px; lines set on the grid; colours read", () => {
  const L = F.layout(1080, 1920);
  assert.ok(L.inner.y >= 288 && L.inner.y + L.inner.h <= 1248, "letters inside the band");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = F.layout(W, H); assert.ok(M.board.x + M.board.w <= W && M.board.y + M.board.h <= H && M.print.cx + M.print.w / 2 <= M.board.x, `${W}x${H}`); }
  const st = F.setLine("Wrap it in *linen*, not plastic", "Tip 1", 900, 400, 80);
  const rows = st.rows.map((r) => r.map((c) => c.ch).join(""));
  assert.ok(rows.join(" ").includes("LINEN,"), "punctuation stays on its word");
  assert.ok(st.rows.flat().filter((c) => c.e).map((c) => c.ch).join("") === "LINEN", "only the emphasised word in the accent");
  for (const r of st.rows) assert.ok(r.length * st.cw <= 900 + 1e-6);
  assert.ok(st.rows.length * st.pitch + st.kf * 1.32 + st.f * 0.35 <= 400);
  for (const br of BRANDS) { const C = F.palette(br); assert.ok(con(C.letter, C.felt) >= 10 && con(C.emph, C.felt) >= 3.2 && con(C.tagInk, C.tag) >= 7, JSON.stringify(br)); }
  for (let t = 0; t < 30; t += 0.37) assert.ok(Math.abs(F.sway(t, 1.4)) <= 1.4 + 1e-9);
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcF), "deterministic");
});

test("art nouveau: the 9:16 lettering panel inside the band; the window and panel in frame; colours read", () => {
  const L = N.layout(1080, 1920);
  assert.ok(L.panel.y >= 288 && L.panel.y + L.panel.h <= 1248);
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const M = N.layout(W, H);
    assert.ok(M.win.x >= 0 && M.win.x + M.win.w <= W && M.win.y >= 0 && M.win.y + M.win.h <= H, `${W}x${H} window`);
    assert.ok(M.panel.x + M.panel.w <= W && M.panel.y + M.panel.h <= H, `${W}x${H} panel`);
  }
  assert.ok(N.archPath(0, 0, 100, 200).includes("A50,50"));
  assert.ok(N.pie(50, 50, 40, 0.25).startsWith("M50,50 L50,10"));
  assert.ok(N.pie(50, 50, 40, 1).includes("A40,40 0 1 1"));
  assert.ok(N.vine(0, 100, 10, 0, 1).startsWith("M0.0,100.0 C"));
  for (const br of BRANDS) { const C = N.palette(br); assert.ok(con(C.words, C.panel) >= 7 && con(C.emph, C.panel) >= 4.5 && con(C.line, C.paper) >= 7, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcN), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS.letterboard.world, "felt"); assert.equal(LOOKS["art-nouveau"].world, "nouveau");
  assert.ok(html.includes('src="lib/letterboard.js"') && html.includes('src="lib/art-nouveau.js"'));
  assert.ok(html.includes("window.PulseFelt.build") && html.includes("window.PulseNouveau.build"));
  for (const id of ["look.letterboard", "look.art-nouveau"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
  }
});
