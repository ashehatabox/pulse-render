// Plan 6.8: the track's own lift lands on the video's peak (src/music-lift.js, src/music-measure.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { MUSIC, hushExpression, mixGraph, pickTrack, seedOf } from "../src/audio.js";
import { breath, hushUntil, levelGain, peakCut, startFor, stepExpression } from "../src/music-lift.js";
import { liftsOf } from "../src/music-measure.js";

const beats = [
  { start: 0, seconds: 3, energy: { intent: "declare", level: 72 } },
  { start: 3, seconds: 4, energy: { intent: "list", level: 50 } },
  { start: 7, seconds: 4, energy: { intent: "turn", level: 86 } },
  { start: 11, seconds: 4, energy: { intent: "payoff", level: 90, peak: true } },
  { start: 15, seconds: 3, energy: { intent: "cta", level: 35 } },
];
/** ffmpeg's max/min on a time, close enough to run the expressions here. */
const gain = (expression, t) => new Function("t", "min", "max", `return ${expression}`)(t, Math.min, Math.max);

test("the peak's cut is where the music opens; without an energy plan, or too early or too late, nowhere", () => {
  assert.deepEqual(peakCut(beats, 18), { at: 11, back: false });
  assert.deepEqual(peakCut(beats.map((b) => ({ ...b, energy: { ...b.energy, peak: undefined } })), 18), { at: 11, back: false });
  assert.equal(peakCut(beats.map(({ energy, ...b }) => b), 18), null);
  assert.equal(peakCut(beats, 12), null);
  assert.equal(peakCut([beats[0], { ...beats[3], start: 3 }], 18), null);
});

test("music that left for the key line comes back on the next cut, unless that is too long a wait", () => {
  assert.deepEqual(peakCut(beats, 18, [7, 10.6]), { at: 11, back: true });
  assert.deepEqual(peakCut(beats, 18, [7, 8.5]), { at: 11, back: false });
  const { span, up } = hushUntil([7, 10.4], 11);
  const e = hushExpression(span, up);
  assert.equal(gain(e, 5), 1);
  assert.equal(gain(e, 8), 0);
  assert.ok(gain(e, 10.8) < 0.01, "still quiet just before the cut");
  assert.ok(gain(e, 11) > 0.99, "whole on the cut");
});

test("a track starts where its lift lands on the peak, inside the part worth playing", () => {
  const track = { from: 2, until: 100, lifts: [90, 40] };
  assert.equal(startFor(track, 11, 18), 79);
  assert.equal(startFor(track, 11, 30), 29, "too near its ending: the next lift");
  assert.equal(startFor(track, 39, 50), null);
  assert.equal(startFor({ from: 0, until: 90, lifts: [] }, 11, 18), null);
});

test("a track with no lift opens by one step on the cut", () => {
  const e = stepExpression(11);
  assert.ok(Math.abs(20 * Math.log10(gain(e, 5)) + 3) < 0.05);
  assert.equal(gain(e, 11.01), 1);
  assert.match(mixGraph({ music: { volume: 0.45, step: 11 }, duration: 18 }), /0\.708\+0\.292\*max/);
  assert.doesNotMatch(mixGraph({ music: { volume: 0.45 }, duration: 18 }), /0\.708/);
});

test("every track is measured; one mastered far under the rest is brought up", () => {
  for (const t of Object.values(MUSIC.moods).flat()) {
    assert.ok(t.level < 0 && t.from >= 0 && t.until - t.from >= 60 && t.until <= t.seconds + 1, t.title);
    for (const l of t.lifts) assert.ok(l > t.from && l < t.until, `${t.title} ${l}`);
  }
  const by = Object.fromEntries(Object.values(MUSIC.moods).flat().map((t) => [t.title, levelGain(t)]));
  assert.equal(by["Relax Beat"], 17.5);
  assert.equal(Object.values(by).filter(Boolean).length, 1);
});

test("a video's own number picks its track: the same for every version, the next for the next video", () => {
  assert.equal(pickTrack("warm", "render-1", 6).id, pickTrack("warm", "render-2", 6).id);
  assert.equal(new Set([6, 7, 8, 9].map((n) => pickTrack("warm", "r", n).id)).size, 4);
  // Pulse works out the number of an older render with the same hash.
  for (const id of ["a", "render-1", "5bec79b3-5ebf-4a8e-8082-87055f9ee1c9"]) assert.equal(pickTrack("warm", id).id, pickTrack("warm", "", seedOf(id)).id);
});

test("measuring a track: the lift, the soft intro and the ending", () => {
  const at = (s, db) => Array.from({ length: s * 20 }, () => db);
  const m = liftsOf([...at(10, -40), ...at(30, -18), ...at(50, -11), ...at(10, -45)]);
  assert.deepEqual([m.level, m.from, m.until], [-11, 10, 90]);
  assert.deepEqual(m.lifts, [{ t: 40, rise: 7 }]);
  assert.deepEqual(liftsOf(at(60, -12)).lifts, []);
});

test("the line on that cut waits for the music, as far as its beat has room", () => {
  const beat = { start: 11, seconds: 4 };
  assert.equal(breath(beat, { at: 11.15, seconds: 2 }), 0.45);
  assert.equal(breath(beat, { at: 11.15, seconds: 3.3 }), 0.3);
  assert.equal(breath(beat, { at: 11.15, seconds: 3.6 }), 0);
});
