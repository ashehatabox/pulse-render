import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const page = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
const block = (from) => page.slice(page.indexOf(from), page.indexOf("})();", page.indexOf(from)));

test("a pattern that shows the page round its photos has a dark one on a cream brand", () => {
  // A new pattern that clips the photos to a smaller frame belongs here: grey shades lie on its cream page otherwise.
  for (const name of ["SHAPES", "WIDEN"]) assert.match(block(`if (!${name}) return;`), /deepPage\(/, name);
});

test("the dark page lies under the pictures and steps aside for a text card", () => {
  const fn = page.slice(page.indexOf("const deepPage ="), page.indexOf("const startOf ="));
  assert.match(fn, /if \(!lightGround\) return;/);
  assert.match(fn, /offOnCards\(deep/);
  assert.match(fn, /insertBefore\(w, el\("glow"\)\)/);
});

test("a quote in a wide frame isn't held to the letters an upright row has", () => {
  assert.match(page, /\(wideFrame \? 32 : 18\) \/ longest/);
  assert.match(page, /className = "quoteveil"/);
});

test("a small window shows the whole picture made small, not the middle of a big one", () => {
  const widen = block("if (!WIDEN) return;");
  assert.match(widen, /q\.fit\.style\.transform = to/);
  assert.match(widen, /Math\.min\(1, Math\.max\(d\.ww \/ W, d\.hh \/ H\)\)/);
});

test("the line beside a print in a wide frame ends before the print begins", () => {
  assert.match(page, /\.wide \.card\.aside:not\(\.solo\) \{ right: 58%; \}/);
  assert.match(page, /=== "polaroid" && b\.media \? " aside"/);
});
