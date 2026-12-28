import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { measureRoom, mixGraph } from "../src/audio.js";
import { DUCK_MORE, extraDuck, MOST_EXTRA, quieter, RATE, roomGate, roomLeft, wordMargins } from "../src/voice-room.js";

const words = (dbs) => dbs.map((db, i) => ({ w: `w${i}`, at: i, db }));

test("a voice clear of its music changes nothing; a covered one takes the music down, up to a limit", () => {
  assert.equal(extraDuck(words([14, 13, 15, 12, 16, 9])), 0);
  assert.equal(extraDuck(words([5, 6, 7, 6, 6, 6])), 6);
  // One weak word among clear ones counts too: it may be the price.
  assert.equal(extraDuck(words([20, 20, 20, 1, 20, 20])), 5);
  assert.equal(extraDuck(words([-20, -20, -20])), MOST_EXTRA);
  assert.equal(extraDuck(words([0, 0])), 0); // too little to judge by
});

test("a big step comes off the whole track, so the music doesn't leap up in the pauses", () => {
  const p = quieter({ duckDb: 9, music: { volume: 0.45 } }, 10);
  assert.equal(p.duckDb, 9 + DUCK_MORE);
  assert.ok(Math.abs(20 * Math.log10(p.music.volume / 0.45) + 6) < 1e-9);
  assert.equal(quieter({ duckDb: 9, music: { volume: 0.45 } }, 3).music.volume, 0.45);
});

test("words are compared where they are said; guessed times and silent stretches aren't", () => {
  const voice = new Float32Array(RATE * 3).fill(0.1, 0, RATE);
  const under = new Float32Array(RATE * 3).fill(0.01);
  const m = wordMargins(voice, under, [{ w: "rye", start: 0.2, end: 0.6 }, { w: "loaf", start: 0.6, end: 0.9, guess: true }, { w: "late", start: 1.5, end: 1.9 }]);
  assert.deepEqual(m, [{ w: "rye", at: 0.2, db: 20 }]);
});

test("the gate names words that matter and leaves the small ones", () => {
  const room = roomLeft([{ w: "the", at: 1, db: 0 }, { w: "Friday.", at: 2.004, db: 1 }, { w: "rye", at: 3, db: 15 }]);
  assert.equal(room.middle, 1);
  assert.deepEqual(roomGate(room), { id: "voice-clear", pass: false, soft: true, note: 'Listen on a phone: the music or an effect covers "Friday".', at: [2] });
  assert.equal(roomGate({ middle: 9, covered: [{ w: "The", at: 1 }, { w: "cut", at: 2 }] }).pass, true);
  assert.equal(roomGate({ middle: 9, covered: [{ w: "$6", at: 1 }, { w: "14", at: 2 }] }).pass, false);
});

test("a real mix: the phone's view of a voice over loud music, before and after", async () => {
  const dir = mkdtempSync(join(tmpdir(), "room-"));
  const [v, m] = [join(dir, "v.wav"), join(dir, "m.wav")];
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=f=1000:d=3", "-af", "volume=0.5", v]);
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=f=1400:d=6", "-af", "volume=2", m]);
  const said = [0, 1, 2, 3].map((i) => ({ w: `w${i}`, start: 1.2 + i * 0.6, end: 1.6 + i * 0.6 }));
  const plan = { voices: [{ file: v, at: 1, seconds: 3 }], music: { file: m, volume: 0.45 }, sfx: [], duration: 6, duckDb: 9 };
  const before = await measureRoom(plan, said, join(dir, "a.wav"));
  assert.equal(before.length, 4);
  const lower = extraDuck(before);
  assert.ok(lower > 0);
  const after = await measureRoom(quieter(plan, lower), said, join(dir, "b.wav"));
  assert.ok(Math.abs(after[1].db - before[1].db - lower) < 0.5, `${before[1].db} → ${after[1].db}, asked for ${lower}`);
  // Nothing under the voice: nothing to compare.
  assert.equal(mixGraph({ ...plan, music: null, stems: true }), null);
});
