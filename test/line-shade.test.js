import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
const list = (name) => [...html.match(new RegExp(`const ${name} = \\[([^\\]]+)\\]`))[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1]);
// Their line stands on the brand's page or on a card, or the pattern they belong to has its own rule.
const OWN = ["hero", "tree", "polaroid", "povcut", "turntable", "downcut", "pingpay", "recapgrid", "behind", "dumpcut", "statement", "arch"];

test("every shot that keeps its photo asks for the shade under the line", () => {
  const starts = [...html.matchAll(/(?:else if|if) \((r === "[a-z]+"[^\n]*)\{\n/g)];
  assert.ok(starts.length > 60);
  const known = new Set([...list("ON_GROUND"), ...list("BARE"), ...OWN]);
  const missing = starts.flatMap((m, k) => (html.slice(m.index, starts[k + 1]?.index ?? html.length).includes("shadeOn.push") ? [] : [...m[1].matchAll(/"([a-z]+)"/g)].map((x) => x[1]).filter((n) => !known.has(n))));
  assert.deepEqual(missing, [], "push its beat to shadeOn, or add it to BARE (photo under the line) or ON_GROUND (brand page under it)");
});

test("in a wide frame a lifted cut-out stays on its own photo", () => {
  assert.doesNotMatch(html, /\.wide \.cut[,\s{]/);
  assert.match(html, /\.wide \.cut:not\(\.lift\)/);
});

test("on a dark brand the shots that shrink the photo ask for the shade too: they open and close on the whole photo", () => {
  const rule = html.match(/const pale = \(b, i\) => ([^\n]+);/)[1];
  const pale = (recipe, lightGround) => new Function("b", "i", "recipeOf", "BARE", "ON_GROUND", "lightGround", `return ${rule}`)({}, 0, () => recipe, list("BARE"), list("ON_GROUND"), lightGround);
  assert.equal(pale("shell", false), true);
  assert.equal(pale("shell", true), false);
  assert.equal(pale("maze", true), true);
  assert.equal(pale("drift", false), false);
});
