import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { LOOP, LOOP_STEPS, loopFilter, loopWindow, makeLoop } from "../src/loop.js";

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
const beats = [{ start: 0, seconds: 2, visual: "photo" }, { start: 2, seconds: 5, visual: "photo" }, { start: 7, seconds: 1.2, visual: "photo" }, { start: 8.2, seconds: 3, visual: "end" }];

test("loopWindow: inside one beat, clear of the cuts, at most 3 s; none for the end card or a very short beat", () => {
  assert.deepEqual(loopWindow(beats, 1), { beat: 1, start: 3.65, seconds: 3 });
  assert.equal(loopWindow(beats, 2), null);
  assert.equal(loopWindow(beats, 3), null);
  assert.equal(loopWindow(beats, null), null);
  assert.equal(loopWindow(undefined, 0), null);
});

test("makeLoop: smaller versions are tried until it fits, and nothing is sent when none does", async () => {
  const seen = [];
  const runImpl = async (_c, args) => seen.push(args[args.indexOf("-filter_complex") + 1]);
  const sizes = [LOOP.maxBytes + 1, LOOP.maxBytes];
  const r = await makeLoop("v.mp4", "l.gif", beats, 1, 11, { runImpl, sizeOf: async () => sizes.shift() });
  assert.equal(r.width, LOOP_STEPS[1][0]);
  assert.equal(seen.length, 2);
  assert.match(seen[0], /scale=480/);
  assert.equal(await makeLoop("v.mp4", "l.gif", beats, 1, 11, { runImpl, sizeOf: async () => LOOP.maxBytes * 2 }), null);
});

test("the loop is a real GIF that ends where it began", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), "loop-"));
  const video = join(dir, "v.mp4");
  // A box crossing the frame: without the dissolve, last and first frame differ a lot.
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x336699:s=540x960:r=30:d=8", "-f", "lavfi", "-i", "color=c=white:s=200x200:r=30:d=8", "-filter_complex", "[0][1]overlay=x=t*60:y=300", "-t", "8", "-pix_fmt", "yuv420p", video]);
  const r = await makeLoop(video, join(dir, "l.gif"), beats, 1, 8);
  assert.ok(r.bytes < LOOP.maxBytes);
  const n = Number(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", r.file]).toString().trim());
  assert.ok(Math.abs(n - (3 - LOOP.fade) * 12) <= 2, `${n} frames`);
  const gray = execFileSync("ffmpeg", ["-v", "error", "-i", r.file, "-vf", "scale=48:86,format=gray", "-f", "rawvideo", "-"]);
  const size = 48 * 86;
  const diff = (a, b) => { let s = 0; for (let i = 0; i < size; i++) s += Math.abs(gray[a * size + i] - gray[b * size + i]); return s / size; };
  // The seam steps no more than about two ordinary frames do; the middle of the loop is far from its start.
  assert.ok(diff(n - 1, 0) < diff(Math.floor(n / 2), 0) / 2, `${diff(n - 1, 0)} vs ${diff(Math.floor(n / 2), 0)}`);
});

test("loopFilter: one palette for the whole loop", () => assert.match(loopFilter(3, LOOP_STEPS[0]), /palettegen=max_colors=128/));
