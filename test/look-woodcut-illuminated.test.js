// Look 56 Woodcut print (lib/woodcut.js) and Look 57 Illuminated page (lib/illuminated.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/woodcut.js");
require("../templates/director/lib/illuminated.js");
const WC = globalThis.PulseRelief;
const IL = globalThis.PulseVellum;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcW = readFileSync(new URL("../templates/director/lib/woodcut.js", import.meta.url), "utf8");
const srcI = readFileSync(new URL("../templates/director/lib/illuminated.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;
const inside = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe2", ink: "#3a2a1e", accent: "#c8763a" }];

test("woodcut: sheet, print and words in the frame and the 9:16 band; ink and reversed emphasis read; gouges", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = WC.layout(W, H);
    for (const b of [L.sheet, L.print, L.kick, L.line, L.stBox]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    for (const b of [L.print, L.kick, L.line, L.stBox]) assert.ok(inside(b, L.sheet), "on the sheet");
    if (L.tall || L.stack) assert.ok(L.print.y + L.print.h <= L.kick.y + 1, "words under the print");
    else assert.ok(L.print.x + L.print.w < L.line.x, "words beside the print");
  }
  const T = WC.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = WC.palette(br);
    assert.ok(con(P.ink, P.paper) >= 7, "black ink on paper"); assert.ok(con(P.emphText, P.emphBg) >= 4.5, "emphasis reversed out of the colour block");
    assert.ok(lum(P.bench) <= 0.03 && lum(P.paper) >= 0.72, "dark bench, pale paper");
  }
  assert.equal(WC.carved(0.1, 0.5, false), false, "dark stays ink");
  assert.equal(WC.carved(0.95, 0.0, false), true, "light is cut away");
  assert.equal(WC.carved(0.95, 0.5, true), false, "strong outlines stay ink");
  let cut = 0, cutLight = 0;
  for (let i = 0; i < 100; i++) { if (WC.carved(0.4, i / 100, false)) cut++; if (WC.carved(0.75, i / 100, false)) cutLight++; }
  assert.ok(cut > 0 && cut < cutLight && cutLight < 100, "gouges widen where the photo is lighter");
  assert.equal(WC.hash(3, 4, 5), WC.hash(3, 4, 5));
});

test("illuminated page: miniature, initial and text in the frame and the 9:16 band; ink, rubric and gilt read; initial", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = IL.layout(W, H);
    for (const b of [L.mini, L.kick, L.cap, L.line, L.stCap, L.stLine, L.vine]) assert.ok(inFrame(b, W, H), `${W}x${H}`);
    assert.ok(L.cap.x + L.cap.w < L.line.x, "the initial stands before the text");
    assert.ok(L.stCap.x + L.stCap.w < L.stLine.x, "words-only: the initial before the text");
    assert.ok(L.vine.x + L.vine.w < L.mini.x, "the vine in the outer margin");
  }
  const T = IL.layout(1080, 1920);
  assert.ok(T.kick.y >= 288 && T.line.y + T.line.h <= 1248 && T.cap.y + T.cap.h <= 1248, "words inside 288-1248 px");
  for (const br of BRANDS) {
    const P = IL.palette(br);
    assert.ok(con(P.ink, P.vellum) >= 7, "iron-gall ink"); assert.ok(con(P.red, P.vellum) >= 4.5, "rubric red");
    assert.ok(con(P.blue, P.gold) >= 4.5, "blue initial on gold"); assert.ok(lum(P.vellum) >= 0.68);
  }
  assert.deepEqual(IL.initial("Score it *deep*"), { cap: "S", rest: "core it *deep*" });
  assert.deepEqual(IL.initial("*Bread* first"), { cap: "B", rest: "*read* first" });
  assert.deepEqual(IL.initial("48 hours"), { cap: "4", rest: "8 hours" });
  assert.equal(IL.initial("— hello").cap, "");
  const v = IL.vinePath(60, 1600, 3);
  assert.ok(v.d.startsWith("M ") && v.leaves.length >= 4);
});

test("woodcut and illuminated: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "relief" && !!window.PulseRelief'));
  assert.ok(html.includes('data.lookWorld === "vellum" && !!window.PulseVellum'));
  assert.ok(html.includes("lib/woodcut.js") && html.includes("lib/illuminated.js"));
  assert.ok(html.includes('LOOKWORLD === "relief" || LOOKWORLD === "vellum"'));
  assert.ok(html.includes(".look-relief .pic") && html.includes(".look-vellum .pic"));
  for (const s of [srcW, srcI]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
  assert.ok(!/visibility = [^;]*"visible"/.test(srcW), "children inherit their layer's visibility");
});

test("woodcut-print and illuminated-page expand to their parts and are catalogued", () => {
  for (const [id, world] of [["woodcut-print", "relief"], ["illuminated-page", "vellum"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost && e.differsFrom);
  }
});
