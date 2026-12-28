import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { barsOf, beatsArgs, countCuts, cutTo, measureBeats, nearestCuts, onBeatGate, readBeats, snapCuts } from "../src/music-beats.js";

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

const RUN = { mode: "metric", from: 1, to: 4, hold: 5 };
const list = (secs) => secs.reduce((out, seconds) => [...out, { start: out.reduce((n, b) => n + b.seconds, 0), seconds }], []);

test("countCuts: a silent run lasts whole counts, never more than the one before, and the beat after it holds", () => {
  const music = readBeats(RECORDED, 40);
  const planned = list([2, 3.5, 3, 2.5, 2.5, 4, 3]);
  const out = countCuts(planned, music, RUN);
  const counts = out.slice(1, 5).map((b) => b.counts);
  assert.ok(counts.every((n, i) => i === 0 || n <= counts[i - 1]), String(counts));
  assert.ok(counts.at(-1) < counts[0]);
  for (const b of out.slice(1, 6)) assert.ok(music.beats.includes(b.start) && b.onBeat, `${b.start} is on a beat`);
  assert.ok(out[5].seconds > out[4].seconds * 1.3);
  out.slice(1).forEach((b, i) => assert.ok(Math.abs(b.start - out[i].start - out[i].seconds) < 0.002, "no gap and no overlap"));
  const total = (l) => l.at(-1).start + l.at(-1).seconds;
  assert.ok(Math.abs(total(out) - total(planned)) < 1, "the video keeps its length");
  out.forEach((b, i) => assert.ok(b.seconds >= planned[i].seconds * 0.84, "no line loses its reading time"));
});

test("countCuts: the hold lands on a downbeat when the first item has a count to give or take", () => {
  const music = readBeats(RECORDED, 40);
  for (const secs of [[2.5, 3.5, 3, 2.5, 2.5, 4, 3], [3, 3.5, 3, 2.5, 2, 4, 3]]) {
    const out = countCuts(list(secs), music, RUN);
    assert.ok(music.downbeats.includes(out[5].start), String(out[5].start));
  }
});

test("countCuts: without a run, a steady track or enough of it, cuts snap as before", () => {
  const music = readBeats(RECORDED, 40);
  const planned = list([2, 3.5, 3, 2.5, 2.5, 4, 3]);
  assert.deepEqual(countCuts(planned, music, null), nearestCuts(planned, music));
  assert.deepEqual(countCuts(planned, music, { from: 1, to: 4, hold: 9 }), nearestCuts(planned, music));
  assert.deepEqual(countCuts(planned, readBeats(RECORDED, 9), RUN), nearestCuts(planned, readBeats(RECORDED, 9)), "the music ends inside the run");
  assert.deepEqual(countCuts(list([2, 3, 3, 3, 3, 4, 3]), music, RUN), nearestCuts(list([2, 3, 3, 3, 3, 4, 3]), music), "nothing tightens");
  assert.equal(countCuts(planned, null, RUN), planned);
});

test("onBeatGate: names cuts whose picture changes before the beat they were moved to", () => {
  const beats = [{ start: 0, seconds: 2 }, { start: 2, seconds: 2, onBeat: true }, { start: 4, seconds: 2, onBeat: true }, { start: 6, seconds: 2, onBeat: true, transition: "whip" }];
  const track = (early) => Array.from({ length: 240 }, (_, f) => ({ t: f / 30, dif: 0.4 + ([2, 4].some((c) => Math.abs(f / 30 - (c - early)) < 0.08) ? 6 : 0) }));
  assert.equal(onBeatGate(beats, track(0)).pass, true);
  const late = onBeatGate(beats, track(0.46));
  assert.equal(late.pass, false);
  assert.equal(late.soft, true);
  assert.deepEqual(late.at, [2, 4]);
  assert.equal(onBeatGate(beats.map(({ onBeat, ...b }) => b), track(0)), null);
  assert.equal(onBeatGate(beats, []), null);
});

test("nearestCuts: with nothing said every cut lands on a beat, and the video keeps its length", () => {
  const music = readBeats(RECORDED, 40);
  const planned = list([2, 3, 3, 3, 3, 3]);
  const out = nearestCuts(planned, music);
  assert.ok(out.slice(1).every((b) => b.onBeat && music.beats.includes(b.start)), JSON.stringify(out));
  out.forEach((b, i) => assert.ok(Math.abs(b.start - planned[i].start) <= 0.3));
  out.slice(1).forEach((b, i) => assert.ok(Math.abs(b.start - out[i].start - out[i].seconds) < 0.002));
  assert.equal(out.at(-1).seconds, 3);
  assert.ok(snapCuts(planned, music).filter((b) => b.onBeat).length < 5, "the old way missed some");
  // Two seconds between beats: a cut far from both stays where it was planned.
  const slow = nearestCuts(list([3, 3]), { beats: [0, 2, 4, 6], downbeats: [] });
  assert.deepEqual([slow[1].start, slow[1].onBeat], [3, undefined]);
  assert.equal(nearestCuts(planned, null), planned);
});
