import assert from "node:assert/strict";
import { test } from "node:test";

import { cutsOnBeat, ensureReader, frameDiffs, mainColours, measureReferences, readText, shotMotion, shotsOf, summary, textLook } from "../src/measure.js";
import { fetchManifest } from "../src/pulse.js";

/** `n` tiny frames; `at(f)` gives the frame's grey level. */
const frames = (n, at, size = 36 * 64 * 3) => Buffer.concat(Array.from({ length: n }, (_, f) => Buffer.alloc(size, at(f))));

test("measure: shots cover the whole video and tiny ends don't count as cuts", () => {
  assert.deepEqual(shotsOf([1.5, 3], 5), [{ start: 0, end: 1.5 }, { start: 1.5, end: 3 }, { start: 3, end: 5 }]);
  assert.deepEqual(shotsOf([0.05, 4.95], 5), [{ start: 0, end: 5 }]);
});

test("measure: a cut isn't counted as motion inside the shots beside it", () => {
  // 2 s still at 40, a hard cut to 200, then 2 s changing by 3 a frame (30 a second), at 10 frames a second.
  const raw = frames(40, (f) => (f < 20 ? 40 : 120 + (f - 20) * 3));
  const m = shotMotion([{ start: 0, end: 2 }, { start: 2, end: 4 }], frameDiffs(raw));
  assert.deepEqual(m, [{ perSecond: 0, kind: "still" }, { perSecond: 30, kind: "gentle" }]);
});

test("measure: main colours join close shades and carry their share", () => {
  const px = (r, g, b, n) => Buffer.concat(Array.from({ length: n }, () => Buffer.from([r, g, b])));
  const c = mainColours(Buffer.concat([px(200, 40, 40, 600), px(210, 44, 38, 200), px(20, 20, 30, 400)]));
  assert.equal(c.length, 2);
  assert.equal(c[0].hex.slice(0, 2), "#c");
  assert.ok(Math.abs(c[0].share - 0.67) < 0.02 && Math.abs(c[1].share - 0.33) < 0.02);
});

test("measure: the words on screen are counted and placed, never kept", () => {
  const head = "level\tpage\tblock\tpar\tline\tword\tleft\ttop\twidth\theight\tconf\ttext";
  const row = (top, h, conf, text) => `5\t1\t1\t1\t1\t1\t100\t${top}\t200\t${h}\t${conf}\t${text}`;
  const f = readText([head, row(1000, 60, 96, "Fresh"), row(1000, 60, 91, "bread"), row(300, 60, 30, "smudge"), row(300, 4, 95, "tiny")].join("\n"), 1280);
  assert.deepEqual(f, { words: 2, at: 0.8 });
  const look = textLook([f, f, { words: 0, at: null }]);
  assert.deepEqual(look, { share: 0.67, words: 2, band: "bottom" });
  assert.ok(!/fresh|bread/i.test(JSON.stringify(look)));
  assert.equal(textLook([]), null);
});

test("measure: cuts on the beat need a steady beat and at least three cuts", () => {
  const beats = Array.from({ length: 20 }, (_, i) => i * 0.5);
  assert.equal(cutsOnBeat([1.5, 3.05, 4.25], { beats }), 0.67);
  assert.equal(cutsOnBeat([1.5, 3], { beats }), null);
  assert.equal(cutsOnBeat([1, 2, 3], null), null);
});

test("measure: a silent video has no sound part, and a part that failed is null", () => {
  const raw = frames(40, () => 90);
  const s = summary({ info: { durationSeconds: 4, width: 720, height: 1280, hasAudio: false }, cuts: [2], raw, text: null, heard: null, loud: null, music: null });
  assert.equal(s.sound, null);
  assert.equal(s.text, null);
  assert.deepEqual(s.shots, { count: 2, median: 2, shortest: 2, longest: 2, first: 2 });
  const t = summary({ info: { durationSeconds: 4, width: 720, height: 1280, hasAudio: true }, cuts: [2], raw, text: null, heard: null, loud: { lufs: -15 }, music: null });
  assert.deepEqual(t.sound, { lufs: -15, wordsPerSecond: null, bpm: null, cutsOnBeat: null });
});

test("measure: the job needs a video and its link, but no upload links", async () => {
  const answer = (media) => async () => new Response(JSON.stringify({ spec: { template: "measure-reference", media }, media: {}, uploads: {} }), { status: 200 });
  await assert.doesNotReject(fetchManifest("https://x", "r1", "k", answer([{ id: "f0", kind: "video" }])));
  await assert.rejects(fetchManifest("https://x", "r1", "k", answer([])), /incomplete/);
  await assert.rejects(measureReferences({ media: [] }, {}, fetch, "/tmp"), /no video/);
  await assert.rejects(measureReferences({ media: [{ id: "f0", kind: "video" }] }, {}, fetch, "/tmp"), /no download link/);
});

test("measure: the text reader is installed on CI only, and only when missing", async () => {
  let here = false;
  const calls = [];
  const runImpl = async (cmd, args) => {
    calls.push(cmd === "timeout" ? args.slice(2, 4).join(" ") : cmd);
    if (cmd === "tesseract" && !here) throw new Error("not found");
    if (args.includes("install")) here = true;
    return "";
  };
  assert.equal(await ensureReader({ runImpl, env: {} }), false);
  assert.deepEqual(calls.splice(0), ["tesseract"]);
  assert.equal(await ensureReader({ runImpl, env: { CI: "true" } }), true);
  assert.deepEqual(calls.splice(0), ["tesseract", "apt-get install", "tesseract"]);
  assert.equal(await ensureReader({ runImpl, env: { CI: "true" } }), true);
  assert.deepEqual(calls.splice(0), ["tesseract"]);
  const fail = async () => { throw new Error("no network"); };
  assert.equal(await ensureReader({ runImpl: fail, env: { CI: "true" } }), false);
});
