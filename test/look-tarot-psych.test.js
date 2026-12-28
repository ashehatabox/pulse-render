// Look 78 Tarot card (lib/tarot.js) and Look 79 Psychedelic poster (lib/psychedelic.js) (run 134).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/tarot.js");
require("../templates/director/lib/psychedelic.js");
const T = globalThis.PulseTarot;
const P = globalThis.PulsePsych;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcT = readFileSync(new URL("../templates/director/lib/tarot.js", import.meta.url), "utf8");
const srcP = readFileSync(new URL("../templates/director/lib/psychedelic.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];

test("tarot: 9:16 card words inside 288-1248 px; the card fits every shape; colours read; no number of its own", () => {
  const L = T.layout(1080, 1920), C = L.card;
  assert.ok(C.y + L.cart.y >= 288 && C.y + L.panel.y + L.panel.h <= 1248, "cartouche to title panel inside the band");
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = T.layout(W, H); assert.ok(M.card.x >= 0 && M.card.x + M.card.w <= W && M.card.y + M.card.h <= H, `${W}x${H}`); }
  for (let t = 0; t < 10; t += 0.07) { const f = T.flicker(t); assert.ok(f >= 0.82 && f <= 1); }
  assert.equal(T.flicker(1.01), T.flicker(1.1), "steps of an eighth of a second");
  assert.equal(T.initial({ name: "The Enchanted Loaf" }), "E"); assert.equal(T.initial({ name: "" }), "\u2726");
  for (const br of BRANDS) { const C2 = T.palette(br); assert.ok(con(C2.words, C2.panel) >= 9 && con(C2.emph, C2.panel) >= 4.5 && con(C2.gold, C2.cloth) >= 4, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcT), "deterministic");
});

test("psychedelic: 9:16 words inside 288-1248 px clear of the blob; the ripple is stepped; colours read", () => {
  const L = P.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.box.y + L.box.h <= 1248);
  assert.ok(L.box.y + L.box.h <= L.blob.cy - L.blob.r * 1.18, "line box above the blob and its ring");
  const S = P.layout(1080, 1080); assert.ok(S.blob.cx + S.blob.r * 1.18 <= S.box.x, "square: the line beside the blob");
  assert.equal(P.ripple(1, 0.501), P.ripple(1, 0.55), "twelve steps a second");
  for (let a = 0; a < 6.3; a += 0.3) { const r = P.ripple(a, 2.3); assert.ok(r > 0.88 && r < 1.12); }
  assert.ok(P.blobPath(100, 100, 50, 0).startsWith("M") && P.blobPath(100, 100, 50, 0).endsWith("Z"));
  assert.ok(P.bulge(2, 5) > P.bulge(0, 5) && P.bulge(0, 5) >= 1);
  for (const br of BRANDS) { const C = P.palette(br); assert.ok(con(C.words, C.puddle) >= 12 && con(C.emph, C.puddle) >= 7 && con(C.kick, C.ink) >= 7, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcP), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["tarot-card"].world, "tarot"); assert.equal(LOOKS["psychedelic-poster"].world, "psych");
  assert.ok(html.includes('src="lib/tarot.js"') && html.includes('src="lib/psychedelic.js"'));
  assert.ok(html.includes("window.PulseTarot.build") && html.includes("window.PulsePsych.build"));
  for (const id of ["look.tarot-card", "look.psychedelic-poster"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food/i.test(id + m.name), "never named after an industry");
  }
});
