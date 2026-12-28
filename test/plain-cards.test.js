import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { PLAIN, apart, captionBox, fitLine, inkOn, lineBox, markOn, plainCards, rowsAt } from "../src/plain-cards.js";
import { SIZES } from "../src/spec.js";

const spec = (template, size, over = {}) => {
  const [width, height] = [SIZES[size].width ?? SIZES[size][0], SIZES[size].height ?? SIZES[size][1]];
  return { template, width, height, files: {}, brand: { name: "The Enchanted Loaf", ground: "#fbf6ec", ink: "#111111", accent: "#b3261e" }, data: { beats: [{ visual: "footage", onScreen: "What happens when you order ahead for Saturday" }, { visual: "footage", onScreen: "Choose your bread" }, { visual: "end", onScreen: "" }] }, audio: { groups: [{ start: 0, end: 1, words: "Communication with neighbourhood restaurants straightforwardly happens".split(" ").map((w) => ({ w })) }, { start: 1, end: 2, words: [{ w: "in" }, { w: "time" }] }] }, ...over };
};

test("a hook of eight words fits its room in every template and shape; a short line keeps its size", () => {
  for (const template of PLAIN)
    for (const size of Object.keys(SIZES)) {
      const s = spec(template, size);
      const out = plainCards(s);
      const unit = Math.min(s.width, s.height) / 100;
      const [W, H] = [s.width / unit, s.height / unit];
      const shape = W > H ? "wide" : H / W < 1.4 ? "square" : "tall";
      const [, width, room] = lineBox(template, shape, H, { first: true, photo: false, W });
      const { size: at, onScreen } = out.data.beats[0];
      assert.ok(rowsAt(onScreen, at, width) * at * 1.06 <= room + 0.01, `${template} ${size}: ${at}`);
      assert.equal(out.data.beats[1].size, lineBox(template, shape, H, { first: false, photo: false, W })[0], `${template} ${size}`);
      assert.equal(out.data.beats[2].size, undefined);
      const [, capWidth] = captionBox(template, shape, W, false);
      assert.ok(rowsAt(s.audio.groups[0].words.map((w) => w.w).join(" "), out.audio.groups[0].size, capWidth, 0.3) <= 2, `${template} ${size} caption`);
      assert.equal(out.audio.groups[1].size, undefined);
    }
});

test("a word longer than its box brings the size down", () => {
  assert.equal(rowsAt("Straightforwardly", 12, 86), Infinity);
  assert.ok(fitLine("Straightforwardly", { base: 12, least: 4, width: 86, room: 50 }) < 12);
});

test("button words and the wave read on a yellow brand; a brand that reads keeps its colours", () => {
  assert.ok(apart("#f6d33c", inkOn("#f6d33c", "#ffffff")) >= 4.5);
  assert.equal(inkOn("#b3261e", "#fbf6ec"), "#fbf6ec");
  assert.ok(apart(markOn("#f6d33c", "#ffffff", "#1a1a1a"), "#ffffff") >= 3);
  assert.equal(markOn("#b3261e", "#fbf6ec", "#111111"), "#b3261e");
});

test("right to left and tall scripts are marked for the page; the Director is left alone", () => {
  assert.equal(plainCards(spec("audiogram", "9:16", { data: { language: "ar", beats: [{ visual: "waveform", onScreen: "لماذا نبدأ" }] } })).data.rtl, true);
  assert.equal(plainCards(spec("audiogram", "9:16", { data: { language: "hi", beats: [{ visual: "waveform", onScreen: "धीमा आटा" }] } })).data.marks, true);
  const d = spec("director", "9:16");
  assert.equal(plainCards(d), d);
});

test("each template uses what is worked out for it", () => {
  for (const t of PLAIN) {
    const html = readFileSync(new URL(`../templates/${t}/index.html`, import.meta.url), "utf8");
    for (const x of ["S.brand.ctaInk", "S.brand.mark", "S.data.rtl", "S.data.marks", "b.size", "g.size", "#root.rtl .mask"]) assert.ok(html.includes(x), `${t}: ${x}`);
    assert.ok(!/background: var\(--accent\);\s*color: var\(--ground\);/.test(html), `${t}: the button's words follow the ground blindly`);
  }
});

test("in front of a picture the line stays in its band of plain ground, in the brand's ink", () => {
  for (const size of Object.keys(SIZES)) {
    const s = spec("faceless-narrated", size);
    s.data.greenScreen = { person: "f0", background: "bg" };
    const out = plainCards(s);
    const unit = Math.min(s.width, s.height) / 100;
    const [W, H] = [s.width / unit, s.height / unit];
    const [, width, room] = lineBox("faceless-narrated", W > H ? "wide" : H / W < 1.4 ? "square" : "tall", H, { first: true, green: true, W });
    const at = out.data.beats[0].size;
    assert.ok(rowsAt(s.data.beats[0].onScreen, at, width) * at * 1.06 <= room + 0.01, `${size}: ${at}`);
  }
  const html = readFileSync(new URL("../templates/faceless-narrated/index.html", import.meta.url), "utf8");
  assert.match(html, /\.green \.beat\.over \{ color: var\(--ink\)/);
});
