// The layout sweep of 2026-12-31 (Video styles run 70): one eight-word plan with captions through the Looks open to a
// voice in 1:1 and 16:9. Each of these failed the check of a finished video, or cut something off that a viewer sees.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");

test("editorial paper: tails and leaning letters have room in their masks, and nothing waits under the photo", () => {
  const s = src("editorial-paper.js");
  assert.match(s, /BIG_FOOT = 0\.12, BIG_TAIL = 0\.07, BIG_HEAD = 0\.12/);
  assert.match(s, /padding: "0\.08em 0\.12em 0\.16em 0\.05em", margin: "-0\.08em -0\.12em -0\.16em -0\.05em"/);
  // A mask with more room needs a longer way in and out, or a sliver of the word stays in it.
  assert.ok(!/yPercent: -?11\d/.test(s));
  assert.match(s, /tl\.set\(r, \{ visibility: "hidden" \}/);
  assert.match(html, /PulseFolio\.build\(\{[^}]*caps: data\.captions !== false/);
});

test("isometric glow: a text card's line starts under its label in every shape", () => {
  require("../templates/director/lib/iso-glow.js");
  for (const [w, h] of [[1080, 1920], [1080, 1350], [1080, 1080], [1920, 1080]]) {
    const L = globalThis.PulseIso.layout(w, h);
    assert.ok(L.chip.y + L.chip.h * 1.3 <= L.stLine.y + 1, `${w}x${h}`);
    assert.ok(L.chip.y + L.chip.h * 1.3 <= L.line.y + 1, `${w}x${h}`);
  }
});

test("cave painting: the words lie over the firelight's dark edge, not under it", () => {
  const s = src("cave-wall.js");
  const z = (re) => Number(re.exec(s)[1]);
  assert.ok(z(/var grp = div\(host, \{[^}]*zIndex: (\d+)/) > z(/var dark = div\(host, \{[^}]*zIndex: (\d+)/));
});

test("typed picture and marquetry: a long label gets smaller instead of leaving a square frame", () => {
  assert.match(src("ascii-type.js"), /kc\.scrollWidth > L\.kick\.w \+ 1/);
  assert.match(src("marquetry.js"), /kt\.offsetWidth > \(L\.tall \? 0\.66 \* W : L\.kick\.w\) \+ 1/);
  assert.match(src("ascii-type.js"), /data-layout-allow-occlusion/);
});
