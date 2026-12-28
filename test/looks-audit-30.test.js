// Looks audit 30 (run 127, Video styles run 53): all 67 Looks as stills on two brands × two Formats + a dark kit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { guardLook, lookNeeds } from "../src/look-guard.js";
import { LOOKS } from "../src/looks.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/float-world.js");
const F = globalThis.PulseFloat;
const lib = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const quiet = () => {};
const spec = (beats, look) => ({ template: "director", type: 5, media: [{ id: "p0", kind: "image" }], data: { look, beats } });
const photo = { visual: "photo", media: "p0", onScreen: "Score it *deep*" };
const end = { visual: "end", recipe: "end" };
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test("a text card is a text visual without a photo too, and showcase-3d stays off videos that have one", () => {
  const card = { visual: "text", onScreen: "Patience is the *recipe*" };
  assert.deepEqual(lookNeeds(spec([photo, card, end])), ["cards"]);
  assert.equal(guardLook(spec([photo, card, end], "showcase-3d"), LOOKS, quiet).data.look, undefined);
  assert.equal(guardLook(spec([photo, end], "showcase-3d"), LOOKS, quiet).data.look, "showcase-3d");
  // Liquid glass now shows the card on its own frosted pane (it borrows the nearest photo as the room).
  assert.equal(guardLook(spec([photo, card, end], "liquid-glass"), LOOKS, quiet).data.look, "liquid-glass");
  const g = lib("liquid-glass.js");
  assert.match(g, /var srcOf = function \(i\) \{ var f = from\(i\)/);
  assert.match(g, /var stmt = function \(i\) \{ return !own\(i\) \|\|/);
});

test("shader worlds: dark words on the pale silk of a light brand, the white headline on a dark one", () => {
  const kits = [["#f6efe2", "#3a2a1e", "#c8763a"], ["#ffffff", "#000000", "#ffe066"], ["#fafafa", "#eeeeee", "#2a3a8a"], ["#fbf6ec", "#fbf6ec", "#d99a4e"]];
  for (const [g, i, a] of kits) {
    const p = F.paleWords(g, i, a);
    assert.ok(p, g);
    assert.ok(con(p.words, p.page) >= 4.5 && con(p.words, g) >= 4.5 && con(p.em, p.page) >= 3.5, JSON.stringify(p));
  }
  assert.equal(F.paleWords("#0f2a3a", "#f2efe6", "#e4572e"), null);
  assert.equal(F.paleWords("#33241b", "#fbf6ec", "#d99a4e"), null);
  assert.match(html, /\.float-pale \.card \.head, \.float-pale \.card \.kicker \{ color: var\(--float-ink\) !important/);
});

test("risograph's kicker is at least 2.7 units (29 px on a 1080 frame)", () => {
  assert.match(lib("riso-print.js"), /risokick" style="font-size:' \+ px\(Math\.max\(2\.7 \* u, fs \* 0\.3\)\)/);
});
