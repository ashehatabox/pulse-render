import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = /const RUNS_ON = (\(list, i\) => \{.*?\n?.*?\});\n/.exec(html);

test("director: a punch-in inside one take is a plain cut, a jump or another clip isn't", () => {
  assert.ok(src, "RUNS_ON is in the template");
  const runsOn = new Function(`return ${src[1]}`)();
  const f = (media, from, seconds, x = {}) => ({ visual: "footage", media, from, seconds, ...x });
  assert.equal(runsOn([f("f0", 1, 2), f("f0", 3, 2)], 1), true);
  assert.equal(runsOn([f("f0", 1, 2), f("f0", 3, 2)], 0), false);
  assert.equal(runsOn([f("f0", 1, 2), f("f0", 4, 2)], 1), false);
  assert.equal(runsOn([f("f0", 1, 2), f("f1", 3, 2)], 1), false);
  assert.equal(runsOn([f("f0", 1, 2), f("f0", 3, 2, { transition: "wipe" })], 1), false, "the plan asked for it");
  assert.equal(runsOn([f("f0", 1, 2), { visual: "text", seconds: 2 }], 1), false);
  assert.match(html, /const sameAgain = \(i\) => AGAIN\(B, i\) \|\| RUNS_ON\(B, i\);/);
});
