import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { applyLook } from "../src/looks.js";
import { LEMO_MAP, LOOK_IDS, looksFromLemo } from "../src/look-sources/lemo-opuscar.js";

// E17: picture treatments (lib/treatment.js) and the Lemo-Opuscar map (src/look-sources/lemo-opuscar.js).
const require = createRequire(import.meta.url);
require("../templates/director/lib/treatment.js");
const T = globalThis.PulseTreat;
const code = readFileSync(new URL("../templates/director/lib/treatment.js", import.meta.url), "utf8");
const director = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const notice = readFileSync(new URL("../templates/director/vendor/NOTICE", import.meta.url), "utf8");
const BRAND = { ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" };

test("treatment: deterministic (no Math.random, no clock, no timers)", () => {
  const body = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const banned of ["Math.random", "Date.now", "new Date", "performance.now", "setTimeout", "setInterval", "requestAnimationFrame"]) assert.ok(!body.includes(banned), banned);
});

test("treatment: norm accepts the three kinds and clamps options", () => {
  assert.deepEqual(T.norm("dither-1bit"), { kind: "dither-1bit", cell: 3, amount: 1 });
  assert.equal(T.norm({ kind: "gradient-map", palette: "iron" }).palette, "iron");
  assert.equal(T.norm({ kind: "gradient-map", palette: "neon" }).palette, "brand");
  assert.equal(T.norm({ kind: "dither-1bit", cell: 40 }).cell, 6);
  assert.equal(T.norm({ kind: "riso-2ink", grain: 0 }).grain, 0);
  assert.equal(T.norm({ kind: "riso-2ink", amount: 3 }).amount, 1);
  assert.equal(T.norm("sepia"), null);
  assert.equal(T.norm(null), null);
});

test("treatment: brand inks — dark/light by brightness, accent kept", () => {
  const k = T.inks(BRAND);
  assert.deepEqual(k.dark, [0x33, 0x24, 0x1b]);
  assert.deepEqual(k.light, [0xfb, 0xf6, 0xec]);
  const flipped = T.inks({ ground: "#fbf6ec", ink: "#33241b", accent: "#d99a4e" });
  assert.deepEqual(flipped.dark, [0x33, 0x24, 0x1b]);
});

test("treatment: gradient-map ramp runs dark → accent → light (brand) and black → white (iron)", () => {
  const tv = T.table(T.stops({ palette: "brand" }, BRAND), 17).map((s) => s.split(" ").map(Number));
  assert.equal(tv[0].length, 17);
  assert.ok(Math.abs(tv[0][0] - 0x33 / 255) < 0.002 && Math.abs(tv[0][16] - Math.round(0xfb * 0.8 + 0xd9 * 0.2) / 255) < 0.002);
  const iron = T.table(T.IRON, 9).map((s) => s.split(" ").map(Number));
  assert.ok(iron[0][0] < 0.01 && iron[0][8] > 0.99);
});

test("treatment: the Bayer matrix is a permutation of 0–63 and the tile has 64 cells", () => {
  assert.deepEqual([...T.BAYER].sort((a, b) => a - b), Array.from({ length: 64 }, (_, i) => i));
  assert.equal((decodeURIComponent(T.bayerTile(3)).match(/<rect /g) || []).length, 64);
});

test("treatment: each filter is one static SVG filter in sRGB with the brand colours", () => {
  for (const kind of T.KINDS) {
    const f = T.filter("x", T.norm(kind), BRAND, 1080);
    assert.ok(f.startsWith('<filter id="x"') && f.endsWith("</filter>"), kind);
    assert.ok(f.includes('color-interpolation-filters="sRGB"'), kind);
    assert.ok(!/<animate/.test(f), kind);
  }
  assert.ok(T.filter("x", T.norm("riso-2ink"), BRAND, 1080).includes("rgb(217,154,78)"));
  assert.ok(decodeURIComponent(T.noiseTile(128, 0.75, [251, 246, 236])).includes('seed="7"'));
  assert.ok(T.filter("x", T.norm({ kind: "dither-1bit", amount: 0.5 }), BRAND, 1080).includes('k2="0.5"'));
});

test("treatment: the Director loads the lib and applies data.treatment once, before the recipe loop", () => {
  assert.ok(director.includes('<script src="lib/treatment.js"></script>'));
  const at = director.indexOf("window.PulseTreat.apply(document, data.treatment");
  assert.ok(at > 0 && at < director.indexOf("const DRIFTS = ["));
});

test("treatment: a Look's treatment reaches data.treatment; the spec's own wins", () => {
  const s = applyLook({ template: "director", data: { look: { treatment: "riso-2ink" }, beats: [] } });
  assert.deepEqual(s.data.treatment, { kind: "riso-2ink" });
  const own = applyLook({ template: "director", data: { look: { treatment: "riso-2ink" }, treatment: { kind: "dither-1bit" }, beats: [] } });
  assert.deepEqual(own.data.treatment, { kind: "dither-1bit" });
  assert.equal(applyLook({ template: "director", data: { look: { treatment: "sepia" }, beats: [] } }).data.treatment, undefined);
});

test("treatment: the ported Lemo-Opuscar code is credited in the vendor NOTICE", () => {
  assert.ok(notice.includes("Lemo-Opuscar") && notice.includes("439b98a"));
});

test("lemo map: every style once, valid verdicts, grammar ids only", () => {
  const slugs = LEMO_MAP.map((r) => r.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(slugs.length, 99);
  for (const r of LEMO_MAP) {
    assert.ok(["maps", "new", "part", "skip"].includes(r.verdict), r.slug);
    if (r.verdict === "maps") assert.ok(LOOK_IDS[r.look], `${r.slug} maps to an unknown Look ${r.look}`);
    if (r.verdict !== "skip") assert.ok(/^[a-z0-9-]+$/.test(r.look), r.slug);
    else assert.equal(r.look, null);
    assert.ok(r.note.length > 10, r.slug);
  }
  // Looks are named by visual grammar, never by an industry or subject (plan §3).
  const banned = /bakery|food|restaurant|fashion|sport|real-estate|fitness|beauty|jewel|medical|finance|legal|news|game|kids|wedding/;
  for (const id of Object.keys(looksFromLemo())) assert.ok(!banned.test(id), id);
  // the contributed styles and Clawd stay out of the ported batch
  assert.deepEqual(LEMO_MAP.filter((r) => r.batch === 1).map((r) => r.slug).sort(), ["one-bit-dither", "risograph", "thermal-camera"]);
  assert.equal(LEMO_MAP.find((r) => r.slug === "living-screencast").verdict, "skip");
});
