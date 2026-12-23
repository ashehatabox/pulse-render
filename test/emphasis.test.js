import assert from "node:assert/strict";
import { test } from "node:test";

import { clearCharts } from "../src/chart-captions.js";
import { tidyEmphasis, tidyLines } from "../src/emphasis.js";

/** What the Looks do with a line: word by word, `*word*` and its punctuation; anything else is printed as it is. */
const drawn = (line) => line.split(/\s+/).map((w) => /^\*(.+)\*([.,!?;:]*)$/.exec(w)?.slice(1).join("") ?? w).join(" ");

test("a marked phrase keeps its mark on the word that carries it, and no asterisk is left to print", () => {
  // Lines from past renders.
  assert.equal(tidyEmphasis("Can I just *walk in*?"), "Can I just *walk* in?");
  assert.equal(tidyEmphasis("Order from the *Bake Book*"), "Order from the Bake *Book*");
  assert.equal(tidyEmphasis("Friday loaves keep *selling out*"), "Friday loaves keep *selling* out");
  // A number is what the line is about.
  assert.equal(tidyEmphasis("From 120 to *210 a month*."), "From 120 to *210* a month.");
  assert.equal(tidyEmphasis("*Two  days*, *no rush*"), "Two  *days*, no *rush*");
  for (const l of ["Can I just *walk in*?", "*loaf*'s day", "(*fresh*) bread", "a * b", "*", "**", "* *", "“*slow*” bread", "*a* *b*", "3 * 4", "it's *done*…", "half*", "*well-made*!?"]) {
    assert.equal(drawn(tidyEmphasis(l)).includes("*"), false, l);
    assert.equal(tidyEmphasis(l).replace(/\*/g, ""), l.replace(/\*/g, ""), `${l}: only the marks may change`);
    assert.equal(tidyEmphasis(tidyEmphasis(l)), tidyEmphasis(l), `${l}: twice is the same`);
  }
});

test("a line that already reads is left alone", () => {
  for (const l of ["Stop trusting the *timer*", "*Done.*", "Look at the *crust*, not the clock", "No marks here", ""]) assert.equal(tidyEmphasis(l), l);
  assert.equal(tidyEmphasis(undefined), undefined);
  const spec = { data: { beats: [{ onScreen: "Fine *here*" }, null, { start: 1 }] } };
  assert.equal(tidyLines(spec), spec);
  assert.equal(tidyLines({ data: {} }).data.beats, undefined);
  assert.deepEqual(tidyLines({ data: { beats: [{ onScreen: "*two words*", start: 0 }] } }).data.beats, [{ onScreen: "two *words*", start: 0 }]);
});

test("Arabic keeps its emphasis before its own question mark; a script without spaces has no word to mark", () => {
  assert.equal(tidyEmphasis("هل هو *جاهز*؟"), "هل هو *جاهز؟*");
  assert.equal(tidyEmphasis("今日は*焼きたて*です"), "今日は焼きたてです");
  assert.equal(tidyEmphasis("*焼きたて*"), "*焼きたて*");
  assert.equal(tidyEmphasis("*빵*을 굽다"), "*빵을* 굽다");
  assert.equal(tidyEmphasis("un*believable*ness"), "unbelievableness");
});

const group = (start, end) => ({ start, end, words: [{ w: "x", start, end }] });
const full = (extra = {}) => ({ template: "director", data: { lookWorld: "essay", beats: [{ start: 0, seconds: 3 }, { start: 3, seconds: 4, chart: { kind: "count" } }, { start: 7, seconds: 3, map: { kind: "pin" } }, { start: 10, seconds: 3 }] , ...extra }, audio: { lufs: -14, groups: [group(0.2, 2.8), group(2.95, 4), group(4, 6.9), group(7, 9.8), group(9.9, 11.5)] } });

test("no captions over a drawn chart or map; the rest stay", () => {
  const out = clearCharts(full());
  assert.deepEqual(out.audio.groups.map((g) => g.start), [0.2, 9.9]);
  assert.equal(out.audio.lufs, -14);
});

test("where the chart isn't drawn the captions stay", () => {
  for (const s of [full({ lookWorld: "collage" }), full({ lookWorld: undefined }), full({ beats: [{ start: 0, seconds: 13 }] }), { ...full(), template: "slideshow" }, { ...full(), audio: undefined }]) assert.equal(clearCharts(s), s);
});
