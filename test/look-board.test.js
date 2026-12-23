// Look part "board" (lib/designed-board.js, Look 17 designed-board): one camera over one designed board.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/word-locks.js");
require("../templates/director/lib/designed-board.js");
const BD = globalThis.PulseBoard;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = readFileSync(new URL("../templates/director/lib/designed-board.js", import.meta.url), "utf8");

test("board: stations in a snake inside the board, neighbours a short trip apart, deterministic", () => {
  for (const [W, H, cols] of [[1080, 1920, 2], [1080, 1080, 3]]) {
    const a = BD.stations(7, W, H, 42), b = BD.stations(7, W, H, 42);
    assert.deepEqual(a, b);
    assert.equal(a.cols, cols);
    for (const p of a.pos) assert.ok(p.x >= 0 && p.y >= 0 && p.x + W <= a.BW + 0.5 && p.y + H <= a.BH + 0.5);
    for (let k = 1; k < a.pos.length; k++) {
      const d = Math.hypot(a.pos[k].x - a.pos[k - 1].x, a.pos[k].y - a.pos[k - 1].y);
      assert.ok(d < 1.1 * Math.max(W, H), "short trip " + k);
    }
  }
});

test("board: 9:16 print and card inside the safe band; square side by side", () => {
  const L = BD.layout(1080, 1920, true);
  assert.ok(L.print.y >= 288 && L.card.y + L.card.h <= 1248 + 1);
  assert.ok(L.print.y + L.print.h < L.card.y);
  const Q = BD.layout(1080, 1080, true);
  assert.ok(Q.card.y > Q.print.y + Q.print.h * 0.8 && Q.card.y + Q.card.h <= 1080);
  assert.equal(BD.layout(1080, 1920, false).print, null);
});

test("board: the stamp lands on its heard kicker word, else a number/accent lock, else the default", () => {
  assert.equal(BD.stampAt({ locks: [{ text: "hand", at: 4.6, from: "kicker" }] }, "By hand", 9), 4.6);
  assert.equal(BD.stampAt({ locks: [{ text: "48", at: 2.2, kind: "number", from: "onScreen" }] }, "Slow", 9), 2.2);
  assert.equal(BD.stampAt({}, "Slow", 9), 9);
  assert.equal(BD.kindOf("slate"), "slate");
  assert.equal(BD.kindOf("neon"), "cork");
});

test("designed-board Look expands to the board world and is catalogued; the template wires it", () => {
  assert.ok(LOOKS["designed-board"]);
  const out = applyLook({ template: "director", data: { look: "designed-board", beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
  assert.equal(out.data.lookWorld, "board");
  assert.equal(out.data.board, "cork");
  assert.equal(out.data.beats[0].recipe, "drift");
  const kept = applyLook({ template: "director", data: { look: "designed-board", board: "blueprint", beats: [] } });
  assert.equal(kept.data.board, "blueprint");
  const e = MOTION.find((m) => m.id === "look.designed-board");
  assert.ok(e && e.kind === "look" && e.use.look === "designed-board" && !e.retired);
  assert.ok(html.includes('<script src="lib/designed-board.js"></script>'));
  assert.ok(html.includes("window.PulseBoard.build("));
  assert.ok(/LOOKWORLD === "board"/.test(html));
  const s = src.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/Math\.random|Date\.now|performance\.now|setTimeout|setInterval/.test(s));
});
