import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { guardPattern, linesLost } from "../src/pattern-guard.js";

const photo = (onScreen = "A line", o = {}) => ({ visual: "photo", recipe: "drift", media: "p0", onScreen, ...o });
const card = { visual: "text", recipe: "statement", media: null, onScreen: "That one sold first" };
const end = { visual: "end", recipe: "end", media: null, onScreen: "Order today" };
const spec = (pattern, beats, o = {}) => ({ template: "director", data: { pattern, style: "bold", beats }, ...o });
const quiet = () => {};

test("a pattern that would lose a planned line is left off, and says so", () => {
  const beats = [photo(), photo(), card, photo(), photo(), end];
  for (const [p, lost] of [["pov-montage", [1, 3, 4]], ["process-reveal", [1, 3]], ["pingpong", [1, 3]], ["peek", [1, 3]]]) {
    const s = spec(p, beats);
    const said = [];
    const out = guardPattern(s, (m) => said.push(m));
    assert.equal(out.data.pattern, undefined, p);
    assert.deepEqual(out.data.patternLeftOff, { pattern: p, beats: lost });
    assert.equal(out.data.beats, beats);
    assert.match(said[0], new RegExp(`${lost.length} planned lines`));
    assert.equal(s.data.pattern, p, "the spec it was given is untouched");
  }
});

test("the plans these patterns were built for keep them", () => {
  const silent = [photo("Wait for it"), photo(""), photo(""), photo("There it is"), end];
  for (const p of ["process-reveal", "pingpong", "peek"]) assert.equal(guardPattern(spec(p, silent), quiet).data.pattern, p);
  assert.equal(guardPattern(spec("pov-montage", [photo("POV"), photo(""), photo(""), card, end]), quiet).data.pattern, "pov-montage");
  // Every other pattern draws each line, or puts a label of its own there.
  for (const p of ["loop", "dump", "stories", "velocity", "quote"]) assert.deepEqual(linesLost(p, [photo(), photo(), photo(), end]), [], p);
  for (const s of [spec(undefined, silent), spec("peek", [photo(), photo(), photo()], { template: "slideshow" }), undefined]) assert.equal(guardPattern(s, quiet), s);
});

test("recap and catalog put a label in the line's place; a line with no label there would be lost", () => {
  for (const p of ["recap", "catalog"]) {
    assert.deepEqual(linesLost(p, [photo(), photo(), photo("", { chip: "May" }), photo(), end]), [1], p);
    assert.deepEqual(linesLost(p, [photo(), photo("A line", { chip: "April" }), photo(""), photo(), end]), [], p);
  }
  assert.deepEqual(linesLost("catalog", [photo(), photo("A line", { kicker: "Rye" }), photo()]), []);
});

test("a pattern's own furniture steps aside for a text card", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.equal([...html.matchAll(/^ +offOnCards\(host, el\("(?:fx|cards)"\)\);$/gm)].length, 5);
  // The numbered tile, the rail of thumbnails, the tabs (upright they stand clear of a card) and the pinned quote.
  for (const n of ["tile", "collectHost", "chip", "blk"]) assert.match(html, new RegExp(`offOnCards\\(${n}, `), n);
  // Two cards in a row are one stretch.
  assert.match(html, /if \(!card\(i \+ 1\)\) tl\.fromTo\(w/);
  // dump in 16:9: a one-row line ran under the pile.
  assert.match(html, /\.wide\.dump \.card:not\(\.center\):not\(\.solo\) \{ right: 58%; \}/);
});

test("the guard says the same as the template about which lines are drawn", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  // If one of these rules goes, the pattern can come off the guard's list.
  assert.match(html, /if \(POV && i !== pinIdx && recipeOf\(b, i\) !== "statement"\) return false;/);
  assert.match(html, /if \(PROC && i !== 0 && !\["reveal", "statement"\]\.includes\(recipeOf\(b, i\)\)\) return false;/);
  assert.match(html, /if \(PING && i !== 0 && recipeOf\(b, i\) === "pingcut"\) return false;/);
  assert.match(html, /if \(\(RECAP \|\| PEEK\) && i !== 0 && \["recapcut", "peekcut"\]\.includes\(recipeOf\(b, i\)\)\) return false;/);
});

test("a pattern's own furniture leaves the words alone", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  // dump: the blank prints under the pile left with the last print only, and lay behind the words of a text card in between.
  assert.match(html, /if \(next === undefined \|\| next === j \+ 1\) return;/);
  // dump in 1:1: the photo's top edge ran through the headline's second row.
  assert.match(html, /\.even \.pic\.print, \.even \.sheet \{ top: 61%; height: 38%; \}/);
  // stories in 16:9: the badge and the name stood on the headline's first row.
  assert.match(html, /\.wide\.stories \.card \{\s*top: calc\(var\(--unit\) \* 14\);/);
  // collect: the thumbnails covered the start of the last row. peek: white words on a cream page.
  assert.match(html, /\(W >= H \* 0\.9 \? 0\.42 : 0\.32\) \* H \+/);
  assert.match(html, /recipeOf\(b, i\) === "peekcut" \|\| PAGE_FX/);
});

test("a word waiting for the voice shows nothing of itself", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  // At 110% the tops of tall letters peeped out under the mask for as long as the word waited (render, 2026-12-23).
  const from = Number(/else tl\.fromTo\(words, \{ yPercent: (?:RTL[^?]* \? \d+ : )?(\d+), rotation: 2\.5 \}/.exec(html)[1]);
  assert.ok(from >= 120, String(from));
});

test("a quote longer than its block is left off", () => {
  const line = (onScreen) => ({ visual: "photo", media: "p0", recipe: "drift", onScreen });
  assert.deepEqual(linesLost("quote", Array.from({ length: 5 }, () => line("Folded by hand"))), []);
  assert.deepEqual(linesLost("quote", Array.from({ length: 7 }, () => line("Folded by hand"))), [5, 6]);
  assert.deepEqual(linesLost("quote", [line("one two three four five six seven eight")]), [0]);
});
