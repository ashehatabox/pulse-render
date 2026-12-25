// Audit 32 (Video styles run 61): words-only beats without a kicker left an empty box in three Looks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}.js`, import.meta.url), "utf8");

test("rubber-hose: no empty ribbon on a words-only beat without a kicker", () => {
  const s = src("rubber-hose");
  for (const p of ["rib.left", "rib.right", "rib.body"]) assert.ok(s.includes(`if (photo || kick) node(rs, "path", { d: ${p}`), p);
});

test("tapestry: the linen band is hidden when it has nothing to letter", () => {
  assert.ok(src("tapestry").includes('if (!photo && !kick) band.style.display = "none"'));
});

test("art-nouveau: a words-only beat letters its line on the panel, a fleuron in the window", () => {
  const s = src("art-nouveau");
  assert.ok(/words\(lay, \{ x: Pa\.x \+ inPad[^\n]*, line, kick, \(L\.tall \? 7 : 7\.4\) \* u/.test(s));
  assert.ok(s.includes('"nvorn"') && !s.includes("var wr = { x: Wn.x + 3 * u"));
});
