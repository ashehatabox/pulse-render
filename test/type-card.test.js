import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { applyLook } from "../src/looks.js";

// Look parts: the kinetic type card (lib/type-card.js) and the deep shade (data.lookShade).
const require = createRequire(import.meta.url);
require("../templates/director/lib/type-card.js");
const TC = globalThis.PulseTypeCard;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");

test("type card: the emphasis word stands alone and other words pack into short lines", () => {
  assert.deepEqual(TC.lines("Still looks *cheap*?", 8), [["Still"], ["looks"], ["*cheap*?"]]);
  assert.deepEqual(TC.lines("Fix 2: get *close*", 8), [["Fix", "2:"], ["get"], ["*close*"]]);
  assert.ok(TC.lines("one two three four five six seven eight nine", 3).length <= 4);
});

test("type card: a long line keeps every word", () => {
  // A live plan (2026-12-23): "SLOWLY" ran off the picture. The card draws four, five or six rows, whichever sets the
  // biggest type that fits (motion library, audit 26); in none of them a word goes missing.
  for (const line of ["Each batard: hand-shaped, fermented *slowly*", "Where does this crusty *ridge* start?", "one two three four five six seven *eight* nine"])
    for (const rows of [4, 5, 6]) assert.equal(TC.lines(line, 8, rows).flat().join(" "), line);
});

test("type card: every beat with a line except the end card", () => {
  const B = [{ onScreen: "Hook" }, { media: "a" }, { media: "b", onScreen: "Line" }, { visual: "end", onScreen: "x" }];
  assert.deepEqual(TC.owned(B, 3), [0, 2]);
});

test("looks: kinetic-type sets the type card, analog-film the deep shade", () => {
  const spec = (look) => ({ template: "director", data: { look, beats: [{ start: 0, seconds: 2, onScreen: "Hi" }] } });
  assert.equal(applyLook(spec("kinetic-type")).data.typeCard, "slam");
  assert.equal(applyLook(spec("kinetic-type")).data.lookShade, undefined);
  assert.equal(applyLook(spec("analog-film")).data.lookShade, "deep");
  assert.equal(applyLook(spec("analog-film")).data.typeCard, undefined);
});

test("template loads the type card and wires both parts", () => {
  assert.ok(html.includes('<script src="lib/type-card.js"></script>'));
  assert.ok(/data\.typeCard === "slam"/.test(html));
  assert.ok(/data\.lookShade === "deep"/.test(html));
  assert.ok(/TYPECARD( \|\| LOOKTYPE)?\) return false/.test(html));
});
