// Look 76 Rubber hose bounce (lib/rubber-hose.js) and Look 77 Woven tapestry (lib/tapestry.js) (run 133).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/rubber-hose.js");
require("../templates/director/lib/tapestry.js");
const R = globalThis.PulseHose;
const T = globalThis.PulseWeave;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcR = readFileSync(new URL("../templates/director/lib/rubber-hose.js", import.meta.url), "utf8");
const srcT = readFileSync(new URL("../templates/director/lib/tapestry.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];

test("rubber hose: 9:16 kicker and ribbon inside 288-1248 px; one shared beat on twos; colours read", () => {
  const L = R.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.banner.y + L.banner.h <= 1248, "words inside the band");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = R.layout(W, H); assert.ok(M.frame.x + M.frame.w <= M.banner.x && M.banner.x + M.banner.w <= W && M.banner.y + M.banner.h <= H, `${W}x${H}`); }
  // the hop is stepped on twos: constant within a twelfth of a second, 0 on the down-beat, 1 at the top
  assert.equal(R.hop(0), 0); assert.ok(Math.abs(R.hop(0.25) - 1) < 1e-9);
  assert.equal(R.hop(1 / 12 + 0.001), R.hop(1 / 12 + 0.05));
  for (let t = 0; t < 10; t += 0.13) { const h = R.hop(t); assert.ok(h >= 0 && h <= 1); }
  assert.ok(R.noodle(100, 500, 200, 0.5).startsWith("M100.0,500.0 C"));
  assert.ok(R.ribbon(0, 0, 400, 100).body.startsWith("M"));
  for (const br of BRANDS) { const C = R.palette(br); assert.ok(con(C.words, C.banner) >= 12 && con(C.emph, C.banner) >= 4.5 && con(C.words, C.sign) >= 7, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcR), "deterministic");
});

test("tapestry: 9:16 lettered band inside 288-1248 px; the pan lands on each scene; wools and colours", () => {
  const L = T.layout(1080, 1920);
  assert.ok(L.band.y >= 288 && L.band.y + L.band.h <= 1248);
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) { const M = T.layout(W, H); assert.ok(M.pic.x + M.pic.w <= W && M.band.y + M.band.h <= M.bottom && M.pic.y > M.top, `${W}x${H}`); }
  const cuts = [4, 8, 12], cw = 1041, u = 10.8;
  assert.ok(Math.abs(T.panX(0, cuts, cw, u)) < 1e-9);
  assert.ok(Math.abs(T.panX(4.45, cuts, cw, u) - -cw) < 1e-6, "after the pan the next scene is square in view");
  assert.ok(Math.abs(T.panX(12.45, cuts, cw, u) - -3 * cw) < 1e-6);
  let prev = 1; for (let t = 0; t < 16; t += 0.05) { const x = T.panX(t, cuts, cw, u); assert.ok(x <= prev + 1e-9, "the camera only moves one way"); prev = x; }
  const C = T.wools([[0, 0, 0], [10, 10, 10], [250, 250, 250], [240, 240, 240], [200, 30, 30], [210, 40, 30]], 3);
  assert.equal(C.length, 3); assert.ok(C.some((c) => c[0] > 190 && c[1] < 60));
  for (const br of BRANDS) { const P = T.palette(br); assert.ok(con(P.words, P.linen) >= 9 && con(P.emph, P.linen) >= 4.5 && con(P.kick, P.linen) >= 4.5, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcT), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["rubber-hose"].world, "hose"); assert.equal(LOOKS.tapestry.world, "weave");
  assert.equal(LOOKS["rubber-hose"].cadence, 12);
  assert.ok(html.includes('src="lib/rubber-hose.js"') && html.includes('src="lib/tapestry.js"'));
  assert.ok(html.includes("window.PulseHose.build") && html.includes("window.PulseWeave.build"));
  for (const id of ["look.rubber-hose", "look.tapestry"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food/i.test(id + m.name), "never named after an industry");
  }
});
