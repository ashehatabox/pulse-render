// Look 42 Mosaic (lib/mosaic.js) and Look 43 Arched ornament (lib/arched-ornament.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/mosaic.js");
require("../templates/director/lib/arched-ornament.js");
const MO = globalThis.PulseMosaic;
const AR = globalThis.PulseArcade;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcM = readFileSync(new URL("../templates/director/lib/mosaic.js", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/arched-ornament.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }];

test("mosaic: wall parts in the frame; 9:16 kicker and plaque inside the band; plaque words read; tiles seeded", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = MO.layout(W, H);
    for (const b of [L.kick, L.panel, L.plaque, L.stPlaque]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.panel.y + L.panel.h < L.plaque.y && L.kick.y + L.kick.h <= L.panel.y, "kicker, picture, plaque top to bottom");
    else assert.ok(L.panel.x + L.panel.w < L.plaque.x, "plaque beside the picture");
  }
  const T = MO.layout(1080, 1920);
  for (const b of [T.kick, T.plaque, T.stPlaque]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = MO.palette(brand);
    assert.ok(con(P.ink, P.plaque) >= 9, "plaque line");
    assert.ok(con(P.em, P.plaque) >= 4.5, "emphasis on the plaque");
    assert.ok(con(P.chipInk, P.chip) >= 4.5, "kicker chip");
    assert.ok(con(P.frameA, P.field) >= 3, "frame tiles stand off the wall");
  }
  const a = MO.tiles(200, 120, 20, 3), b = MO.tiles(200, 120, 20, 3), c = MO.tiles(200, 120, 20, 4);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.ok(a.length >= 60 && a.every((t) => t.p.length === 4));
  const ord = MO.setOrder(6, 4, 0.5, 0.5, 2);
  assert.equal(ord.length, 24);
  assert.ok(Math.max(...ord) === 1 && Math.min(...ord) >= 0);
  assert.ok(ord[1 * 6 + 2] < ord[0], "set outward from the focus");
});

test("arched ornament: arch, kicker and cartouche in the frame; 9:16 band; gold and words read on the night", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = AR.layout(W, H);
    for (const b of [L.kick, L.arch, L.card, L.stCard]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    if (L.tall) assert.ok(L.arch.y + L.arch.h < L.card.y && L.kick.y + L.kick.h <= L.arch.y);
    else assert.ok(L.arch.x + L.arch.w < L.card.x, "cartouche beside the arch");
    assert.ok(Math.abs(L.tall ? L.arch.x + L.arch.w / 2 - W / 2 : 0) < 1, "the arch is centred on 9:16");
  }
  const T = AR.layout(1080, 1920);
  for (const b of [T.kick, T.card, T.stCard]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  for (const brand of BRANDS) {
    const P = AR.palette(brand);
    assert.ok(con(P.gold, P.night) >= 7, "gold on the night");
    assert.ok(con(P.ink, P.night) >= 12 && con(P.ink, P.card) >= 12, "words");
    assert.ok(con(P.gold, P.card) >= 7, "gold emphasis in the cartouche");
    assert.ok(lum(P.night) <= 0.03, "night");
  }
  assert.ok(/^M[\d. ]+L[\d. ]+C[\d. ]+C[\d. ]+L[\d. ]+Z$/.test(AR.archPath(300, 500)));
  assert.equal((AR.starPath(0, 0, 10).match(/Z/g) || []).length, 2, "two squares make the star");
});

test("mosaic and arcade: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "mosaic" && !!window.PulseMosaic'));
  assert.ok(html.includes('data.lookWorld === "arcade" && !!window.PulseArcade'));
  assert.ok(html.includes("lib/mosaic.js") && html.includes("lib/arched-ornament.js"));
  assert.ok(html.includes('LOOKWORLD === "iso" || LOOKWORLD === "mosaic" || LOOKWORLD === "arcade"'));
  for (const s of [srcM, srcA]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "no timeline callbacks or yoyo: plain seekable tweens");
  }
});

test("mosaic and arched-ornament expand to their parts and are catalogued", () => {
  for (const [id, world] of [["mosaic", "mosaic"], ["arched-ornament", "arcade"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
