// Look 52 Sand animation (lib/sand.js) and Look 53 Dry ink scroll (lib/sumi-scroll.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/sand.js");
require("../templates/director/lib/sumi-scroll.js");
const SA = globalThis.PulseSand;
const SU = globalThis.PulseSumi;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/sand.js", import.meta.url), "utf8");
const srcU = readFileSync(new URL("../templates/director/lib/sumi-scroll.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }];

test("sand: parts in the frame and the 9:16 band; carved words read on the sand; thickness, grains and the sweep", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SA.layout(W, H);
    for (const b of [L.kick, L.pic, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall || L.stack) assert.ok(L.pic.y + L.pic.h <= L.line.y + 1, "words under the picture");
    else assert.ok(L.pic.x + L.pic.w < L.line.x, "words beside the picture");
  }
  const T = SA.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = SA.palette(brand);
    assert.ok(lum(P.sand) <= 0.03, "dark sand"); assert.ok(lum(P.light) >= 0.55, "a bright lightbox");
    assert.ok(con(P.word, P.sand) >= 7, "carved words"); assert.ok(con(P.emph, P.sand) >= 4.5, "emphasis");
  }
  const th = SA.thickness([...Array(100).keys()]);
  assert.equal(th[0], 1, "darkest = thickest"); assert.equal(th[99], 0, "lightest = bare glass");
  assert.ok(SA.through(0, 0.5, 0.5) > 0.9 && SA.through(1, 0.99, 0.5) < 0.05, "thin glows, thick blocks");
  assert.ok(SA.through(0.5, 0.01, 0.5) < SA.through(0.5, 0.99, 0.5), "a grain darkens its pixel");
  for (const fromLeft of [true, false]) {
    const a = SA.front(0, 500, 1080, 1920, fromLeft, 10.8), b = SA.front(1, 500, 1080, 1920, fromLeft, 10.8);
    assert.ok(fromLeft ? a < 0 && b > 1080 : a > 1080 && b < 0, "the front crosses the whole frame");
  }
  assert.equal(SA.hash(3, 4, 5), SA.hash(3, 4, 5));
  assert.ok(SA.fit("Wipe, oil each link, wipe *again*", 930, 180, 78, 2) > 30);
});

test("dry ink: parts on the paper and in the 9:16 band; ink and red read; dry brush; four strokes; band clips", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SU.layout(W, H);
    for (const b of [L.scroll, L.sheet, L.kick, L.pic, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    for (const b of [L.kick, L.pic, L.line, L.stLine]) assert.ok(b.x >= L.sheet.x && b.y >= L.sheet.y && b.x + b.w <= L.sheet.x + L.sheet.w && b.y + b.h <= L.sheet.y + L.sheet.h, `on the sheet ${W}x${H}`);
    if (L.tall || L.stack) assert.ok(L.kick.y + L.kick.h <= L.pic.y + 1 && L.pic.y + L.pic.h <= L.line.y + 1);
    else assert.ok(L.pic.x + L.pic.w < L.line.x);
  }
  const T = SU.layout(1080, 1920);
  for (const b of [T.kick, T.line, T.stLine]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = SU.palette(brand);
    assert.ok(lum(P.paper) >= 0.66, "bare light paper");
    assert.ok(con(P.ink, P.paper) >= 10, "ink"); assert.ok(con(P.red, P.paper) >= 4.5, "the one red");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(P.red.slice(i, i + 2), 16)); assert.ok(r > g * 1.5 && r > b * 1.5, "red stays red");
  }
  assert.equal(SU.ink(0.95, 0.5, 0.5), 0.96, "solid ink"); assert.equal(SU.ink(0.05, 0.5, 0.5), 0, "bare paper");
  const w = SU.ink(0.5, 0.5, 0.5); assert.ok(w > 0.2 && w < 0.4, "a grey wash");
  assert.ok(SU.ink(0.62, 0.3, 0.5) < SU.ink(0.62, 0.8, 0.5), "dry brush: the streak decides at the ink's edge");
  const s1 = SU.streak(100, 100, 0, 3), s2 = SU.streak(108, 100, 0, 3), s3 = SU.streak(100, 108, 0, 3);
  assert.ok(Math.abs(s1 - s2) < Math.abs(s1 - s3) + 0.05, "streaks run along the brush");
  const st = SU.strokes(false); assert.equal(st.length, 4); assert.ok(st.every((s, i) => i === 0 || s.at > st[i - 1].at), "one stroke after another");
  assert.ok(SU.strokes(true)[3].at + SU.strokes(true)[3].dur <= 0.35, "frame 0 nearly painted");
  const d = SU.darkness([...Array(100).keys()]); assert.equal(d[0], 1); assert.equal(d[99], 0);
  for (const ang of [-0.36, 0.42]) {
    const full = [0, 1, 2, 3].map((q) => SU.bandClip(q, 1, 800, 600, ang));
    for (const [x, y] of [[0, 0], [800, 0], [0, 600], [800, 600], [400, 300]]) {
      const inside = full.some((poly) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; });
      assert.ok(inside, `the four bands cover the painting (${x},${y}, ${ang})`);
    }
  }
});

test("sand and dry ink: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "sand" && !!window.PulseSand'));
  assert.ok(html.includes('data.lookWorld === "sumi" && !!window.PulseSumi'));
  assert.ok(html.includes("lib/sand.js") && html.includes("lib/sumi-scroll.js"));
  assert.ok(html.includes('LOOKWORLD === "crayon" || LOOKWORLD === "sand" || LOOKWORLD === "sumi"'));
  for (const s of [srcA, srcU]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
});

test("sand-animation and dry-ink expand to their parts and are catalogued", () => {
  for (const [id, world] of [["sand-animation", "sand"], ["dry-ink", "sumi"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
