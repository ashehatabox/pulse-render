// The brand-colour wipe (editorial, bold and playful): its panels cover the cut, so nothing may change before they do.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");

test("between two plain photos the old one stays until the panels cover it, and its line with it", () => {
  assert.match(html, /const covered = \(i\) => WIPED\.has\(i\) && !B\[i\]\.split/);
  assert.match(html, /else if \(covered\(i\)\) \{\s+gsap\.set\(node, \{ opacity: 0 \}\);\s+tl\.set\(node, \{ opacity: 1, filter: "blur\(0px\)" \}, t0 - 0\.02\);/);
  assert.match(html, /covered\(i \+ 1\) \? n\.start - COVER/);
  // Decided once, before anything asks when a line has to leave.
  assert.ok(html.indexOf("WIPED.add(") < html.indexOf("const leaveAt = (i)"));
});

test("no panel in the brand's ground crosses a photo: a cream one is a white flash", () => {
  assert.match(html, /const second = recipeOf\(n, i \+ 1\) === "statement" \? S\.brand\.ground : DARK;/);
  const wipes = html.slice(html.indexOf("if (!WIPED.has(i + 1)) return;"), html.indexOf("// The brand frame shows on brand cards"));
  assert.equal(wipes.match(/S\.brand\.ground/g).length, 1);
});
