// Look 12 risograph (lib/riso-print.js) and Look 14 cinemagraph calm (lib/cinemagraph.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/riso-print.js");
require("../templates/director/lib/cinemagraph.js");
const RI = globalThis.PulseRiso;
const ST = globalThis.PulseStill;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcR = readFileSync(new URL("../templates/director/lib/riso-print.js", import.meta.url), "utf8");
const srcS = readFileSync(new URL("../templates/director/lib/cinemagraph.js", import.meta.url), "utf8");

test("riso: sheets stay in the frame; on 9:16 the words and the print sit inside the 288-1248 px band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = RI.layout(W, H, photo);
    for (const b of [L.type, L.pic].filter(Boolean)) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, `${W}x${H} ${photo}`);
  }
  const L = RI.layout(1080, 1920, true);
  assert.ok(L.type.y >= 288 && L.pic.y + L.pic.h <= 1248);
});

test("riso: two brand inks, seeded registration 4-7 px and a wobble of at most 1.5 px", () => {
  const I = RI.inks({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(I.a, "#d99a4e");
  assert.ok(I.b.startsWith("rgb(") && I.paper.startsWith("rgb("));
  for (let k = 0; k < 20; k++) {
    const r = RI.reg(k, 10.8), d = Math.hypot(r.x, r.y);
    assert.ok(d >= 3.99 && d <= 7.01, String(d));
    assert.deepEqual(RI.reg(k, 10.8), r);
    const w = RI.wobble(k, 10.8);
    assert.ok(Math.abs(w.x) <= 1.5 && Math.abs(w.y) <= 1.5);
  }
  assert.deepEqual(RI.rows("Proof it *overnight*", 10), ["Proof it", "*overnight*"]);
});

test("cinemagraph: every beat loops in whole cycles (the last frame equals the first)", () => {
  for (const len of [3.6, 4.2, 5, 7.9]) {
    const n = ST.cycles(len);
    assert.ok(n >= 1);
    const a = ST.loop(0, len, n), b = ST.loop(len, len, n);
    assert.ok(Math.abs(a.scale - b.scale) < 1e-9 && Math.abs(a.lift - b.lift) < 1e-9);
    assert.ok(Math.abs(a.glint - (b.glint % 1)) < 1e-9);
    assert.ok(ST.loop(len / (2 * n), len, n).scale > 1.017);
  }
  const Q = ST.quiet(1080, 1920);
  assert.ok(Q.bottom <= 1248);
});

test("riso and still: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "riso" && !!window.PulseRiso'));
  assert.ok(html.includes('data.lookWorld === "still" && !!window.PulseStill'));
  assert.ok(html.includes("lib/riso-print.js") && html.includes("lib/cinemagraph.js"));
  assert.ok(html.includes('LOOKWORLD === "riso" || LOOKWORLD === "still"'));
  for (const s of [srcR, srcS]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("risograph and cinemagraph expand to their parts and are catalogued", () => {
  for (const [id, world] of [["risograph", "riso"], ["cinemagraph", "still"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
