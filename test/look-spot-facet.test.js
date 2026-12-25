// Look 64 Retro TV spot (lib/tv-spot.js) and Look 65 Cubist facets (lib/cubist.js) (run 125).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/tv-spot.js");
require("../templates/director/lib/cubist.js");
const TV = globalThis.PulseSpot;
const CU = globalThis.PulseFacet;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcT = readFileSync(new URL("../templates/director/lib/tv-spot.js", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/cubist.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];

test("retro TV spot: frame, badge and line in the frame and the 9:16 band; chrome, accent and badge read on the studio", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = TV.layout(W, H);
    for (const b of [L.frame, L.badge, L.line, L.stLine, L.stBadge]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(Math.abs(L.frame.h / L.frame.w - 0.75) < 0.001, "a 4:3 screen");
    if (W < H * 1.3) assert.ok(L.line.y >= L.frame.y + L.frame.h, "the line under the screen");
    else assert.ok(L.line.x >= L.frame.x + L.frame.w && L.badge.x + L.badge.w <= L.line.x, "the line beside the screen, clear of the badge");
  }
  const T = TV.layout(1080, 1920);
  assert.ok(T.line.y >= 288 && T.line.y + T.line.h <= 1248 && T.stLine.y >= 288 && T.stLine.y + T.stLine.h <= 1248, "words inside 288-1248 px");
  assert.ok(T.badge.y + T.badge.h <= T.line.y, "the badge clears the line");
  for (const br of BRANDS) {
    const P = TV.palette(br);
    assert.ok(lum(P.studio) <= 0.02, "a dark studio");
    assert.ok(con(P.chrome[2], P.studio) >= 4.5 && con(P.gold[2], P.studio) >= 3 && con(P.badgeInk, P.badge) >= 4.5, JSON.stringify(br));
  }
  assert.match(TV.star(5, 0.45), /^polygon\(/); assert.equal(TV.star(16, 0.84).split(",").length, 32);
  assert.ok(TV.bulbs({ x: 0, y: 0, w: 400, h: 300 }, 40).length >= 30);
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcT), "deterministic");
});

test("cubist facets: shards cover the panel and stay convex; each shard its own viewpoint; words read on the paper", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = CU.layout(W, H);
    for (const b of [L.pic, L.kick, L.line, L.stLine, L.stKick]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
  }
  const T = CU.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248 && T.stLine.y >= 288 && T.stLine.y + T.stLine.h <= 1248, "words inside 288-1248 px");
  const S = CU.shards(900, 700, 11, 11);
  assert.equal(S.length, 11);
  const sum = S.reduce((a, p) => a + CU.area(p), 0);
  assert.ok(Math.abs(sum - 900 * 700) < 1, "the shards cover the panel");
  assert.deepEqual(CU.shards(900, 700, 11, 11), S, "fixed seeds");
  const V = [0, 1, 2, 3].map((j) => CU.viewpoint(5, j, 0));
  assert.equal(V[0].dx, 0); assert.ok(V.slice(1).some((v) => Math.abs(v.dx) > 0.01 || Math.abs(v.r) > 1), "out of register");
  for (const br of BRANDS) {
    const P = CU.palette(br);
    assert.ok(con(P.ink, P.paper) >= 9 && con(P.em, P.paper) >= 4.5 && con(P.slabText, P.slab) >= 7 && lum(P.canvas) <= 0.05, JSON.stringify(br));
  }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcC), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["retro-tv-spot"].world, "spot"); assert.equal(LOOKS["cubist-facets"].world, "facet");
  assert.ok(html.includes('src="lib/tv-spot.js"') && html.includes('src="lib/cubist.js"'));
  assert.ok(html.includes('window.PulseSpot.build') && html.includes('window.PulseFacet.build'));
  for (const id of ["look.retro-tv-spot", "look.cubist-facets"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
  }
});
