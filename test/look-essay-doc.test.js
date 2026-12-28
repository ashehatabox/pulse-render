// Look 8 video-essay (lib/video-essay.js) and Look 9 documentary (lib/documentary.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/video-essay.js");
require("../templates/director/lib/documentary.js");
const ES = globalThis.PulseEssay;
const DOC = globalThis.PulseDoc;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcE = readFileSync(new URL("../templates/director/lib/video-essay.js", import.meta.url), "utf8");
const srcD = readFileSync(new URL("../templates/director/lib/documentary.js", import.meta.url), "utf8");

test("essay: frames stay in the frame and, on 9:16, inside the 288-1248 px band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    for (const k of ["photo", "chart", "map", "statement"]) {
      const L = ES.layout(W, H, k);
      for (const b of [L.type, L.art].filter(Boolean)) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, `${W}x${H} ${k}`);
    }
  }
  const L = ES.layout(1080, 1920, "photo");
  assert.ok(L.type.y >= 288 && L.art.y + L.art.h <= 1248);
});

test("essay: paper is the brand's light colour, ink its dark one; bars keep reading order and scale", () => {
  const p = ES.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(p.ink, "#33241b");
  const g = ES.bars([{ value: 1 }, { value: 4 }, { value: 2 }], 300, 100);
  assert.ok(g[0].x < g[1].x && g[1].x < g[2].x);
  assert.equal(g[1].h, 100);
  assert.equal(g[0].h, 25);
  assert.equal(ES.loop(10, 10, 5, 4, 3), ES.loop(10, 10, 5, 4, 3));
});

test("essay: every part of a lineup is drawn to one scale, a range starts at its low end", () => {
  const small = ES.rows([{ value: 3 }, { value: 12 }], 24, 600);
  const large = ES.rows([{ value: 12 }, { value: 24, from: 18 }], 24, 600);
  assert.equal(small[1].w, large[0].w);
  assert.equal(small[1].w, 0.5);
  // The room for the figures is the whole lineup's, not one part's, or the tracks would differ in length.
  assert.equal(ES.figureLetters([{ chart: { scale: 9, items: [{ text: "$3" }] } }, {}, { chart: { scale: 9, items: [{ text: "$24–$36" }] } }, { chart: { items: [{ text: "$1,000,000" }] } }]), 7);
  assert.deepEqual([large[1].x, large[1].w], [0.75, 0.25]);
  for (const n of [2, 6]) for (const r of ES.rows(Array.from({ length: n }, () => ({ value: 5 })), 5, 600)) assert.ok(r.y >= 0 && r.y + r.h <= 600.001 && r.x + r.w <= 1);
});

test("documentary: moves change in turn and stay inside the photo; lower third inside the band", () => {
  assert.deepEqual([0, 1, 2, 3].map((k) => DOC.move(k).kind), ["push", "drift", "hold", "push"]);
  for (let k = 0; k < 6; k++) for (const p of [0, 0.5, 1]) {
    const c = DOC.camera(DOC.move(k), p);
    assert.ok(c.scale >= 1 && Math.abs(c.x) <= (c.scale - 1) / 2 + 1e-9, `${k} ${p}`);
  }
  assert.ok(DOC.third(1080, 1920).bottom <= 1248);
});

test("essay and doc: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "essay" && !!window.PulseEssay'));
  assert.ok(html.includes('data.lookWorld === "doc" && !!window.PulseDoc'));
  assert.ok(html.includes("lib/video-essay.js") && html.includes("lib/documentary.js"));
  assert.ok(html.includes('LOOKWORLD === "essay" || LOOKWORLD === "doc"'));
  for (const s of [srcE, srcD]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("video-essay and documentary expand to their parts and are catalogued", () => {
  for (const [id, world] of [["video-essay", "essay"], ["documentary", "doc"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});

test("documentary: a title between titles is not cut short by a dissolve", () => {
  const src = readFileSync(new URL("../templates/director/lib/documentary.js", import.meta.url), "utf8");
  // In a 2 s beat the title used to be gone after 1.1 s, with a black screen until the next one.
  assert.match(src, /isPhoto\(t\) \? 0\.9 : 0\.3/);
  assert.doesNotMatch(src, /tNext - 0\.9 - 0\.5/);
});

test("documentary: a joined word stays on one row and keeps its emphasis", () => {
  const w = globalThis.PulseDoc.words;
  assert.equal(w("Each batard: hand-shaped", "#f00"), 'Each batard: <span style="white-space:nowrap">hand-shaped</span>');
  assert.equal(w("and *hand-scored*", "#f00"), 'and <em style="color:#f00"><span style="white-space:nowrap">hand-scored</span></em>');
  assert.equal(w("a <b> & *c*", "#f00"), 'a &lt;b&gt; &amp; <em style="color:#f00">c</em>');
});
