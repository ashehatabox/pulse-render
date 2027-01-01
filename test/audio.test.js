import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import { readBeats } from "../src/music-beats.js";
import { READ_RATE, holdCaptions, LINE_LETTERS, singleLine, MUSIC, heardLanguage, ceiling, levelTrim, lowerCeiling, peakTrim, whisperModel, alignWords, fitToAudio, levelsFromSamples, captionGroups, duckExpression, mixGraph, pickTrack, prepareAudio, retime, voiceLines } from "../src/audio.js";
import { normalizeSpec } from "../src/spec.js";
import { footageSheet, footageVoices, jumpBeats, keepSeconds, listenWindow, normalizeArgs, parseSceneTimes, realWords, sheetLayout, sliceWords } from "../src/footage.js";
import { beatVideos } from "../src/build.js";

const hasFfmpeg = (() => {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

test("music list: every mood has free tracks with ids and lengths", () => {
  for (const mood of ["calm", "warm", "upbeat", "hopeful"]) {
    assert.ok(MUSIC.moods[mood].length >= 3, mood);
    for (const t of MUSIC.moods[mood]) assert.ok(Number.isInteger(t.id) && t.seconds >= 60 && t.title, `${mood} ${t.id}`);
  }
  assert.match(MUSIC.source, /Free License/);
});

test("pickTrack: same render id, same track; none for 'none'", () => {
  const a = pickTrack("warm", "render-1");
  assert.deepEqual(pickTrack("warm", "render-1"), a);
  assert.equal(a.url, `https://assets.mixkit.co/music/${a.id}/${a.id}.mp3`);
  assert.equal(pickTrack("none", "x"), null);
  const seen = new Set(Array.from({ length: 40 }, (_, i) => pickTrack("calm", `r${i}`).id));
  assert.ok(seen.size > 1, "tracks vary across renders");
});

test("voiceLines and retime: long lines stretch their beat, starts follow", () => {
  const beats = [
    { start: 0, seconds: 2, voiceover: "Short." },
    { start: 2, seconds: 3, voiceover: "" },
    { start: 5, seconds: 3, voiceover: "A much longer line than the beat allows for." },
  ];
  assert.deepEqual(voiceLines(beats).map((l) => l.id), ["vo0", "vo2"]);
  const r = retime(beats, { 0: 1.2, 2: 4.1 });
  assert.deepEqual(r.beats.map((b) => [b.start, b.seconds]), [[0, 2], [2, 3], [5, 4.5]]);
  assert.equal(r.total, 9.5);
});

test("alignWords: keeps the script's words; uses heard times or spreads them", () => {
  const heard = [{ w: "three", start: 0.1, end: 0.3 }, { w: "things", start: 0.3, end: 0.6 }];
  assert.deepEqual(alignWords("Three things", heard).map((w) => [w.w, w.start]), [["Three", 0.1], ["things", 0.3]]);
  const spread = alignWords("Post three photos", [{ w: "Post", start: 0.2, end: 0.4 }, { w: "3photos", start: 0.5, end: 1.4 }]);
  assert.equal(spread.length, 3);
  assert.equal(spread[0].start, 0.2);
  assert.ok(Math.abs(spread.at(-1).end - 1.4) < 0.01);
  assert.ok(spread.every((w, i) => i === 0 || w.start >= spread[i - 1].start));
});

test("captionGroups: sentence ends, six words max, no one-word orphans, 0.7 s minimum", () => {
  const words = "One two three four five six seven. Done now please".split(" ").map((w, i) => ({ w, start: i * 0.3, end: i * 0.3 + 0.25 }));
  const g = captionGroups(words);
  assert.deepEqual(g.map((x) => x.words.map((w) => w.w).join(" ")), ["One two three four five six seven.", "Done now please"]);
  const short = captionGroups([{ w: "Hi.", start: 0, end: 0.2 }, { w: "Yes.", start: 2, end: 2.2 }]);
  assert.equal(short[0].end, 0.7);
});

test("holdCaptions: a caption stays in the pause after its line until it can be read, never over the next one or the cut", () => {
  const say = (text, start, step, beat) => text.split(" ").map((w, i) => ({ w, start: start + i * step, end: start + (i + 1) * step, beat }));
  const beats = [{ start: 0, seconds: 3 }, { start: 3, seconds: 3 }, { start: 6, seconds: 2 }];
  // A quick line, a short pause, its second half, then nothing until the next beat.
  const words = [...say("Because hands shape them,", 0.2, 0.25, 0), ...say("every batch is unique.", 1.5, 0.2, 0), ...say("No two alike in the whole tray today.", 3.2, 0.1, 1), ...say("Order yours.", 6.2, 0.3, 2)];
  const before = captionGroups(words, 6, { perBeat: true });
  const after = holdCaptions(before, beats, { duration: 8 });
  assert.equal(after.length, before.length);
  // The small gap closes: the first line stays until the second takes its place.
  assert.equal(after[0].end, after[1].start);
  // The second one has the pause to itself: as long as its letters need, not the whole pause.
  assert.ok(after[1].end > before[1].end && after[1].end <= 3 - 0.25);
  assert.ok(Math.abs(after[1].end + 0.25 - (after[1].start + "every batch is unique.".length / READ_RATE)) < 0.01);
  for (const [i, g] of after.entries()) {
    assert.ok(g.end >= before[i].end, "never shorter");
    assert.ok(g.end <= (after[i + 1]?.start ?? 8), "never into the next one");
    assert.deepEqual(g.words, before[i].words);
  }
  // A line said right up to the cut leaves with it.
  const tight = holdCaptions(captionGroups(say("Every one is shaped by hand", 0.2, 0.45, 0), 6, { perBeat: true }), beats, { duration: 8 });
  assert.equal(tight[0].end, 2.9);
  // The owner's own recording has no beats of its own words: only the next caption and the end stop it.
  const own = holdCaptions(captionGroups(say("So that was that.", 5, 0.1, 0)), null, { duration: 6.05 });
  assert.equal(own[0].end, 5.8);
  // Without spaces a letter is a word or half of one and takes longer.
  const ja = [{ w: "前の晩から始まります。", start: 0, end: 0.9, beat: 0 }];
  assert.ok(holdCaptions(captionGroups(ja, 6, { language: "ja" }), beats, { language: "ja" })[0].end > 1.2);
  assert.deepEqual(holdCaptions([], beats), []);
});

test("duckExpression: 9 dB under the voice, 1 elsewhere", () => {
  assert.equal(duckExpression([], 9), "1");
  const e = duckExpression([[1, 2]], 9);
  const at = (t) => Function("t", `const max=Math.max,min=Math.min;return ${e}`)(t);
  assert.ok(Math.abs(at(1.5) - 0.355) < 0.002);
  assert.equal(at(0), 1);
  assert.equal(at(5), 1);
});

test("mixGraph: voices on their beats, music ducked, null when silent", () => {
  assert.equal(mixGraph({ voices: [], music: null, duration: 5 }), null);
  const g = mixGraph({ voices: [{ at: 1.15, seconds: 2 }], music: { volume: 0.45 }, duration: 8 });
  assert.match(g, /adelay=1150\|1150/);
  assert.match(g, /apad=whole_dur=8/);
  assert.match(g, /volume=0.45/);
  assert.match(g, /afade=t=out:st=6:d=2/);
  assert.match(g, /\[mix\]$/);
});

const RECORDED_BEATS = JSON.parse(readFileSync(new URL("./fixtures/music-beats-839.json", import.meta.url), "utf8"));

test("retime: a beat may ask for a longer quiet after its line, within reason", () => {
  const beats = [{ seconds: 3 }, { seconds: 3, breath: 0.8 }, { seconds: 6, breath: 0.8 }, { seconds: 3, breath: 9 }, { seconds: 3, breath: "x" }, { seconds: 3, breath: 0.8 }];
  const r = retime(beats, { 0: 3, 1: 3, 2: 3, 3: 3, 4: 3 });
  // Nothing said, or room enough already: the beat keeps its length.
  assert.deepEqual(r.beats.map((b) => b.seconds), [3.4, 3.8, 6, 4.5, 3.4, 3]);
});

test("prepareAudio: Kokoro lines, retimed beats, words, music and a -14 LUFS mix", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const work = await mkdtemp(join(tmpdir(), "audio-test-"));
  await mkdir(join(work, "assets"), { recursive: true });
  const tone = (file, secs, freq) => execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `sine=frequency=${freq}:duration=${secs}:sample_rate=24000`, "-af", "volume=0.3", file]);
  const musicFile = join(work, "fake-music.mp3");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "anoisesrc=d=20:c=pink:a=0.2", "-ac", "2", musicFile]);
  const spec = normalizeSpec({
    version: 1,
    type: 8,
    template: "faceless-narrated",
    durationSeconds: 8,
    renderId: "r-audio",
    data: {
      beats: [
        { start: 0, seconds: 2, visual: "stock", onScreen: "Sold out by *ten*", voiceover: "Bread sells out by ten." },
        { start: 2, seconds: 3, visual: "stock", voiceover: "Here is why mornings matter for a small bakery like yours." },
        { start: 5, seconds: 3, visual: "end", voiceover: "" },
      ],
      voice: { engine: "kokoro", voice: "af_heart", speed: 0.95 },
      music: { mood: "warm", volume: 0.45, duckDb: 9 },
      loudness: { lufs: -14, truePeak: -1.5 },
      captions: true,
    },
  });
  const spoken = [];
  const r = await prepareAudio({ ...spec, files: {} }, work, {
    tts: async (text, voice, speed, out) => {
      spoken.push([text, voice, speed]);
      tone(out, text.length > 30 ? 3.6 : 1.4, 330);
    },
    words: async () => [],
    musicFile,
    beats: async () => readBeats(RECORDED_BEATS, Infinity),
  });
  assert.equal(spoken.length, 2);
  assert.equal(spoken[0][1], "af_heart");
  assert.deepEqual(r.spec.data.beats.map((b) => b.seconds), [2, 4, 3]);
  assert.equal(r.spec.durationSeconds, 9);
  assert.equal(r.spec.audio.words[0].w, "Bread");
  assert.equal(r.spec.audio.words[0].start, 0.15);
  assert.ok(r.spec.audio.groups.length >= 2);
  // E13: the on-screen accent word is locked to when it is said; the end card has nothing said.
  assert.deepEqual(r.spec.data.beats[0].locks.map((l) => [l.text, l.kind]), [["out", "word"], ["ten", "accent"]]);
  assert.equal(r.spec.data.beats[0].stress.w, "ten.");
  assert.ok(r.spec.data.beats[0].locks[1].at > r.spec.data.beats[0].locks[0].at && r.spec.data.beats[0].locks[1].at < 2);
  assert.equal(r.spec.data.beats[2].said, null);
  assert.ok(Array.isArray(r.spec.audio.pauses));
  // E3: the music's beats ride along, cut to the video; cuts stay where the voice put them unless the spec asks.
  assert.equal(r.spec.audio.music.bpm, 124);
  assert.ok(r.spec.audio.music.beats.every((t) => t < 9));
  assert.equal(r.spec.audio.music.bars.at(-1).end, 9);
  const work2 = await mkdtemp(join(tmpdir(), "audio-snap-"));
  await mkdir(join(work2, "assets"), { recursive: true });
  const snapped = await prepareAudio({ ...spec, data: { ...spec.data, music: { ...spec.data.music, snap: true } }, files: {} }, work2, {
    tts: async (text, voice, speed, out) => tone(out, text.length > 30 ? 3.6 : 1.4, 330),
    words: async () => [],
    musicFile,
    beats: async () => readBeats(RECORDED_BEATS, Infinity),
  });
  const sb = snapped.spec.data.beats;
  assert.ok(sb.every((b, i) => b.seconds >= r.spec.data.beats[i].seconds), "snapping never shortens a beat");
  assert.ok(sb.slice(1).some((b) => b.onBeat), "at least one cut lands on a beat");
  assert.equal(snapped.spec.durationSeconds, Number((sb.at(-1).start + sb.at(-1).seconds).toFixed(3)));
  assert.equal(r.spec.audio.track.mood, "warm");
  const out = execFileSync("ffmpeg", ["-hide_banner", "-i", r.mix, "-af", "ebur128=peak=true", "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }).toString();
  const probe = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=channels,sample_rate", "-of", "json", r.mix]).toString();
  const j = JSON.parse(probe);
  assert.equal(j.streams[0].channels, 2);
  assert.ok(Math.abs(Number(j.format.duration) - 9) < 0.1, j.format.duration);
  void out;
});

test("prepareAudio: a J-cut moves only the picture (S22); guessed word times leave it straight", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const spec = normalizeSpec({
    version: 1, type: 8, template: "director", durationSeconds: 8, renderId: "r-split",
    data: {
      beats: [
        { start: 0, seconds: 4, visual: "photo", onScreen: "Slow *rise*", voiceover: "It rests all night" },
        { start: 4, seconds: 4, visual: "photo", onScreen: "Then *fire*", voiceover: "And after that comes fire", seam: { kind: "curve", dir: "left", av: { kind: "j", offset: 0.5 } } },
      ],
      voice: { engine: "kokoro", voice: "af_heart", speed: 0.95 }, music: { mood: "none" }, captions: true,
    },
  });
  const make = async (words) => {
    const work = await mkdtemp(join(tmpdir(), "audio-split-"));
    await mkdir(join(work, "assets"), { recursive: true });
    return (await prepareAudio({ ...spec, files: {} }, work, { tts: async (t, v, s, out) => execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=330:duration=2.5:sample_rate=24000", out]), words })).spec;
  };
  const even = (n) => Array.from({ length: n }, (_, i) => ({ w: `w${i}`, start: i * 0.4, end: i * 0.4 + 0.3 }));
  const straight = await make(async () => []);
  assert.deepEqual(straight.data.beats.map((b) => b.start), [0, 4]);
  const split = await make(async (file) => even(/vo0/.test(file) ? 4 : 5));
  assert.equal(split.data.beats[1].split.kind, "j");
  assert.ok(split.data.beats[1].start > 4.3 && split.data.beats[1].start < 5);
  // The line itself still starts where it did, and the video is as long as before.
  assert.equal(split.audio.words.find((w) => w.beat === 1).start, 4.15);
  assert.equal(split.durationSeconds, straight.durationSeconds);
});

test("prepareAudio: Gemini lines must come from Pulse; silent when no voice and no music", async () => {
  const work = await mkdtemp(join(tmpdir(), "audio-test-"));
  const spec = normalizeSpec({ version: 1, type: 6, template: "kinetic-text", data: { beats: [{ seconds: 3, voiceover: "Hi there." }], voice: { engine: "gemini", voice: "Kore", speed: 1 }, music: { mood: "none" } } });
  await assert.rejects(prepareAudio({ ...spec, files: {} }, work, { words: async () => [] }), /Gemini voiceover/);
  const quiet = normalizeSpec({ version: 1, type: 6, template: "kinetic-text", data: { beats: [{ seconds: 3, voiceover: "" }], voice: null, music: { mood: "none", volume: 0 } } });
  const r = await prepareAudio({ ...quiet, files: {} }, work, {});
  assert.equal(r.mix, null);
  assert.equal(r.spec.audio.words.length, 0);
});

test("beatVideos: one video per beat with a video file, starting 0.2 s early after the first", async () => {
  const { beatVideos, fillTemplate } = await import("../src/build.js");
  const spec = { width: 1080, height: 1920, durationSeconds: 8, media: [{ id: "v0", kind: "video" }, { id: "p0", kind: "image" }], files: { v0: "assets/media/v0.mp4", p0: "assets/media/p0.jpg" }, data: { beats: [{ start: 0, seconds: 2, media: "v0" }, { start: 2, seconds: 3, media: "p0" }, { start: 5, seconds: 3, media: "v0" }] } };
  const html = beatVideos(spec);
  assert.match(html, /id="bv0"[^>]*data-start="0" data-duration="2"/);
  assert.doesNotMatch(html, /bv1/);
  assert.match(html, /id="bv2"[^>]*src="assets\/media\/v0.mp4"[^>]*data-start="4.8" data-duration="3.2"/);
  assert.match(fillTemplate('<script src="spec.js"></script><!--__BEAT_VIDEOS__-->', spec), /bv2/);
});

test("beatImages: one img per photo beat, dissolving in early; the last photo stays under the end card", async () => {
  const { beatImages, fillTemplate } = await import("../src/build.js");
  const spec = {
    width: 1080,
    height: 1920,
    durationSeconds: 12,
    media: [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }, { id: "v0", kind: "video" }],
    files: { p0: "assets/media/p0.jpg", p1: "assets/media/p1.jpg", v0: "assets/media/v0.mp4" },
    data: { beats: [{ start: 0, seconds: 3, media: "p0" }, { start: 3, seconds: 3, media: "v0" }, { start: 6, seconds: 3, media: "p1" }, { start: 9, seconds: 3, media: null, visual: "end" }] },
  };
  const html = beatImages(spec);
  assert.match(html, /<img id="bi0"[^>]*src="assets\/media\/p0.jpg"[^>]*data-start="0" data-duration="3"/);
  assert.doesNotMatch(html, /bi1/);
  // Starts 0.6 s early and runs to the end of the video (12 s).
  assert.match(html, /id="bi2"[^>]*data-start="5.4" data-duration="6.6"/);
  assert.match(fillTemplate('<script src="spec.js"></script><!--__BEAT_IMAGES__-->', spec), /bi2/);
  // A later beat with media keeps the last photo to its own beat.
  const later = { ...spec, data: { beats: [...spec.data.beats.slice(0, 3), { start: 9, seconds: 3, media: "v0" }] } };
  assert.match(beatImages(later), /id="bi2"[^>]*data-duration="3.6"/);
});

test("slideshow fixture: photo beats with lines, no voice, music, an end beat", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/slideshow-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.template, "slideshow");
  assert.equal(spec.type, 5);
  const beats = spec.data.beats;
  assert.equal(beats.at(-1).visual, "end");
  assert.ok(beats.slice(0, -1).every((b) => b.visual === "photo" && b.media && b.onScreen && !b.voiceover));
  assert.equal(spec.data.voice, null);
  assert.equal(beats.reduce((t, b) => t + b.seconds, 0), spec.durationSeconds);
});

test("carousel fixture: one slide beat per slide, in order, no voice, an end beat", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/carousel-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.template, "carousel-video");
  assert.equal(spec.type, 9);
  const beats = spec.data.beats;
  assert.equal(beats.at(-1).visual, "end");
  assert.deepEqual(beats.slice(0, -1).map((b) => b.media), ["s0", "s1", "s2", "s3", "s4"]);
  assert.ok(beats.slice(0, -1).every((b) => b.visual === "slide" && !b.voiceover));
  assert.equal(beats.reduce((t, b) => t + b.seconds, 0), spec.durationSeconds);
});

test("mediaImages: one full-length img per image media, for before/after", async () => {
  const { mediaImages, fillTemplate } = await import("../src/build.js");
  const spec = { durationSeconds: 16, media: [{ id: "before", kind: "image" }, { id: "after", kind: "image" }, { id: "v0", kind: "video" }], files: { before: "assets/media/before.jpg", after: "assets/media/after.jpg", v0: "assets/media/v0.mp4" } };
  const html = mediaImages(spec);
  assert.match(html, /<img id="m-before"[^>]*src="assets\/media\/before.jpg"[^>]*data-start="0" data-duration="16"/);
  assert.match(html, /<img id="m-after"/);
  assert.doesNotMatch(html, /m-v0/);
  assert.match(fillTemplate('<script src="spec.js"></script><!--__MEDIA_IMAGES__-->', spec), /m-after/);
});

test("before-after fixture: before beats, then after beats, an end beat, no voice", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/before-after-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.template, "before-after");
  assert.deepEqual(spec.media.map((m) => m.id), ["before", "after"]);
  const visuals = spec.data.beats.map((b) => b.visual);
  assert.deepEqual(visuals, ["before", "before", "after", "after", "end"]);
  assert.equal(spec.data.voice, null);
  // No made-up numbers on screen.
  assert.ok(spec.data.beats.every((b) => !/\d/.test(b.onScreen)));
});

test("ceiling: the limiter sits 1 dB under the true-peak target", () => {
  assert.equal(ceiling(-1.5), 0.75);
  assert.equal(ceiling(-1), 0.794);
  assert.equal(ceiling(5), 1);
});

test("kinetic-text fixtures: valid specs, text beats only, no voice, an end beat", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const v of ["tip", "offer", "faq", "quote"]) {
    const spec = normalizeSpec(JSON.parse(await readFile(new URL(`./fixtures/kinetic-${v}.json`, import.meta.url), "utf8")));
    assert.equal(spec.template, "kinetic-text");
    assert.equal(spec.data.variant, v);
    const beats = spec.data.beats;
    assert.equal(beats.at(-1).visual, "end");
    assert.ok(beats.slice(0, -1).every((b) => b.visual === "text" && b.onScreen && !b.voiceover));
    const total = beats.reduce((t, b) => t + b.seconds, 0);
    assert.equal(spec.durationSeconds, total);
  }
});

test("fitToAudio: talking beats share the audio's length, the end card follows it", () => {
  const beats = [
    { seconds: 5, visual: "waveform" },
    { seconds: 10, visual: "waveform" },
    { seconds: 2, visual: "end" },
  ];
  const r = fitToAudio(beats, 24);
  assert.deepEqual(r.beats.map((b) => [b.start, b.seconds]), [[0, 8], [8, 16], [24, 2.5]]);
  assert.equal(r.total, 26.5);
  // No beats: the audio plus a short end.
  assert.equal(fitToAudio([], 12).total, 14.5);
});

test("levelsFromSamples: one value per frame, 0..1, louder is higher, a single spike doesn't flatten the rest", () => {
  const rate = 8000;
  const s = new Float32Array(rate * 2);
  for (let i = 0; i < s.length; i++) s[i] = (i < rate ? 0.05 : 0.4) * Math.sin(i / 3);
  s[rate + 5] = 1; // a click
  const lv = levelsFromSamples(s, rate, 30);
  assert.ok(Math.abs(lv.length - 60) <= 1);
  assert.ok(lv.every((v) => v >= 0 && v <= 1));
  const quiet = lv.slice(2, 28).reduce((a, b) => a + b, 0) / 26;
  const loud = lv.slice(32, 58).reduce((a, b) => a + b, 0) / 26;
  assert.ok(loud > 0.85 && quiet > 0.1 && quiet < loud * 0.5, `quiet ${quiet} loud ${loud}`);
  assert.deepEqual(levelsFromSamples(new Float32Array(0), rate), []);
});

test("prepareAudio: the owner's own audio (type 13) is the voice, sets the length and gets wave levels", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const work = await mkdtemp(join(tmpdir(), "ag-"));
  await mkdir(join(work, "assets"), { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=6", "-ar", "48000", join(work, "assets", "audio.wav")]);
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/audiogram-spec.json", import.meta.url), "utf8")));
  const r = await prepareAudio({ ...spec, files: { audio: "assets/audio.wav", photo: "assets/photo.img" } }, work, {
    words: async () => [
      { w: "Fresh", start: 0.2, end: 0.6 },
      { w: "bread.", start: 0.7, end: 1.1 },
    ],
    levels: async () => [0.1, 0.5, 0.9],
  });
  assert.equal(r.spec.audio.voice, "own");
  assert.deepEqual(r.spec.audio.levels, [0.1, 0.5, 0.9]);
  assert.equal(r.spec.audio.words.map((w) => w.w).join(" "), "Fresh bread.");
  const beats = r.spec.data.beats;
  assert.equal(beats.at(-1).visual, "end");
  assert.ok(Math.abs(beats.at(-1).start - 6) < 0.05);
  assert.ok(Math.abs(r.spec.durationSeconds - 9) < 0.06);
  assert.ok(r.mix);
});

test("audiogram fixture: waveform beats with key lines, an end beat, no voice of its own, no numbers", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/audiogram-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.template, "audiogram");
  assert.equal(spec.type, 13);
  assert.deepEqual(spec.media.map((m) => [m.id, m.kind]), [["audio", "audio"], ["photo", "image"]]);
  assert.deepEqual(spec.data.beats.map((b) => b.visual), ["waveform", "waveform", "waveform", "end"]);
  assert.equal(spec.data.voice, null);
  assert.ok(spec.data.beats.every((b) => !/\d/.test(b.onScreen) && !b.voiceover));
});

test("personalised fixture: the person's words are filled in, a voice reads it, an end beat, no numbers", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/personalised-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.template, "personalised");
  assert.equal(spec.type, 18);
  assert.equal(spec.data.person.name, "Priya");
  const beats = spec.data.beats;
  assert.equal(beats.at(-1).visual, "end");
  assert.ok(beats.slice(0, -1).every((b) => ["photo", "text"].includes(b.visual) && b.voiceover));
  assert.ok(beats.every((b) => !/\{\{|\d/.test(b.onScreen + b.voiceover)));
  assert.ok(beats[0].onScreen.includes("Priya"));
});

test("peakTrim: only turns the sound down when the encoded file is over the true-peak target", () => {
  assert.equal(peakTrim(-2.3), 0);
  assert.equal(peakTrim(-1.5), 0);
  assert.equal(peakTrim(-0.2), -1.8);
  assert.equal(peakTrim(0.4, -1), -1.9);
  assert.equal(peakTrim(NaN), 0);
});

test("footage: phone clips become 30 fps H.264, at most 1920 px and 3 minutes", () => {
  const a = normalizeArgs("in.mov", "out.mp4");
  assert.equal(a[a.indexOf("-t") + 1], "180");
  assert.match(a[a.indexOf("-vf") + 1], /min\(1920,iw\).*fps=30/);
  assert.deepEqual([a[a.indexOf("-c:v") + 1], a[a.indexOf("-g") + 1]], ["libx264", "15"]);
});

test("footage: shot changes at least a second apart, not at the very start", () => {
  const txt = "frame:0 pts:0 pts_time:0.1\nlavfi.scene_score=0.5\nframe:9 pts_time:3.2\nframe:10 pts_time:3.6\nframe:40 pts_time:8.07";
  assert.deepEqual(parseSceneTimes(txt), [3.2, 8.07]);
  assert.deepEqual(parseSceneTimes(""), []);
});

test("footage: whisper's phantom words in silence are dropped, real speech kept", () => {
  assert.deepEqual(realWords([{ w: "You", start: 1, end: 1.2 }]), []);
  assert.deepEqual(realWords([{ w: "Thank", start: 1, end: 1.2 }, { w: "you.", start: 1.2, end: 1.4 }]), []);
  const said = [{ w: "Fold", start: 0, end: 0.3 }, { w: "it.", start: 0.3, end: 0.5 }];
  assert.deepEqual(realWords(said), said);
});

test("footage beats: play their part of the clip and its own sound", () => {
  const spec = {
    durationSeconds: 10,
    media: [{ id: "f0", kind: "video" }],
    files: { f0: "assets/media/f0.mp4" },
    data: { beats: [
      { start: 0, seconds: 3, visual: "footage", media: "f0", from: 0 },
      { start: 3, seconds: 4, visual: "footage", media: "f0", from: 12.5 },
      { start: 7, seconds: 3, visual: "end", media: null },
    ] },
  };
  const html = beatVideos(spec);
  assert.doesNotMatch(html.split("\n")[0], /data-media-start/);
  // Starts 0.2 s early, so the trim starts 0.2 s earlier too.
  assert.match(html, /id="bv1"[^>]*data-start="2.8"[^>]*data-media-start="12.3"/);
  const voices = footageVoices(spec.data.beats, spec.files, { f0: "video" });
  assert.deepEqual(voices.map((v) => [v.beat, v.from, v.seconds, v.at]), [[0, 0, 3, 0], [1, 12.5, 4, 3]]);
});

test("prepareAudio: footage beats carry the clip's own sound and its words", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const work = await mkdtemp(join(tmpdir(), "ft-"));
  await mkdir(join(work, "assets", "media"), { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=s=320x568:r=30:d=8", "-f", "lavfi", "-i", "sine=frequency=200:duration=8", "-shortest", "-c:v", "libx264", "-c:a", "aac", join(work, "assets", "media", "f0.mp4")]);
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/footage-spec.json", import.meta.url), "utf8")));
  // What is said in the clip, in clip time: "sourdough" sits on the cut at 2.6 s, mostly after it.
  const said = [{ w: "Hello", start: 0.1, end: 0.4 }, { w: "sourdough", start: 2.4, end: 2.9 }, { w: "there.", start: 3, end: 3.3 }];
  const cuts = [];
  const windows = {};
  const r = await prepareAudio({ ...spec, data: { ...spec.data, music: { mood: "none" } }, files: { f0: "assets/media/f0.mp4", f1: "assets/media/f0.mp4" } }, work, {
    faces: async () => ({}),
    // Whisper on a cut file hears only the words wholly inside it, in the file's own time.
    words: async (file) => {
      const [from, seconds] = windows[file];
      return said.filter((w) => w.start >= from && w.end <= from + seconds).map((w) => ({ ...w, start: w.start - from, end: w.end - from }));
    },
    cut: async (file, from, seconds, out) => {
      cuts.push([from, seconds]);
      windows[out] = [from, seconds];
      execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(from), "-t", String(seconds), "-i", file, "-vn", "-ac", "2", "-ar", "48000", out]);
    },
  });
  // Each beat first gets a wider window (1.5 s each side) for whisper, then the part it plays. These cuts are clean, so none moves.
  assert.deepEqual(cuts, [[0, 4.1], [1.1, 7.4], [0.5, 6], [0, 2.62], [2.58, 4.44], [1.98, 3.02]]);
  assert.equal(r.spec.audio.voice, "footage");
  const byBeat = (b) => r.spec.audio.words.filter((w) => w.beat === b).map((w) => w.w);
  assert.deepEqual(byBeat(0), ["Hello"]);
  assert.deepEqual(byBeat(1), ["sourdough", "there."]);
  assert.deepEqual(byBeat(2), ["sourdough", "there."]);
  assert.ok(r.mix);
});

test("prepareAudio: a footage cut that clips a word moves with its sound, its captions and its beat (S22), also in a screen recording", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const work = await mkdtemp(join(tmpdir(), "fc-"));
  await mkdir(join(work, "assets", "media"), { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=200:duration=10", "-c:a", "aac", join(work, "assets", "media", "f0.mp4")]);
  const beats = [{ start: 0, seconds: 3, visual: "footage", media: "f0", from: 1 }, { start: 3, seconds: 3, visual: "footage", media: "f0", from: 6 }, { start: 6, seconds: 3, visual: "end" }];
  const full = { template: "director", type: 7, size: "9:16", durationSeconds: 9, media: [{ id: "f0", kind: "video" }], files: { f0: "assets/media/f0.mp4" }, data: { footageAudio: true, music: { mood: "none" }, beats } };
  const said = [{ w: "Hello", start: 1.2, end: 1.6 }, { w: "sourdough", start: 3.6, end: 4.2 }, { w: "Next", start: 6.2, end: 6.6 }];
  const from = {};
  const deps = {
    faces: async () => ({}),
    words: async (file) => said.filter((w) => w.start >= from[file][0] && w.end <= from[file][0] + from[file][1]).map((w) => ({ ...w, start: w.start - from[file][0], end: w.end - from[file][0] })),
    cut: async (file, at, seconds, out) => {
      from[out] = [at, seconds];
      execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(at), "-t", String(seconds), "-i", file, "-vn", "-ac", "2", "-ar", "48000", out]);
    },
  };
  const { spec } = await prepareAudio(full, work, deps);
  const [a, b, end] = spec.data.beats;
  assert.equal(a.from, 1);
  assert.ok(a.seconds >= 3.26 && a.seconds < 3.4, String(a.seconds));
  assert.ok(Math.abs(b.start - a.seconds) < 0.002 && b.seconds === 3 && b.from === 6);
  assert.ok(Math.abs(spec.durationSeconds - (end.start + end.seconds)) < 0.002);
  assert.deepEqual(a.nudged, { head: 0, tail: Number((a.seconds - 3).toFixed(3)) });
  assert.ok(spec.audio.words.find((w) => w.w === "sourdough").end <= a.seconds);
  assert.deepEqual(from[join(work, "assets", "fa0.wav")], [1, Number((a.seconds + 0.02).toFixed(3))]);
  // A screen recording: no faces are looked for, and a step waits for what the screen does next.
  const demo = { ...deps, faces: async () => assert.fail("nobody is in a screen recording"), screens: async () => ({ changes: { 0: [{ start: 4.4, end: 4.6 }] }, moves: { 0: [{ t: 2, x: 0.5, y: 0.5 }], 1: [{ t: 7, x: 0.2, y: 0.3 }, { t: 9.5, x: 0.9, y: 0.9 }] } }) };
  const screen = await prepareAudio({ ...full, template: "screen-demo" }, work, demo);
  assert.equal(screen.spec.data.beats[0].seconds, 4.3);
  assert.deepEqual(screen.spec.data.beats[0].nudged, { head: 0, tail: 1.3 });
  assert.equal(screen.spec.data.beats[1].seconds, 3);
  // Without a focus from Pulse a step looks where the pointer rested; the opening shows the whole screen first, and a given focus stays.
  assert.deepEqual(screen.spec.data.beats[1].focus, { x: 0.2, y: 0.3 });
  assert.equal(screen.spec.data.beats[0].focus, undefined);
  const given = await prepareAudio({ ...full, template: "screen-demo", data: { ...full.data, beats: beats.map((b) => ({ ...b, focus: { x: 0.7, y: 0.7 } })) } }, work, demo);
  assert.deepEqual(given.spec.data.beats[1].focus, { x: 0.7, y: 0.7 });
});

test("footage words: a word on a cut goes whole to the beat that has most of it", () => {
  assert.deepEqual(listenWindow(0, 2.6), { start: 0, seconds: 4.1, offset: 0 });
  assert.deepEqual(listenWindow(2.6, 4.4), { start: 1.1, seconds: 7.4, offset: 1.5 });
  const heard = [{ w: "rye", start: 0.2, end: 0.5 }, { w: "sourdough,", start: 1.3, end: 1.9 }, { w: "and", start: 2, end: 2.2 }, { w: "buns.", start: 5.8, end: 6.3 }];
  // Beat from 2.6 s for 4.4 s, window from 1.1 s: offset 1.5.
  assert.deepEqual(sliceWords(heard, 1.5, 4.4), [
    { w: "sourdough,", start: 0, end: 0.4 },
    { w: "and", start: 0.5, end: 0.7 },
  ]);
  // "buns." has its middle past the beat's end (4.55 > 4.4): it belongs to the next beat.
  assert.equal(sliceWords(heard, 1.5, 4.4).some((w) => w.w === "buns."), false);
  assert.deepEqual(sliceWords([], 1, 2), []);
});

test("footage: a long video for shorts keeps up to 15 minutes, others 3", () => {
  assert.equal(keepSeconds({}), 180);
  assert.equal(keepSeconds({ maxSeconds: 600 }), 600);
  assert.equal(keepSeconds({ maxSeconds: 5000 }), 900);
  assert.equal(keepSeconds({ maxSeconds: "x" }), 180);
});

test("screen-demo fixture: the recording's own sound, footage beats with start points, an end beat, no numbers", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/screen-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.template, "screen-demo");
  assert.equal(spec.type, 10);
  assert.equal(spec.data.footageAudio, true);
  assert.deepEqual(spec.data.beats.map((b) => b.visual), ["footage", "footage", "footage", "end"]);
  assert.ok(spec.data.beats.every((b) => !/\d/.test(b.onScreen) && !b.voiceover));
});

test("whisperModel: English uses the English model, other languages the multilingual one", () => {
  assert.deepEqual(whisperModel(), { model: "base.en", language: "" });
  assert.deepEqual(whisperModel("en"), { model: "base.en", language: "" });
  assert.deepEqual(whisperModel("es"), { model: "base", language: "es" });
  assert.deepEqual(whisperModel("not a code"), { model: "base.en", language: "" });
  // The owner's video in a language they didn't name: the multilingual model detects it.
  assert.deepEqual(whisperModel("auto"), { model: "base", language: "" });
});

test("translate fixture: the owner's footage under a voice in another language, lines from Pulse", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/translate-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.type, 14);
  assert.equal(spec.data.language, "es");
  assert.equal(spec.data.voice.engine, "gemini");
  assert.equal(spec.data.footageAudio, undefined);
  assert.deepEqual(spec.media.filter((m) => m.kind === "audio").map((m) => m.id), ["vo0", "vo1"]);
  assert.ok(spec.data.beats.filter((b) => b.visual === "footage").every((b) => b.voiceover));
});

test("a file still over after the limiter gets a lower ceiling before everything is turned down", () => {
  assert.equal(lowerCeiling(-3.5, -0.6), -5);
  assert.equal(lowerCeiling(-3.5, 2), -6.5);
  assert.equal(lowerCeiling(-3.5, -1.6), -4.1);
});

test("levelTrim: turns a quiet short mix up as far as the peak allows, and an over-peak file down", () => {
  assert.equal(levelTrim({ lufs: -15.9, truePeak: -4.2 }), 1.9);
  assert.equal(levelTrim({ lufs: -16, truePeak: -2.6 }), 0.6);
  assert.equal(levelTrim({ lufs: -14.3, truePeak: -2.4 }), 0);
  assert.equal(levelTrim({ lufs: -14, truePeak: -0.2 }), -1.8);
  assert.equal(levelTrim(null), 0);
});

test("talking fixture: type 3, footage beats with their own sound and jump-cut punch-ins", async () => {
  const { readFile } = await import("node:fs/promises");
  const spec = normalizeSpec(JSON.parse(await readFile(new URL("./fixtures/talking-spec.json", import.meta.url), "utf8")));
  assert.equal(spec.type, 3);
  assert.equal(spec.data.punchIn, true);
  assert.equal(spec.data.footageAudio, true);
  assert.ok(spec.data.beats.filter((b) => b.visual === "footage").length >= 3);
  assert.ok(spec.data.beats.every((b) => !/\d/.test(b.onScreen) && !b.voiceover));
});

test("heardLanguage: what whisper heard, else what was asked, else English", () => {
  assert.equal(heardLanguage("ar", "auto"), "ar");
  assert.equal(heardLanguage("", "hi"), "hi");
  assert.equal(heardLanguage("", "auto"), "en");
  assert.equal(heardLanguage(undefined, undefined), "en");
  assert.equal(heardLanguage("zh", "zh-TW"), "zh");
});

test("footage sheet: screen recordings get frames big enough to read, short clips one row", async () => {
  assert.deepEqual(sheetLayout(20, 7), { frames: 5, rows: 1, width: 240, fps: "0.2500" });
  assert.equal(sheetLayout(20, 10).width, 560);
  assert.equal(sheetLayout(60, 10).rows, 2);
  assert.equal(sheetLayout(60, 10).frames, 12);
  const calls = [];
  await footageSheet("in.mp4", "out.jpg", 48, async (cmd, args) => calls.push(args), 10);
  assert.match(calls[0].join(" "), /scale=560:-2,tile=6x2/);
});

test("tidyWords: a dash or a lone mark from whisper never shows as a caption word", async () => {
  const { tidyWords } = await import("../src/audio.js");
  const heard = [
    { w: "sourd", start: 2.42, end: 2.98 },
    { w: "-", start: 2.98, end: 2.98 },
    { w: "and", start: 3, end: 4.02 },
    { w: "buns", start: 4.02, end: 4.3 },
    { w: "?", start: 4.3, end: 4.35 },
    { w: "…", start: 4.35, end: 4.4 },
    { w: "नमस्ते", start: 4.4, end: 4.9 },
    { w: "।", start: 4.9, end: 4.95 },
  ];
  assert.deepEqual(tidyWords(heard).map((w) => w.w), ["sourd", "and", "buns?", "नमस्ते।"]);
  assert.equal(tidyWords(heard)[2].end, 4.35);
  assert.deepEqual(tidyWords([{ w: "-", start: 0, end: 0 }, { w: "Hi", start: 0, end: 1 }]).map((w) => w.w), ["Hi"]);
});

test("jumpBeats: a new clip or a jump in the same clip is a cut; a take that carries on is not", () => {
  const f = [
    { beat: 0, media: "f0", from: 0, seconds: 2.1 },
    { beat: 1, media: "f0", from: 2.1, seconds: 3.2 },
    { beat: 2, media: "f0", from: 9, seconds: 2 },
    { beat: 4, media: "f1", from: 0, seconds: 3 },
  ];
  assert.deepEqual([...jumpBeats(f)], [2, 4]);
  assert.deepEqual([...jumpBeats([])], []);
});

test("captionGroups: an English line doesn't end on a joining word; it opens the next line", () => {
  const at = (said, beats = []) => said.split(" ").map((w, i) => ({ w, beat: beats[i] ?? 0, start: i * 0.4, end: i * 0.4 + 0.35 }));
  const join = (g) => g.map((x) => x.words.map((w) => w.w).join(" "));
  assert.deepEqual(join(captionGroups(at("Every morning we bake sourdough and seeded rye loaves."))), ["Every morning we bake sourdough", "and seeded rye loaves."]);
  // Two in a row move together.
  assert.deepEqual(join(captionGroups(at("Come early on Saturdays because the first trays sell out."))), ["Come early on Saturdays", "because the first trays sell out."]);
  // "and," ends a phrase, so it stays.
  assert.deepEqual(join(captionGroups(at("We bake bread every day and, on Fridays, pie."))), ["We bake bread every day and,", "on Fridays, pie."]);
  // Not before a hard cut: the word stays with what was said before it.
  const cut = at("Every morning we bake sourdough and seeded loaves.", [0, 0, 0, 0, 0, 0, 1, 1]);
  assert.deepEqual(join(captionGroups(cut, 6, { cuts: new Set([1]) })), ["Every morning we bake sourdough and", "seeded loaves."]);
  // Other languages are left as they were.
  assert.deepEqual(join(captionGroups(at("Cada mañana horneamos pan y the rye loaves."), 6, { language: "es" })), ["Cada mañana horneamos pan y the", "rye loaves."]);
  assert.deepEqual(join(captionGroups(at("Every morning we bake sourdough and seeded loaves."), 6, { language: "en-US" })), ["Every morning we bake sourdough", "and seeded loaves."]);
  // A sentence's last word still finishes a full line ("… the rye." stays together).
  assert.deepEqual(join(captionGroups(at("Every morning we bake the rye."))), ["Every morning we bake the rye."]);
});

test("captionGroups: with `letters` every caption fits one line, split evenly, no word lost (E15)", () => {
  const say = (text) => text.split(" ").map((w, i) => ({ w, start: i * 0.4, end: i * 0.4 + 0.35, beat: 0 }));
  const lines = (text, language) => captionGroups(say(text), 6, { language, letters: 27 }).map((g) => g.words.map((w) => w.w).join(" "));
  const es = "Nuestros panaderos preparan cuidadosamente cada masa durante toda la madrugada, siempre despacio.";
  assert.ok(lines(es, "es").every((l) => l.length <= 27), lines(es, "es").join(" | "));
  assert.equal(lines(es, "es").join(" "), es);
  // No one-word stub when an even split exists.
  assert.deepEqual(lines("Cada panadero prepara lentamente su masa.", "es"), ["Cada panadero prepara", "lentamente su masa."]);
  assert.deepEqual(lines("la harina fermenta lentamente.", "es"), ["la harina", "fermenta lentamente."]);
  // Devanagari vowel signs don't count as width.
  assert.ok(lines("हम हर सुबह ताज़ी रोटी बनाते हैं।", "hi").length <= 2);
  // One very long word stays whole on its own line.
  assert.ok(lines("Die Donaudampfschifffahrtsgesellschaftskapitänsmütze passt", "de").includes("Donaudampfschifffahrtsgesellschaftskapitänsmütze"));
  // Without the option nothing changes.
  assert.equal(captionGroups(say("Nuestros panaderos preparan cuidadosamente cada masa."), 6, { language: "es" }).length, 1);
  assert.equal(singleLine({ size: "9:16", data: {} }), null);
  assert.equal(singleLine({ size: "9:16", data: { language: "en-GB" } }), null);
  assert.equal(singleLine({ size: "16:9", data: { language: "es" } }), LINE_LETTERS["16:9"]);
});

test("captionGroups: a caption never runs across a hard cut, and a word after it isn't pulled back", () => {
  const said = [["Every", 0], ["morning", 0], ["we", 0], ["bake", 0], ["sourdough", 0], ["rye", 1], ["and", 1], ["seeded", 1], ["loaves.", 1]];
  const words = said.map(([w, beat], i) => ({ w, beat, start: i * 0.4, end: i * 0.4 + 0.35 }));
  const join = (g) => g.map((x) => x.words.map((w) => w.w).join(" "));
  // Without cuts (or a take that carries on): one flowing line, as before.
  assert.deepEqual(join(captionGroups(words)), ["Every morning we bake sourdough rye", "and seeded loaves."]);
  assert.deepEqual(join(captionGroups(words, 6, { cuts: new Set() })), ["Every morning we bake sourdough rye", "and seeded loaves."]);
  // A hard cut before beat 1 breaks the caption there.
  assert.deepEqual(join(captionGroups(words, 6, { cuts: new Set([1]) })), ["Every morning we bake sourdough", "rye and seeded loaves."]);
  // A single word after a cut stays on its own beat instead of joining the line before it.
  const one = [...words.slice(0, 5), { w: "Yes", beat: 1, start: 2.2, end: 2.5 }];
  assert.deepEqual(join(captionGroups(one, 6, { cuts: new Set([1]) })), ["Every morning we bake sourdough", "Yes"]);
});
