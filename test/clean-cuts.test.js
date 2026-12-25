import assert from "node:assert/strict";
import { test } from "node:test";

import { CLEAN, blinks, cleanCuts, edgeWindows, readFaces, soundEnds, wavSamples } from "../src/clean-cuts.js";

/** 30 fps of open eyes and a steady picture, with blinks (start, end) and bursts of movement (time). */
function look(from, to, { shut = [], burst = [] } = {}) {
  const frames = [];
  for (let n = Math.round(from * 30); n <= Math.round(to * 30); n++) {
    const t = Number((n / 30).toFixed(3));
    frames.push([t, shut.some(([a, b]) => t >= a && t < b) ? 0.8 : 0.1, 0, burst.some((b) => Math.abs(t - b) < 0.05) ? 0.03 : 0.005]);
  }
  return { fps: 30, frames };
}
const beat = (i, from, seconds, media = "f0") => ({ beat: i, media, from, seconds, at: 0 });
const word = (start, end) => ({ w: "x", start, end });

test("blinks: short runs of shut eyes, not a long look down, and never across two windows", () => {
  const l = look(0, 4, { shut: [[1, 1.2], [2, 3.2]] });
  const b = blinks(l.frames, 30);
  assert.equal(b.length, 1);
  assert.ok(Math.abs(b[0].start - 1) < 0.01 && Math.abs(b[0].end - 1.2) < 0.04);
  const two = [...look(0, 1, { shut: [[0.9, 2]] }).frames, ...look(5, 6, { shut: [[4, 5.1]] }).frames];
  assert.equal(blinks(two, 30).length, 2);
  assert.deepEqual(blinks([[0, null, null, null]], 30), []);
});

test("a clean cut stays exactly where the plan put it", () => {
  const f = [beat(0, 1, 3), beat(1, 6, 3)];
  const heard = { 0: [word(1.2, 1.6), word(3, 3.7)], 1: [word(6.2, 6.5), word(8, 8.6)] };
  const r = cleanCuts(f, { heard, looks: { f0: look(0, 10) }, lengths: { f0: 10 } });
  assert.deepEqual(r, { footage: f, moved: [] });
});

test("the last word is heard to its end, and the next word doesn't leak in", () => {
  const f = [beat(0, 1, 3), beat(1, 6, 3)];
  // The planned end (4.0) is inside a word that is mostly this beat's; the next word starts at 4.5.
  const cut = cleanCuts(f, { heard: { 0: [word(1.2, 1.6), word(3.7, 4.2), word(4.5, 4.9)] }, lengths: { f0: 10 } });
  assert.equal(cut.moved[0].beat, 0);
  const end = cut.footage[0].from + cut.footage[0].seconds;
  assert.ok(end >= 4.2 + CLEAN.after - 0.001 && end <= 4.5 - CLEAN.before + 0.001, String(end));
  // A word that is mostly the next moment's is left out: the end comes back before it.
  const early = cleanCuts(f, { heard: { 0: [word(1.2, 1.6), word(3.2, 3.6), word(3.9, 4.6)] }, lengths: { f0: 10 } });
  const e2 = early.footage[0].from + early.footage[0].seconds;
  assert.ok(e2 >= 3.66 - 0.001 && e2 <= 3.86 + 0.001, String(e2));
  // Words run together with no gap: no clean place, so nothing moves.
  assert.deepEqual(cleanCuts(f, { heard: { 0: [word(1.2, 1.6), word(3.7, 4.2), word(4.2, 4.9)] }, lengths: { f0: 10 } }).moved, []);
});

/** A voice (a loud tone) between the given times, over a quiet room. */
function voice(seconds, spans, room = 0.002) {
  const rate = 8000;
  const samples = Float32Array.from({ length: seconds * rate }, (_, i) => Math.sin(i * 0.7) * (spans.some(([a, b]) => i / rate >= a && i / rate < b) ? 0.3 : room));
  return { samples, rate };
}

test("a word whisper starts in the silence before it begins with the voice", () => {
  const sound = voice(6, [[0.6, 0.74], [0.74, 1.2], [3.3, 3.9]]);
  // "This is", then a word that already starts with its sound.
  const [a, b, c] = soundEnds([word(0, 0.74), word(0.74, 1.2), word(3.3, 3.9)], sound, 0);
  assert.ok(Math.abs(a.start - 0.6) <= 0.021, String(a.start));
  assert.equal(b.start, 0.74);
  assert.equal(c.start, 3.3);
  // With music under it nothing is quiet, and a word nobody can hear stays where it was.
  assert.equal(soundEnds([word(0, 0.74)], voice(6, [[0, 6]]), 0)[0].start, 0);
  assert.equal(soundEnds([word(2, 2.7)], sound, 0)[0].start, 2);
});

test("a line's last word is heard until the voice stops, not until whisper says so", () => {
  const words = [word(1.2, 1.6), word(3.3, 3.7), word(4.6, 5)];
  // The voice goes on to 4.05; a short dip inside the word isn't its end.
  const ends = soundEnds(words, voice(6, [[1.2, 1.6], [3.3, 3.76], [3.8, 4.05], [4.6, 5]]), 0);
  assert.deepEqual(ends.map((w) => w.sound ?? null), [null, 4.06, null]);
  const r = cleanCuts([beat(0, 1, 2.85)], { heard: { 0: ends }, lengths: { f0: 10 } });
  const end = r.footage[0].from + r.footage[0].seconds;
  assert.ok(end >= 4.06 + CLEAN.after - 0.001 && end <= 4.6 - CLEAN.before + 0.001, String(end));
  // The same words from a listen window that starts later in the clip.
  assert.equal(soundEnds([word(13.3, 13.7)], voice(6, [[3.3, 4.05]]), 10)[0].sound, 14.06);
  // Music under the words: the level never falls, so whisper's end stays.
  assert.equal(soundEnds(words, voice(6, [[0, 6]]))[1].sound, undefined);
  // The clip stops mid-word.
  assert.equal(soundEnds([word(3.3, 3.7)], voice(4, [[3.3, 4]]))[0].sound, 4);
});

test("a WAV is read by its chunks; anything else is left alone", () => {
  const data = Buffer.alloc(8);
  [16384, 0, -16384, 0].forEach((v, i) => data.writeInt16LE(v, i * 2));
  const head = Buffer.alloc(24);
  head.write("fmt ", 0, "latin1");
  head.writeUInt32LE(16, 4);
  head.writeUInt16LE(1, 8);
  head.writeUInt16LE(2, 10);
  head.writeUInt32LE(48000, 12);
  head.writeUInt16LE(16, 22);
  const size = (id, n) => { const b = Buffer.alloc(8); b.write(id, 0, "latin1"); b.writeUInt32LE(n, 4); return b; };
  const wav = Buffer.concat([size("RIFF", 0), Buffer.from("WAVE"), head, size("LIST", 2), Buffer.from("ab"), size("data", 8), data]);
  const r = wavSamples(wav);
  assert.equal(r.rate, 48000);
  assert.deepEqual([...r.samples], [0.5, -0.5]);
  assert.equal(wavSamples(Buffer.from("not a wav")), null);
});

test("neither side of a cut lands in a blink", () => {
  const f = [beat(0, 1, 3), beat(1, 6, 3)];
  const heard = { 0: [word(1.2, 1.6), word(3, 3.5)], 1: [word(6.4, 6.9)] };
  const r = cleanCuts(f, { heard, looks: { f0: look(0, 10, { shut: [[3.9, 4.15], [5.9, 6.1]] }) }, lengths: { f0: 10 } });
  const end = r.footage[0].from + r.footage[0].seconds;
  // The last frame shown (one before the end) is before the blink, the nearer side of it.
  assert.ok(end - 1 / 30 < 3.9 && end > 3.75, String(end));
  assert.ok(r.footage[1].from >= 6.1 + CLEAN.lid - 0.001 && r.footage[1].from <= 6.36 + 0.001, String(r.footage[1].from));
  // The end of the second beat didn't move with its start.
  assert.ok(Math.abs(r.footage[1].from + r.footage[1].seconds - 9) < 0.002);
});

test("a picture never opens right before a blink, and a barely moving clip has no gestures", () => {
  const r = cleanCuts([beat(0, 1, 3)], { looks: { f0: look(0, 10, { shut: [[1.08, 1.25]] }) }, lengths: { f0: 10 } });
  const from = r.footage[0].from;
  assert.ok(from <= 1.08 - CLEAN.settle + 0.02 || from >= 1.25 + CLEAN.lid - 0.001, String(from));
  // Compression noise and frames repeated to reach 30 fps.
  const noise = { fps: 30, frames: look(0, 10).frames.map(([t, e, y], n) => [t, e, y, n % 6 === 3 ? 0.0006 : 0.004 + (n % 5) * 0.0009]) };
  assert.deepEqual(cleanCuts([beat(0, 1, 3), beat(1, 6, 2)], { looks: { f0: noise }, lengths: { f0: 10 } }).moved, []);
});

test("a gesture close to the planned cut wins; a far one doesn't", () => {
  const f = [beat(0, 1, 3)];
  const at = (t) => { const r = cleanCuts(f, { looks: { f0: look(0, 10, { burst: [t] }) }, lengths: { f0: 10 } }); return r.footage[0].from + r.footage[0].seconds; };
  assert.ok(at(4.2) > 4.05 && at(4.2) <= 4.27, String(at(4.2)));
  assert.equal(at(4.4), 4);
});

test("one take that runs on keeps its join, a clip's moments never play twice, and beats stay long enough", () => {
  const blinky = look(0, 12, { shut: [[3.9, 4.1], [4.9, 5.1]] });
  const f = [beat(0, 1, 3), beat(1, 4, 1.25)];
  const r = cleanCuts(f, { looks: { f0: blinky }, lengths: { f0: 12 } });
  assert.equal(r.footage[0].from + r.footage[0].seconds, 4);
  assert.equal(r.footage[1].from, 4);
  assert.ok(r.footage[1].seconds >= CLEAN.keep);
  const near = [beat(0, 1, 3), beat(1, 4.2, 3)];
  const n = cleanCuts(near, { looks: { f0: look(0, 12, { shut: [[3.7, 4.3]] }) }, lengths: { f0: 12 } });
  assert.ok(n.footage[0].from + n.footage[0].seconds <= n.footage[1].from + 0.001);
  assert.deepEqual(Object.keys(edgeWindows(f)), ["f0"]);
  assert.equal(edgeWindows(f).f0.length, 2);
});

test("a clip that ends or that nobody is in: the cut stays inside it, and follows the words alone", () => {
  const r = cleanCuts([beat(0, 1, 3)], { heard: { 0: [word(3.6, 4.05)] }, lengths: { f0: 4.05 } });
  assert.ok(r.footage[0].from + r.footage[0].seconds <= 4.05);
  const nobody = { fps: 30, frames: look(0, 10).frames.map(([t]) => [t, null, null, null]) };
  assert.deepEqual(cleanCuts([beat(0, 1, 3)], { looks: { f0: nobody }, lengths: { f0: 10 } }).moved, []);
});

test("a clip that can't be read is skipped, the others are kept", async () => {
  const run = async (_py, args) => {
    if (args[1] === "bad.mp4") throw new Error("no");
    return `noise\n${JSON.stringify({ fps: 25, frames: [[0, 0.1, 0, null]] })}\n`;
  };
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir = await mkdtemp(`${tmpdir()}/faces-`);
  const fetchImpl = async () => new Response(new Uint8Array([1]));
  const r = await readFaces({ f0: [[0, 1]], f1: [[0, 1]] }, { f0: "ok.mp4", f1: "bad.mp4" }, dir, { fetchImpl, runImpl: run });
  assert.deepEqual(Object.keys(r), ["f0"]);
  assert.equal(r.f0.fps, 25);
  await assert.rejects(readFaces({ f0: [[0, 1]] }, { f0: "x" }, `${dir}/none`, { fetchImpl: async () => new Response("", { status: 404 }), runImpl: run }), /404/);
});
