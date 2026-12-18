import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// template.list-panel (lib/list-panel.js) and template.layer-buildup (lib/layer-buildup.js): planning and layout.
const require = createRequire(import.meta.url);
require("../templates/director/lib/list-panel.js");
require("../templates/director/lib/layer-buildup.js");
const LP = globalThis.PulseListPanel;
const BU = globalThis.PulseBuildup;

const beats = (list) => {
  let t = 0;
  return list.map((b) => { const o = { start: t, ...b }; t += b.seconds; return o; });
};
const img = () => true;

test("list-panel takes 2–6 item beats in a row from the first beat, then the grid beat", () => {
  const B = beats([{ seconds: 2.6, item: "One" }, { seconds: 2.4, item: "Two" }, { seconds: 2.4, item: "Three" }, { seconds: 3, onScreen: "Which?" }, { seconds: 3, visual: "end" }]);
  const P = LP.plan(B, 4, B[4].start, {}, img);
  assert.deepEqual(P.items.map((q) => q.i), [0, 1, 2]);
  assert.equal(P.grid, 3);
  assert.equal(P.card, false);
  assert.equal(P.numbers, true);
  assert.equal(LP.plan(B, 4, B[4].start, { grid: false }, img).grid, -1);
});

test("list-panel refuses too few, too long or too short items", () => {
  const one = beats([{ seconds: 2.6, item: "One" }, { seconds: 2.6 }, { seconds: 3, visual: "end" }]);
  assert.equal(LP.plan(one, 2, one[2].start, {}, img), null);
  const long = beats([{ seconds: 2.6, item: "One" }, { seconds: 2.6, item: "x".repeat(25) }, { seconds: 3, visual: "end" }]);
  assert.equal(LP.plan(long, 2, long[2].start, {}, img), null);
  const short = beats([{ seconds: 2.6, item: "One" }, { seconds: 1.2, item: "Two" }, { seconds: 3, visual: "end" }]);
  assert.equal(LP.plan(short, 2, short[2].start, {}, img), null);
  // Card mode with a note needs 2.4 s.
  const card = beats([{ seconds: 2.6, item: "One", itemNote: "a" }, { seconds: 2.0, item: "Two", itemNote: "b" }, { seconds: 3, visual: "end" }]);
  assert.equal(LP.plan(card, 2, card[2].start, { mode: "card" }, img), null);
  assert.equal(LP.plan(card, 2, card[2].start, {}, img).items.length, 2);
  // No grid onto the end card.
  const noGrid = beats([{ seconds: 2.6, item: "One" }, { seconds: 2.6, item: "Two" }, { seconds: 3, visual: "end" }]);
  assert.equal(LP.plan(noGrid, 2, noGrid[2].start, {}, img).grid, -1);
});

test("list-panel layout stays inside the 9:16 safe band and the frame; grid cells don't overlap", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080]]) {
    const g = LP.layout(W, H);
    assert.ok(g.colL >= 50 && g.panL + g.panW <= W - 50, "inside the sides");
    if (H > W) { assert.ok(g.top >= 288 * 0.95 && g.bot <= 0.7 * H, "portrait band (the list's words stay above 66%: rows are top-aligned)"); assert.ok(g.colL + g.colW <= 888, "the words stay clear of the right UI column"); }
    for (let n = 2; n <= 6; n++) {
      const c = LP.grid(n, g);
      assert.equal(c.length, n);
      for (const a of c) {
        assert.ok(a.x >= g.gridL - 0.5 && a.x + a.w <= g.gridR + 0.5 && a.y >= g.gridTop - 0.5 && a.y + a.h <= g.gridBot + 0.5);
        for (const b of c) if (a !== b) assert.ok(a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5, "no overlap");
      }
    }
  }
});

test("layer-buildup: hook, steps in order (each layer once), recap", () => {
  const B = beats([{ seconds: 2.6 }, { seconds: 2.7, layer: "crop", why: "Closer" }, { seconds: 2, layer: "grade" }, { seconds: 2, layer: "Grain" }, { seconds: 3 }, { seconds: 3, visual: "end" }]);
  const P = BU.plan(B, 5, B[5].start);
  assert.equal(P.hook, 0);
  assert.deepEqual(P.steps.map((s) => s.layer), ["crop", "grade", "grain"]);
  assert.equal(P.steps[0].why, "Closer");
  assert.equal(P.steps[1].label, "Grade");
  assert.equal(P.recap, 4);
  // A repeated layer ends the steps; a why line needs 2.6 s; unknown layers end them too.
  const rep = beats([{ seconds: 2, layer: "crop" }, { seconds: 2, layer: "haze" }, { seconds: 2, layer: "crop" }, { seconds: 3, visual: "end" }]);
  assert.equal(BU.plan(rep, 3, rep[3].start).steps.length, 2);
  assert.equal(BU.plan(rep, 3, rep[3].start).hook, -1);
  const why = beats([{ seconds: 2, layer: "crop" }, { seconds: 2, layer: "haze", why: "Air" }, { seconds: 3, visual: "end" }]);
  assert.equal(BU.plan(why, 2, why[2].start), null);
  const bad = beats([{ seconds: 2, layer: "crop" }, { seconds: 2, layer: "lasers" }, { seconds: 3, visual: "end" }]);
  assert.equal(BU.plan(bad, 2, bad[2].start), null);
  assert.deepEqual(BU.KINDS, ["crop", "grade", "light", "haze", "vignette", "grain", "glow"]);
});

test("both files are deterministic (no Math.random, no clock)", () => {
  for (const f of ["list-panel", "layer-buildup"]) {
    const code = readFileSync(new URL(`../templates/director/lib/${f}.js`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(code, /Math\.random|Date\.now|new Date|performance\.now|setTimeout|setInterval/);
    assert.doesNotMatch(code, /transition: /);
  }
});
