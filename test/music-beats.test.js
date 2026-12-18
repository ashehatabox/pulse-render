import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { barsOf, beatsArgs, cutTo, measureBeats, readBeats, snapCuts } from "../src/music-beats.js";

// `hyperframes audio --only beats,downbeats,bpm,sections,envelope --quality fast --json`
// on Mixkit track 839 (upbeat), recorded 2026-12-17 and cut to its first 20 s.
const RECORDED = JSON.parse(readFileSync(new URL("./fixtures/music-beats-839.json", import.meta.url), "utf8"));

test("beatsArgs: signal-only measuring, never the uploading 'best' quality", () => {
  const a = beatsArgs("m.mp3");
  assert.equal(a[a.indexOf("--quality") + 1], "fast");
  assert.ok(!a.includes("best"));
  assert.match(a[a.indexOf("--only") + 1], /beats,downbeats,bpm,sections,envelope/);
});

test("readBeats: bpm, beats, downbeats, sections and bars in video seconds, cut to the length", () => {
  const m = readBeats(RECORDED, 10);
  assert.equal(m.bpm, 124);
  assert.ok(m.beats.length >= 19 && m.beats.every((t) => t < 10));
  assert.deepEqual(m.downbeats, [1.225, 3.165, 5.095, 7.035, 8.975]);
  assert.deepEqual(m.sections, [{ start: 0, end: 8.005, label: "A" }, { start: 8.005, end: 10, label: "B" }]);
  assert.equal(m.bars.length, 5);
  assert.equal(m.bars.at(-1).end, 10);
  for (const b of m.bars) assert.ok(b.energy > 0 && b.energy <= 1);
  assert.equal(Math.max(...m.bars.map((b) => b.energy)), 1, "energy is scaled to the loudest bar");
});

test("readBeats: a track with no steady beat gives null (nothing snaps or pulses)", () => {
  const calm = { items: [{ beats: { times: [] }, bpm: { value: null }, downbeats: { times: [] }, sections: { spans: [{ start: 0, end: 15, label: "A" }] } }] };
  assert.equal(readBeats(calm, 20), null);
  assert.equal(readBeats({}, 20), null);
});

test("barsOf: dB envelope averaged as amplitude; no envelope gives energy null", () => {
  const env = { startsAt: 0, hopMs: 500, scale: "db", values: [-40, -40, -6, -6, -20, -20] };
  const bars = barsOf([0, 1, 2], env, 3);
  assert.deepEqual(bars.map((b) => b.energy), [0.02, 1, 0.2]);
  assert.deepEqual(barsOf([0, 2], null, 3), [{ start: 0, end: 2, energy: null }, { start: 2, end: 3, energy: null }]);
});

test("snapCuts: a cut moves later onto a near downbeat or beat, never earlier, and later beats follow", () => {
  const music = readBeats(RECORDED, 20);
  const scene = [{ start: 0, seconds: 2.1 }, { start: 2.1, seconds: 3 }, { start: 5.1, seconds: 3 }];
  const out = snapCuts(scene, music);
  assert.deepEqual(out.map((b) => [b.start, b.seconds]), [[0, 2.195], [2.195, 3], [5.195, 3]]);
  assert.equal(out[1].onBeat, true);
  assert.equal(out[2].onBeat, undefined, "5.195 has no beat within 0.3 s after it, and cuts never move earlier");
  assert.ok(out.every((b, i) => b.seconds >= scene[i].seconds), "no beat gets shorter, so every spoken line keeps its room");
  assert.deepEqual(snapCuts(scene, null), scene);
});

test("cutTo: a measurement cut to the final video length", () => {
  const m = cutTo(readBeats(RECORDED, Infinity), 4);
  assert.deepEqual(m.downbeats, [1.225, 3.165]);
  assert.equal(m.bars.at(-1).end, 4);
  assert.equal(cutTo(null, 4), null);
});

test("measureBeats: a tool failure is a warning and null, never a failed render", async () => {
  const r = await measureBeats("x.mp3", 10, async () => {
    throw new Error("npx not found");
  });
  assert.equal(r, null);
  const ok = await measureBeats("x.mp3", 10, async () => "npm notice\n" + JSON.stringify(RECORDED));
  assert.equal(ok.bpm, 124);
});
