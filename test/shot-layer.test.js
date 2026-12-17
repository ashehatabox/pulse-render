import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// E5 + E11 render side: lib/shot-layer.js turns the shot bible and beat.shot into render decisions.
const require = createRequire(import.meta.url);
require("../templates/director/lib/shot-layer.js");
const P = globalThis.PulseShot;
const code = readFileSync(new URL("../templates/director/lib/shot-layer.js", import.meta.url), "utf8");
const director = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");

test("shot layer: deterministic (no Math.random, no clock, no timers)", () => {
  const body = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const banned of ["Math.random", "Date.now", "new Date", "performance.now", "setTimeout", "setInterval", "requestAnimationFrame"]) assert.ok(!body.includes(banned), banned);
});

test("shot layer: unknown bible fields fall back to plain defaults; the contract's values pass through", () => {
  assert.deepEqual(P.bible(null), { stock: "clean-digital", light: { setup: "studio-soft", side: "front" }, air: 0, weather: "none", cadence: 30, realism: 0, weight: "none" });
  const b = P.bible({ stock: "tungsten-500", light: { setup: "practical-warm", side: "left" }, air: 2, cadence: 24, realism: 2, weight: "heavy" });
  assert.equal(b.stock, "tungsten-500");
  assert.equal(b.light.side, "left");
  assert.equal(b.cadence, 24);
  assert.equal(P.bible({ cadence: 25, air: 9, realism: -1 }).cadence, 30);
  assert.equal(P.bible({ air: 9 }).air, 3);
});

test("shot layer: lens decides the crop and the depth blur; a size alone picks its lens", () => {
  const bb = P.bible({});
  const s = (lens) => P.plan(P.shot({ lens, move: "hold" }), bb, 0.5, 0.5, 0);
  assert.ok(s(24).s0 < s(50).s0 && s(50).s0 < s(85).s0 && s(85).s0 < s(200).s0);
  assert.equal(s(24).soft, 0);
  assert.ok(s(85).soft > 0 && s(200).soft > s(85).soft);
  assert.equal(P.shot({ size: "detail", move: "push-in" }).lens, 135);
  assert.equal(P.shot({ lens: 50, move: "macro-detail" }).lens, 135);
  assert.equal(P.shot({ lens: 50, move: "levitate" }).move, "hold");
});

test("shot layer: every named move stays inside the photo (no ground shows at any focus point)", () => {
  const bb = P.bible({ realism: 2 });
  for (const move of P.MOVES)
    for (const lens of P.LENSES)
      for (const [fx, fy] of [[0.5, 0.5], [0.15, 0.85], [0.9, 0.1]]) {
        const p = P.plan(P.shot({ lens, move }), bb, fx, fy, 3);
        for (const [sc, x, y] of [[p.s0, p.x0, p.y0], [p.s1, p.x1, p.y1]]) {
          assert.ok(sc >= 1, `${move} ${lens} scale ${sc}`);
          const rx = P.room(sc, fx);
          const ry = P.room(sc, fy);
          assert.ok(x >= rx.lo - 1e-9 && x <= rx.hi + 1e-9, `${move} ${lens} x ${x}`);
          assert.ok(y >= ry.lo - 1e-9 && y <= ry.hi + 1e-9, `${move} ${lens} y ${y}`);
        }
      }
});

test("shot layer: moves differ as named (push in grows, pull back shrinks, pans travel opposite ways, hold barely moves)", () => {
  const bb = P.bible({});
  const p = (move) => P.plan(P.shot({ lens: 50, move }), bb, 0.5, 0.5, 0);
  assert.ok(p("push-in").s1 > p("push-in").s0);
  assert.ok(p("pull-back").s1 < p("pull-back").s0);
  assert.ok(p("pan-right").x1 < p("pan-right").x0 && p("pan-left").x1 > p("pan-left").x0);
  assert.ok(p("tilt-up").y1 > p("tilt-up").y0);
  assert.ok(Math.abs(p("hold").s1 / p("hold").s0 - 1) < 0.01);
  assert.ok(p("rack-focus").rack > 0 && p("spotlight").spot && p("speed-ramp").ramp > 0);
  // A long lens travels less than a wide one.
  const pan = (lens) => Math.abs(P.plan(P.shot({ lens, move: "pan-left" }), bb, 0.5, 0.5, 0).x1);
  assert.ok(pan(200) < pan(35));
});

test("shot layer: cadence steps the move (24 and 12 fps), 30 stays smooth; heavy landings settle to exactly 0", () => {
  const gsap = { parseEase: () => (x) => x };
  const e24 = P.cadenceEase(gsap, "none", 2, 24);
  assert.equal(e24(0.01), 0);
  assert.equal(e24(0.5), 0.5);
  assert.equal(P.cadenceEase(gsap, "none", 2, 30)(0.013), 0.013);
  assert.notEqual(P.settle(0.1).y, 0);
  assert.deepEqual(P.settle(1.3), { y: 0, s: 0 });
  assert.deepEqual(P.wobble(3, 1, 0), { x: 0, y: 0, r: 0 });
  assert.deepEqual(P.wobble(3, 1, 2), P.wobble(3, 1, 2));
});

test("shot layer: the light layer follows the bible's side; haze only with air", () => {
  assert.match(P.lightCss(P.bible({ light: { setup: "window-key", side: "left" } })), /to right/);
  assert.match(P.lightCss(P.bible({ light: { setup: "window-key", side: "right" } })), /to left/);
  assert.match(P.goboCss(P.bible({ light: { setup: "venetian-blinds", side: "left" } }), 1080).background, /repeating-linear-gradient/);
  assert.equal(P.goboCss(P.bible({ light: { setup: "window-key", side: "left" } }), 1080), null);
  assert.equal(P.hazeCss(P.bible({ air: 0 })), "");
  assert.match(P.hazeCss(P.bible({ air: 2, light: { setup: "rim", side: "top" } })), /to bottom/);
});

test("director: loads the shot layer and the ground, reads data.shotBible, beat.shot and data.ground", () => {
  assert.match(director, /<script src="lib\/shot-layer\.js"><\/script>/);
  assert.match(director, /<script src="lib\/gpu-ground\.js"><\/script>/);
  assert.match(director, /PulseShot\.bible\(data\.shotBible\)/);
  assert.match(director, /b\.shot && typeof b\.shot === "object"/);
  assert.match(director, /data\.ground && typeof data\.ground === "object"/);
});
