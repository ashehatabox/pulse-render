// Look 33 Chalkboard sketchnote (lib/blackboard.js) and Look 34 Ligne claire (lib/ligne-claire.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/blackboard.js");
require("../templates/director/lib/ligne-claire.js");
const BB = globalThis.PulseBlackboard;
const LC = globalThis.PulseClair;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/blackboard.js", import.meta.url), "utf8");
const srcC = readFileSync(new URL("../templates/director/lib/ligne-claire.js", import.meta.url), "utf8");

test("chalkboard: parts in the frame; 9:16 words and photo inside the band; coloured chalk reads on the board", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = BB.layout(W, H);
    for (const b of [L.line, L.pic, L.st]) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, `${W}x${H}`);
    assert.equal(BB.eraserPasses(W, H, L).length, 3);
  }
  const T = BB.layout(1080, 1920);
  for (const b of [T.line, T.pic, T.st]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  assert.ok(T.line.y + T.line.h <= T.pic.y, "line above the photo");
  for (const brand of [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#f6f0e2", ink: "#1b1b1b", accent: "#3a2a7a" }]) {
    const P = BB.palette(brand);
    assert.notEqual(P.colour, P.board);
    assert.ok(/^#[0-9a-f]{6}$/.test(P.colour), "a dark accent is lifted into a light chalk");
  }
  assert.equal(BB.roughPath([[0, 0], [10, 0]], 3, 2), BB.roughPath([[0, 0], [10, 0]], 3, 2), "seeded");
  assert.notEqual(BB.roughPath([[0, 0], [10, 0]], 3, 2), BB.roughPath([[0, 0], [10, 0]], 4, 2));
});

test("ligne claire: panels in reading order on the page; the current panel framed inside the 9:16 band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = LC.layout(W, H);
    for (let k = 0; k < 7; k++) {
      const s = LC.slot(k, L), y = LC.cameraY(k, L, H);
      assert.ok(s.y + s.h <= L.pageH + 0.5 && s.x + s.w <= L.pageW + 0.5, `${W}x${H} panel on the page`);
      if (k % L.per) assert.ok(s.y > LC.slot(k - 1, L).y, "reading order");
      const top = y + s.y, bottom = top + s.h;
      assert.ok(top >= 0 && bottom <= H, `${W}x${H} k${k} on screen`);
      if (W === 1080 && H === 1920) assert.ok(top >= 270 && bottom <= 1260, `9:16 band k${k}`);
    }
  }
  assert.ok(LC.filters(LC.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }), 10.8).includes('id="lcFill"'));
  const P = LC.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.ok(P.paper !== P.line && P.caption !== P.line);
});

test("blackboard and clair: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "blackboard" && !!window.PulseBlackboard'));
  assert.ok(html.includes('data.lookWorld === "clair" && !!window.PulseClair'));
  assert.ok(html.includes("lib/blackboard.js") && html.includes("lib/ligne-claire.js"));
  assert.ok(html.includes('LOOKWORLD === "blackboard" || LOOKWORLD === "clair"'));
  for (const s of [srcB, srcC]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "no timeline callbacks or yoyo: plain seekable tweens");
  }
});

test("chalkboard and ligne-claire expand to their parts and are catalogued", () => {
  for (const [id, world] of [["chalkboard", "blackboard"], ["ligne-claire", "clair"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
