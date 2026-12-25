import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { applyLook, LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

// Look parts "stack" (lib/fast-stack.js, Look 13 fast-cut) and "planes" (lib/bold-planes.js, Look 5 bold-minimal).
const require = createRequire(import.meta.url);
require("../templates/director/lib/fast-stack.js");
require("../templates/director/lib/bold-planes.js");
const FS = globalThis.PulseStack;
const PL = globalThis.PulsePlanes;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = (f) => readFileSync(new URL("../templates/director/lib/" + f, import.meta.url), "utf8");

test("stack: cuts every 0.6–0.8 s without music, the last at least 0.5 s before the beat ends", () => {
  for (const [t0, t1] of [[0, 3.2], [3, 6.4], [10, 11.8]]) {
    const c = FS.cuts(t0, t1);
    assert.equal(c[0], t0);
    for (let k = 1; k < c.length; k++) { const d = c[k] - c[k - 1]; assert.ok(d >= 0.59 && d <= 0.81, `${d}`); }
    assert.ok(c[c.length - 1] <= t1 - 0.5 + 1e-9);
  }
});

test("stack: with music beats the cuts snap to beats at least 0.55 s apart", () => {
  const grid = Array.from({ length: 40 }, (_, k) => +(0.652 * k).toFixed(3));
  const c = FS.cuts(3, 6.2, grid);
  assert.equal(c[0], 3);
  for (let k = 1; k < c.length; k++) { assert.ok(grid.includes(c[k])); assert.ok(c[k] - c[k - 1] >= 0.55); }
  assert.ok(c.length >= 4);
  // Too few beats: the fixed pattern.
  assert.deepEqual(FS.cuts(0, 3.2, [1, 2]), FS.cuts(0, 3.2));
});

test("stack: phrases of one or two words (≤ 16 characters, a small word may join), emphasis alone, never ending on a small word", () => {
  assert.deepEqual(FS.phrases("Our top *three* this week"), ["Our top", "three", "this week"]);
  for (const p of FS.phrases("Hand-scored every single morning before seven")) assert.ok(p.split(" ").length <= 3);
  assert.deepEqual(FS.phrases("Then set the *tension*"), ["Then set", "the tension"]);
  for (const p of FS.phrases("Clean the chain on your bike")) assert.ok(!/ (the|on|your)$/.test(p));
  const a = FS.assign(5, 3);
  assert.deepEqual(a, [0, 0, 1, 1, 2]);
  assert.deepEqual([...new Set(FS.assign(7, 4))], [0, 1, 2, 3]);
  assert.deepEqual(FS.assign(3, 0), [-1, -1, -1]);
});

test("planes: rows of one to three words, layout inside the frame and the 9:16 type in the safe band", () => {
  for (const r of PL.rows("Pump to the number on the wall", 11)) assert.ok(r.length >= 1 && r.length <= 3);
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    for (const photo of [true, false]) {
      const L = PL.layout(W, H, photo);
      assert.ok(L.type.x >= 0 && L.type.x + L.type.w <= W && L.type.y >= 0 && L.type.y + L.type.h <= H);
      if (photo) assert.ok(L.win && L.win.x + L.win.w <= W && L.win.y + L.win.h <= H);
      else assert.equal(L.win, null);
    }
  }
  const T = PL.layout(1080, 1920, true).type;
  assert.ok(T.y >= 288 && T.y + T.h <= 1248);
});

test("fast-cut and bold-minimal Looks expand to their worlds and are catalogued", () => {
  for (const [id, world] of [["fast-cut", "stack"], ["bold-minimal", "planes"]]) {
    assert.ok(LOOKS[id]);
    const out = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(out.data.lookWorld, world);
    assert.equal(out.data.beats[0].recipe, "drift");
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired);
  }
});

test("template wires both worlds, hides headline cards for them, and the libs stay deterministic", () => {
  assert.ok(html.includes('<script src="lib/fast-stack.js"></script>'));
  assert.ok(html.includes('<script src="lib/bold-planes.js"></script>'));
  assert.ok(html.includes("window.PulseStack.build("));
  assert.ok(html.includes("window.PulsePlanes.build("));
  assert.ok(/if \(TYPECARD \|\| LOOKTYPE\) return false;/.test(html));
  for (const f of ["fast-stack.js", "bold-planes.js"]) {
    const s = src(f).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.ok(!/Math\.random|Date\.now|performance\.now|setTimeout|setInterval/.test(s), f);
  }
});

test("fast stack and planes: every word of a line is shown, also in a short beat", () => {
  // Three cuts and four phrases: the last phrase ("slowly") was never on screen (a live plan, 2026-12-23).
  const line = "Each batard: hand-shaped, fermented *slowly*";
  const n = FS.cuts(4, 6).length;
  const ph = FS.fitPhrases(FS.phrases(line), n);
  assert.deepEqual([...new Set(FS.assign(n, ph.length))], ph.map((_, k) => k));
  assert.equal(ph.join(" "), line.replace(/\*/g, ""));
  assert.deepEqual(FS.fitPhrases(["a", "b"], 5), ["a", "b"]);
  assert.deepEqual(FS.fitPhrases(["a"], 0), ["a"]);
  const long = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen";
  assert.equal(FS.phrases(long).join(" "), long);
  assert.equal(PL.rows(long, 11).flat().join(" "), long);
  assert.ok(PL.rows(long, 11).length <= 5);
});
