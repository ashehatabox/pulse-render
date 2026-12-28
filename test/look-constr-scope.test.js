// Look 68 Constructivist montage (lib/constructivist.js) and Look 69 Oscilloscope trace (lib/oscilloscope.js) (run 128).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/constructivist.js");
require("../templates/director/lib/oscilloscope.js");
const CO = globalThis.PulseConstr;
const SC = globalThis.PulseScope;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/constructivist.js", import.meta.url), "utf8");
const srcS = readFileSync(new URL("../templates/director/lib/oscilloscope.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];
// the box a rectangle (centre, size) covers once turned by ang degrees
const turned = (R, ang) => { const r = (Math.abs(ang) * Math.PI) / 180, w = R.w * Math.cos(r) + R.h * Math.sin(r), h = R.w * Math.sin(r) + R.h * Math.cos(r); return { x: R.cx - w / 2, y: R.cy - h / 2, w, h }; };

test("constructivist montage: the slanted bar and the kicker stay in the frame and the 9:16 band; three inks read", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    for (const k of [0, 1]) {
      const L = CO.layout(W, H, k);
      for (const R of [L.bar, L.stBar, L.kick]) assert.ok(inFrame(turned(R, L.ang), W, H), `${W}x${H} k${k}`);
      assert.equal(L.wedge.length, 3);
    }
  }
  for (const k of [0, 1]) {
    const T = CO.layout(1080, 1920, k), bar = turned(T.bar, T.ang), st = turned(T.stBar, T.ang), kick = turned(T.kick, T.ang);
    assert.ok(bar.y >= 288 && bar.y + bar.h <= 1248 && st.y >= 288 && st.y + st.h <= 1248 && kick.y >= 288, "words inside 288-1248 px");
  }
  for (const br of BRANDS) {
    const P = CO.palette(br);
    assert.ok(con(P.words, P.ink) >= 11 && con(P.emph, P.ink) >= 4.5 && con(P.kick, P.paper) >= 11 && con(P.sig, P.paper) >= 2.3, JSON.stringify(br));
  }
  assert.ok(CO.axis(0) < 0 && CO.axis(1) > 0, "the axis flips side every beat");
  const t = CO.travel(1080, 1920, 7); assert.ok(Math.hypot(t.x, t.y) > Math.hypot(1080, 1920), "the push clears the frame");
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcC), "deterministic");
});

test("oscilloscope: one beam path from edges, the screen and readout in the band; phosphor and words read", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SC.layout(W, H);
    for (const b of [L.screen, L.read]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (W < H * 1.3) assert.ok(L.read.y >= L.screen.y + L.screen.h, "readout under the screen");
  }
  const T = SC.layout(1080, 1920);
  assert.ok(T.read.y >= 288 && T.read.y + T.read.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = SC.palette(br);
    assert.ok(con(P.beam, P.screen) >= 7 && con(P.words, P.bezel) >= 9, JSON.stringify(br));
  }
  // a white square on black: its edges chain into runs round the square, nothing outside it
  const w = 40, h = 40, g = new Float32Array(w * h);
  for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) g[y * w + x] = 1;
  const pts = SC.trace(g, w, h, 0.5, 4, 0);
  assert.ok(pts.length > 20 && pts.every((p) => p[0] >= 7 && p[0] <= 32 && p[1] >= 7 && p[1] <= 32), "edge points on the square");
  assert.ok(pts[0][2] === true && pts.filter((p) => p[2]).length < pts.length / 4, "mostly one continuous beam");
  const d = SC.pathOf(pts, 2, 2, 0, 0, 3); assert.ok(/^M/.test(d) && d.includes("L"));
  assert.ok(SC.lissajous(0, 0, 10, 10, 60).startsWith("M") && SC.sine(0, 0, 100, 5, 3, 40).split("L").length === 41);
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcS), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["constructivist-montage"].world, "constr"); assert.equal(LOOKS.oscilloscope.world, "scope");
  assert.ok(html.includes('src="lib/constructivist.js"') && html.includes('src="lib/oscilloscope.js"'));
  assert.ok(html.includes("window.PulseConstr.build") && html.includes("window.PulseScope.build"));
  for (const id of ["look.constructivist-montage", "look.oscilloscope"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
  }
});
