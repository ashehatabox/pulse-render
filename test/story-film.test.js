import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeSpec } from "../src/spec.js";
import { beatVideos } from "../src/build.js";
import { applyClipEdits, cleanCrop, clipEdits, editArgs, editFilter, editWindow, expandStoryFilm, withEdits, STORY_CUTS } from "../src/story-film.js";

const raw = (story, extra = {}) => ({
  version: 1,
  template: "director",
  size: "9:16",
  durationSeconds: 30,
  media: [
    { id: "i0", kind: "image" },
    { id: "f1", kind: "video" },
    { id: "f2", kind: "video" },
    { id: "f3", kind: "video" },
    { id: "p3", kind: "image" },
  ],
  data: { pattern: "story-film", story, ...extra },
});

const story = {
  intro: { media: "i0", kicker: "Brand · Season", onScreen: "Winter, *softly*.", voiceover: "Some things, you feel before you see them." },
  scenes: [
    { media: "f1", name: "First Item", line: "Soft from the *first* wear.", voiceover: "The First Item. Soft from the first wear.", move: "track", crop: { x: 0.6, y: 0.35, scale: 1.6 } },
    { media: "f2", name: "Second Item", line: "A layer for the *cold* walk.", voiceover: "The Second Item. A layer for the cold walk.", move: "push-in" },
    { media: "f3", name: "Third Item", line: "Made for *slow* evenings.", voiceover: "The Third Item. Made for slow evenings.", move: "pull-back", from: 3.5, reverse: true },
  ],
  callback: { onScreen: "Fall / Winter *2026*", voiceover: "First. Second. Third." },
};

test("story film: the plan's short form becomes intro, scenes, callback and end", () => {
  const spec = expandStoryFilm(normalizeSpec(raw(story)));
  const b = spec.data.beats;
  assert.deepEqual(b.map((x) => x.recipe), ["macro", "footage", "footage", "footage", "statement", "end"]);
  assert.equal(b[1].kicker, "First Item");
  assert.equal(b[1].onScreen, "Soft from the *first* wear.");
  assert.equal(b[4].kicker, "First Item · Second Item · Third Item");
  assert.deepEqual(b.slice(1, 5).map((x) => x.transition), ["zoom", "whip", "blackout", "zoom"]);
  assert.equal(b[0].transition, undefined);
  assert.equal(b[0].start, 0);
  assert.equal(b[2].start, 9.8);
  assert.equal(spec.durationSeconds, b.at(-1).start + b.at(-1).seconds);
  assert.deepEqual(b[1].crop, { x: 0.6, y: 0.35, scale: 1.6 });
  assert.equal(b[3].reverse, true);
  assert.equal(b[3].from, 3.5);
});

test("story film: no two cuts in a row are the same", () => {
  const four = { ...story, scenes: [...story.scenes, { media: "p3", name: "Fourth", line: "x", move: "arc" }] };
  const b = expandStoryFilm(normalizeSpec(raw(four))).data.beats;
  const cuts = b.map((x) => x.transition).filter(Boolean);
  for (let i = 1; i < cuts.length; i += 1) assert.notEqual(cuts[i], cuts[i - 1]);
  assert.ok(cuts.every((c) => STORY_CUTS.includes(c)));
});

test("story film: a scene with a photo is the free setup, a Director photo shot", () => {
  const s = { ...story, scenes: [story.scenes[0], { media: "p3", name: "Third Item", line: "Made for *slow* evenings." }] };
  const b = expandStoryFilm(normalizeSpec(raw(s))).data.beats;
  assert.equal(b[2].visual, "photo");
  assert.equal(b[2].recipe, "drift");
  assert.equal(b[2].from, undefined);
});

test("story film: each scene needs its own camera move, and a clip or photo", () => {
  const same = { ...story, scenes: story.scenes.map((s) => ({ ...s, move: "Push-in" })) };
  assert.throws(() => expandStoryFilm(normalizeSpec(raw(same))), /own camera move/);
  const none = { ...story, scenes: [{ media: "nope", name: "x", line: "y" }] };
  assert.throws(() => expandStoryFilm(normalizeSpec(raw(none))), /no clip or photo/);
  assert.throws(() => expandStoryFilm(normalizeSpec(raw({ ...story, scenes: [] }))), /1 to 4 scenes/);
});

test("story film: other videos and plans with their own beats are left alone", () => {
  const own = normalizeSpec(raw(story, { beats: [{ start: 0, seconds: 3, recipe: "statement" }] }));
  assert.equal(expandStoryFilm(own), own);
  const other = normalizeSpec({ ...raw(story), data: { pattern: "catalog", story } });
  assert.equal(expandStoryFilm(other), other);
});

test("clip edits: only footage beats that ask for a reframe or reverse", () => {
  const spec = expandStoryFilm(normalizeSpec(raw(story)));
  const edits = clipEdits(spec);
  assert.deepEqual(edits.map((e) => [e.beat, e.media, e.id, e.reverse, !!e.crop]), [[1, "f1", "f1-e1", false, true], [3, "f3", "f3-e3", true, false]]);
  assert.equal(cleanCrop({ scale: 1 }), null);
  assert.deepEqual(cleanCrop({ x: 2, y: -1, scale: 9 }), { x: 1, y: 0, scale: 3 });
});

test("clip edits: the filter reframes inside the frame, fills the size, and reverses last", () => {
  const f = editFilter(1080, 1920, { crop: { x: 0.6, y: 0.35, scale: 1.6 }, reverse: true });
  assert.match(f, /^crop=iw\/1\.6:ih\/1\.6:'min\(max\(iw\*0\.6-ow\/2,0\),iw-ow\)':'min\(max\(ih\*0\.35-oh\/2,0\),ih-oh\)'/);
  assert.match(f, /scale=1080:1920:force_original_aspect_ratio=increase/);
  assert.ok(f.indexOf("reverse") > f.indexOf("fps=30"));
  assert.ok(f.endsWith("format=yuv420p"));
  assert.doesNotMatch(editFilter(1080, 1920, {}), /reverse|unsharp|^crop=iw/);
});

test("clip edits: the window keeps a lead before a forward beat and spare footage after it", () => {
  assert.deepEqual(editWindow({ from: 2, seconds: 5, reverse: false }), { start: 1.75, length: 7.25, from: 0.25 });
  assert.deepEqual(editWindow({ from: 0, seconds: 5, reverse: false }), { start: 0, length: 7, from: 0 });
  assert.deepEqual(editWindow({ from: 3.5, seconds: 6, reverse: true }), { start: 3.5, length: 8, from: 0 });
  const args = editArgs("in.mp4", "out.mp4", { from: 2, seconds: 5, reverse: false, crop: null }, 1080, 1920);
  assert.deepEqual(args.slice(3, 9), ["-ss", "1.75", "-t", "7.25", "-i", "in.mp4"]);
  assert.ok(args.includes("-an"));
});

test("clip edits: edited beats play their own file; unused clips are dropped", () => {
  const spec = expandStoryFilm(normalizeSpec(raw(story)));
  const next = withEdits(spec, clipEdits(spec));
  const b = next.data.beats;
  assert.equal(b[1].media, "f1-e1");
  assert.equal(b[1].from, 0);
  assert.equal(b[1].crop, undefined);
  assert.equal(b[3].media, "f3-e3");
  assert.equal(b[3].reverse, undefined);
  assert.deepEqual(next.media.map((m) => m.id), ["i0", "f2", "p3", "f1-e1", "f3-e3"]);
  const html = beatVideos({ ...next, files: { "f1-e1": "a.mp4", f2: "b.mp4", "f3-e3": "c.mp4" } });
  assert.match(html, /id="bv1" class="vid clip" src="a\.mp4"/);
  assert.match(html, /id="bv3" class="vid clip" src="c\.mp4"/);
});

test("clip edits: files are made with ffmpeg and served from disk to the build", async () => {
  const spec = expandStoryFilm(normalizeSpec(raw(story)));
  const calls = [];
  const fetched = [];
  const fetchImpl = async (url) => {
    fetched.push(url);
    return new Response("clip", { headers: { "content-type": "video/mp4" } });
  };
  const urls = { i0: "u/i0", f1: "u/f1", f2: "u/f2", f3: "u/f3", p3: "u/p3" };
  const { tmpdir } = await import("node:os");
  const r = await applyClipEdits(spec, urls, fetchImpl, tmpdir(), { run: async (cmd, a) => calls.push([cmd, a.at(-1)]), readFile: async () => Buffer.from("made") });
  assert.equal(calls.length, 2);
  assert.ok(calls.every(([cmd]) => cmd === "ffmpeg"));
  assert.deepEqual(fetched, ["u/f1", "u/f3"]);
  assert.deepEqual(Object.keys(r.mediaUrls).sort(), ["f1-e1", "f2", "f3-e3", "i0", "p3"]);
  assert.equal(await (await r.fetchImpl(r.mediaUrls["f1-e1"])).text(), "made");
  assert.equal(await (await r.fetchImpl("u/f2")).text(), "clip");
  assert.equal(urls.f1, "u/f1");
  // Nothing to edit: everything comes back as it was.
  const plain = normalizeSpec({ ...raw(story), data: { beats: [{ start: 0, seconds: 3, media: "f2", recipe: "footage" }] } });
  const same = await applyClipEdits(plain, urls, fetchImpl, tmpdir());
  assert.equal(same.spec, plain);
  assert.equal(same.fetchImpl, fetchImpl);
});
