// Look 62 Cloisonné (lib/cloisonne.js), Look 63 Ransom-note collage (lib/ransom-note.js), and hand-drawn's cut gaps (run 124).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/cloisonne.js");
require("../templates/director/lib/ransom-note.js");
const CL = globalThis.PulseCloison;
const RN = globalThis.PulseRansom;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/cloisonne.js", import.meta.url), "utf8");
const srcR = readFileSync(new URL("../templates/director/lib/ransom-note.js", import.meta.url), "utf8");
const srcD = readFileSync(new URL("../templates/director/lib/hand-drawn.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];

test("cloisonné: medallion and words in the frame and the 9:16 band; gold, words and accent read on the velvet", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = CL.layout(W, H);
    for (const b of [L.disc, L.kick, L.line, L.rule, L.ring, L.stLine, L.stKick]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(Math.abs(L.disc.w - L.disc.h) < 0.5, "a round medallion");
  }
  const T = CL.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248 && T.ring.y >= 288 && T.ring.y + T.ring.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = CL.palette(br);
    assert.ok(con(P.words, P.velvet) >= 12 && con(P.gold, P.velvet) >= 7 && con(P.em, P.velvet) >= 4.5);
  }
  const E = CL.enamels([[10, 10, 10], [250, 250, 250], [200, 40, 40], [40, 200, 40], [40, 40, 200], [128, 128, 128], [90, 60, 30]], "#c8763a", 6);
  assert.equal(E.length, 6); assert.equal(CL.enamels([[1, 2, 3], [4, 5, 6]], "#123456", 6).join(), CL.enamels([[1, 2, 3], [4, 5, 6]], "#123456", 6).join(), "fixed");
  assert.equal(CL.wireOf(0), 0); assert.equal(CL.wireOf(1), 1); assert.ok(CL.wireOf(0.27) > 0.3 && CL.wireOf(0.27) < 0.7);
  const m = new Float32Array(9); m[4] = 1; const s = CL.soften(m, 3); assert.ok(s[4] < 1 && s[0] > 0, "the border mask softens");
});

test("ransom collage: boxes in the frame and the 9:16 band; every label's words read on its paper; punctuation stays on its word", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = RN.layout(W, H);
    for (const b of [L.circle, L.pic, L.note, L.kick, L.halftone, L.grid, L.stNote, L.stCircle, L.stKick]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
  }
  const T = RN.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.note.y + T.note.h <= 1248 && T.stNote.y >= 288 && T.stNote.y + T.stNote.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = RN.palette(br);
    for (const l of P.labels) assert.ok(con(l.fg, l.bg) >= 4.5, `label ${l.bg}`);
  }
  const P = RN.palette(BRANDS[1]);
  assert.deepEqual(RN.labelsFor("A stretched *chain*.", 1, P).map((x) => x.word), ["A", "stretched", "chain."]);
  assert.deepEqual(RN.labelsFor("Score *deep*, not wide.", 2, P).map((x) => x.word), ["Score", "deep,", "not", "wide."]);
  const labs = RN.labelsFor("Bake it the *slow* way.", 7, P);
  assert.ok(labs.find((x) => x.word === "slow").em && labs.find((x) => x.word === "slow").paper === P.labels[2].bg, "the emphasis on the accent label");
  for (let k = 1; k < labs.length; k++) if (!labs[k].em && !labs[k - 1].em) assert.notEqual(labs[k].paper, labs[k - 1].paper, "neighbours change paper");
  assert.deepEqual(RN.labelsFor("Bake it the *slow* way.", 7, P), labs, "fixed seeds");
  assert.equal(RN.jagged(3).length, 28);
});

test("cloisonné and ransom collage: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "cloison" && !!window.PulseCloison'));
  assert.ok(html.includes('data.lookWorld === "ransom" && !!window.PulseRansom'));
  assert.ok(html.includes("lib/cloisonne.js") && html.includes("lib/ransom-note.js"));
  assert.ok(html.includes('LOOKWORLD === "cloison" || LOOKWORLD === "ransom"'));
  assert.ok(html.includes(".look-cloison .pic") && html.includes(".look-ransom .pic"));
  for (const s of [srcC, srcR]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
    assert.ok(!/visibility = [^;]*"visible"/.test(s), "children inherit their layer's visibility");
  }
});

test("hand-drawn (run 124): no bare page at a words-only beat or before the end card", () => {
  assert.ok(/afterWords \? b\.start - 0\.45/.test(srcD), "the drawing after a statement is drawn before the cut");
  assert.ok(/last \? \(Number\.isFinite\(o\.endAt\) \? o\.endAt \+ 0\.7/.test(srcD), "the last drawing stays under the end card");
  assert.ok(/tl\.set\(sv0, \{ opacity: 0 \}, t1 - 0\.05\)/.test(srcD), "the statement stroke leaves as the next photo comes in");
});

test("cloisonne and ransom-collage expand to their parts and are catalogued", () => {
  for (const [id, world] of [["cloisonne", "cloison"], ["ransom-collage", "ransom"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
