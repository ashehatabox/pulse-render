// Look 46 Cave painting (lib/cave-wall.js) and Look 47 Duotone opening (lib/duotone-cut.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/cave-wall.js");
require("../templates/director/lib/duotone-cut.js");
const CA = globalThis.PulseCave;
const DU = globalThis.PulseDuo;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/cave-wall.js", import.meta.url), "utf8");
const srcD = readFileSync(new URL("../templates/director/lib/duotone-cut.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }];

test("cave: wall parts in the frame and the 9:16 band; charcoal reads on the stone; the fire is seekable", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = CA.layout(W, H);
    for (const b of [L.kick, L.paint, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.kick.y + L.kick.h <= L.paint.y + 1 && L.paint.y + L.paint.h <= L.line.y + 1);
    else assert.ok(L.paint.x + L.paint.w < L.line.x, "words beside the painting");
  }
  const T = CA.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = CA.palette(brand);
    assert.ok(con(P.coal, P.stone) >= 7, "charcoal lettering");
    assert.ok(con(P.kick, P.stone) >= 4.5, "kicker");
    assert.ok(con(P.coal, P.smear) >= 4.5, "emphasis smear");
  }
  for (const t of [0, 0.4, 3.3, 9.99]) { const f = CA.fireAt(t); assert.ok(f >= 0.82 && f <= 1); assert.equal(f, CA.fireAt(t)); }
  assert.equal(CA.fireAt(1.01), CA.fireAt(1.07), "steps of 1/12 s");
  const n = CA.noise(9, 4, 3);
  assert.ok(Math.abs(n(0.3, 1.2) - n(9.3, 1.2)) < 1e-9, "the wall tile repeats along x");
});

test("duotone: two colours that read on each other; the ground swaps every beat; parts in the band", () => {
  for (const brand of BRANDS) {
    const P = DU.palette(brand);
    assert.ok(con(P.A, P.D) >= 4.5, JSON.stringify(brand));
    const a = DU.polarity(0, P), b = DU.polarity(1, P);
    assert.equal(a.ground, b.fig); assert.equal(a.fig, b.ground);
  }
  assert.notEqual(DU.shapeOf(0), DU.shapeOf(1));
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = DU.layout(W, H);
    for (const b of [L.kick, L.fig, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    for (const s of ["band", "circle", "slab", "half"]) assert.ok(/^(inset|circle|ellipse)\(/.test(DU.clipOf(s, L.fig.w, L.fig.h)));
  }
  const T = DU.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  assert.ok(DU.fit("Swap both, chain and *cogs*", 900, 200, 86, 2) > 30);
});

test("cave and duo: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "cave" && !!window.PulseCave'));
  assert.ok(html.includes('data.lookWorld === "duo" && !!window.PulseDuo'));
  assert.ok(html.includes("lib/cave-wall.js") && html.includes("lib/duotone-cut.js"));
  assert.ok(html.includes('LOOKWORLD === "hoop" || LOOKWORLD === "cave" || LOOKWORLD === "duo"'));
  for (const s of [srcC, srcD]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
});

test("cave-painting and duotone-opening expand to their parts and are catalogued", () => {
  for (const [id, world] of [["cave-painting", "cave"], ["duotone-opening", "duo"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
