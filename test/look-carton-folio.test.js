// Look 38 Cardboard diorama (lib/cardboard-diorama.js) and Look 39 Editorial paper (lib/editorial-paper.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/cardboard-diorama.js");
require("../templates/director/lib/editorial-paper.js");
const CA = globalThis.PulseCarton;
const FO = globalThis.PulseFolio;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/cardboard-diorama.js", import.meta.url), "utf8");
const srcF = readFileSync(new URL("../templates/director/lib/editorial-paper.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test("cardboard diorama: box, sign and standee in the frame; 9:16 signs inside the band; inks read on the kraft sign", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = CA.layout(W, H);
    for (const b of [L.open, L.back, L.sign, L.stand, L.stSign]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(L.stand.y + L.stand.h <= L.open.y + L.open.h, "the standee stands inside the box");
  }
  const T = CA.layout(1080, 1920);
  for (const b of [T.sign, T.stSign]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#ffe066" }]) {
    const P = CA.palette(brand);
    assert.ok(con(P.ink, P.sign) >= 7, "marker ink on the sign");
    assert.ok(con(P.mark, P.sign) >= 2.9, "emphasis on the sign");
  }
  assert.equal(CA.steps12(0.49, 1), 5 / 12);
  assert.deepEqual(CA.boil(7, 10), CA.boil(7, 10));
  assert.notDeepEqual(CA.boil(7, 10), CA.boil(8, 10));
  assert.ok(Math.abs(CA.boil(3, 10).x) <= 0.9);
  for (let k = 0; k < 3; k++) assert.ok(CA.backdrop(k, 800, 600).length >= 2);
});

test("editorial paper: grid parts in the frame; 9:16 words inside the band; big word, counter and barcode", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = FO.layout(W, H);
    for (const b of [L.strip, L.big, L.line, L.panel, L.stBig, L.stLine, L.code]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(L.big.y + L.big.h <= L.line.y + 0.5);
  }
  const T = FO.layout(1080, 1920);
  for (const b of [T.strip, T.big, T.line, T.stBig, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  assert.ok(T.line.y + T.line.h <= T.panel.y);
  assert.equal(FO.bigWord("Store it cut side *down*"), "down");
  assert.equal(FO.bigWord("Chain squeaking again?"), "squeaking");
  assert.equal(FO.counter(1, 5), "02 / 05");
  assert.deepEqual(FO.barcode(3, 20), FO.barcode(3, 20));
  for (const brand of [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#fafafa", ink: "#111111", accent: "#ffe066" }]) {
    const P = FO.palette(brand);
    assert.ok(con(P.em, P.paper) >= 4.5, "italic accent reads on the paper");
    assert.ok(con(P.ink, P.paper) >= 10);
    assert.ok(con(P.pillInk, P.pill) >= 3);
  }
});

test("carton and folio: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "carton" && !!window.PulseCarton'));
  assert.ok(html.includes('data.lookWorld === "folio" && !!window.PulseFolio'));
  assert.ok(html.includes("lib/cardboard-diorama.js") && html.includes("lib/editorial-paper.js"));
  assert.ok(html.includes('LOOKWORLD === "tele" || LOOKWORLD === "carton" || LOOKWORLD === "folio"'));
  for (const s of [srcC, srcF]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "no timeline callbacks or yoyo: plain seekable tweens");
  }
});

test("cardboard-diorama and editorial-paper expand to their parts and are catalogued", () => {
  for (const [id, world] of [["cardboard-diorama", "carton"], ["editorial-paper", "folio"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
