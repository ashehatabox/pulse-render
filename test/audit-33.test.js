// Audit 33 (Video styles run 65): fixes found by checking all 85 Looks side by side on two unrelated brands, a dark kit
// and a sweep of long lines (twelve to eighteen words).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../templates/director/lib/type-card.js");
require("../templates/director/lib/bold-planes.js");
require("../templates/director/lib/poster-block.js");
const TC = globalThis.PulseTypeCard, PL = globalThis.PulsePlanes, PB = globalThis.PulsePoster;
const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");
const LONG = "Let it cool before you cut it — the crumb is still setting and a knife now tears it apart";

test("kinetic type, bold minimal and neobrutalist poster keep every word of a long line", () => {
  for (const mr of [4, 5, 6]) assert.equal(TC.lines(LONG, 8, mr).flat().join(" "), LONG, `type card, ${mr} rows`);
  assert.equal(PL.rows(LONG, 11).flat().join(" "), LONG, "bold planes");
  assert.equal(PB.rows(LONG, 9).join(" "), LONG, "poster block keeps every word");
  assert.ok(PB.rows(LONG, 9).length <= 5, "poster block: at most five rows, widened to fit");
});

test("type card: rows widen before the rest is merged into the last one", () => {
  const r = TC.lines("Ten quiet minutes keep the drivetrain running for months", 8, 6);
  assert.ok(r.length <= 6);
  assert.ok(Math.max(...r.map((x) => x.join(" ").length)) <= 14, "no long merged last row like RUNNING FOR MONTHS");
});

test("no Look drops words past a short cap", () => {
  for (const f of ["type-card.js", "bold-planes.js", "poster-block.js", "riso-print.js", "liquid-glass.js", "showcase-3d.js"]) {
    assert.ok(!/filter\(Boolean\)\.slice\(0, (9|10|12|14)\)/.test(src(f)), f);
  }
});

test("pov doodle: on square a four-row headline gets a taller band; iso glow's square statement is wider; receipt kicker ≥ 2.7 u", () => {
  const ds = src("drawn-scene.js");
  assert.ok(/0\.575 \+ sqExtra : 0\.46/.test(ds));
  assert.ok(/if \(wide\) L\.stLine = \{ x: x0, y: 0\.27 \* H, w: 0\.56 \* W, h: 0\.26 \* H \};/.test(src("iso-glow.js")));
  assert.ok(!/Math\.max\(2\.4 \* u, fs \* 0\.42\)/.test(src("receipt-flip.js")));
  assert.ok(/photo \? \(L\.tall \|\| L\.stack \? 3 : 5\) : 5\);/.test(src("illuminated.js")), "illuminated page: a statement may take five lines");
});

test("bold minimal: a long statement widens its rows rather than running its last row off the frame; the type card always fits", () => {
  const r = PL.rows("Let it cool before you cut it — the crumb is still setting and a knife now tears it apart", 11);
  assert.ok(r.length <= 5);
  assert.ok(Math.max(...r.map((x) => x.join(" ").length)) <= 26, "no merged last row of the whole rest");
  assert.ok(/fs = Math\.min\(22 \* u, best\.fit\);/.test(src("type-card.js")), "never held above its fit");
  assert.ok(/for \(var mr = 4; mr <= 8; mr\+\+\)/.test(src("type-card.js")));
});
