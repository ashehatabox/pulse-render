import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const py = process.env.PULSE_PYTHON ?? "python3";
const dir = fileURLToPath(new URL("../src/py", import.meta.url));
let has = true;
try {
  execFileSync(py, ["-c", "import numpy, scipy.ndimage, PIL"], { stdio: "ignore" });
} catch {
  has = false;
}

test("product cut-out: slivers of a photo aren't a product; a ring and a plate of cookies are", { skip: !has && "numpy, scipy or Pillow is missing" }, () => {
  const out = execFileSync(py, ["-c", `
import sys, json
sys.path.insert(0, ${JSON.stringify(dir)})
import numpy as np
from product_cutout import scattered
Y, X = np.ogrid[:1200, :900]
disc = lambda x, y, r: (X - x) ** 2 + (Y - y) ** 2 < r * r
slivers = np.zeros((1200, 900), bool)
for k in range(8): slivers[100 + k * 130 : 106 + k * 130, 60 + k * 70 : 260 + k * 70] = True
ring = disc(450, 600, 220) & ~disc(450, 600, 212)
cookies = disc(200, 300, 90) | disc(500, 300, 90) | disc(350, 600, 90) | disc(650, 700, 90)
print(json.dumps([scattered(slivers), scattered(ring), scattered(cookies), scattered(np.zeros((1200, 900), bool))]))
`], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(out), [true, false, false, true]);
});

test("director template: cards and words for a dark page use the brand's dark and light, whatever its ground is", () => {
  const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(html, /const DARK = \[S\.brand\.ground, S\.brand\.ink\]/);
  assert.match(html, /const LIGHT = \[S\.brand\.photoInk, S\.brand\.ink, S\.brand\.ground\]/);
  for (const alpha of ["e6", "e0", "b8"]) assert.ok(html.includes(`const gnd = DARK + "${alpha}";`), alpha);
});

test("director template: a light page gets the brand's dark ink, not its ground", () => {
  const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(html, /flood-color="' \+ DARK \+ '" result="ink"/);
  assert.doesNotMatch(html, /flood-color="' \+ \(S\.brand\.ground/);
});

test("director template: words on the brand ground use its ink, with no shade behind them", () => {
  const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(html, /DUMP \|\| \["tree", "turntable", "polaroid"\]\.includes\(baseRecipe\(b, i\)\)\)\) \|\| recipeOf\(b, i\) === "recapgrid" \? " onground"/);
  assert.match(html, /\["statement", "end", "tree", "turntable", "polaroid", "dumpcut", "recapgrid"\]\.includes\(recipeOf\(b, i\)\) \? \[\[b\.start \+ \(recipeOf\(b, i\) === "arch"/);
});
