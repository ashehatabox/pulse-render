import assert from "node:assert/strict";
import { test } from "node:test";

import { beatImages } from "../src/build.js";
import { aimAt, directorFaces, headsOf, personAt, sideFocus, unaimed } from "../src/photo-faces.js";

// Read from real stock photos by src/py/photo_faces.py on 2026-12-23.
const PORTRAIT = { x: 0.2946, y: 0.2793, w: 0.4023, h: 0.3259, ex: 0.4932, ey: 0.3797, yaw: -1.2 };
const ASIDE = { x: 0.578, y: 0.225, w: 0.178, h: 0.28, ex: 0.67, ey: 0.32, yaw: -0.4 };
const COOK = { x: 0.3574, y: 0.1573, w: 0.2092, h: 0.1463, ex: 0.4216, ey: 0.2142, yaw: -48.4 };

test("a portrait is aimed at the eyes; someone at work only moves the crop", () => {
  assert.deepEqual(aimAt([PORTRAIT]), { focusX: 0.493, focusY: 0.38, face: { x: 0.295, y: 0.279, w: 0.402, h: 0.326, yaw: -1.2 } });
// Two thirds across a wide photo, in a 9:16 frame: the crop brings the whole face in, and the zoom grows from the face.
  const p = aimAt([ASIDE], { roomX: 2.667, zoom: 1.5 });
  const at = (x) => p.focusX + 1.5 * (x * 2.667 - p.crop.x * 1.667 - p.focusX);
  assert.ok(at(ASIDE.x) > 0.05 && at(ASIDE.x + ASIDE.w) < 0.95, `face from ${at(ASIDE.x)} to ${at(ASIDE.x + ASIDE.w)}`);
  assert.equal(p.focusX, 0.5);
  // A Look's print or a 3D move takes one number for both.
  const q = aimAt([ASIDE], { roomX: 2.667, zoom: 1.5, placed: true });
  assert.equal("crop" in q, false);
  assert.ok(q.focusX > 0.7 && q.focusX < 0.8);
  // A tall photo in a square frame keeps the cook's head in.
  const sq = aimAt([COOK], { roomY: 1.5 });
  assert.ok(sq.crop.y < 0.5 && COOK.y * 1.5 - sq.crop.y * 0.5 > 0);
  const cook = aimAt([COOK]);
  assert.equal(cook.focusX, 0.422);
  assert.equal("focusY" in cook, false);
  assert.equal(cook.face.yaw, -48.4);
});

test("a face near the middle keeps the camera on it; one at the edge is brought in as far as the photo allows", () => {
  assert.equal(sideFocus(0.48, 0.1, 1.2, 1.1), 0.48);
  assert.equal(sideFocus(0.02, 0.1, 2.6, 1.1), 0);
  assert.equal(sideFocus(0.98, 0.1, 2.6, 1.1), 1);
  // A photo narrower than the frame has no side to move to.
  assert.equal(sideFocus(0.7, 0.1, 1, 1), 0.7);
});

test("no face, a passer-by or a broken reading changes nothing", () => {
  assert.equal(aimAt([]), null);
  assert.equal(aimAt(undefined), null);
  assert.equal(aimAt([{ ...COOK, h: 0.05 }]), null);
  assert.equal(aimAt([{ ...COOK, ex: null }]), null);
});

test("two people of one size are framed between them, with no single face named", () => {
  const two = aimAt([{ ...PORTRAIT, w: 0.2, h: 0.25, ex: 0.3 }, { ...PORTRAIT, w: 0.19, h: 0.24, ex: 0.7 }]);
  assert.equal(two.focusX, 0.5);
  assert.equal("face" in two, false);
  assert.equal(aimAt([PORTRAIT, { ...PORTRAIT, w: 0.1, h: 0.1, ex: 0.9 }]).focusX, 0.493);
});

test("a focus the plan chose is kept; a recipe's default isn't a choice", () => {
  assert.equal(unaimed({ recipe: "drift" }), true);
  assert.equal(unaimed({ recipe: "macro", focusX: 0.5, focusY: 0.5 }), true);
  assert.equal(unaimed({ recipe: "macro", focusX: 0.62, focusY: 0.5 }), false);
  assert.equal(unaimed({ recipe: "drift", focusX: 0.5, focusY: 0.5 }), false);
});

const spec = (beats) => ({ template: "director", media: [{ id: "p0", kind: "image" }, { id: "before", kind: "image" }], files: { p0: "assets/media/p0.jpg", before: "assets/media/before.jpg" }, data: { beats } });
const deps = (faces, seen = []) => ({ model: async () => "m.task", run: async (_py, args) => (seen.push(args), `log line\n${JSON.stringify(Object.fromEntries(args.slice(2).map((f) => [f, { w: 1200, h: 800, faces }])))}\n`), log: () => {} });

test("beats: photos of people are aimed, chosen focus kept, before and after left lined up", async () => {
  const seen = [];
  const out = await directorFaces(spec([{ recipe: "drift", media: "p0" }, { recipe: "macro", media: "p0", focusX: 0.8, focusY: 0.7 }, { recipe: "drift", media: "before" }, { recipe: "hero", media: "p0" }, { recipe: "statement", media: null }]), "/w", deps([ASIDE], seen));
  const b = out.data.beats;
  assert.deepEqual([b[0].focusX, b[0].focusY], [0.65, 0.32]);
  assert.ok(b[0].crop.x > 0.65);
  assert.equal("crop" in b[1], false);
  assert.deepEqual([b[1].focusX, b[1].focusY], [0.8, 0.7]);
  assert.equal(b[1].face.w, 0.178);
  assert.deepEqual(b[2], { recipe: "drift", media: "before" });
  assert.deepEqual(b[3], { recipe: "hero", media: "p0" });
  // One photo is read once.
  assert.deepEqual(seen[0].slice(2), ["/w/assets/media/p0.jpg"]);
});

test("a missing model or a failed read leaves the video as it is", async () => {
  const s = spec([{ recipe: "drift", media: "p0" }]);
  assert.equal(await directorFaces(s, "/w", { ...deps([]), model: async () => { throw new Error("HTTP 503"); } }), s);
  assert.equal(await directorFaces(s, "/w", { ...deps([]), run: async () => "nothing" }), s);
  assert.equal(await directorFaces(s, "/w", deps([])), s);
  const other = { ...s, template: "slideshow" };
  assert.equal(await directorFaces(other, "/w", deps([ASIDE])), other);
});

test("the crop is written on the picture, and only a real one", () => {
  const html = (crop) => beatImages({ durationSeconds: 4, media: [{ id: "p0", kind: "image" }], files: { p0: "a.jpg" }, data: { beats: [{ start: 0, seconds: 4, media: "p0", ...(crop ? { crop } : {}) }] } });
  assert.match(html({ x: 0.735, y: 0.5 }), /style="object-position: 73.5% 50%"/);
  assert.doesNotMatch(html(), /object-position/);
  assert.doesNotMatch(html({ x: '1"onload', y: 0.5 }), /object-position/);
});

// Boxes read from real stock photos by src/py/photo_people.py on 2026-12-24.
const BAKER = { x: 0.23, y: 0.17, w: 0.62, h: 0.53, score: 0.9 };
const DESK = { x: 0.42, y: 0.09, w: 0.32, h: 0.66, score: 0.84 };

test("somebody whose face can't be found keeps their head in a wide frame, and moves no further than that", () => {
  // A 4:5 photo in 16:9 shows under half of its height; the middle cut the bent baker's head in two.
  const roomY = (2000 / 1600) * (16 / 9);
  const at = personAt([BAKER], { roomY });
  const top = at.crop.y * (1 - 1 / roomY);
  assert.ok(top < BAKER.y && top > BAKER.y - 0.1 / roomY, `starts at ${top}`);
  assert.equal(at.crop.x, 0.5);
  // A head well inside the middle stays where it was.
  assert.equal(personAt([{ ...BAKER, y: 0.4 }], { roomY }).crop.y, 0.5);
  // Nothing to move in a frame of the photo's own shape.
  assert.equal(personAt([BAKER], {}).crop, undefined);
});

test("in an upright frame they stand whole, not at its edge", () => {
  const roomX = 1.5 / (9 / 16);
  const at = personAt([{ ...DESK, x: 0.66 }], { roomX, zoom: 1.1 });
  assert.ok(at.crop.x > 0.8 && at.crop.x <= 1, JSON.stringify(at));
  assert.equal(at.crop.y, 0.5);
  // A Look's own print takes one number and no crop.
  assert.deepEqual(Object.keys(personAt([DESK], { roomX, placed: true })), ["focusX"]);
});

test("hands over a bowl, a body without a head and a passer-by are nobody", () => {
  for (const p of [{ x: 0.45, y: 0, w: 0.54, h: 0.31, score: 0.6 }, { x: 0.01, y: 0, w: 0.69, h: 0.77, score: 0.75 }, { ...DESK, h: 0.12 }, { ...DESK, score: 0.64 }]) assert.equal(personAt([p]), null);
  assert.equal(personAt([]), null);
  assert.equal(personAt(undefined), null);
});

test("a line stays off the head of somebody whose face nobody could find", async () => {
  const [head] = headsOf([BAKER], 0.8);
  assert.ok(head.y > BAKER.y && head.ey > head.y && head.y + head.h < BAKER.y + 0.4 * BAKER.h);
  // Seen from head to foot, the head is small in its tall box.
  const [far] = headsOf([{ x: 0.4, y: 0.1, w: 0.15, h: 0.85, score: 0.9 }], 0.8);
  assert.ok(far.y + far.h < 0.1 + 0.1);
  // Nobody whose head is outside the photo.
  assert.deepEqual(headsOf([{ x: 0.1, y: 0, w: 0.6, h: 0.6, score: 0.9 }]), []);
  const run = async (_, args) => JSON.stringify(Object.fromEntries(args.filter((a) => a.endsWith(".jpg")).map((p) => [p, args[0].includes("photo_people") ? { people: [BAKER] } : { w: 1600, h: 2000, faces: [] }])));
  const spec = { template: "director", width: 1080, height: 1080, files: { p0: "b.jpg" }, media: [{ id: "p0", kind: "image" }], data: { style: "bold", beats: [{ media: "p0", recipe: "drift", onScreen: "She bubbles on the *counter* all day", voiceover: "She bubbles." }] } };
  const [b] = (await directorFaces(spec, "/w", { run, model: async () => "m", log: () => {} })).data.beats;
  assert.ok(b.under >= 0.3, JSON.stringify(b));
  // A guess never becomes the beat's face.
  assert.equal(b.face, undefined);
  // Liquid glass moves its pane for them too.
  const glass = (await directorFaces({ ...spec, data: { ...spec.data, style: undefined, look: "liquid-glass", lookWorld: "glass" } }, "/w", { run, model: async () => "m", log: () => {} })).data.beats[0];
  assert.ok(glass.pane || Number.isFinite(glass.focusY), JSON.stringify(glass));
});

test("a render asks for people only where no face was found, and a photo with one isn't framed on its product", async () => {
  const asked = [];
  const run = async (_, args) => {
    const kind = ["photo_faces", "photo_people", "photo_subject"].find((k) => args[0].includes(k));
    const photos = args.filter((a) => /\.jpg$/.test(a));
    asked.push([kind, photos.length]);
    const say = { photo_faces: (p) => ({ w: 1600, h: 2000, faces: p.includes("a.jpg") ? [{ x: 0.4, y: 0.1, w: 0.2, h: 0.25, ex: 0.5, ey: 0.2, yaw: 0 }] : [] }), photo_people: (p) => ({ people: p.includes("b.jpg") ? [BAKER] : [] }), photo_subject: () => ({ cols: Array(32).fill(1), rows: Array(32).fill(1) }) }[kind];
    return JSON.stringify(Object.fromEntries(photos.map((p) => [p, say(p)])));
  };
  const spec = { template: "director", width: 1920, height: 1080, media: ["a", "b", "c"].map((id) => ({ id, kind: "image" })), files: { a: "a.jpg", b: "b.jpg", c: "c.jpg" }, data: { beats: ["a", "b", "c", "b"].map((media, i) => ({ media, recipe: "drift", seconds: 3, ...(i === 3 && { focusX: 0.2 }) })) } };
  const out = await directorFaces(spec, "/w", { run, model: async () => "m" });
  assert.deepEqual(asked, [["photo_faces", 3], ["photo_people", 2], ["photo_subject", 1]]);
  assert.ok(out.data.beats[1].crop.y < 0.3);
  assert.equal(out.data.beats[2].crop, undefined);
  // The plan's own focus stays.
  assert.deepEqual(out.data.beats[3], spec.data.beats[3]);
  // Without the people reader the photos still get their product framing.
  const no = await directorFaces(spec, "/w", { run: async (py, args) => { if (args[0].includes("photo_people")) throw new Error("gone"); return run(py, args); }, model: async () => "m", log: () => {} });
  assert.ok(no.data.beats[0].face);
});
