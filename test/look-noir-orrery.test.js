// Look 66 Graphic noir (lib/noir.js) and Look 67 Botanical orrery (lib/orrery.js) (run 126).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/noir.js");
require("../templates/director/lib/orrery.js");
const NO = globalThis.PulseNoir;
const OR = globalThis.PulseOrrery;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcN = readFileSync(new URL("../templates/director/lib/noir.js", import.meta.url), "utf8");
const srcO = readFileSync(new URL("../templates/director/lib/orrery.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];

test("graphic noir: panel, tag and box in the frame and the 9:16 band; words and the one colour read on the box", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = NO.layout(W, H);
    for (const b of [L.pic, L.tag, L.line, L.stLine, L.stTag]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (W < H * 1.3) assert.ok(L.tag.y >= L.pic.y + L.pic.h && L.line.y >= L.tag.y + L.tag.h, "tag and box under the panel");
  }
  const T = NO.layout(1080, 1920);
  assert.ok(T.tag.y >= 288 && T.line.y + T.line.h <= 1248 && T.stLine.y >= 288 && T.stLine.y + T.stLine.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = NO.palette(br);
    assert.ok(lum(P.night) <= 0.006 && con(P.word, P.box) >= 12 && con(P.em, P.box) >= 4.5 && con(P.tagInk, P.tag) >= 12, JSON.stringify(br));
  }
  assert.ok(NO.tilt(0) < 0 && NO.tilt(1) > 0 && Math.abs(NO.tilt(2)) <= 4.5 && Math.abs(NO.tilt(3)) >= 2.5, "a Dutch angle that flips side");
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcN), "deterministic");
});

test("botanical orrery: the circle reads at the front of its orbit, small and dim at the back; words read on the night", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = OR.layout(W, H);
    for (const b of [L.kick, L.line, L.stLine, L.stKick]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    const f = OR.onOrbit(L, 90), back = OR.onOrbit(L, -90);
    assert.ok(f.s > 0.99 && back.s < 0.3 && f.light > back.light, "front big and lit, back small and dim");
    const disc = { x: f.x - L.d / 2, y: f.y - L.d / 2, w: L.d, h: L.d };
    assert.ok(inFrame(disc, W, H), `the read circle in the frame ${W}x${H}`);
    if (W < H * 1.3) assert.ok(disc.y + disc.h * 1.06 <= L.kick.y, `the circle clears the kicker ${W}x${H}`);
  }
  const T = OR.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248 && T.stLine.y + T.stLine.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = OR.palette(br);
    assert.ok(lum(P.sky) <= 0.025 && con(P.word, P.sky) >= 10 && con(P.gold, P.sky) >= 6, JSON.stringify(br));
  }
  assert.equal(OR.leafPath(0, 0, 1, 1).length, 6);
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcO), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["graphic-noir"].world, "noir"); assert.equal(LOOKS["botanical-orrery"].world, "orrery");
  assert.ok(html.includes('src="lib/noir.js"') && html.includes('src="lib/orrery.js"'));
  assert.ok(html.includes("window.PulseNoir.build") && html.includes("window.PulseOrrery.build"));
  for (const id of ["look.graphic-noir", "look.botanical-orrery"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
  }
});
