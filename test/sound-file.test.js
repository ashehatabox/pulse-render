import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { checkSound, leadIn, levels, musicLeadIn, silences, soundGates } from "../src/sound-file.js";

const db = (...parts) => parts.flatMap(([seconds, level]) => Array(Math.round(seconds / 0.05)).fill(level));
const gates = (o) => Object.fromEntries(soundGates({ video: 10, audio: 10, music: true, ...o }).map((g) => [g.id, g]));

test("levels and silences read samples", () => {
  const x = new Float32Array(16000);
  for (let i = 0; i < 8000; i++) x[i] = Math.sin(i / 3) * 0.5;
  const l = levels(x);
  assert.equal(l.length, 40);
  assert.ok(Math.abs(l[5] + 9) < 0.5);
  assert.deepEqual(silences(l), [{ start: 1, end: 2 }]);
});

test("a track nobody can hear fails; a whole one passes", () => {
  const silent = gates({ db: db([10, -90]) });
  assert.equal(silent.sound.pass, false);
  assert.ok(!silent.sound.soft);
  assert.equal(silent["sound-whole"], undefined);
  const good = gates({ db: db([0.1, -80], [9.5, -20], [0.4, -75]) });
  assert.ok(good.sound.pass && good["sound-whole"].pass && good["sound-whole"].soft);
});

test("sound that stops early, runs over or drops out is named with its second", () => {
  assert.match(gates({ db: db([8, -20]), audio: 8 })["sound-whole"].note, /stops 2s before/);
  assert.match(gates({ db: db([11, -20]), audio: 11 })["sound-whole"].note, /1s past/);
  const hole = gates({ db: db([4, -20], [2, -90], [4, -20]) })["sound-whole"];
  assert.deepEqual([hole.pass, hole.at], [false, [4]]);
  // A track that ran out: the last seconds are silent.
  assert.deepEqual(gates({ db: db([6, -20], [4, -90]) })["sound-whole"].at, [6]);
});

test("planned quiet stays: no music, the hush before a key line, the way out", () => {
  assert.ok(gates({ db: db([4, -20], [2, -90], [4, -20]), music: false })["sound-whole"].pass);
  assert.ok(gates({ db: db([4, -20], [1.4, -90], [4.6, -20]), hush: { start: 4.2, end: 5 } })["sound-whole"].pass);
  assert.ok(gates({ db: db([8.2, -20], [1.8, -90]) })["sound-whole"].pass);
});

test("a voice that goes silent inside its words is named, guessed words are not trusted", () => {
  const words = [{ w: "forty", start: 4.1, end: 4.6 }];
  const o = { db: db([4, -20], [0.7, -90], [5.3, -20]), music: false };
  assert.deepEqual(gates({ ...o, words })["sound-whole"].at, [4]);
  assert.ok(gates({ ...o, words: [{ ...words[0], guess: true }] })["sound-whole"].pass);
});

test("a music track that opens on silence starts where it is first heard", () => {
  // "Happy Home": 1.7 s of nothing, then the tune.
  assert.equal(leadIn(db([1.7, -100], [20, -18])), 1.65);
  // Straight in, or a soft start that can be heard.
  assert.equal(leadIn(db([0.2, -70], [20, -18])), 0);
  assert.equal(leadIn(db([2, -42], [20, -18])), 0);
  // So long that the quiet is meant, and a file with nothing in it.
  assert.equal(leadIn(db([6, -90], [20, -18])), 0);
  assert.equal(leadIn(db([5, -100])), 0);
});

test("reads a real file", { skip: process.env.RUN_E2E !== "1" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "sound-file-"));
  const make = (name, audio) => {
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=red:s=64x64:d=4:r=10", "-f", "lavfi", "-i", audio, "-c:a", "aac", join(dir, name)]);
    return join(dir, name);
  };
  const pass = async (f) => (await checkSound(f, { music: true })).map((g) => g.pass);
  assert.deepEqual(await pass(make("a.mp4", "sine=f=440:d=4")), [true, true]);
  assert.deepEqual(await pass(make("b.mp4", "anullsrc=d=4")), [false]);
  assert.deepEqual(await pass(make("c.mp4", "sine=f=440:d=2")), [true, false]);
  assert.equal(await checkSound(join(dir, "none.mp4")), null);
  const late = join(dir, "late.wav");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=440:d=6", "-af", "adelay=1500", late]);
  assert.ok(Math.abs((await musicLeadIn(late)) - 1.45) < 0.06);
  assert.equal(await musicLeadIn(join(dir, "none.mp3")), 0);
});
