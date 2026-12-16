import { test } from "node:test";
import assert from "node:assert/strict";

import { KITS, planSfx, renderSfx, sfxOptions } from "../src/sfx.js";
import { mixGraph } from "../src/audio.js";

const beats = [
  { start: 0, seconds: 2 },
  { start: 2, seconds: 2.5 },
  { start: 4.5, seconds: 0.8 },
  { start: 5.3, seconds: 3 },
  { start: 8.3, seconds: 3 },
];

test("sfxOptions: off unless asked; auto is the soft kit", () => {
  assert.equal(sfxOptions(undefined), null);
  assert.equal(sfxOptions(false), null);
  assert.deepEqual(sfxOptions("auto"), { kit: "soft", cues: null });
  assert.equal(sfxOptions({ kit: "crisp" }).kit, "crisp");
  assert.equal(sfxOptions({ kit: "nope" }).kit, "soft");
});

test("planSfx: a sting on the end card; cut sounds only on hard visible transitions, at most two, spaced", () => {
  // No transitions (soft dissolves, text cards): only the end sting.
  assert.deepEqual(planSfx(beats, "auto", 11.3).map((c) => [c.at, c.sound, c.role]), [[8.3, KITS.soft.end, "end"]]);
  const hard = [
    { start: 0, seconds: 2 },
    { start: 2, seconds: 3, transition: "whip" },
    { start: 5, seconds: 1, transition: "zoom" }, // only 3 s apart is fine; 1 s later is not
    { start: 6, seconds: 3, transition: "whip" },
    { start: 9, seconds: 3, transition: "leak" }, // a slow light leak: no sound
    { start: 12, seconds: 3, transition: "glitch" }, // a third cut sound would be too many
    { start: 15, seconds: 3, visual: "end" },
  ];
  assert.deepEqual(planSfx(hard, "auto", 18).map((c) => [c.at, c.role]), [[2, "cut"], [5, "cut"], [15, "end"]]);
  assert.deepEqual(planSfx(beats, undefined, 11.3), []);
});

test("planSfx: under a voice, only the end sting", () => {
  const hard = [{ start: 0, seconds: 2 }, { start: 2, seconds: 3, transition: "whip" }, { start: 5, seconds: 3, visual: "end" }];
  assert.deepEqual(planSfx(hard, "auto", 8, { voiced: true }).map((c) => c.role), ["end"]);
});

test("planSfx: explicit cues by beat or time, bad ids dropped, sorted", () => {
  const cues = planSfx(beats, { cues: [{ at: 7, sound: "sparkle/burst" }, { beat: 1, sound: "pop/soft" }, { beat: 9, sound: "pop/soft" }, { at: 3, sound: "rm -rf" }] }, 11.3);
  assert.deepEqual(cues.map((c) => [c.at, c.sound]), [[2, "pop/soft"], [7, "sparkle/burst"]]);
});

test("renderSfx: each sound made once, its peak lands on the cut; a failure means no effects, not a failed render", async () => {
  const made = [];
  const make = async (sound) => {
    made.push(sound);
    return { seconds: 1, peak: 0.4 };
  };
  const cues = planSfx(beats, "auto", 11.3);
  const { sfx, warning } = await renderSfx(cues, "/tmp", { make });
  assert.equal(warning, null);
  assert.deepEqual(made, [KITS.soft.end]);
  assert.deepEqual(sfx.map((s) => s.at), [7.9]);

  const broken = await renderSfx(cues, "/tmp", { make: async () => { throw new Error("not installed"); } });
  assert.deepEqual(broken.sfx, []);
  assert.match(broken.warning, /not installed/);
});

test("mixGraph: effects come after voices and music, delayed to their spot, ducked under the voice", () => {
  const g = mixGraph({
    voices: [{ file: "v.wav", at: 0.15, seconds: 1.5 }],
    music: { file: "m.mp3", volume: 0.45 },
    sfx: [{ file: "a.wav", at: 1.6 }, { file: "b.wav", at: 7.9 }],
    duration: 11.3,
  });
  assert.match(g, /\[2:a\][^;]*adelay=1600\|1600\[s0\]/);
  assert.match(g, /\[3:a\][^;]*adelay=7900\|7900\[s1\]/);
  assert.match(g, /\[s0\]\[s1\]amix=inputs=2[^;]*volume=0\.35,volume='1-[^']+':eval=frame\[fx\]/);
  assert.match(g, /\[vo\]\[mus\]\[fx\]amix=inputs=3/);
  // Effects alone still make a mix
  assert.match(mixGraph({ sfx: [{ file: "a.wav", at: 1 }], duration: 3 }), /\[fx\]anull\[mix\]/);
  // Without effects the graph is unchanged
  assert.match(mixGraph({ voices: [{ file: "v.wav", at: 0, seconds: 1 }], music: { file: "m.mp3", volume: 0.4 }, duration: 3 }), /\[vo\]\[mus\]amix=inputs=2/);
});
