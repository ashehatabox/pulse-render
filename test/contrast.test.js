import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { directorContrast, isBright } from "../src/contrast.js";

const py = process.env.PULSE_PYTHON ?? "python3";
const script = fileURLToPath(new URL("../src/py/brightness.py", import.meta.url));
const hasCv = (() => { try { execFileSync(py, ["-c", "import cv2, numpy"], { stdio: "ignore" }); return true; } catch { return false; } })();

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

test("a white coat behind half a line counts, however dark the rest of the photo is", async () => {
  assert.equal(isBright({ mean: 0.38, bright: 0.19, pale: 0.1 }), true);
  assert.equal(isBright({ mean: 0.38, bright: 0.19, pale: 0 }), false);
  const s = spec();
  s.data.beats[0].crop = { x: 0.8, y: 0.5 };
  s.data.language = "ar";
  let how;
  await directorContrast(s, "/w", { run: async (_py, args) => ((how = JSON.parse(args.at(-1))), "{}") });
  assert.deepEqual(how, { crops: { "/w/assets/media/p0.jpg": [0.8, 0.5] }, rtl: true });
});

test("brightness.py reads the photo where its line stands, as it is framed", { skip: !hasCv }, async () => {
  const dir = await mkdtemp(join(tmpdir(), "bright-"));
  const file = join(dir, "p.png");
  // Dark, with a white block at the left of the top: a tenth of the picture.
  execFileSync(py, ["-c", "import cv2, numpy as np, sys; a = np.full((900, 1600), 40, np.uint8); a[90:310, 300:600] = 240; cv2.imwrite(sys.argv[1], a)", file]);
  const read = (...a) => JSON.parse(execFileSync(py, [script, ...a], { encoding: "utf8" }))[file];
  const wide = read("1.7778", file);
  assert.ok(wide.mean < 0.5 && wide.bright < 0.3 && isBright(wide), JSON.stringify(wide));
  // An Arabic line stands at the right, over the dark.
  assert.equal(isBright(read("1.7778", file, "--how", JSON.stringify({ rtl: true }))), false);
  // Upright, on the photo's right side, the block isn't in the frame at all.
  assert.equal(read("0.5625", file, "--how", JSON.stringify({ crops: { [file]: [1, 0.5] } })).pale, 0);
});
