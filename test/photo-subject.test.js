import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { directorFaces } from "../src/photo-faces.js";
import { EDGE, RINGED, eyeAt, ringFocus, subjectCrop } from "../src/photo-subject.js";

// Read from real stock photos (3:2) by src/py/photo_subject.py on 2026-12-24, in thousandths.
const S = (a) => a.map((n) => n / 1000);
/** A bowl on the right of a table, a few vegetables on the left. */
const BOWL = S([11, 18, 24, 37, 45, 49, 47, 41, 27, 16, 14, 12, 10, 6, 5, 9, 13, 21, 31, 39, 44, 49, 53, 61, 61, 56, 54, 51, 42, 28, 16, 10]);
/** A bracelet in the middle, hands on the right, a dress on the left. */
const WRIST = S([36, 40, 27, 27, 33, 39, 40, 37, 35, 37, 47, 53, 44, 38, 44, 40, 29, 24, 26, 28, 31, 34, 37, 35, 33, 34, 29, 17, 9, 7, 6, 5]);
/** A bag that fills the photo. */
const BAG = S([1, 1, 5, 22, 31, 31, 36, 41, 32, 40, 60, 63, 53, 33, 29, 30, 30, 31, 42, 57, 53, 45, 33, 48, 54, 39, 23, 20, 12, 4, 1, 0]);
const UPRIGHT = 1.5 / (9 / 16);

test("a product at the side of a wide photo is brought into an upright frame", () => {
  const c = subjectCrop(BOWL, UPRIGHT);
  assert.ok(c.crop > 0.75 && c.crop <= 1 - EDGE, `crop ${c.crop}`);
  // The bowl's middle (0.75 of the photo) stands near the middle of the frame, not at its right edge.
  const at = 0.75 * UPRIGHT - c.crop * (UPRIGHT - 1);
  assert.ok(at > 0.35 && at < 0.65, `bowl at ${at}`);
  // A square frame shows two thirds of the photo, so it needs less of a gain and moves less far across.
  assert.ok(subjectCrop([...Array(20).fill(0.01), ...Array(12).fill(0.8 / 12)], 1.5).crop > 0.6);
  // Mirrored, it goes the other way by the same amount.
  assert.ok(Math.abs(subjectCrop([...BOWL].reverse(), UPRIGHT).crop + c.crop - 1) < 0.02);
});

test("a photo whose middle is fine keeps it", () => {
  assert.equal(subjectCrop(BAG, UPRIGHT), null);
  assert.equal(subjectCrop(WRIST, UPRIGHT), null);
  // Nothing to crop: the photo is as wide as the frame, or narrower.
  assert.equal(subjectCrop(BOWL, 1), null);
  assert.equal(subjectCrop(BOWL, 0.8), null);
  // A reading that isn't one.
  for (const bad of [undefined, [], [1, 2], Array(32).fill(0), [...BOWL.slice(1), NaN]]) assert.equal(subjectCrop(bad, UPRIGHT), null);
});

test("among crops as good, the subject stands where the eye already was", () => {
  const left = subjectCrop(BOWL, UPRIGHT, 0.2);
  const right = subjectCrop(BOWL, UPRIGHT, 0.8);
  assert.ok(left.at < right.at, `${left.at} < ${right.at}`);
  // Never at the price of the subject: both are still on the bowl.
  for (const c of [left, right]) assert.ok(c.crop > 0.7);
  assert.ok(eyeAt(BAG, UPRIGHT) > 0.4 && eyeAt(BAG, UPRIGHT) < 0.6);
});

const files = { p0: "p0.jpg", p1: "p1.jpg" };
const spec = (beats, data = {}) => ({ template: "director", width: 1080, height: 1920, media: Object.keys(files).map((id) => ({ id, kind: "image" })), files, data: { beats, ...data } });
/** `faces` = what the face reader says for every photo; the subject reader finds the bowl in all of them. */
const deps = (faces = {}, broken = "") => ({
  model: async () => "m.task",
  log: () => {},
  run: async (_py, [script, ...rest]) => {
    if (broken && script.includes(broken)) throw new Error("no cv2");
    const say = script.includes("photo_subject") ? { cols: BOWL, rows: BAG, spot: faces.spot ?? null } : { faces: [], ...faces };
    return JSON.stringify(Object.fromEntries(rest.filter((f) => f.endsWith(".jpg")).map((f) => [f, { w: 1200, h: 800, ...say }])));
  },
});

test("beats: the crop goes on the picture, one number in a Look's print, and a chosen focus stays", async () => {
  const { beats } = (await directorFaces(spec([{ recipe: "drift", media: "p0" }, { recipe: "macro", media: "p1", focusX: 0.3, focusY: 0.4 }, { recipe: "drift", media: "p0" }, { recipe: "statement" }]), "/w", deps())).data;
  assert.ok(beats[0].crop.x > 0.75 && beats[0].crop.y === 0.5);
  assert.ok(beats[0].focusX >= 0.3 && beats[0].focusX <= 0.7);
  assert.deepEqual(beats[1], { recipe: "macro", media: "p1", focusX: 0.3, focusY: 0.4 });
  // The same photo again stands where it stood.
  assert.deepEqual(beats[2].crop, beats[0].crop);
  const print = (await directorFaces(spec([{ recipe: "drift", media: "p0" }], { lookWorld: "collage" }), "/w", deps())).data.beats[0];
  assert.equal("crop" in print, false);
  assert.ok(print.focusX > 0.75);
});

test("a photo with somebody in it is never cropped to a thing, and a failed reading keeps the middle", async () => {
  const s = spec([{ recipe: "drift", media: "p0" }]);
  // Somebody lying down: seen only with the photo on its side.
  assert.equal(await directorFaces(s, "/w", deps({ turned: true })), s);
  assert.equal(await directorFaces(s, "/w", deps({}, "photo_subject")), s);
  assert.equal(await directorFaces(s, "/w", deps({}, "photo_faces")), s);
});

test("a small copy of a photo keeps the photo's own crop", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  const src = html.match(/const photoAt = (.+);\n/)[1];
  const photoAt = new Function(`return ${src}`)();
  assert.equal(photoAt({ crop: { x: 0.92, y: 0.5 }, focusX: 0.5 }), "92.0% 50.0%");
  assert.equal(photoAt({ focusX: 0.3 }), "30.0% 50.0%");
  assert.equal(photoAt({}), "50.0% 50.0%");
  // The focus of a cropped photo is a point of the frame, so nothing in the Director places a photo by it.
  assert.doesNotMatch(html, /backgroundPosition(?: =|:) (?:\((?:fx \* 100|Number\.isFinite\(\w+\.focusX)|fx \* 100)/);
});

test("a Look that draws a ring puts it on the product, up and down too", async () => {
  assert.deepEqual(ringFocus([0.74, 0.62]), { focusX: 0.74, focusY: 0.62 });
  assert.deepEqual(ringFocus([0.95, 0.1]), { focusX: 0.8, focusY: 0.2 });
  // No better spot than the middle: the crop alone, or nothing.
  assert.deepEqual(ringFocus(null, 0.8), { focusX: 0.8 });
  for (const bad of [null, undefined, [0.5], [NaN, 0.5], [2, 0.5]]) assert.equal(ringFocus(bad), null);
  const beat = { recipe: "drift", media: "p0" };
  for (const lookWorld of RINGED) {
    const [b] = (await directorFaces(spec([beat], { lookWorld }), "/w", deps({ spot: [0.74, 0.62] }))).data.beats;
    assert.deepEqual([b.focusX, b.focusY, b.crop], [0.74, 0.62, undefined], lookWorld);
  }
  // Everywhere else the height stays with the middle, and a focus the plan chose always stays.
  assert.equal((await directorFaces(spec([beat], { lookWorld: "collage" }), "/w", deps({ spot: [0.74, 0.62] }))).data.beats[0].focusY, undefined);
  const chosen = spec([{ ...beat, focusX: 0.3, focusY: 0.4 }], { lookWorld: "essay" });
  assert.equal(await directorFaces(chosen, "/w", deps({ spot: [0.74, 0.62] })), chosen);
});

test("every Look that rings its focus is known, and still reads it as the photo's own position", async () => {
  const { LOOKS } = await import("../src/looks.js");
  const worlds = new Set(Object.values(LOOKS).map((l) => l.data?.lookWorld ?? l.lookWorld ?? l.world));
  for (const w of RINGED) assert.ok(worlds.has(w), w);
});
