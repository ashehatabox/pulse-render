import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const page = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
/** The template's own two rules, run with a brand of ours. */
const rules = (accent, ink, ground) => {
  const code = page.split("// <accent words>")[1].split("// </accent words>")[0];
  const [LIGHT, DARK] = [ink, ground].sort((a, b) => lum(b) - lum(a));
  const best = ["#141414", "#ffffff"].sort((a, b) => contrast(b, accent) - contrast(a, accent))[0];
  return new Function("S", "contrast", "lum", "CTA_INK", "DARK", "LIGHT", `${code}; return { hexOf, onAcc, accOn };`)({ brand: { accent } }, contrast, lum, best, DARK, LIGHT);
};
const KITS = [
  ["#b3261e", "#111111", "#fbf6ec"],
  ["#f2c14e", "#2b2b2b", "#fffaf0"],
  ["#8fb996", "#24352a", "#e9efe6"],
  ["#7a1f2b", "#ffffff", "#14213d"],
  ["#e8a55a", "#fbf6ec", "#2e2622"],
];

test("the accent as a word reads on the brand's own ground, on white and on black, in every kit", () => {
  for (const [accent, ink, ground] of KITS) {
    const { accOn } = rules(accent, ink, ground);
    for (const back of [ground, "#fbf6ec", "#141414"]) assert.ok(contrast(accOn(back), back) >= 4, `${accent} on ${back}: ${accOn(back)}`);
  }
});

test("an accent that already reads there is left as the brand's own", () => {
  assert.equal(rules(...KITS[0]).accOn("#fbf6ec"), "#b3261e");
  assert.equal(rules(...KITS[4]).accOn("#2e2622"), "#e8a55a");
});

test("words on a block of the accent read, whatever they were drawn in", () => {
  for (const [accent, ink, ground] of KITS) {
    const { onAcc, hexOf } = rules(accent, ink, ground);
    for (const c of ["#fffaf0", "rgb(20, 33, 61)", ground]) assert.ok(contrast(hexOf(onAcc(c)), accent) >= 4.5, `${c} on ${accent}: ${onAcc(c)}`);
  }
  assert.equal(rules(...KITS[0]).onAcc("#fffaf0"), "#fffaf0");
});

test("no item writes a fixed colour on a block of the accent, or the bare accent on a panel in the brand's ground", () => {
  const loose = page.split("\n").flatMap((l, i) => (/background: (acc|S\.brand\.accent)[,;][^{}]*[^-\w]color: (?!onAcc|onPill|"var\(--cta-ink)/.test(l) || /[^-\w]color: (?!onAcc|onPill)[^,}]*(\([^)]*\))?, background: (acc|S\.brand\.accent)\b/.test(l) ? [i + 1] : []));
  assert.deepEqual(loose, []);
});

test("over a photo a deep accent is lifted as a word and as a line, and an ordinary red line stays the brand's", () => {
  const wine = rules(...KITS[3]);
  assert.ok(contrast(wine.accOn("#333333", 4), "#333333") >= 4);
  assert.ok(contrast(wine.accOn("#1c1c1c", 2.2), "#1c1c1c") >= 2.2);
  assert.equal(rules(...KITS[0]).accOn("#1c1c1c", 2.2), "#b3261e");
  assert.match(page, /\.card:not\(\.solo\) \.head em \.ul \{\s*background: var\(--accent-line/);
  assert.match(page, /set\("--photo-em", accOn\(/);
});

test("a colour written as rgb(…) is measured like any other, not as white", () => {
  const src = page.slice(page.indexOf("const lum = (hex) => {"), page.indexOf("const DARK ="));
  const own = new Function(`${src.slice(0, src.indexOf("};") + 2)}; return lum;`)();
  assert.equal(own("rgb(43, 29, 20)"), own("#2b1d14"));
  assert.ok(own("rgba(0, 0, 0, 0.4)") < 0.01 && own("rgb(255, 255, 255)") > 0.99);
  // The refrain's pill was the one that suffered: white words on butter, dark ones on wine.
  assert.match(page, /const onPill = onAcc\(/);
});
