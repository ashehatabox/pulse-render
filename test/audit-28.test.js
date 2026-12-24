// Audit 28 (Video styles run 45): fixes found by checking all 55 Looks side by side on two unrelated brands.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");

test("shader worlds: a card under a three-row square headline moves down and shrinks, keeping its shape", () => {
  require("../templates/director/lib/float-world.js");
  const F = globalThis.PulseFloat;
  const C = F.cardBox(1080, 1080), u = 10.8;
  assert.equal(F.fitBelow(C, 0, 1080, 1080, u), C, "unknown headline: the box as before");
  assert.equal(F.fitBelow(C, C.y - 3 * u, 1080, 1080, u), C, "a short headline leaves the box alone");
  const D = F.fitBelow(C, 560, 1080, 1080, u);
  assert.ok(Math.abs(D.y - (560 + 2 * u)) < 1e-6, "starts 2 units under the headline");
  assert.ok(D.y + D.h <= 0.965 * 1080 + 1e-6, "stays in the frame");
  assert.ok(Math.abs(D.w / D.h - C.w / C.h) < 1e-9, "same shape");
  assert.ok(Math.abs(D.x + D.w / 2 - (C.x + C.w / 2)) < 1e-6, "same centre line");
  const Wd = F.cardBox(1920, 1080);
  assert.equal(F.fitBelow(Wd, 900, 1920, 1080, u), Wd, "wide keeps its card on the right");
  assert.ok(/fitBelow\(C, headBottom\(b\.onScreen\), W, H, u\)/.test(src("float-world.js")));
});

test("hand-drawn: the drawing clears the headline, the scribble covers both drawings, the statement stroke sits under its words", () => {
  const s = src("hand-drawn.js");
  assert.ok(/var R = fitBelow\(R0, headBottom\(b\.onScreen\), W, H, u\);/.test(s));
  assert.ok(/var nR = fitBelow\(R0, headBottom\(nb\.onScreen\), W, H, u\);/.test(s));
  assert.ok(/scribble\(Ux - 2 \* u, Uy - 3 \* u, Uw \+ 4 \* u, Uh \+ 6 \* u/.test(s));
  assert.ok(/headBottom\(b\.onScreen, true\) \+ 2\.2 \* u/.test(s), "a centred statement is measured as drawn");
});
