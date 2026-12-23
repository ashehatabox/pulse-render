import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { findFlashes, flashTimes } from "../src/flashes.js";
import { judge } from "../src/gates.js";
import { run } from "../src/render.js";

const W = 24;
const H = 42;
const FPS = 30;
/** A clip of `seconds` painted by paint(x, y, f) → [r, g, b]. */
const clip = (seconds, paint) => {
  const raw = Buffer.alloc(seconds * FPS * W * H * 3);
  let i = 0;
  for (let f = 0; f < seconds * FPS; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const v of paint(x, y, f)) raw[i++] = v;
  return raw;
};
const on = (f, hz) => Math.floor((f / FPS) * hz * 2) % 2 === 0;
const grey = (v) => [v, v, v];
const times = (paint, seconds = 2) => flashTimes(clip(seconds, paint), W * H, FPS);

test("a third of the picture flashing five times a second is found, though the frame's average hardly moves", () => {
  // The rest answers in the opposite direction, so the average stays put.
  const t = times((_x, y, f) => (y < H / 3 ? grey(on(f, 5) ? 200 : 40) : grey(90)));
  assert.equal(t.light.length > 0, true);
  assert.equal(t.light[0] < 0.5, true);
  assert.deepEqual(t.red, []);
});

test("three flashes a second, a small spot, and a bright-on-brighter shimmer pass", () => {
  assert.deepEqual(times((_x, _y, f) => grey(on(f, 3) ? 200 : 40)).light, []);
  assert.deepEqual(times((x, y, f) => (x < 8 && y < 14 ? grey(on(f, 6) ? 255 : 0) : grey(90))).light, []);
  assert.deepEqual(times((_x, _y, f) => grey(on(f, 6) ? 255 : 238)).light, []);
});

test("quick cuts between photos and a fast pan over stripes are not flashes", () => {
  // A new picture every 0.2 s: some cells go up while as many go down.
  const cut = (x, y, f) => grey((((x * 7 + y * 13 + Math.floor(f / 6) * 31) % 17) * 15) | 0);
  assert.deepEqual(times(cut).light, []);
  assert.deepEqual(times((x, _y, f) => grey(Math.floor((x + f) / 4) % 2 ? 220 : 30)).light, []);
});

test("a red panel that flashes is found even when it is too dark to count as light", () => {
  const t = times((_x, y, f) => (y < H / 2 ? (on(f, 5) ? [140, 0, 0] : [0, 0, 0]) : grey(60)));
  assert.equal(t.red.length > 0, true);
  assert.deepEqual(t.light, []);
  // A brick red (not saturated) isn't one.
  assert.deepEqual(times((_x, y, f) => (y < H / 2 ? (on(f, 5) ? [140, 90, 80] : [110, 85, 78]) : grey(60))).red, []);
});

test("the gate names what flashes and when", () => {
  const info = { width: 1080, height: 1920, durationSeconds: 4, hasAudio: true };
  const track = Array.from({ length: 120 }, (_, i) => ({ t: i / 30, min: 10, max: 220, avg: 100, dif: 0 }));
  const gate = (flash) => judge({ info, frames: [{ t: 0, min: 10, max: 220 }], track, flash }).gates.find((g) => g.id === "no-strobe");
  assert.equal(gate(null).pass, true);
  assert.equal(gate({ light: [], red: [] }).pass, true);
  assert.match(gate({ light: [1.2], red: [] }).note, /^Part of the picture flashes more than three times in a second at 1\.2s/);
  const red = gate({ light: [1.2], red: [0.8] });
  assert.match(red.note, /^A strong red flashes/);
  assert.deepEqual(red.at, [0.8]);
});

test("reads a real file", async () => {
  const dir = await mkdtemp(join(tmpdir(), "flash-test-"));
  try {
    const file = join(dir, "a.mp4");
    await run("ffmpeg", ["-hide_banner", "-y", "-f", "lavfi", "-i", "color=c=0x404040:s=270x480:r=30:d=2", "-vf", "drawbox=x=0:y=0:w=270:h=200:color=white:t=fill:enable='lt(mod(t,0.2),0.1)'", "-pix_fmt", "yuv420p", file], { quiet: true });
    const found = await findFlashes(file, { width: 270, height: 480 });
    assert.equal(found.light.length > 0, true);
    assert.equal(await findFlashes(join(dir, "none.mp4"), { width: 270, height: 480 }), null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
