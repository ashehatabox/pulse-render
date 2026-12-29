import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { applyLook, LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

// E4 caption skins (templates/director/lib/caption-skins.js, data.captionSkin).
const require = createRequire(import.meta.url);
require("../templates/director/lib/caption-skins.js");
const CS = globalThis.PulseCaptionSkins;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");

const words = (text, t0 = 0, step = 0.4) => text.split(" ").map((w, i) => ({ w, start: t0 + i * step, end: t0 + i * step + 0.3 }));
const group = (text, t0) => { const ws = words(text, t0); return { start: ws[0].start, end: ws.at(-1).end, words: ws }; };

test("caption skins: seven skins, each with an entry time in S6's ranges and a custom Bézier", () => {
  const ids = Object.keys(CS.SKINS);
  assert.equal(ids.length, 7);
  for (const id of ids) {
    const s = CS.SKINS[id];
    assert.ok(s.enter >= 0.18 && s.enter <= 0.42, id + " entry duration");
    assert.equal(s.ease.length, 4, id + " Bézier");
    // Overshoot at most 9% (S1 numbers).
    assert.ok(CS.peak(CS.bezier(...s.ease)) <= 1.09, id + " overshoot");
  }
});

test("caption skins: the Bézier ease runs 0 → 1 and matches CSS ease-out shapes", () => {
  const e = CS.bezier(0.16, 1, 0.3, 1);
  assert.equal(e(0), 0);
  assert.equal(e(1), 1);
  assert.ok(e(0.25) > 0.6, "strong ease-out");
  const lin = CS.bezier(0, 0, 1, 1);
  assert.ok(Math.abs(lin(0.5) - 0.5) < 0.01);
});

test("caption skins: groups re-split per skin, timed from the spoken words, never across a group", () => {
  const groups = [group("Every loaf starts the night before", 0), group("slow and patient", 3)];
  const slam = CS.chunks(groups, "slam", 20);
  assert.equal(slam.length, 9);
  assert.ok(slam.every((c) => c.words.length === 1));
  const mono = CS.chunks(groups, "mono", 20);
  assert.ok(mono.every((c) => c.words.length <= 2));
  const accent = CS.chunks(groups, "accent", 20);
  assert.deepEqual(accent.map((c) => c.words.length), [3, 3, 3]);
  // No lone word left over: the words are shared out evenly.
  assert.deepEqual(CS.chunks([group("Every loaf starts the night before, slow", 0)], "karaoke", 20).map((c) => c.words.length), [4, 3]);
  assert.ok([...slam, ...mono, ...accent].every((c) => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start));
  for (let i = 1; i < accent.length; i++) assert.ok(accent[i - 1].end <= accent[i].start - 0.03, "chunks don't overlap");
  assert.ok(CS.chunks(groups, "karaoke", 20).length === 2);
  assert.deepEqual(CS.chunks(groups, "nope", 20), []);
  // Nothing starts after the end card.
  assert.equal(CS.chunks(groups, "karaoke", 2).length, 1);
});

test("caption skins: one chunk takes the other's place, never two at once and never a gap while the voice runs on", () => {
  // Quick words ("take it out of the oven"), a next line right behind, then a real pause.
  const groups = [{ words: words("You would probably take it out of the oven sooner", 0, 0.19) }, { words: words("We leave it in", 2, 0.19) }, { words: words("long after", 5) }];
  for (const [skin, cfg] of Object.entries(CS.SKINS)) {
    const list = CS.chunks(groups, skin, 20);
    const turns = CS.takeTurns(list, cfg.enter);
    turns.forEach((t, i) => {
      const nx = turns[i + 1];
      assert.ok(t.until > t.at, skin);
      if (!nx) return assert.equal(t.next, false);
      assert.ok(t.until <= nx.at + 1e-9, `${skin} ${i}: two captions at once`);
      assert.equal(t.next, nx.prev);
      if (t.next) assert.equal(t.until, nx.at, `${skin} ${i}: a gap`);
    });
    const last = turns[list.findIndex((c) => c.group === 2)];
    assert.equal(last.prev, false, skin + ": after a pause it comes in on its own");
  }
});

test("caption skins: a short word at the end of a chunk is still seen", () => {
  assert.equal(CS.wordAt({ start: 1.2 }, 0, 1, 2), 1);
  assert.ok(Math.abs(CS.wordAt({ start: 1.2 }, 1, 1, 2) - 1.16) < 1e-9);
  assert.ok(Math.abs(CS.wordAt({ start: 1.3 }, 1, 1, 1.42) - 1.07) < 1e-9);
  assert.equal(CS.wordAt({ start: 1.1 }, 1, 1, 1.2), 1);
});

test("caption skins: the accent word reads over a shaded bright photo, and keeps its hue", () => {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const mix = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  for (const accent of ["#b3261e", "#1d3c8a", "#0b6b3a", "#5b2333"]) {
    const lt = CS.lifted(accent, contrast, mix);
    // White under the 58% shade is #6b6b6b.
    assert.ok(contrast(lt, "#6b6b6b") >= 3, accent + " " + lt);
    assert.notEqual(lt, "#ffffff");
  }
  // Words still to come on the light pill: readable, and paler than the said ones.
  for (const [dark, light] of [["#141414", "#fbf6ec"], ["#1d3c5a", "#ffffff"], ["#5b2333", "#f2ead8"]]) {
    const a = CS.waiting(dark, light, contrast, mix);
    assert.ok(a < 0.8 && contrast(mix(light, dark, a), light) >= 3.2, `${dark} ${a}`);
  }
  // A light accent stays as the brand has it.
  assert.equal(CS.lifted("#f2c14e", contrast, mix), "#f2c14e");
});

test("caption skins: the marked word is the stressed one, else the longest of 5+ letters", () => {
  const c = { words: words("We score each boule by hand") };
  assert.equal(CS.marked(c, null), 1);
  assert.equal(CS.marked(c, { w: "hand", at: 2.0 }), 5);
  assert.equal(CS.marked({ words: words("a b c") }, null), -1);
});

test("template loads the skins and keeps the dark pill without a skin", () => {
  assert.ok(html.includes('<script src="lib/caption-skins.js"></script>'));
  assert.match(html, /PulseCaptionSkins\.SKINS\[data\.captionSkin\]/);
  assert.match(html, /\(CAPSKIN \? \[\] : groups\)\.forEach/);
  assert.match(html, /bottom: var\(--sk-bottom\)/);
});

test("looks carry a caption skin and every catalogued skin exists", () => {
  for (const [id, L] of Object.entries(LOOKS)) assert.ok(CS.SKINS[L.captionSkin], id + " caption skin");
  const spec = { template: "director", data: { look: "kinetic-type", beats: [{ start: 0, seconds: 2, onScreen: "Hi" }] } };
  assert.equal(applyLook(spec).data.captionSkin, LOOKS["kinetic-type"].captionSkin);
  const caps = MOTION.filter((m) => m.kind === "caption");
  assert.equal(caps.length, 7);
  for (const m of caps) assert.ok(CS.SKINS[m.use.captionSkin], m.id);
});
