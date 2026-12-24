import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
/** Every CSS rule whose selector ends in the word mask, with its padding and margin under the row. */
const masks = [...html.matchAll(/^\s*([^{}\n]*\.mask)\s*\{([^}]*)\}/gm)].map(([, by, css]) => ({
  by,
  pad: Number(/padding-bottom:\s*([\d.]+)em/.exec(css)?.[1] ?? NaN),
  back: Number(/margin-bottom:\s*(-?[\d.]+)em/.exec(css)?.[1] ?? NaN),
}));

test("the emphasis word's underline stands inside the word's mask, whatever the font", () => {
  // It was placed under the font's own box, which in a tall font (Playfair, Poppins) lies outside the mask: over photos,
  // where the word itself stays light, the brand's accent was never on screen.
  const line = Number(/\.card:not\(\.solo\) \.head em\.lined \.ul \{ bottom: -([\d.]+)em; \}/.exec(html)?.[1]);
  assert.ok(line > 0);
  assert.match(html, /\.card:not\(\.solo\) \.head em\.lined \{ display: inline-block; \}/, "measured from the row, not from the font");
  const base = masks.find((m) => m.by.trim() === ".mask");
  assert.ok(base.pad >= line + 0.05, `the mask reaches ${base.pad}em under the row, the line ${line}em`);
  for (const m of masks.filter((x) => x.by.trim() !== ".mask" && !Number.isNaN(x.pad) && !/scrapbook/.test(x.by))) assert.ok(m.pad >= line + 0.05, `${m.by.trim()} cuts the underline off`);
});

test("the deeper mask leaves the rows where they were", () => {
  const base = masks.find((m) => m.by.trim() === ".mask");
  assert.equal(Number((base.pad + base.back).toFixed(2)), 0.1);
  // A waiting word starts at 124% of its row; only the empty top of its letters may come into the mask.
  assert.ok(1.04 * 1.24 + 0.15 > 1.04 + base.pad);
});

test("a line leaves whole: what is drawn round a word goes before the word", () => {
  const at = html.indexOf('querySelectorAll("em .ul, em .ring, em .hl")');
  assert.ok(at > 0);
  const leave = html.slice(at, at + 420);
  assert.match(leave, /gone - 0\.42/);
  // Past the row and the mask's own room, or the tails and the line stay up until the card fades.
  assert.ok(Number(/yPercent: -(\d+)/.exec(leave)[1]) * 1.04 > 126);
});

test("a text card's coloured word has no line under it, which touched the next row", () => {
  assert.match(html, /\.card\.solo \.head em:not\(\.blank\) \.ul \{ display: none; \}/);
});

test("in a style that writes in capitals the snow lies on capitals, and an echo stays an outline", () => {
  assert.match(html, /const tall = capitals \|\|/);
  assert.match(html, /\.style-bold \.head \.echo em \{ color: transparent !important; background: none !important; \}/);
});

test("six long words of caption come down in size instead of taking a third row", () => {
  const code = /\/\/ <caption-size>([\s\S]*?)\/\/ <\/caption-size>/.exec(html)[1];
  const size = (text, { STYLE = "editorial", W = 1080, H = 1080, talk = false, rows = () => 1 } = {}) => {
    const now = () => parseFloat(inner.style.fontSize ?? "70");
    const inner = { style: {}, querySelectorAll: () => Array.from({ length: rows(now()) }, (_, i) => ({ offsetTop: i * 80 })) };
    new Function("g", "STYLE", "data", "S", "inner", "getComputedStyle", `//${code}`)({ words: text.split(" ").map((w) => ({ w })) }, STYLE, { footageAudio: talk }, { width: W, height: H }, inner, () => ({ fontSize: `${now()}px` }));
    return parseFloat(inner.style.fontSize ?? "70");
  };
  assert.equal(size("and you will taste it"), 70);
  assert.equal(size("Straightforward sourdough and you will taste it"), 70);
  const small = size("Straightforward sourdough and you will taste it", { STYLE: "bold" });
  assert.ok(small < 55 && small > 46, String(small));
  assert.equal(size("Straightforward sourdough and you will taste it", { STYLE: "bold", W: 1920 }), 70, "a wide frame has the room");
  // A word too long to share a row: few letters, three rows all the same.
  const long = size("It is straightforwardly good bread.", { STYLE: "bold", rows: (px) => (px > 58 ? 3 : 2) });
  assert.ok(long <= 58 && long > 50, String(long));
  assert.ok(size("It is good", { rows: () => 3 }) >= 41, "never under 60% of its size");
});
