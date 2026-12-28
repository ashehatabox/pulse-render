import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { mixGraph, prepareAudio } from "../src/audio.js";
import { clipGains, clipLevels, planJoins, readWav, roomTone, spreadTone, toneGaps } from "../src/join-sound.js";

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
const beat = (n, media, from, seconds) => ({ beat: n, media, from, seconds });
const RATE = 8000;
/** `parts` = [seconds, level]: a tone at each level, or seeded noise for a negative one. */
const wav = (...parts) => {
  const out = [];
  let s = 7;
  for (const [seconds, level] of parts)
    for (let i = 0; i < seconds * RATE; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      out.push(level < 0 ? level * (s / 2147483648 - 1) : level * Math.sin((i / RATE) * 2 * Math.PI * 200));
    }
  return { samples: Float32Array.from(out), rate: RATE };
};
const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

test("joins: one take runs on with a plain crossfade, a real cut gets an equal-power one, an open edge keeps its short fade", () => {
  const m = planJoins([beat(0, "f0", 0, 3), beat(1, "f0", 3, 2), beat(2, "f1", 5, 2), beat(4, "f0", 9, 1)], { f0: 10, f1: 7 });
  assert.deepEqual(m.get(0), { lead: 0, tail: 0.02, in: [0.04, "tri"], out: [0.04, "tri"] });
  assert.deepEqual(m.get(1), { lead: 0.02, tail: 0.02, in: [0.04, "tri"], out: [0.04, "qsin"] });
  // The clip ends with the beat, and a card follows: nothing more to hear.
  assert.deepEqual(m.get(2), { lead: 0.02, tail: 0, in: [0.04, "qsin"], out: [0.08, "tri"] });
  assert.deepEqual(m.get(4), { lead: 0, tail: 0, in: [0.04, "tri"], out: [0.08, "tri"] });
  // Two different clips, the first one with nothing left after its cut.
  assert.deepEqual(planJoins([beat(0, "f1", 5, 2), beat(1, "f0", 0, 2)], { f0: 10, f1: 7 }).get(0).out, [0.02, "qsin"]);
});

test("levels: the far phone comes up to the near one, a clip where nobody speaks only comes down, one clip is left alone", () => {
  const words = [0, 1, 2].map((i) => ({ w: "word", start: i * 0.5, end: i * 0.5 + 0.4 }));
  const part = (media, level, w = words) => ({ media, wav: wav([2, level]), offset: 0, from: 0, seconds: 2, words: w });
  const near = [part("f0", 0.4), part("f0", 0.4)];
  assert.deepEqual(clipGains(clipLevels([...near, part("f1", 0.2)])), { f1: 6 });
  assert.deepEqual(clipGains(clipLevels([...near, part("f1", 0.02)])), { f1: 8 }, "never more than 8 dB up");
  assert.deepEqual(clipGains(clipLevels([...near, part("f1", 0.4, [])])), { f1: -6 });
  assert.deepEqual(clipGains(clipLevels([...near, part("f1", 0.05, [])])), {});
  assert.deepEqual(clipGains(clipLevels([...near, part("f1", 0.38)])), {}, "under 1 dB is nothing");
  assert.deepEqual(clipGains(clipLevels(near)), {});
  assert.deepEqual(clipGains(clipLevels([part("f0", 0.4, []), part("f1", 0.1, [])])), {}, "no speech anywhere");
});

test("room tone: a steady quiet stretch away from the words; not music, not a silent file, not a cough", () => {
  const speech = -10;
  const said = [{ w: "hello", start: 0, end: 1 }];
  const found = roomTone(wav([1, 0.4], [1.5, -0.01]), said, speech);
  assert.ok(found.at >= 1.1 && found.at + 0.5 <= 2.45, JSON.stringify(found));
  assert.equal(roomTone(wav([1, 0.4], [1.5, 0.2]), said, speech), null, "music right behind the voice");
  assert.equal(roomTone(wav([1, 0.4], [1.5, 0]), said, speech), null);
  assert.equal(roomTone(wav([1, 0.4], [0.3, -0.01], [0.1, 0.3], [0.3, -0.01]), said, speech), null);
  assert.equal(roomTone(null, said, speech), null);
});

test("room tone runs on under a card between two clips and fades after the last, never over a gap that isn't one", () => {
  const beats = [0, 3, 6, 8, 11, 14].map((start, i, a) => ({ start, seconds: (a[i + 1] ?? 17) - start }));
  assert.deepEqual(toneGaps([beat(0, "f0", 0, 3), beat(1, "f0", 3, 3), beat(3, "f1", 0, 3)], beats), [
    { after: 1, at: 6, seconds: 2, tail: false },
    { after: 3, at: 11, seconds: 0.6, tail: true },
  ]);
  assert.deepEqual(toneGaps([beat(5, "f0", 0, 3)], beats), [], "the video ends with the clip");
});

test("room tone is spread without a hole, a bump or a loop, and the same every time", () => {
  const room = wav([2, -0.02]);
  const out = spreadTone(room, 0.5, 4, 3);
  assert.equal(out.length, 4 * RATE);
  const want = rms(room.samples);
  for (let i = 0; i + 800 <= out.length; i += 800) {
    const r = rms(out.slice(i, i + 800)) / want;
    assert.ok(r > 0.75 && r < 1.3, `${i / RATE} s: ${r}`);
  }
  assert.deepEqual(spreadTone(room, 0.5, 4, 3), out);
});

test("mix: a crossfaded clip starts early by its lead, and room tone never ducks the music", () => {
  const g = mixGraph({ voices: [{ at: 3, lead: 0.02, seconds: 2 }, { at: 4.9, seconds: 1, tone: true, gainDb: 3, in: 0.08, out: 0.04 }], music: { volume: 0.4 }, duration: 8 });
  assert.match(g, /adelay=2980\|2980/);
  assert.match(g, /volume=3dB,afade=t=in:d=0.08:curve=qsin,afade=t=out:st=0.96/);
  assert.ok(!g.includes("5.9"), "the tone's end is no speaking span");
});

test("prepareAudio: a punch-in inside one take leaves no hole in the sound, and the room runs on under a card", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const work = await mkdtemp(join(tmpdir(), "js-"));
  await mkdir(join(work, "assets", "media"), { recursive: true });
  // 4 s of a held note over a quiet room, then the room alone.
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=4:sample_rate=48000,volume=2,apad=whole_dur=8", "-f", "lavfi", "-i", "anoisesrc=d=8:c=pink:a=0.02:r=48000:s=3", "-filter_complex", "amix=2:normalize=0", "-c:a", "aac", join(work, "assets", "media", "f0.mp4")]);
  const beats = [
    { start: 0, seconds: 2, visual: "footage", media: "f0", from: 0.5 },
    { start: 2, seconds: 3, visual: "footage", media: "f0", from: 2.5 },
    { start: 5, seconds: 2, visual: "text", onScreen: "A card" },
    { start: 7, seconds: 1.5, visual: "footage", media: "f0", from: 1 },
    { start: 8.5, seconds: 2, visual: "end" },
  ];
  const full = { template: "director", type: 7, size: "9:16", durationSeconds: 10.5, media: [{ id: "f0", kind: "video" }], files: { f0: "assets/media/f0.mp4" }, data: { footageAudio: true, cleanCuts: false, music: { mood: "none" }, beats } };
  const r = await prepareAudio(full, work, { words: async (file) => (/fl1/.test(file) ? [{ w: "La", start: 0.2, end: 2.9 }] : []) });
  assert.deepEqual(r.spec.audio.joins, { gains: {}, tone: [{ after: 1, seconds: 2 }, { after: 3, seconds: 0.6 }] });
  const mix = await readWav(r.mix);
  const at = (a, b) => rms(mix.samples.slice(Math.round(a * mix.rate), Math.round(b * mix.rate)));
  const note = at(1, 1.5);
  for (let t = 1.9; t < 2.1; t += 0.01) assert.ok(at(t, t + 0.01) > note * 0.8, `a hole at ${t.toFixed(2)} s`);
  const room = at(4.2, 4.8);
  for (let t = 4.8; t < 6.9; t += 0.05) assert.ok(at(t, t + 0.05) > room * 0.5, `silence at ${t.toFixed(2)} s`);
});
