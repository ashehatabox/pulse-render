// Audit 26 (Video styles run 37): fixes found by checking all 43 Looks side by side on two unrelated brands.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../templates/director/lib/type-card.js");
require("../templates/director/lib/poster-reel.js");
require("../templates/director/lib/ink-cartoon.js");
const TC = globalThis.PulseTypeCard, RL = globalThis.PulseReel, IK = globalThis.PulseInk;
const src = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");

test("type card: rows past the fourth are no longer forced into one long last row when more rows are allowed", () => {
  const four = TC.lines("A stretched chain is the *usual* cause", 8);
  assert.equal(four.length, 4);
  assert.equal(four.flat().join(" "), "A stretched chain is the *usual* cause", "no word lost (audit 33: rows widen before the rest is merged)");
  const five = TC.lines("A stretched chain is the *usual* cause", 8, 5);
  assert.ok(five.length === 5 && five.every((r) => r.length <= 2));
  assert.equal(five.flat().join(" "), "A stretched chain is the *usual* cause", "no word lost or moved");
  assert.ok(/for \(var mr = 4; mr <= 8; mr\+\+\)/.test(src("type-card.js")), "the card tries 4 to 8 rows (audit 33)");
});

test("poster reel cover: the shade is deep where the line sits, in every size", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = RL.layout("cover", W, H, true);
    const g = RL.coverShade("#0f2a3a", L.text.y / H, (L.text.y + L.text.h) / H);
    const stops = [...g.matchAll(/rgba\(\d+,\d+,\d+,([\d.]+)\) ([\d.]+)%/g)].map((m) => ({ a: +m[1], at: +m[2] / 100 }));
    const at = (y) => { let k = 0; while (k < stops.length - 1 && stops[k + 1].at < y) k++; const s0 = stops[k], s1 = stops[Math.min(k + 1, stops.length - 1)]; return s1.at === s0.at ? s1.a : s0.a + ((s1.a - s0.a) * (y - s0.at)) / (s1.at - s0.at); };
    for (let y = L.text.y / H; y <= (L.text.y + L.text.h) / H; y += 0.01) assert.ok(at(y) >= 0.65, `${W}x${H} at ${y.toFixed(2)}`);
    for (let k = 1; k < stops.length; k++) assert.ok(stops[k].at >= stops[k - 1].at, "stops in order");
  }
});

test("ink cartoon: square gives the line a wider column; the line grows to the widest word it can hold", () => {
  const sq = IK.layout(1080, 1080, true), ls = IK.layout(1920, 1080, true);
  assert.ok(sq.cap.w >= 0.4 * 1080, "square column");
  assert.ok(sq.panel.x + sq.panel.w < sq.cap.x && sq.cap.x + sq.cap.w <= 1080);
  assert.ok(ls.cap.x + ls.cap.w <= 1920);
  assert.ok(/widest\(\) > inner \* 0\.97/.test(src("ink-cartoon.js")));
});

test("cut paper and neobrutalist: statement sheet covers the words; the numeral is never left behind the card", () => {
  assert.ok(/#cards \.card\.solo/.test(src("paper-collage.js")) && /cover\.bot \+ 3\.5 \* u/.test(src("paper-collage.js")));
  const pb = src("poster-block.js");
  assert.ok(/room < nfs \* 0\.8/.test(pb) && /num\.style\.display = "none"/.test(pb));
  assert.ok(/L\.pill\.y \+ 3\.5 \* u/.test(pb), "the card never moves up under the kicker pill");
});
