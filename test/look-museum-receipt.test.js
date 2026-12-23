// Look 16 museum catalogue (lib/museum-plate.js) and Look 21 receipt flipbook (lib/receipt-flip.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/museum-plate.js");
require("../templates/director/lib/receipt-flip.js");
const MU = globalThis.PulseMuseum;
const RC = globalThis.PulseReceipt;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcM = readFileSync(new URL("../templates/director/lib/museum-plate.js", import.meta.url), "utf8");
const srcR = readFileSync(new URL("../templates/director/lib/receipt-flip.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;

test("museum: pages stay in the frame; on 9:16 the rail, plate and line sit inside the 288-1248 px band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = MU.layout(W, H, photo);
    for (const b of [L.text, L.pic].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
  }
  for (const photo of [true, false]) {
    const L = MU.layout(1080, 1920, photo);
    assert.ok(L.rail.y >= 288 && L.text.y + L.text.h <= 1248);
    if (L.pic) assert.ok(L.pic.y >= 288 && L.pic.y + L.pic.h <= 1248);
  }
  assert.deepEqual([1, 4, 9, 12, 14].map(MU.roman), ["I", "IV", "IX", "XII", "XIV"]);
  const P = MU.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.ok(P.paper.startsWith("rgb(") && P.ink.startsWith("rgb("));
});

test("receipt: the strip's words and picture sit inside the band on 9:16; jitter is seeded and small", () => {
  for (const photo of [true, false]) {
    const L = RC.layout(1080, 1920, photo), y = (f) => L.strip.y + f * L.strip.h;
    assert.ok(y(L.head) >= 288 && y(L.line[1]) <= 1248);
    if (L.pic) assert.ok(y(L.pic[0]) >= 288 && y(L.pic[1]) <= 1248);
  }
  for (let s = 0; s < 50; s++) {
    const j = RC.jitter(s, 10.8);
    assert.deepEqual(RC.jitter(s, 10.8), j);
    assert.ok(Math.abs(j.x) <= 2.5 && Math.abs(j.y) <= 2.5 && Math.abs(j.r) <= 0.7 && Math.abs(j.px) <= 1.5 && [0, 1, 2].includes(j.cut));
  }
  assert.ok(RC.torn(600, 1600, 1, 20).startsWith("polygon("));
});

test("museum and receipt: wired as Look worlds that hide the pictures and set their own words; deterministic; no prices", () => {
  assert.ok(html.includes('data.lookWorld === "museum" && !!window.PulseMuseum'));
  assert.ok(html.includes('data.lookWorld === "receipt" && !!window.PulseReceipt'));
  assert.ok(html.includes("lib/museum-plate.js") && html.includes("lib/receipt-flip.js"));
  assert.ok(html.includes('LOOKWORLD === "museum" || LOOKWORLD === "receipt"'));
  for (const s of [srcM, srcR]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
  assert.ok(!/TOTAL|SUBTOTAL|\$\d/.test(srcR));
});

test("museum-catalogue and receipt-flipbook expand to their parts and are catalogued", () => {
  for (const [id, world] of [["museum-catalogue", "museum"], ["receipt-flipbook", "receipt"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
