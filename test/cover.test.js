import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { coverScore, coverTimes, makeCovers, parseFrame, pickCovers } from "../src/cover.js";
import { blankRuns, judge } from "../src/gates.js";
import { hushExpression, hushSpan, mixGraph, speakingExpression, VOICE_DIP } from "../src/audio.js";

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
const BEATS = [
  { start: 0, seconds: 3, visual: "photo", media: "p0", onScreen: "Stop slicing it *warm*" },
  { start: 3, seconds: 4, visual: "photo", media: "p1", onScreen: "The crumb is still setting" },
  { start: 7, seconds: 3, visual: "text", onScreen: "Give it one *hour*" },
  { start: 10, seconds: 3, visual: "end", onScreen: "Order for Saturday" },
];
const good = { range: 200, avg: 110, blur: 4, moving: 0.5 };

test("coverTimes: two settled moments a beat, clear of every cut", () => {
  const times = coverTimes(13, BEATS);
  assert.equal(times.length, 8);
  for (const c of times) {
    const b = BEATS[c.beat];
    assert.ok(c.t >= b.start + 0.35 - 1e-9 && c.t <= b.start + b.seconds - 0.35 + 1e-9, `${c.t} in beat ${c.beat}`);
  }
  // A very short beat gives its middle; no beats gives even moments; a long video stays bounded and keeps the hook.
  assert.deepEqual(coverTimes(5, [{ start: 0, seconds: 0.6 }]), [{ t: 0.3, beat: 0 }]);
  assert.deepEqual(coverTimes(10).map((c) => c.t), [2, 4, 6, 8]);
  const long = coverTimes(120, Array.from({ length: 40 }, (_, i) => ({ start: i * 3, seconds: 3 })));
  assert.equal(long.length, 16);
  assert.equal(long[0].beat, 0);
  assert.deepEqual(coverTimes(0, BEATS), []);
});

test("coverScore: never a flat, black or moving frame; the hook's picture with a short line beats the end card", () => {
  assert.equal(coverScore({ ...good, range: 4 }, BEATS[0]), null);
  assert.equal(coverScore({ ...good, avg: 9 }, BEATS[0]), null);
  assert.equal(coverScore({ ...good, moving: 20 }, BEATS[0]), null);
  assert.equal(coverScore(null, BEATS[0]), null);
  assert.ok(coverScore(good, BEATS[0], { first: true }) > coverScore(good, BEATS[2]));
  assert.ok(coverScore(good, BEATS[2]) > coverScore(good, BEATS[3]));
  assert.ok(coverScore(good, { ...BEATS[0], onScreen: "one two three four five six seven eight nine ten eleven" }) < coverScore(good, BEATS[0]));
});

test("pickCovers: one per beat, the sharper of two moments, best first", () => {
  const c = coverTimes(13, BEATS).map((x, i) => ({ ...x, frame: { ...good, blur: i % 2 ? 3 : 6 } }));
  const picks = pickCovers(c, BEATS);
  assert.deepEqual(picks.map((p) => p.beat), [0, 1, 2]);
  assert.equal(picks[0].t, 2.4);
  assert.ok(picks[0].score >= picks[1].score && picks[1].score >= picks[2].score);
  assert.deepEqual(pickCovers(c.map((x) => ({ ...x, frame: null })), BEATS), []);
});

test("parseFrame: reads ffmpeg's prints; the second frame carries the movement", () => {
  const f = parseFrame("lavfi.signalstats.YMIN=16\nlavfi.signalstats.YMAX=235\nlavfi.signalstats.YAVG=120.5\nlavfi.signalstats.YDIF=0\nlavfi.blur=4.25\nlavfi.signalstats.YMIN=16\nlavfi.signalstats.YDIF=2.5\nlavfi.blur=4.3");
  assert.deepEqual(f, { range: 219, avg: 120.5, blur: 4.25, moving: 2.5 });
  assert.equal(parseFrame("nothing"), null);
});

test("makeCovers: measures a real file, skips its black part, writes the poster and an alternative", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), "cover-"));
  const video = join(dir, "v.mp4");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "color=black:s=270x480:d=2:r=30", "-f", "lavfi", "-i", "smptebars=s=270x480:d=2:r=30", "-f", "lavfi", "-i", "smptehdbars=s=270x480:d=2:r=30", "-filter_complex", "[0][1][2]concat=n=3:v=1[v]", "-map", "[v]", "-pix_fmt", "yuv420p", video]);
  const covers = await makeCovers(video, join(dir, "poster.jpg"), 6, [0, 2, 4].map((start) => ({ start, seconds: 2, visual: "photo", onScreen: "A line" })));
  assert.deepEqual(covers.map((c) => c.beat).sort(), [1, 2]);
  assert.ok(covers[0].file.endsWith("poster.jpg") && covers[1].file.endsWith("poster-2.jpg"));
  for (const c of covers) assert.ok((await stat(c.file)).size > 500);
});

const frame = (t, flat = false, dif = 0.4) => ({ t: Math.round(t * 100) / 100, min: 16, max: flat ? 18 : 220, avg: 120, dif });
const track = (flat, end = 0.4) => Array.from({ length: 120 }, (_, i) => frame(i / 30, flat(i), i > 117 ? end : 0.4));
const info = { width: 1080, height: 1920, durationSeconds: 4, hasAudio: true };

test("blank gaps between beats fail, a one-frame flash and an unsettled ending are notes", () => {
  assert.deepEqual(blankRuns(track((i) => i >= 30 && i < 45)), [{ start: 1, end: 1.5, seconds: 0.5 }]);
  const gate = (tr) => Object.fromEntries(judge({ info, frames: [frame(0)], track: tr }).gates.map((g) => [g.id, g]));
  const gap = gate(track((i) => i >= 30 && i < 45));
  assert.equal(gap["no-gaps"].pass, false);
  assert.deepEqual(gap["no-gaps"].at, [1]);
  const blink = gate(track((i) => i === 60));
  assert.equal(blink["no-gaps"].pass, true);
  assert.equal(blink["no-blinks"].pass, false);
  assert.equal(blink["no-blinks"].soft, true);
  const clean = gate(track(() => false));
  assert.ok(clean["no-gaps"].pass && clean["no-blinks"].pass && clean["final-frame"].pass);
  const moving = gate(track(() => false, 14));
  assert.equal(moving["final-frame"].pass, false);
  assert.equal(moving["final-frame"].soft, true);
  // Without the per-frame track nothing is claimed.
  assert.equal(gate([])["no-gaps"], undefined);
});

test("mixGraph: the music makes room where speech sits only while a line plays; only a made voice is evened out", () => {
  const plan = { voices: [{ file: "v.wav", at: 1, seconds: 2 }], music: { file: "m.mp3", volume: 0.45 }, duration: 8 };
  const g = mixGraph({ ...plan, evenVoice: true });
  assert.match(g, new RegExp(`equalizer=f=${VOICE_DIP.hz}:t=o:w=${VOICE_DIP.octaves}:g=-${VOICE_DIP.db}`));
  assert.match(g, /\[bplain\]\[bdip\]amix=inputs=2/);
  assert.match(g, /acompressor/);
  assert.doesNotMatch(mixGraph(plan), /acompressor/);
  assert.doesNotMatch(mixGraph({ ...plan, voices: [] }), /equalizer/);
  const at = (t) => Function("t", `const max=Math.max,min=Math.min;return ${speakingExpression([[1, 3]])}`)(t);
  assert.deepEqual([at(0), at(2), at(6)], [0, 1, 0]);
});

test("mixGraph: the dip takes the speech band down under a line and leaves the pauses alone", { skip: !hasFfmpeg, timeout: 60_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), "dip-"));
  const [voice, music, out] = ["v.wav", "m.wav", "o.wav"].map((f) => join(dir, f));
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=3", voice]);
  // A tone in the speech band and one far below it.
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=1800:d=10:r=48000", "-f", "lavfi", "-i", "sine=f=90:d=10:r=48000", "-filter_complex", "amix=inputs=2:normalize=0", "-ac", "2", music]);
  const graph = mixGraph({ voices: [{ at: 1, seconds: 3 }], music: { volume: 1 }, duration: 10, duckDb: 0 });
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", voice, "-i", music, "-filter_complex", graph, "-map", "[mix]", out]);
  const level = (from, f) => {
    const r = spawnSync("ffmpeg", ["-hide_banner", "-ss", String(from), "-t", "1.5", "-i", out, "-af", `bandpass=f=${f}:t=q:w=8,volumedetect`, "-f", "null", "-"]);
    return Number(String(r.stderr).match(/mean_volume: (-?[\d.]+)/)[1]);
  };
  const dip = level(6, 1800) - level(2, 1800);
  assert.ok(Math.abs(dip - VOICE_DIP.db) < 0.5, `speech band dips ${dip} dB`);
  assert.ok(Math.abs(level(6, 90) - level(2, 90)) < 0.5, "the bass stays where it was");
});

test("the key line: the music is gone while it is spoken, back after it, and only when the plan names a spoken beat", () => {
  const voices = [{ beat: 0, at: 0.15, seconds: 2 }, { beat: 2, at: 7.15, seconds: 1.8 }, { beat: 3, at: 10, seconds: 7 }];
  assert.deepEqual(hushSpan(voices, 2), [7, 8.95]);
  for (const beat of [undefined, null, 0, 1, 3, "2"]) assert.equal(hushSpan(voices, beat), null);
  const at = (t) => Function("t", `const max=Math.max,min=Math.min;return ${hushExpression([7, 8.95])}`)(t);
  assert.deepEqual([at(6), at(7), at(8), at(8.95), at(10)], [1, 0, 0, 0, 1]);
  const plan = { voices: [{ at: 7.15, seconds: 1.8 }], music: { volume: 0.45 }, duration: 12 };
  assert.ok(mixGraph({ ...plan, hush: [7, 8.95] }).includes(hushExpression([7, 8.95])));
  assert.ok(!mixGraph(plan).includes(hushExpression([7, 8.95])));
});
