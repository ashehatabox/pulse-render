// Look 29 Sci-fi HUD (lib/scifi-hud.js) and Look 30 Bento grid (lib/bento-grid.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/scifi-hud.js");
require("../templates/director/lib/bento-grid.js");
const HU = globalThis.PulseHud;
const BE = globalThis.PulseBento;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcH = readFileSync(new URL("../templates/director/lib/scifi-hud.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/bento-grid.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;

test("sci-fi hud: boxes in the frame; on 9:16 the words sit inside the 288-1248 px band; one line colour from the accent", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = HU.layout(W, H, photo);
    for (const b of [L.text, L.pic, L.meta, L.bars].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
    for (const c of [L.globe, L.radar]) assert.ok(c.cx - c.r >= 0 && c.cx + c.r <= W && c.cy - c.r >= 0 && c.cy + c.r <= H);
    if (L.pic) assert.ok(L.text.y + L.text.h <= L.pic.y + 0.5 || L.text.x >= L.pic.x + L.pic.w - 0.5, "text clear of the photo");
  }
  for (const photo of [true, false]) {
    const L = HU.layout(1080, 1920, photo);
    for (const b of [L.text, L.meta, L.pic].filter(Boolean)) assert.ok(b.y >= 288 && b.y + b.h <= 1248, `${photo}`);
  }
  assert.equal(HU.counter(0, 5), "01 / 05");
  assert.equal(HU.counter(11, 12), "12 / 12");
  const m = HU.meridians(6, 100, 0);
  assert.equal(m.length, 6);
  assert.ok(m.every((v) => v >= 0 && v <= 100));
  const P = HU.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(P.line, "#d99a4e");
  const D = HU.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#1a2a6c" });
  assert.notEqual(D.line, "#1a2a6c", "a dark accent is lifted to read on black");
});

test("bento grid: every arrangement fills the grid box without overlaps; 9:16 text tile inside the band; casting", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (let k = 0; k < 5; k++) for (const st of [false, true]) {
    const A = BE.arrangement(W, H, k, st);
    const rs = Object.values(A);
    for (const r of rs) assert.ok(inFrame(r, W, H) && r.w > 50 && r.h > 50, `${W}x${H} ${k} ${st}`);
    for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) {
      const p = rs[a], q = rs[b];
      assert.ok(p.x + p.w <= q.x + 0.5 || q.x + q.w <= p.x + 0.5 || p.y + p.h <= q.y + 0.5 || q.y + q.h <= p.y + 0.5, `overlap ${W}x${H} ${k} ${st}`);
    }
    assert.ok(A.txt);
    if (W < H) assert.ok(A.txt.y >= 288 && A.txt.y + A.txt.h <= 1248, `band ${k} ${st}`);
  }
  // each arrangement uses every cell of the grid exactly once
  for (const set of [...BE.TALL, ...BE.SQ]) {
    const area = Object.values(set).reduce((s, c) => s + c[2] * c[3], 0);
    assert.ok(area === 60 || area === 48);
  }
  assert.deepEqual(BE.cast(1, [0, 1, 2], 3), { hero: 1, s1: 0, s2: 2 });
  assert.deepEqual(BE.cast(0, [0, 1, 2], 3), { hero: 0, s1: 2, s2: 1 });
  const st = BE.cast(1, [0, -1, 1], 2);
  assert.equal(st.hero, undefined);
  assert.ok(st.s1 >= 0 && st.s2 >= 0 && st.s1 !== st.s2);
  const P = BE.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(P.accent, "#d99a4e");
  assert.equal(P.dark, "#33241b");
});

test("hud and bento: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "hud" && !!window.PulseHud'));
  assert.ok(html.includes('data.lookWorld === "bento" && !!window.PulseBento'));
  assert.ok(html.includes("lib/scifi-hud.js") && html.includes("lib/bento-grid.js"));
  assert.ok(html.includes('LOOKWORLD === "hud" || LOOKWORLD === "bento"'));
  for (const s of [srcH, srcB]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("scifi-hud and bento-grid expand to their parts and are catalogued", () => {
  for (const [id, world] of [["scifi-hud", "hud"], ["bento-grid", "bento"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
