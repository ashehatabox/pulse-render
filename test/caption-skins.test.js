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
