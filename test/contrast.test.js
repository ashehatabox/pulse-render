import assert from "node:assert/strict";
import { test } from "node:test";
import { directorContrast, isBright } from "../src/contrast.js";

const spec = () => ({
  template: "director",
  width: 1080,
  height: 1920,
  media: [
    { id: "p0", kind: "image" },
    { id: "p1", kind: "image" },
    { id: "d2", kind: "video" },
  ],
  files: { p0: "assets/media/p0.jpg", p1: "assets/media/p1.jpg", d2: "assets/media/d2.mp4" },
  data: {
    beats: [
      { media: "p0", onScreen: "On pale bread" },
      { media: "p1", onScreen: "On a dark tray" },
      { media: "d2", still: "p0", recipe: "footage", onScreen: "A 3D move of the pale photo" },
      { media: null, recipe: "statement", onScreen: "A brand card" },
    ],
  },
});

test("bright photos mark their beats; dark ones and brand cards don't", async () => {
  const run = async (_py, args) => JSON.stringify({ [args[2]]: { mean: 0.7, bright: 0.5 }, [args[3]]: { mean: 0.3, bright: 0.05 } });
  const out = await directorContrast(spec(), "/w", { run });
  assert.deepEqual(out.data.beats.map((b) => !!b.bright), [true, false, true, false]);
});

test("a failed measure leaves the spec as it was", async () => {
  const s = spec();
  const out = await directorContrast(s, "/w", { run: async () => { throw new Error("no cv2"); }, log: () => {} });
  assert.equal(out, s);
});

test("bright means a pale average or a large share of light pixels", () => {
  assert.equal(isBright({ mean: 0.6, bright: 0.1 }), true);
  assert.equal(isBright({ mean: 0.4, bright: 0.4 }), true);
  assert.equal(isBright({ mean: 0.4, bright: 0.2 }), false);
  assert.equal(isBright(undefined), false);
});
