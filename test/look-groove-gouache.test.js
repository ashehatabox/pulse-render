// Look 58 Spiral groove (lib/spiral-groove.js) and Look 59 Gouache poster (lib/gouache.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/spiral-groove.js");
require("../templates/director/lib/gouache.js");
const SG = globalThis.PulseGroove;
const GP = globalThis.PulseGouache;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcS = readFileSync(new URL("../templates/director/lib/spiral-groove.js", import.meta.url), "utf8");
const srcG = readFileSync(new URL("../templates/director/lib/gouache.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const inside = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];

test("spiral groove: disc and words in the frame and the 9:16 band; ink and accent read; the groove follows the darkness", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SG.layout(W, H);
    for (const b of [L.disc, L.kick, L.line, L.stBox]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.equal(L.disc.w, L.disc.h, "a round disc");
    if (L.tall || L.stack) assert.ok(L.disc.y + L.disc.h <= L.kick.y + 1, "words under the disc");
    else assert.ok(L.disc.x + L.disc.w < L.line.x, "words beside the disc");
    const lb = SG.label(L.stBox);
    assert.ok(inside(lb, L.stBox) || lb.w <= L.stBox.w, "words-only text inside its label");
  }
  const T = SG.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = SG.palette(br);
    assert.ok(con(P.ink, P.paper) >= 9, "ink on paper"); assert.ok(con(P.accent, P.paper) >= 4.5, "accent words read");
    assert.ok(lum(P.paper) >= 0.78, "pale paper");
  }
  assert.ok(SG.halfWidth(0, 6) > SG.halfWidth(0.5, 6) && SG.halfWidth(0.5, 6) > SG.halfWidth(1, 6), "thick where dark, a hairline where light");
  assert.ok(SG.halfWidth(0, 6) < 3, "neighbouring turns never merge");
  // on the spiral itself the distance is 0; half a turn spacing off, it is s/2
  const s = 8, th = 1.1, r = s * (12 + th / (2 * Math.PI));
  assert.ok(SG.grooveDist(r, th, s) < 1e-9);
  assert.ok(Math.abs(SG.grooveDist(r + s / 2, th, s) - s / 2) < 1e-9);
});

test("gouache poster: picture, band and words in the frame and the 9:16 band; five coats light to dark; title, emphasis read", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = GP.layout(W, H);
    for (const b of [L.poster, L.pic, L.band, L.kick, L.line, L.stLine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    for (const b of [L.pic, L.band]) assert.ok(inside(b, L.poster), "on the poster");
    assert.ok(inside(L.line, L.band) && inside(L.kick, L.band), "words in the title band");
  }
  const T = GP.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248 && T.stLine.y + T.stLine.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) for (const cool of [false, true]) {
    const P = GP.coats(br, cool);
    assert.equal(P.C.length, 5);
    for (let k = 0; k < 4; k++) assert.ok(lum(P.C[k]) >= lum(P.C[k + 1]) - 1e-9, "coats ordered light to dark");
    assert.ok(con(P.title, P.band) >= 7, "title on the band"); assert.ok(con(P.emph, P.band) >= 4.5, "emphasis on the band");
    assert.ok(con(P.kick, P.band) >= 4.5, "kicker on the band"); assert.ok(con(P.stEmphText, P.stEmphBg) >= 4.5, "words-only emphasis");
    assert.ok(con(P.wordInk, P.C[1]) >= 4.5 && con(P.wordInk, P.C[0]) >= 4.5, "words-only title");
  }
  assert.notEqual(GP.coats(BRANDS[0], false).C[1], GP.coats(BRANDS[0], true).C[1], "the palette turns warm to cool");
  const cuts = [0.2, 0.4, 0.6, 0.8];
  assert.equal(GP.coatOf(0.1, cuts), 4); assert.equal(GP.coatOf(0.5, cuts), 2); assert.equal(GP.coatOf(0.95, cuts), 0);
  assert.equal(GP.hash(3, 4, 5), GP.hash(3, 4, 5));
});

test("spiral groove and gouache: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "groove" && !!window.PulseGroove'));
  assert.ok(html.includes('data.lookWorld === "gouache" && !!window.PulseGouache'));
  assert.ok(html.includes("lib/spiral-groove.js") && html.includes("lib/gouache.js"));
  assert.ok(html.includes('LOOKWORLD === "groove" || LOOKWORLD === "gouache"'));
  assert.ok(html.includes(".look-groove .pic") && html.includes(".look-gouache .pic"));
  for (const s of [srcS, srcG]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
    assert.ok(!/visibility = [^;]*"visible"/.test(s), "children inherit their layer's visibility");
  }
});

test("spiral-groove and gouache-poster expand to their parts and are catalogued", () => {
  for (const [id, world] of [["spiral-groove", "groove"], ["gouache-poster", "gouache"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
