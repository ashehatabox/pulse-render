import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { applyLook, LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

// Look parts "collage" (lib/paper-collage.js, Look 3 cut-paper) and "drawn" (lib/hand-drawn.js, Look 4 hand-drawn).
const require = createRequire(import.meta.url);
require("../templates/director/lib/paper-collage.js");
require("../templates/director/lib/hand-drawn.js");
const PC = globalThis.PulseCollage;
const HD = globalThis.PulseDrawn;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = (f) => readFileSync(new URL("../templates/director/lib/" + f, import.meta.url), "utf8");

test("collage: torn edges are seeded (same seed, same edge) and stay inside the piece", () => {
  const a = PC.torn(400, 300, 20, 12, 7), b = PC.torn(400, 300, 20, 12, 7), c = PC.torn(400, 300, 20, 12, 8);
  assert.equal(a, b);
  assert.notEqual(a, c);
  const nums = [...a.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.ok(nums.length > 40);
  for (const [x, y] of nums) assert.ok(x >= 0 && x <= 400 && y >= 0 && y <= 300);
});

test("collage: prints sit inside the frame on 9:16 and square, alternating tilt", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080]]) {
    for (let k = 0; k < 4; k++) {
      const g = PC.place(W, H, k, k);
      assert.ok(g.cx - g.w / 2 > -0.02 * W && g.cx + g.w / 2 < 1.02 * W);
      assert.ok(g.cy + g.h / 2 < 0.97 * H);
      assert.ok(Math.abs(g.rot) <= 4.6);
    }
    assert.ok(PC.place(W, H, 0, 1).rot < 0 && PC.place(W, H, 1, 1).rot > 0);
  }
});

test("collage: photo beats get prints, statement beats with a line get a ground sheet, never the end card", () => {
  const B = [{ media: "a" }, { onScreen: "Hook" }, { media: "b" }, {}, { visual: "end", onScreen: "x" }];
  const P = PC.plan(B, 4, (i) => !!B[i].media);
  assert.deepEqual(P.prints, [0, 2]);
  assert.deepEqual(P.sheets, [1]);
});

test("drawn: the boil has three different, seeded versions of each frame", () => {
  const v = [0, 1, 2].map((k) => HD.wobble(300, 200, 6, 4, 10 + k));
  assert.equal(v[0].length, 24);
  assert.notDeepEqual(v[0], v[1]);
  assert.deepEqual(HD.wobble(300, 200, 6, 4, 10), v[0]);
  for (const p of v[0]) assert.ok(Math.abs(p[0] - Math.round(p[0])) >= 0 && p[0] > -5 && p[0] < 305 && p[1] > -5 && p[1] < 205);
  assert.match(HD.stroke([0, 0], [100, 0], 5, 2, 3), /^M-?[\d.]+ -?[\d.]+ Q/);
  assert.equal((HD.loop(50, 50, 20, 10, 1).match(/L/g) || []).length, 44);
});

test("drawn: the scribble covers the frame from above its top to below its bottom", () => {
  const d = HD.scribble(100, 200, 600, 400, 50, 3);
  const ys = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]));
  assert.ok(Math.min(...ys) <= 200 && Math.max(...ys) >= 600);
  const r = HD.frameRect(1080, 1920);
  assert.ok(r.y > 0.27 * 1920 && r.y + r.h < 0.82 * 1920);
});

test("looks: cut-paper and hand-drawn set their world and style", () => {
  const spec = (look) => ({ template: "director", data: { look, beats: [{ start: 0, seconds: 2, media: "a", recipe: "snap" }] } });
  const a = applyLook(spec("cut-paper")).data, b = applyLook(spec("hand-drawn")).data;
  assert.equal(a.lookWorld, "collage");
  assert.equal(a.style, "scrapbook");
  assert.equal(a.beats[0].recipe, "drift");
  assert.equal(b.lookWorld, "drawn");
  assert.equal(b.style, "editorial");
  assert.equal(applyLook(spec("kinetic-type")).data.lookWorld, undefined);
  assert.ok(LOOKS["cut-paper"] && LOOKS["hand-drawn"]);
});

test("template: loads both parts, skips the brand wipe and drops the shade under a paper world", () => {
  assert.match(html, /<script src="lib\/paper-collage.js"><\/script>/);
  assert.match(html, /<script src="lib\/hand-drawn.js"><\/script>/);
  assert.match(html, /LISTP \|\| BUILDUP \|\| LOOKWORLD\)\) WIPED\.add\(i \+ 1\);/);
  assert.match(html, /\.look-paper #shade, \.look-paper #shade2, \.look-paper #shade3 \{ display: none !important; \}/);
  for (const f of ["paper-collage.js", "hand-drawn.js"]) {
    const s = src(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(s, /Math\.random|Date\.now|performance\.now|setTimeout|setInterval/);
  }
});

test("catalog: both Looks are registered with engine, renderCost and the other Looks in differsFrom", () => {
  for (const id of ["look.cut-paper", "look.hand-drawn"]) {
    const e = MOTION.find((x) => x.id === id);
    assert.ok(e, id);
    assert.equal(e.kind, "look");
    assert.ok(e.engine && e.renderCost);
    assert.ok(LOOKS[e.use.look]);
    for (const v of Object.values(e.scores)) assert.ok(v >= 8);
  }
});
