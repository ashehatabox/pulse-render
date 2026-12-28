// Look 10 neobrutalist poster (lib/poster-block.js) and Look 11 picture book (lib/picture-book.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/poster-block.js");
require("../templates/director/lib/picture-book.js");
const PO = globalThis.PulsePoster;
const BK = globalThis.PulseBook;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcP = readFileSync(new URL("../templates/director/lib/poster-block.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/picture-book.js", import.meta.url), "utf8");

test("poster: boxes stay in the frame and, on 9:16, the words and photo sit inside the 288-1248 px band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = PO.layout(W, H, photo);
    for (const b of [L.type, L.plane, L.win].filter(Boolean)) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, `${W}x${H} ${photo}`);
  }
  const L = PO.layout(1080, 1920, true);
  assert.ok(L.type.y >= 288 && L.win.y + L.win.h <= 1248);
});

test("poster: brand-tinted line and candy, star polygon, rows", () => {
  const p = PO.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(p.candy.length, 3);
  assert.ok(p.line.startsWith("rgb("));
  assert.equal(PO.star(10, 0.7).split(",").length, 20);
  assert.deepEqual(PO.rows("Clean the chain *first*", 11), ["Clean the", "chain *first*"]);
});

test("picture book: boxes in frame, 9:16 picture inside the band; boil versions are deterministic", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = BK.layout(W, H, true);
    assert.ok(L.pic.x >= 0 && L.pic.x + L.pic.w <= W && L.pic.y + L.pic.h <= H);
  }
  const L = BK.layout(1080, 1920, true);
  assert.ok(L.cap.y >= 288 && L.pic.y + L.pic.h <= 1248);
  const pts = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(BK.wob(pts, 2, 3), BK.wob(pts, 2, 3));
  assert.notEqual(BK.wob(pts, 2, 3), BK.wob(pts, 2, 4));
});

test("poster and book: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "poster" && !!window.PulsePoster'));
  assert.ok(html.includes('data.lookWorld === "book" && !!window.PulseBook'));
  assert.ok(html.includes("lib/poster-block.js") && html.includes("lib/picture-book.js"));
  assert.ok(html.includes('LOOKWORLD === "poster" || LOOKWORLD === "book"'));
  for (const s of [srcP, srcB]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("neobrutalist-poster and picture-book expand to their parts and are catalogued", () => {
  for (const [id, world] of [["neobrutalist-poster", "poster"], ["picture-book", "book"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});

test("poster: in 16:9 the beat's number stands under the line, not on it", () => {
  const L = PO.layout(1920, 1080, true);
  // The numeral is 20 units high there, centred on num.y.
  assert.ok(L.num.y - 0.1 * 1080 >= L.type.y + L.type.h, JSON.stringify([L.num, L.type]));
  assert.ok(L.num.y + 0.1 * 1080 <= 1080);
});
