import assert from "node:assert/strict";
import { test } from "node:test";

import { findPops, popGate } from "../src/pops.js";

const W = 45;
const H = 80;
const FPS = 30;
/** A grey clip painted by paint(x, y, f) → 0–255. */
const clip = (frames, paint) => {
  const raw = Buffer.alloc(frames * W * H);
  let i = 0;
  for (let f = 0; f < frames; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) raw[i++] = paint(x, y, f);
  return raw;
};
const pops = (frames, paint) => findPops(clip(frames, paint), W * H, FPS);
const photo = (seed) => (x, y) => 40 + ((x * 7 + y * 13 + seed * 50) % 160);
const inBox = (x, y) => x >= 10 && x < 30 && y >= 20 && y < 26;

test("a word that shows for one frame, or three, is found once, with its moment", () => {
  assert.deepEqual(pops(60, (x, y, f) => (f === 30 && inBox(x, y) ? 255 : 90)).map((p) => [p.t, p.frames]), [[1, 1]]);
  assert.deepEqual(pops(60, (x, y, f) => (f >= 30 && f < 33 && inBox(x, y) ? 10 : 90)).map((p) => [p.t, p.frames]), [[1, 3]]);
});

test("a wrong picture between two others at a cut is found", () => {
  const [a, b] = [photo(0), photo(3)];
  const r = pops(60, (x, y, f) => (f < 30 ? a(x, y) : f === 30 ? 250 : b(x, y)));
  assert.equal(r.length, 1);
  assert.equal(r[0].t, 1);
});

test("a cut, a dissolve, a word that stays, a shot of four frames and a slow push are no pops", () => {
  const [a, b] = [photo(0), photo(3)];
  assert.deepEqual(pops(60, (x, y, f) => (f < 30 ? a(x, y) : b(x, y))), []);
  assert.deepEqual(pops(60, (x, y, f) => Math.round(a(x, y) + (b(x, y) - a(x, y)) * Math.min(1, Math.max(0, (f - 25) / 10)))), []);
  assert.deepEqual(pops(60, (x, y, f) => (f >= 30 && inBox(x, y) ? 255 : 90)), []);
  assert.deepEqual(pops(60, (x, y, f) => (f >= 30 && f < 34 && inBox(x, y) ? 255 : 90)), []);
  assert.deepEqual(pops(60, (x, y, f) => 90 + Math.round(60 * Math.sin((x + f / 3) / 6))), []);
});

test("a word flying across the picture isn't one", () => {
  assert.deepEqual(pops(60, (x, y, f) => (y >= 20 && y < 26 && x >= (f - 20) * 6 && x < (f - 20) * 6 + 8 ? 255 : 90)), []);
});

test("a brand-colour panel sweeping over a cut isn't one", () => {
  const [a, b] = [photo(0), photo(3)];
  const panel = (x, y, f) => { const edge = (f - 25) * 9 - y / 4; return x < edge && x > edge - 18 ? 250 : x <= edge - 18 ? b(x, y) : a(x, y); };
  assert.deepEqual(pops(60, panel), []);
});

test("the gate is a note; a look that flickers all along is left alone", () => {
  assert.equal(popGate(null, 20), null);
  assert.deepEqual(popGate([], 20), { id: "no-pops", pass: true, soft: true });
  const g = popGate([{ t: 3.4, share: 0.01 }, { t: 7, share: 0.01 }], 20);
  assert.equal(g.pass, false);
  assert.equal(g.soft, true);
  assert.deepEqual(g.at, [3.4, 7]);
  assert.equal(popGate(Array.from({ length: 12 }, (_, i) => ({ t: i })), 20).pass, true);
});

test("at a cut only a wrong picture counts, and in a named transition nothing does", () => {
  const beats = [{ start: 0 }, { start: 3, transition: "whip" }, { start: 6, transition: "dissolve" }, { start: 9 }];
  const all = [{ t: 0.2, share: 0.01 }, { t: 2.9, share: 0.6 }, { t: 6, share: 0.02 }, { t: 7.5, share: 0.01 }, { t: 9, share: 0.6 }];
  assert.deepEqual(popGate(all, 12, beats).at, [0.2, 7.5, 9]);
  assert.equal(popGate([{ t: 3.3, share: 0.6 }], 12, beats).pass, true);
});

test("the stressed word's own swell is meant; anything larger, or at another moment, is told", () => {
  // Three moments of a bold square video with a block behind the word (run 56).
  const beats = [{ start: 0 }, { start: 2.3, stress: { w: "slices.", at: 4.07, end: 4.29 } }, { start: 8.8, stress: { w: "whole.", at: 10.03, end: 10.39 } }];
  assert.equal(popGate([{ t: 4.1, frames: 3, share: 0.006 }, { t: 10.23, frames: 2, share: 0.005 }], 28, beats).pass, true);
  assert.deepEqual(popGate([{ t: 4.1, frames: 1, share: 0.05 }], 28, beats).at, [4.1]);
  assert.deepEqual(popGate([{ t: 4.6, frames: 2, share: 0.006 }], 28, beats).at, [4.6]);
});
