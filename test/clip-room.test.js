import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { clipRoom, directorClips, facePath, framings, lineReach, looksAt, talkBand } from "../src/clip-room.js";

const face = (x, y, w, h) => ({ x, y, w, h, ex: x + w / 2, ey: y + h * 0.33, yaw: 0 });
const beat = (over = {}) => ({ start: 0, seconds: 3, visual: "footage", recipe: "footage", media: "f0", from: 1, onScreen: "Why our *bread* costs more", ...over });
const spec = (width, height, beats, data = {}) => ({ template: "director", width, height, media: [{ id: "f0", kind: "video" }, { id: "p0", kind: "image" }], files: { f0: "f0.mp4", p0: "p0.jpg" }, data: { style: "editorial", footageAudio: true, punchIn: true, beats, ...data } });
/** A selfie filmed upright, the face in the upper middle. */
const SELFIE = [face(0.3, 0.19, 0.42, 0.36)];
const look = (full, faces = SELFIE, size = [1080, 1920]) => clipRoom(full, full.data.beats.map((b) => (b.media === "f0" ? [faces, faces, faces] : [])), { f0: size }).data.beats;

test("a beat is looked at from its first word to its last, not on the cut", () => {
  assert.deepEqual(looksAt(1, 2), [1.12, 2.88]);
  assert.equal(looksAt(0, 8).length, 5);
  assert.ok(looksAt(4, 1).every((t) => t > 4 && t < 5));
});

test("a head that moves counts with every place it was in; one seen now and then doesn't", () => {
  const p = facePath([[face(0.3, 0.2, 0.2, 0.2)], [face(0.4, 0.25, 0.2, 0.2)]]);
  assert.ok(Math.abs(p.x - 0.3) < 1e-9 && Math.abs(p.w - 0.3) < 1e-9 && Math.abs(p.h - 0.25) < 1e-9);
  assert.equal(facePath([[], [], [face(0.3, 0.2, 0.2, 0.2)]]), null);
  assert.equal(facePath([]), null);
});

test("the framings are the template's own", async () => {
  const on = [true, true, true, false, true];
  const beats = ["f0", "f0", "f0", null, "f0"].map((media) => ({ media }));
  assert.deepEqual(framings(beats, on, true), ["far", "punch", "far", null, "far"]);
  assert.deepEqual(framings(beats, on, false), ["first", "part", "mid", null, "first"]);
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(html, /near\.from : close \? 1\.22 : 1\.0 \}, \{ scale: near \? near\.to : close \? 1\.25 : 1\.03/);
  assert.match(html, /near\.from : close \? 1\.12 : 1\.02 \}, \{ scale: near \? near\.to : close \? 1\.17 : 1\.07/);
  assert.match(html, /\.talk \.cap \{ top: 80%; \}/);
  assert.match(html, /\.card\.high \{ top: calc\(var\(--unit\) \* 7\); \}/);
});

test("the captions' place follows the frame and the film bars", () => {
  assert.equal(talkBand(1080, 1920, "bold")[0], 0.8);
  assert.ok(talkBand(1920, 1080, "bold")[1] < 0.95);
  assert.ok(talkBand(1080, 1080, "cinematic")[1] < 0.91);
});

test("an upright selfie in a square frame: one crop, the line higher, the near framing not as near", () => {
  const beats = look(spec(1080, 1080, [beat(), beat({ from: 4 }), beat({ from: 8, onScreen: "" }), { visual: "end", seconds: 3 }]));
  assert.equal(new Set(beats.slice(0, 3).map((b) => JSON.stringify(b.crop))).size, 1);
  assert.equal(beats[0].high, true);
  assert.equal(beats[2].high, undefined);
  assert.ok(beats[1].framing.from < 1.22 && beats[1].framing.from >= 1.12);
  assert.equal(beats[3].framing, undefined);
  // The mouth is above the captions in both framings.
  for (const b of beats.slice(0, 2)) {
    const mouth = ((0.19 + 0.78 * 0.36) * (16 / 9) - b.crop.y * (16 / 9 - 1) - b.focusY) * b.framing.to + b.focusY;
    assert.ok(mouth < 0.79, `mouth at ${mouth}`);
  }
});

test("a face high in the frame leaves room under it for the line", () => {
  const beats = look(spec(1080, 1080, [beat()]), [face(0.42, 0.07, 0.15, 0.27)], [1920, 1080]);
  assert.ok(beats[0].under > 0.3 && beats[0].under < 0.6);
  // Cut to a square, the clip is centred on the speaker.
  assert.ok(Math.abs(beats[0].focusX - 0.5) < 0.05);
});

test("across, Pulse's aim stays while it holds the whole head; half a head brings the speaker to the middle", () => {
  const at = (focusX) => look(spec(1080, 1920, [beat({ focusX, focusY: 0.4 })]), [face(0.62, 0.2, 0.14, 0.25)], [1920, 1080])[0];
  assert.equal(at(0.72).crop.x, 0.72);
  assert.ok(Math.abs(at(0.6).focusX - 0.5) < 0.1);
  // Aimed at something else, with nobody in the frame: that was the point.
  assert.equal(at(0.2).crop, undefined);
});

test("a wide frame's line beside the speaker is left alone; one that runs into the face comes down", () => {
  assert.ok(lineReach("Why our bread costs more", false, 1920, 1080) < 0.45);
  const middle = [face(0.42, 0.07, 0.15, 0.3)];
  assert.equal(look(spec(1920, 1080, [beat()]), middle, [1920, 1080])[0].above, undefined);
  assert.ok(Number.isFinite(look(spec(1920, 1080, [beat()]), [face(0.15, 0.2, 0.2, 0.4)], [1920, 1080])[0].above));
});

test("a small face in a scene, a photo and a beat nobody looked at keep their framing", () => {
  const full = spec(1080, 1920, [beat(), beat({ media: "p0", visual: "photo", recipe: "drift" })]);
  assert.deepEqual(look(full, [face(0.4, 0.3, 0.06, 0.08)]), full.data.beats);
  assert.deepEqual(look(full, []), full.data.beats);
});

test("a Look, a pattern or a failed reading leaves the video as it was", async () => {
  const dir = await mkdtemp(join(tmpdir(), "clip-room-"));
  const never = { run: async () => assert.fail("nobody should look") };
  for (const data of [{ look: "kinetic-type" }, { look: "analog-film", pattern: "encore" }, { pattern: "encore" }]) {
    const full = spec(1080, 1920, [beat()], data);
    assert.equal(await directorClips(full, dir, never), full);
  }
  const full = spec(1080, 1080, [beat()]);
  const said = [];
  assert.equal(await directorClips(full, dir, { model: async () => "m", log: (s) => said.push(s), run: async () => { throw new Error("no ffmpeg"); } }), full);
  assert.match(said[0], /framing stays/);
  const read = await directorClips(full, dir, { model: async () => "m", run: async (cmd, args) => (cmd === "ffmpeg" ? "" : JSON.stringify(Object.fromEntries(args.slice(2).map((p) => [p, { w: 540, h: 960, faces: SELFIE }])))) });
  assert.ok(read.data.beats[0].framing);
});

test("in a Look with the Director's own card the line stays on top and clear of its captions", () => {
  const beats = look(spec(1080, 1920, [beat(), beat({ from: 4 })], { look: "analog-film", captionSkin: "mono" }));
  assert.ok(beats.every((b) => b.framing && b.under === undefined && b.high === undefined));
  assert.ok(beats[1].framing.from < 1.22, "nearer, the chin would stand behind the captions");
});

test("the lines of one clip share one place when they can", () => {
  const three = "Every loaf of this rye rests overnight here";
  const beats = look(spec(1080, 1920, [beat({ onScreen: "Fresh rye" }), beat({ from: 4, onScreen: three })]), [face(0.3, 0.12, 0.42, 0.33)]);
  assert.ok(beats[1].under > 0, "the long line goes under the chin");
  assert.ok(beats[0].under > 0, "and takes the short one along");
  // Nobody's chin is low enough for that in a close shot: each line keeps its own place.
  const close = look(spec(1080, 1920, [beat({ onScreen: "Fresh rye" }), beat({ from: 4, onScreen: three })]), [face(0.2, 0.22, 0.6, 0.42)]);
  assert.equal(close[0].under, undefined);
});
