// Look 72 Paper theatre (lib/paper-theatre.js) and Look 73 Pop-art halftone (lib/pop-halftone.js) (run 130).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/paper-theatre.js");
require("../templates/director/lib/pop-halftone.js");
const T = globalThis.PulseToy;
const P = globalThis.PulseBenday;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcT = readFileSync(new URL("../templates/director/lib/paper-theatre.js", import.meta.url), "utf8");
const srcP = readFileSync(new URL("../templates/director/lib/pop-halftone.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];
const cbox = (R) => ({ y0: R.cy - R.h / 2, y1: R.cy + R.h / 2, x0: R.cx - R.w / 2, x1: R.cx + R.w / 2 });

test("paper theatre: kicker and strip inside the 9:16 band, the print stands in the opening; colours read", () => {
  const L = T.layout(1080, 1920);
  for (const R of [L.kick, L.strip]) { const b = cbox(R); assert.ok(b.y0 >= 288 && b.y1 <= 1248, "words inside 288-1248 px"); }
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const M = T.layout(W, H), O = M.open, Pr = M.print;
    assert.ok(Pr.bottom - Pr.h >= O.y && Pr.w <= O.w && Pr.bottom <= O.y + O.h, `${W}x${H} print inside the opening`);
    assert.ok(M.bill.x >= 0 && M.bill.y >= 0 && M.bill.x + M.bill.w <= O.w && M.bill.y + M.bill.h <= O.h, "playbill inside the opening");
    const s = cbox(M.strip); assert.ok(s.y0 > O.y + O.h && s.y1 <= H && s.x0 >= 0 && s.x1 <= W, "strip under the stage, in frame");
  }
  for (const br of BRANDS) { const C = T.palette(br); assert.ok(con(C.words, C.strip) >= 10 && con(C.emph, C.strip) >= 4.5 && con(C.drape, C.card) >= 3, JSON.stringify(br)); }
  assert.equal(T.deckle(100, 80, 2, 3).length, 36);
  for (let t = 0; t < 30; t += 0.37) assert.ok(Math.abs(T.bob(t, 5)) <= 5 + 1e-9);
  assert.ok(T.fit("Pull them while the middle is *pale*", 900, 180, 70, 2) > 30);
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcT), "deterministic");
});

test("pop halftone: caption box and burst inside the 9:16 band; dots grow with darkness; colours read", () => {
  const L = P.layout(1080, 1920);
  assert.ok(L.box.y >= 288 && L.box.y + L.box.h <= 1248);
  assert.ok(L.burst.cy - L.burst.r * 0.82 >= 288 && L.burst.cy + L.burst.r * 0.82 <= 1248);
  assert.ok(L.stBox.y >= 288 && L.stBox.y + L.stBox.h <= 1248);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = P.layout(W, H); assert.ok(M.box.x + M.box.w <= W && M.box.y + M.box.h <= H && M.burst.cx + M.burst.r <= W && M.burst.cy + M.burst.r <= H, `${W}x${H}`); }
  assert.ok(P.dotR(0.3, 0.3, 0.6) > P.dotR(0.45, 0.3, 0.6) && P.dotR(0.6, 0.3, 0.6) === 0);
  assert.equal(P.burst(0, 0, 10, 12).length, 24);
  for (const br of BRANDS) { const C = P.palette(br); assert.ok(con(C.words, C.box) >= 12 && con(C.emph, C.box) >= 3 && con(C.dot, C.paper) >= 2.6 && con(C.burstInk, C.burst) >= 10, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcP), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["paper-theatre"].world, "toy"); assert.equal(LOOKS["pop-halftone"].world, "benday");
  assert.ok(html.includes('src="lib/paper-theatre.js"') && html.includes('src="lib/pop-halftone.js"'));
  assert.ok(html.includes("window.PulseToy.build") && html.includes("window.PulseBenday.build"));
  for (const id of ["look.paper-theatre", "look.pop-halftone"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
  }
});
