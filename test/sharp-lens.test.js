import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { LENS_CROP, imageSize, lensFor, sharpLenses } from "../src/sharp-lens.js";

const png = (w, h) => {
  const b = Buffer.alloc(33);
  b.writeUInt32BE(0x89504e47, 0);
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
};
/** A JPEG's first segments: an optional EXIF orientation, then the frame header. */
const jpg = (w, h, turn) => {
  const exif = turn ? [0xff, 0xe1, 0, 34, ...Buffer.from("Exif\0\0"), ...Buffer.from("MM"), 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0] : [];
  return Buffer.from([0xff, 0xd8, ...exif, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, ...Array(12).fill(0)]);
};

test("a photo's size is read as it is shown, a turned phone photo included", () => {
  assert.deepEqual(imageSize(png(1024, 1536)), [1024, 1536]);
  assert.deepEqual(imageSize(jpg(1600, 1067)), [1600, 1067]);
  assert.deepEqual(imageSize(jpg(4032, 3024, 6)), [3024, 4032]);
  assert.deepEqual(imageSize(jpg(4032, 3024, 1)), [4032, 3024]);
  assert.equal(imageSize(Buffer.from("not a photo at all, just words here")), null);
});

test("the lens gives way until the photo holds", () => {
  assert.equal(lensFor(85, [1600, 1067], 1080, 1920), 35); // a wide photo in an upright frame
  assert.equal(lensFor(85, [1600, 2400], 1080, 1920), 85);
  assert.equal(lensFor(200, [1024, 1536], 1080, 1920), 85);
  assert.equal(lensFor(85, [640, 480], 1080, 1920), 24); // never none at all
  assert.equal(lensFor(50, [6000, 4000], 1080, 1920), 50); // never longer than planned
});

test("the crops are the shot layer's own", async () => {
  const layer = await readFile(new URL("../templates/director/lib/shot-layer.js", import.meta.url), "utf8");
  for (const [mm, s] of Object.entries(LENS_CROP)) assert.match(layer, new RegExp(`\\n    ${mm}: \\{ s: ${String(s).replace(".", "\\.")},`));
});

test("only beats whose photo can't take the shot change", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sharp-"));
  await writeFile(join(dir, "wide.jpg"), jpg(1600, 1067));
  await writeFile(join(dir, "tall.jpg"), jpg(1600, 2400));
  const full = {
    template: "director", width: 1080, height: 1920, files: { p0: "wide.jpg", p1: "tall.jpg", p2: "gone.jpg" }, media: ["p0", "p1", "p2"].map((id) => ({ id, kind: "image" })),
    data: { beats: [
      { media: "p0", shot: { size: "close", move: "push-in" } },
      { media: "p1", shot: { size: "close", lens: 85, move: "push-in" } },
      { media: "p0", shot: { lens: 50, move: "macro-detail" } },
      { media: "p0", shot: { lens: 24, move: "scale-reveal" } },
      { media: "p2", shot: { lens: 200, move: "hold" } },
      { media: null, onScreen: "Words" },
    ] },
  };
  const out = (await sharpLenses(full, dir)).data.beats;
  assert.deepEqual(out[0].shot, { size: "close", move: "push-in", lens: 35, maxScale: 1.11 });
  assert.equal(out[1], full.data.beats[1]);
  assert.equal(out[2].shot.lens, 35);
  assert.equal(out[3].shot.maxScale, 1.11);
  assert.equal(out[4], full.data.beats[4]);
  assert.equal(out[5], full.data.beats[5]);
  await import("../templates/director/lib/shot-layer.js");
  const P = globalThis.PulseShot;
  assert.equal(P.shot(out[2].shot).move, "push-in");
  assert.equal(P.plan(P.shot(out[3].shot), P.bible({}), 0.5, 0.5, 0).s0, 1.2);
  const same = { ...full, data: { beats: [full.data.beats[1]] } };
  assert.equal(await sharpLenses(same, dir), same);
});

test("the soft copy behind a long lens stands exactly on the photo", async () => {
  const layer = await readFile(new URL("../templates/director/lib/shot-layer.js", import.meta.url), "utf8");
  assert.doesNotMatch(layer, /inset = "-/);
});
