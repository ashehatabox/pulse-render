// Audit 27 (Video styles run 41): fixes found by checking all 49 Looks side by side on two unrelated brands.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");

test("pixel world: on square a headline of four or more rows gets a taller dialogue box, the set moves down by half", () => {
  const s = src("drawn-scene.js");
  assert.ok(/var sqRows = \(PIX \|\| DOO\) && wide && W < 1\.3 \* H && !sc\.title \? rowsAt\(b\.onScreen, 11\) : 0;/.test(s));
  assert.ok(/Math\.min\(2, sqRows - 3\) \* 0\.12/.test(s), "one row (~0.12 H) per row past three, at most two");
  assert.ok(/\+ 0\.5 \* sqExtra :/.test(s), "the set moves down by half the extra");
  assert.ok(/\(longPix \? 0\.6 : 0\.47\) \+ sqExtra/.test(s), "the box grows by the whole extra");
  assert.ok(s.indexOf("var rowsAt") < s.indexOf("var sqRows"), "rowsAt is defined before it is used");
});

test("receipt flipbook: a photo line that runs past its band steps down until it ends above the dashed rule", () => {
  const s = src("receipt-flip.js");
  assert.ok(/t\.offsetHeight > lh && fs > 2\.8 \* u/.test(s));
  assert.ok(s.indexOf("t.offsetHeight > lh") > s.indexOf("print.appendChild(t);"), "measured once it is in the page");
});
