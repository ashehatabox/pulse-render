// Looks audit 29 (docs/looks-audit-29.md): small labels in ten Looks raised to the feed minimum (28 px on a 1080 frame).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../templates/director/lib/front-page.js");
const FP = globalThis.PulsePress;
const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");

test("front page: the dateline and the photo caption print at 28 px or more on square", () => {
  const L = FP.layout(1080, 1080), u = 10.8;
  assert.ok(Math.min(L.date.h * 0.86, 2.9 * u) >= 28, "dateline");
  assert.ok(Math.min(L.cap.h * 0.86, 2.7 * u) >= 28, "caption");
  assert.ok(L.date.y + L.date.h <= L.head.y, "dateline above the headline");
  assert.ok(L.cap.y + L.cap.h <= L.page.y + L.page.h, "caption on the page");
});

test("kickers and labels in the audited Looks start at 2.7 units (29 px on 1080) or more", () => {
  assert.match(src("cinemagraph.js"), /stillkick" style="font-size:' \+ px\(2\.7 \* u\)/);
  assert.match(src("documentary.js"), /dockick" style="font-size:' \+ px\(\(wide \? 2\.7 : 2\.9\) \* u\)/);
  assert.match(src("video-essay.js"), /kd\.style\.fontSize = px\(\(wide \? 2\.7 : 3\) \* u\)/);
  assert.match(src("receipt-flip.js"), /Math\.max\(2\.7 \* u, hfs \* 0\.78\)/);
  assert.match(src("receipt-flip.js"), /Math\.max\(2\.7 \* u, fs \* 0\.42\)/);
  assert.match(src("museum-plate.js"), /fontSize: px\(2\.7 \* u\), color: P\.soft, zIndex: 5, display: "flex"/);
  assert.match(src("liquid-glass.js"), /fontSize: px\(\(wide \? 2\.7 : 2\.9\) \* u\)/);
  assert.match(src("showcase-3d.js"), /fontSize: px\(\(wide \? 2\.7 : 2\.8\) \* u\)/);
  assert.match(src("pop-up-book.js"), /lineHeight: px\(7\.6 \* u\), background: P\.tab, color: P\.onTab, fontSize: px\(5 \* u\)/);
  const bp = src("blueprint.js");
  assert.match(bp, /MINF = 2\.7 \* u/);
  assert.match(bp, /c2\.style\.fontSize = px\(Math\.min\(2\.7 \* u,/);
});

test("3D showcase: a dark brand ink in the darkened hall gives way to a light colour", () => {
  const s = src("showcase-3d.js");
  assert.match(s, /if \(ratio\(ink, hall\) < 4\.5\) ink = ratio\(ground, hall\) >= 4\.5 \? ground : "#f4efe6";/);
  assert.ok(s.indexOf("if (ratio(ink, hall) < 4.5)") < s.indexOf("var lit = mixHex(accent, ink, 0.22)"), "before the lit colour is mixed");
});

test("hand-drawn: words on the pale page read for a light brand ground too", () => {
  require("../templates/director/lib/hand-drawn.js");
  const D = globalThis.PulseDrawn, page = "rgb(247, 244, 236)";
  assert.equal(D.wordsInk("#0f2a3a", "#f2efe6", page), "#0f2a3a", "a dark ground writes the words as before");
  assert.equal(D.wordsInk("#f6efe2", "#3a2a1e", page), "#3a2a1e", "a cream ground with brown ink writes in the ink");
  assert.notEqual(D.wordsInk("#ffffff", "#f0f0f0", page), "#ffffff", "white on white never");
  const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(html, /\.look-drawn \.card \.head, \.look-drawn \.card \.kicker, \.look-drawn \.card \.head em \{ color: var\(--drawn-ink, var\(--ground\)\)/);
  assert.match(html, /\.scene-light-words \.card\.solo \.head \{ color: var\(--photo-ink, #ffffff\); \}/);
  assert.match(src("drawn-scene.js"), /if \(STY && lum\(ink\) < 0\.5\) document\.documentElement\.classList\.add\("scene-light-words"\)/);
});
