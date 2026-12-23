import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { judge, strobes } from "../src/gates.js";
import { colourStats, flashes, loudJumps, paletteChanges, parseCuts, pictureChanges, parseMomentary, profile, quietShare, stimulation, toLab } from "../src/stimulation.js";
import { probe } from "../src/render.js";

const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} isn't within ${d} of ${b}`);

test("toLab: known colours", () => {
  toLab(255, 255, 255).forEach((v, i) => near(v, [100, 0, 0][i], 0.1));
  toLab(255, 0, 0).forEach((v, i) => near(v, [53.2, 80.1, 67.2][i], 0.3));
});

test("flashes: a jump in lightness inside a shot counts, one on a cut doesn't", () => {
  const light = [40, 40, 40, 75, 75, 40, 40];
  assert.deepEqual(flashes(light, []), [0.2, 0.33]);
  assert.deepEqual(flashes(light, [0.2]), [0.33]);
  assert.deepEqual(flashes([40, 55, 70, 85], []), []); // a ramp isn't a flash
});

test("colourStats and paletteChanges: seconds of new colours are counted", () => {
  const second = (r, g, b) => Array.from({ length: 15 * 4 }, () => [r, g, b]).flat();
  const raw = Uint8Array.from([...second(200, 40, 40), ...second(200, 40, 40), ...second(40, 40, 200)]);
  const c = colourStats(raw, 12);
  assert.equal(c.light.length, 45);
  assert.equal(c.seconds.length, 3);
  assert.equal(paletteChanges(c.seconds), 1);
});

test("loudJumps: at most one a second, only on the way up", () => {
  const track = [-20, -20, -10, -10, -20, -10, -20, -20, -20, -20, -20, -20, -20, -9].map((m, i) => ({ t: i / 10, m }));
  assert.deepEqual(loudJumps(track, -17), [0.2, 1.3]);
});

test("quietShare: half a tone, half silence", () => {
  const pcm = Int16Array.from({ length: 16000 }, (_, i) => (i < 8000 ? 12000 * Math.sin(i / 5) : 0));
  assert.equal(quietShare(pcm, 16000), 0.5);
  assert.equal(quietShare(new Int16Array(1600), 16000), 1);
  assert.equal(quietShare(new Int16Array(0), 16000), null);
});

test("pictureChanges: a beat that dissolves or wipes in counts, a beat on a found cut counts once", () => {
  // The bold sample's five wipes scored no cut at all in ffmpeg's detector.
  assert.deepEqual(pictureChanges([4.05, 9], [{ start: 0 }, { start: 4 }, { start: 12 }]), [4.05, 9, 12]);
  assert.deepEqual(pictureChanges([2]), [2]);
});

test("the ffmpeg lines are read, silence's -inf left out", () => {
  assert.deepEqual(parseCuts("frame:3 pts:3 pts_time:0.1\nlavfi.scd.time=2.0333\nlavfi.scd.time=5"), [2.03, 5]);
  assert.deepEqual(parseMomentary("frame:0 pts:0 pts_time:0.1\nlavfi.r128.M=-inf\nframe:1 pts:1 pts_time:0.2\nlavfi.r128.M=-18.4"), [{ t: 0.2, m: -18.4 }]);
});

test("profile: a video with no sound or no flow says null, not 0", () => {
  const p = profile({ seconds: 30, cuts: [3, 6], colour: { light: [50, 50], sat: [0.2, 0.4], seconds: [] }, flow: null });
  assert.equal(p.cutsPerMinute, 4);
  assert.equal(p.motionShare, null);
  assert.equal(p.loudJumpsPerMinute, null);
  assert.equal(p.quietShare, null);
  near(p.saturation, 0.3, 0.001);
});

const track = (ys, fps = 30) => ys.map((avg, i) => ({ t: Math.round((i / fps) * 100) / 100, min: 16, max: 235, avg, dif: 0 }));

test("strobes: more than three flashes in a second fail, three don't, a slow pulse doesn't", () => {
  const blink = (n) => Array.from({ length: n * 2 }, (_, i) => Array(4).fill(i % 2 ? 60 : 200)).flat();
  assert.equal(strobes(track([...Array(30).fill(60), ...blink(5), ...Array(30).fill(60)])).length, 1);
  assert.deepEqual(strobes(track([...Array(30).fill(60), 200, 200, 60, 60, 200, 200, 60, 60, 200, 200, 60, 60, ...Array(30).fill(60)])), []);
  const slow = Array.from({ length: 8 }, (_, i) => Array(15).fill(i % 2 ? 60 : 200)).flat();
  assert.deepEqual(strobes(track(slow)), []);
  const r = judge({ info: { durationSeconds: 4, width: 9, height: 16 }, frames: [{ t: 0, min: 0, max: 200 }], track: track([...Array(30).fill(60), ...blink(5), ...Array(30).fill(60)]) });
  assert.equal(r.gates.find((g) => g.id === "no-strobe").pass, false);
  assert.equal(r.pass, false);
});

test("judge: a calm video may hold still longer", () => {
  const base = { info: { durationSeconds: 20, width: 9, height: 16 }, frames: [{ t: 0, min: 0, max: 200 }], freezes: [{ start: 4, end: 8, seconds: 4 }], beats: [{ start: 0, seconds: 10 }, { start: 10, seconds: 10 }] };
  const still = (o) => judge({ ...base, ...o }).gates.find((g) => g.id === "no-freeze").pass;
  assert.equal(still({}), false);
  assert.equal(still({ calm: true }), true);
  assert.equal(still({ calm: true, freezes: [{ start: 1, end: 8, seconds: 7 }] }), false);
});

test("stimulation: a built video with known cuts, a flash, movement and quiet", async () => {
  const dir = mkdtempSync(join(tmpdir(), "stim-"));
  try {
    const f = join(dir, "v.mp4");
    // 2 s still grey, 2 s of a sliding test picture, 2 s dark with one white flash at 5 s; a tone for the first 3 s only.
    execFileSync("ffmpeg", ["-v", "error", "-y",
      "-f", "lavfi", "-i", "color=0x707070:s=180x320:r=30:d=2",
      "-f", "lavfi", "-i", "testsrc=s=720x320:r=30:d=2",
      "-f", "lavfi", "-i", "color=0x202020:s=180x320:r=30:d=2",
      "-f", "lavfi", "-i", "sine=f=300:d=3,apad=whole_dur=6",
      "-filter_complex", "[1]crop=180:320:'t*150':0[b];[2]drawbox=c=white:t=fill:enable='between(t,1,1.2)'[c];[0][b][c]concat=n=3:v=1[v]",
      "-map", "[v]", "-map", "3:a", "-t", "6", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", f]);
    const p = await stimulation(f, await probe(f), -20);
    assert.ok(p, "measured");
    assert.equal(p.cutsPerMinute, 20); // two cuts; the flash's two edges aren't cuts
    assert.equal(p.flashesPerMinute, 10);
    near(p.flashAt[0], 5, 0.1);
    near(p.quietShare, 0.5, 0.05);
    if (p.motionShare !== null) near(p.motionShare, 0.33, 0.12);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
