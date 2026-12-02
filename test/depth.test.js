import { test } from "node:test";
import assert from "node:assert/strict";
import { directorDepth, depthClipSeconds, DEPTH_MOVES } from "../src/depth.js";

const spec = (beats) => ({
  template: "director",
  width: 1080,
  height: 1920,
  media: [
    { id: "p0", kind: "image" },
    { id: "p1", kind: "image" },
  ],
  files: { p0: "assets/media/p0.jpg", p1: "assets/media/p1.jpg" },
  data: { beats },
});

test("depth: each depth beat becomes its own clip, played as footage, with the photo kept", async () => {
  const calls = [];
  const run = async (cmd, args) => (calls.push(args), '{"ok": true, "spread": 0.3, "focus": 0.6, "frames": 100}');
  const beats = [
    { start: 0, seconds: 3.5, recipe: "depth", move: "orbit", media: "p0" },
    { start: 3.5, seconds: 3, recipe: "drift", media: "p1" },
    { start: 6.5, seconds: 3, recipe: "depth", move: "spin", media: "p1", focusX: 0.3 },
    { start: 9.5, seconds: 3, recipe: "end", visual: "end" },
  ];
  const out = await directorDepth(spec(beats), "/w", { run, model: async () => "m.onnx", log: () => {} });
  const b = out.data.beats;
  assert.equal(b[0].recipe, "footage");
  assert.equal(b[0].media, "depth0_p0");
  assert.equal(b[0].still, "p0");
  assert.equal(out.files.depth0_p0, "assets/media/depth0_p0.mp4");
  assert.ok(out.media.some((m) => m.id === "depth0_p0" && m.kind === "video"));
  assert.deepEqual(b[1], beats[1]);
  // An unknown move gets the first one; the focus point goes to the script.
  assert.equal(b[2].move, DEPTH_MOVES[0]);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].slice(3, 10), ["m.onnx", "1080", "1920", "3.8", "orbit", "0.5", "0.5"]);
  assert.deepEqual(calls[1].slice(6, 10), ["3.5", "push", "0.3", "0.5"]);
});

test("depth: a flat photo, a failed clip or no model turns the beat into a drift; other videos are untouched", async () => {
  const flat = async () => '{"ok": false, "error": "the photo is too flat for a 3D move"}';
  const beats = [{ start: 0, seconds: 3, recipe: "depth", media: "p0" }];
  let out = await directorDepth(spec(beats), "/w", { run: flat, model: async () => "m.onnx", log: () => {} });
  assert.equal(out.data.beats[0].recipe, "drift");
  assert.equal(out.data.beats[0].media, "p0");
  let tries = 0;
  out = await directorDepth(spec([...beats, { start: 3, seconds: 3, recipe: "depth", media: "p1" }]), "/w", {
    run: async () => "{}",
    model: async () => {
      tries += 1;
      throw new Error("offline");
    },
    log: () => {},
  });
  assert.deepEqual(out.data.beats.map((b) => b.recipe), ["drift", "drift"]);
  assert.equal(tries, 1);
  // Not a director video, or no depth beat: the spec comes back as it was.
  const plain = spec([{ start: 0, seconds: 3, recipe: "drift", media: "p0" }]);
  assert.equal(await directorDepth(plain, "/w", { run: flat }), plain);
  const other = { ...spec(beats), template: "audiogram" };
  assert.equal(await directorDepth(other, "/w", { run: flat }), other);
});

test("depth: clip length covers the beat and the dissolve lead", () => {
  assert.equal(depthClipSeconds({ seconds: 3.5 }, 0), 3.8);
  assert.equal(depthClipSeconds({ seconds: 3 }, 2), 3.5);
});
