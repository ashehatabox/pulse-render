import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("in the cinematic style the shade reaches as far down as its bars push the line", () => {
  // The alpha of a gradient at a share of the height, between its stops.
  const at = (css, y) => {
    const stops = [...css.matchAll(/rgba\(0, 0, 0, ([\d.]+)\) (\d+)%/g)].map((m) => [Number(m[2]), Number(m[1])]);
    const k = stops.findIndex(([p]) => p >= y);
    const [[a, x], [b, z]] = [stops[Math.max(0, k - 1)], stops[k]];
    return a === b ? z : x + ((z - x) * (y - a)) / (b - a);
  };
  const css = (name) => html.match(new RegExp(`\\.style-cinematic \\.${name} \\{ background: ([^;]+);`))[1];
  // The third row of a line ends at about 34% there. Over a light brand's own page only the second shade is on.
  const left = 1 - at(css("shade2"), 34);
  const lum = ((left + 0.055) / 1.055) ** 2.4;
  assert.ok(at(css("shade"), 34) > 0.3);
  assert.ok(1.05 / (lum + 0.05) >= 4, `${(1.05 / (lum + 0.05)).toFixed(1)}:1`);
});

test("a line that runs below the shades takes a third one along", () => {
  const src = html.slice(html.indexOf("// <long lines>"), html.indexOf("// </long lines>"));
  const { rowsOf, runsLow } = new Function(`${src}; return { rowsOf, runsLow };`)();
  assert.equal(rowsOf("Wait for the *quiet*, then cut", 18), 2);
  assert.equal(rowsOf("", 18), 0);
  for (const [w, h] of [[1080, 1080], [1080, 1350]]) assert.equal(runsLow("Fine little cracks run *right* across the top", w, h), 1);
  assert.equal(runsLow("Fine little cracks run *right* across the top", 1080, 1920), 0);
  assert.equal(runsLow("It shrinks and stiffens while steam *pushes* outward", 1080, 1920), 1);
  assert.equal(runsLow("The crust *cools* first", 1080, 1080), 0.55);
  assert.equal(runsLow("It crackles", 1920, 1080), 0);
  assert.match(html, /<div id="shade3"/);
});

test("the edge drawn round a framed picture stays open where the line stands", () => {
  for (const name of ["shapesline", "widenline"]) {
    const at = html.indexOf(`host.className = "${name}"`);
    assert.match(html.slice(at, at + 1500), /openAbove\(host\)/, name);
  }
});

test("in the bold style the shades reach the fourth row of a low frame", () => {
  const css = (name) => html.match(new RegExp(`\\.style-bold\\.wide \\.${name} \\{ background: ([^;]+);`))[1];
  const at = (g, y) => {
    const stops = [...g.matchAll(/rgba\(0, 0, 0, ([\d.]+)\) (\d+)%/g)].map((m) => [Number(m[2]), Number(m[1])]);
    const k = stops.findIndex(([p]) => p >= y);
    const [[a, x], [b, z]] = [stops[Math.max(0, k - 1)], stops[k]];
    return a === b ? z : x + ((z - x) * (y - a)) / (b - a);
  };
  // Both shades together over a pale crust (0.85 of white).
  const ratio = (y) => 1.05 / ((((0.85 * (1 - at(css("shade"), y)) * (1 - at(css("shade2"), y)) + 0.055) / 1.055) ** 2.4) + 0.05);
  assert.ok(ratio(44) >= 5, ratio(44).toFixed(1));
  assert.ok(ratio(54) >= 3, ratio(54).toFixed(1));
  // The style and shape classes stand on #root itself: a rule that looks for #root inside a style never applied.
  assert.doesNotMatch(html, /\.style-[a-z]+ #root/);
});

test("a product lifted off its own photo lies under the shades while its line is up", () => {
  const page = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  const src = page.slice(page.indexOf("// <over the lift>"), page.indexOf("// </over the lift>"));
  const run = (beats, { light = true, world = null, shadetop = false } = {}) => {
    const sets = [];
    const B = beats;
    const el = (id) => id === "root" ? { classList: { contains: (c) => shadetop && c === "shadetop" } } : (B[Number(id.slice(2))]?.lift === undefined ? null : { classList: { contains: (c) => c === "lift" && B[Number(id.slice(2))].lift } });
    new Function("B", "el", "tl", "recipeOf", "lightGround", "LOOKWORLD", "PAGE_FX", src)(B, el, { set: (_t, v, at) => sets.push([v.zIndex, Number(at.toFixed(2))]) }, (b) => b.recipe, light, world, ["bag"]);
    return sets;
  };
  const lift = { start: 2, seconds: 3, recipe: "parallax", onScreen: "On a white coat", lift: true };
  assert.deepEqual(run([lift]), [[3, 2], ["auto", 5]]);
  // The opener after it lifts the shades higher a moment before its own beat; that isn't undone.
  assert.deepEqual(run([lift, { start: 5, seconds: 3, recipe: "stamp", onScreen: "Posted" }]), [[3, 2], ["auto", 4.54]]);
  // No line, no lift, words meant to stand behind the product, a Look or a pattern with its own order: nothing moves.
  assert.deepEqual(run([{ ...lift, onScreen: "" }, { ...lift, lift: undefined }, { ...lift, recipe: "behind" }]), []);
  assert.deepEqual(run([lift], { world: "essay" }), []);
  assert.deepEqual(run([lift], { shadetop: true }), []);
});
