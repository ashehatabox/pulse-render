// Look 54 Stained glass (lib/stained-glass.js) and Look 55 Neon lines (lib/neon-lines.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/stained-glass.js");
require("../templates/director/lib/neon-lines.js");
const SG = globalThis.PulseLeaded;
const NL = globalThis.PulseTube;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcG = readFileSync(new URL("../templates/director/lib/stained-glass.js", import.meta.url), "utf8");
const srcN = readFileSync(new URL("../templates/director/lib/neon-lines.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }];

test("stained glass: parts in the frame and the 9:16 band; painted words read on the label; panes and lead", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SG.layout(W, H);
    for (const b of [L.win, L.lab, L.kick, L.line, L.stLab]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall || L.stack) assert.ok(L.win.y + L.win.h <= L.lab.y + 1, "label under the window");
    else assert.ok(L.win.x + L.win.w < L.lab.x, "label beside the window");
    for (const b of [L.kick, L.line]) assert.ok(b.x >= L.lab.x && b.x + b.w <= L.lab.x + L.lab.w && b.y >= L.lab.y && b.y + b.h <= L.lab.y + L.lab.h + 0.5, "words on the label");
  }
  const T = SG.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = SG.palette(br);
    assert.ok(con(P.word, P.label) >= 7, "grisaille words"); assert.ok(con(P.emph, P.label) >= 4.5, "ruby emphasis");
    assert.ok(lum(P.label) >= 0.7 && lum(P.stone) <= 0.05, "pale label, dark stone");
    assert.equal(P.tints.length, 4);
  }
  const S = SG.seeds(540, 480, 18, 13, 0.5, 0.5);
  assert.ok(S.n > 60 && S.n < S.pts.length, "small panes round the focus, big ones away from it");
  const a = SG.nearest(S, 270, 240), b = SG.nearest(S, 270, 240);
  assert.deepEqual(a, b); assert.ok(a.d1 <= a.d2);
  const g = SG.glass(128, 128, 128, [200, 120, 60]);
  assert.ok(g[0] > g[2], "a grey pane takes a tint");
  assert.equal(SG.hash(3, 4, 5), SG.hash(3, 4, 5));
});

test("neon lines: parts in the frame and the 9:16 band; tube colours and words read on the wall; edges and sections", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = NL.layout(W, H);
    for (const b of [L.sign, L.kick, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall || L.stack) assert.ok(L.sign.y + L.sign.h <= L.kick.y + 1);
    else assert.ok(L.sign.x + L.sign.w < L.line.x);
  }
  const T = NL.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248);
  for (const br of BRANDS) {
    const P = NL.palette(br);
    assert.ok(lum(P.wall) <= 0.02, "a dark wall");
    assert.ok(con(P.word, P.wall) >= 7, "white neon words"); assert.ok(con(P.emph, P.wall) >= 4.5, "accent tube emphasis");
    assert.ok(con(P.tubeA, P.wall) >= 4.5 && lum(P.tubeB) >= 0.7);
  }
  const w = 10, h = 20, V = new Float32Array(w * h).map((_, p) => (p % w < 5 ? 20 : 220));
  const E = NL.sobel(V, w, h), Tb = NL.tubes(E, w, h);
  assert.ok(Tb[5 * w + 4] || Tb[5 * w + 5], "a step edge becomes a tube");
  assert.equal(Tb[5 * w + 1], 0, "flat areas stay dark");
  const secs = new Set(); for (let i = 0; i < 40; i++) secs.add(NL.section(i, i * 3, 17));
  assert.deepEqual([...secs].sort(), [0, 1, 2], "three power-on sections");
  assert.equal(NL.section(2, 3, 9), NL.section(2, 3, 9));
});

test("stained glass and neon lines: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "leaded" && !!window.PulseLeaded'));
  assert.ok(html.includes('data.lookWorld === "tube" && !!window.PulseTube'));
  assert.ok(html.includes("lib/stained-glass.js") && html.includes("lib/neon-lines.js"));
  assert.ok(html.includes('LOOKWORLD === "leaded" || LOOKWORLD === "tube"'));
  assert.ok(html.includes(".look-leaded .pic") && html.includes(".look-tube .pic"));
  for (const s of [srcG, srcN]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
});

test("stained-glass and neon-lines expand to their parts and are catalogued", () => {
  for (const [id, world] of [["stained-glass", "leaded"], ["neon-lines", "tube"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
