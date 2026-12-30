import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { END_HOLD_MAX, barelyOver, checkVideo, findUnseeded, judge, parseFreezes, parseLuma, leftUnder, pagesCross, safeZoneFor, sameWordTwice, summarizeCheck, throughMask } from "../src/gates.js";

// ffmpeg 6 freezedetect output (stderr), as printed for a 12 s video with a still card at 5.1 s and a still end card.
const FREEZE_LOG = `[freezedetect @ 0x55] lavfi.freezedetect.freeze_start: 5.1
[freezedetect @ 0x55] lavfi.freezedetect.freeze_duration: 2.3
[freezedetect @ 0x55] lavfi.freezedetect.freeze_end: 7.4
[freezedetect @ 0x55] lavfi.freezedetect.freeze_start: 9.6
`;

test("two samples 0.03 s apart are one moment: a line on its way out isn't a cut-off word", () => {
  // As the check reported it on a real render, sampled at 2.40 and 2.43 s while the opening line left.
  const leaving = { code: "text_box_overflow", severity: "error", selector: "#cards > div:nth-of-type(1) > div:nth-of-type(1) > span:nth-of-type(1) > span:nth-of-type(1)", rect: { width: 282.56, height: 89 }, containerRect: { width: 282.56, height: 143.2 }, overflow: { top: 55.72 }, occurrences: 2, firstSeen: 2.4, lastSeen: 2.43 };
  assert.equal(throughMask(leaving), true);
  assert.equal(throughMask({ ...leaving, lastSeen: 4.1 }), false);
  assert.equal(throughMask({ ...leaving, firstSeen: undefined, lastSeen: undefined }), false);
});

test("parseFreezes: closed and still-open freezes (an open one runs to the end)", () => {
  assert.deepEqual(parseFreezes(FREEZE_LOG, 12), [
    { start: 5.1, end: 7.4, seconds: 2.3 },
    { start: 9.6, end: 12, seconds: 2.4 },
  ]);
  assert.deepEqual(parseFreezes("", 12), []);
});

test("parseLuma: one entry per printed frame", () => {
  const log = `frame:0    pts:0       pts_time:0
lavfi.signalstats.YMIN=16
lavfi.signalstats.YAVG=80.2
lavfi.signalstats.YMAX=235
frame:0    pts:0       pts_time:0
lavfi.signalstats.YMIN=40
lavfi.signalstats.YAVG=40
lavfi.signalstats.YMAX=41`;
  const f = parseLuma(log);
  assert.equal(f.length, 2);
  assert.deepEqual(f[0], { t: 0, min: 16, max: 235, avg: 80.2 });
});

test("parseLuma: ffmpeg's tiny numbers (6.9e-05) are tiny, not 6.9", () => {
  // The last frame of a settled end card, as ffmpeg printed it: it was read as a big move ("ends in the middle of a move").
  const [f] = parseLuma("frame:957 pts:489984 pts_time:31.9\nlavfi.signalstats.YMIN=20\nlavfi.signalstats.YMAX=200\nlavfi.signalstats.YAVG=64.7453\nlavfi.signalstats.YDIF=6.94444e-05");
  assert.ok(f.dif < 0.001, String(f.dif));
});

const INFO = { durationSeconds: 12, width: 1080, height: 1920, hasAudio: true };
const BEATS = [{ start: 0, seconds: 3 }, { start: 3, seconds: 3 }, { start: 6, seconds: 3 }, { start: 9, seconds: 3 }];
const LIVE = [0, 3, 6, 9, 11.8].map((t) => ({ t, min: 16, max: 230, avg: 90 }));
const gate = (r, id) => r.gates.find((g) => g.id === id);

test("judge: a healthy video passes every hard gate", () => {
  const r = judge({ info: INFO, frames: LIVE, freezes: [{ start: 11, end: 12, seconds: 1 }], beats: BEATS, planned: 12, wantsSound: true });
  assert.equal(r.pass, true);
  assert.ok(r.gates.every((g) => g.pass), JSON.stringify(r.gates));
});

test("judge: a blank hook frame fails (the live sheet reviews' 'blank first frame')", () => {
  const frames = [{ t: 0, min: 46, max: 50, avg: 48 }, ...LIVE.slice(1)];
  const r = judge({ info: INFO, frames, beats: BEATS });
  assert.equal(r.pass, false);
  assert.equal(gate(r, "first-frame").pass, false);
  assert.match(gate(r, "first-frame").note, /Frame 0/);
});

test("judge: a frozen stretch inside the video fails; the end hold is only a note", () => {
  const freezes = parseFreezes(FREEZE_LOG, 12);
  const r = judge({ info: INFO, frames: LIVE, freezes, beats: BEATS });
  assert.equal(gate(r, "no-freeze").pass, false);
  assert.deepEqual(gate(r, "no-freeze").at, [5.1]);
  assert.equal(gate(r, "end-hold").pass, false);
  assert.equal(gate(r, "end-hold").soft, true);
  assert.ok(gate(r, "end-hold").seconds > END_HOLD_MAX);
  // Only the hard gate decides the verdict.
  assert.equal(judge({ info: INFO, frames: LIVE, freezes: [freezes[1]], beats: BEATS }).pass, true);
});

test("judge: a still reading hold inside one beat is a note; across a cut it fails", () => {
  const hold = judge({ info: INFO, frames: LIVE, freezes: [{ start: 0.67, end: 2.33, seconds: 1.66 }], beats: BEATS });
  assert.equal(hold.pass, true);
  assert.equal(gate(hold, "still-holds").pass, false);
  assert.equal(gate(hold, "still-holds").soft, true);
  const across = judge({ info: INFO, frames: LIVE, freezes: [{ start: 2.2, end: 3.9, seconds: 1.7 }], beats: BEATS });
  assert.equal(across.pass, false);
  assert.match(gate(across, "no-freeze").note, /across a cut/);
});

test("judge: length, sound and last-beat share", () => {
  const r = judge({ info: { ...INFO, hasAudio: false }, frames: LIVE, beats: [{ start: 0, seconds: 4 }, { start: 4, seconds: 8 }], planned: 20, wantsSound: true });
  assert.equal(gate(r, "length").pass, false);
  assert.equal(gate(r, "sound").pass, false);
  assert.equal(gate(r, "last-beat").pass, false);
  assert.equal(gate(r, "last-beat").soft, true);
  // Retiming to the voice can add a little: within 10% (or 1 s) is the plan.
  assert.equal(gate(judge({ info: INFO, frames: LIVE, planned: 11.3 }), "length").pass, true);
});

test("findUnseeded: flags Math.random, Date.now, performance.now and new Date(), not seeded helpers or comments", () => {
  const files = [
    { file: "index.html", text: "const r = Math.random();\n// Math.random() in a comment\nconst seed = mulberry32(42)();" },
    { file: "vendor/x/x.js", text: "let t = performance.now(); const d = new Date(); const fixed = new Date(0);\nconst n = Date.now ();" },
  ];
  const found = findUnseeded(files);
  assert.deepEqual(found.map((f) => `${f.file}:${f.line} ${f.call}`), [
    "index.html:1 Math.random(",
    "vendor/x/x.js:1 performance.now(",
    "vendor/x/x.js:1 newDate()",
    "vendor/x/x.js:2 Date.now(",
  ]);
  const r = judge({ info: INFO, frames: LIVE, scripts: found });
  assert.equal(gate(r, "seeded").pass, false);
});

test("every template and vendored block is free of unseeded randomness", () => {
  const files = execFileSync("git", ["ls-files", "templates"], { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.(js|mjs|html)$/.test(f))
    .map((file) => ({ file, text: readFileSync(file, "utf8") }));
  assert.ok(files.length > 10);
  assert.deepEqual(findUnseeded(files), []);
});

test("safeZoneFor: the platform bands on 9:16, title-safe margins otherwise", () => {
  assert.equal(safeZoneFor(1080, 1920), null);
  assert.equal(safeZoneFor(1080, 1080), "standard");
  assert.equal(safeZoneFor(1920, 1080), "standard");
});

// `hyperframes@0.9.86 check --json --at 2.25,5.25,8.25,11` on the Director fixture (12 s, 9:16), recorded 2026-12-18 and trimmed.
const CHECK = JSON.parse(readFileSync(new URL("./fixtures/hf-check-director.json", import.meta.url), "utf8"));

test("summarizeCheck: the safe-zone, contrast and craft findings of a real check, lint and info left out", () => {
  const s = summarizeCheck(CHECK);
  assert.equal(s.pass, true);
  assert.equal(s.errors, 0);
  assert.equal(s.counts.outside_safe_zone, 5);
  assert.equal(s.counts.contrast_aa_failure, 1);
  assert.equal(s.counts.line_unread, 1);
  assert.equal(s.counts.gsap_callback_dom_measurement, undefined);
  assert.equal(s.counts.audio_none, undefined);
  assert.equal(s.faces, 0);
  assert.ok(s.findings.length <= 8);
  assert.ok(s.findings.every((f, k, a) => k === 0 || (a[k - 1].at ?? 0) <= (f.at ?? 0)));
  assert.match(s.findings.find((f) => f.code === "outside_safe_zone").message, /safe area/);
});

test("summarizeCheck: errors first, duplicates dropped", () => {
  const s = summarizeCheck({ layout: { findings: [
    { code: "outside_safe_zone", severity: "warning", message: "x", time: 1 },
    { code: "outside_safe_zone", severity: "warning", message: "x", time: 1 },
    { code: "text_overlap", severity: "error", message: "y", time: 4 },
  ] } });
  assert.deepEqual([s.pass, s.errors, s.warnings, s.findings[0].code], [false, 1, 1, "text_overlap"]);
  assert.deepEqual(summarizeCheck({ ok: true }), { pass: true, errors: 0, warnings: 0, counts: {}, findings: [] });
});

test("checkVideo: measures a real video (blank start, still middle) with ffmpeg", { skip: !hasFfmpeg() }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "gates-"));
  try {
    const file = join(dir, "v.mp4");
    // 1 s of flat grey, then 4 s of moving test pattern, then 2.5 s of a still frame.
    execFileSync("ffmpeg", ["-v", "error", "-y",
      "-f", "lavfi", "-i", "color=c=gray:s=270x480:d=1:r=30",
      "-f", "lavfi", "-i", "testsrc2=s=270x480:d=4:r=30",
      "-f", "lavfi", "-i", "smptebars=s=270x480:d=2.5:r=30",
      "-filter_complex", "[0][1][2]concat=n=3:v=1[v]", "-map", "[v]", "-pix_fmt", "yuv420p", file]);
    process.env.PULSE_NO_LAYOUT_CHECK = "1";
    const r = await checkVideo({ videoFile: file, workDir: null, info: { durationSeconds: 7.5, width: 270, height: 480, hasAudio: false }, beats: [{ start: 0, seconds: 5 }, { start: 5, seconds: 2.5 }], planned: 7.5 });
    assert.equal(r.gates.find((g) => g.id === "first-frame").pass, false);
    assert.ok(r.freezes.some((f) => f.start <= 0.1 && f.seconds >= 0.9), JSON.stringify(r.freezes));
    assert.ok(r.freezes.some((f) => f.start >= 4.9 && f.end >= 7.4), JSON.stringify(r.freezes));
    assert.equal(r.gates.find((g) => g.id === "end-hold").pass, false);
    assert.equal(r.layout, undefined);
  } finally {
    delete process.env.PULSE_NO_LAYOUT_CHECK;
    rmSync(dir, { recursive: true, force: true });
  }
});

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

test("a caption word's own lit copy isn't an overlap; two different captions on top of each other are", () => {
  // Selectors as `hyperframes check` gave them for a neon-silhouette render (glow captions), 2026-12-23: 11 of these failed a clean video.
  const word = (n) => `#caps > div:nth-of-type(2) > span:nth-of-type(1) > span:nth-of-type(1) > span:nth-of-type(${n})`;
  const hit = (selector, containerSelector) => ({ code: "content_overlap", severity: "error", message: "Two text blocks overlap and may render unreadable.", time: 1, selector, containerSelector });
  assert.equal(sameWordTwice(hit(word(1), word(2))), true);
  assert.equal(sameWordTwice(hit("#caps > div:nth-of-type(1)", "#caps > div:nth-of-type(2)")), false);
  assert.equal(sameWordTwice(hit("#cards > div > span:nth-of-type(1)", "#cards > div > span:nth-of-type(2)")), false);
  const r = summarizeCheck({ layout: { findings: [hit(word(1), word(2)), hit("#cards > h1", word(1))] } });
  assert.deepEqual([r.pass, r.errors], [false, 1]);
  assert.equal(summarizeCheck({ layout: { findings: [hit(word(1), word(2))] } }).pass, true);
  // Captions change with the voice: they aren't unread lines. A headline still can be.
  const unread = (selector) => ({ code: "line_unread", severity: "warning", message: "x is on screen 0.4 s", time: 1, selector });
  assert.deepEqual(summarizeCheck({ craft: { findings: [unread("#caps > div:nth-of-type(3)"), unread("#cards > h1")] } }).counts, { line_unread: 1 });
});

// Both recorded from full renders on 2026-12-23 (kinetic-type and fast-cut Looks), selectors shortened.
test("text nobody sees isn't a fault: a lit caption word's plain copy, and a finished line under the end card", () => {
  const word = (k) => `#caps > div:nth-of-type(3) > span:nth-of-type(1) > span:nth-of-type(2) > span:nth-of-type(${k})`;
  const caption = {
    layout: { findings: [
      { code: "text_occluded", severity: "error", time: 1.63, selector: word(1), containerSelector: word(2), text: "flat?", message: "Text is hidden beneath an opaque element.", coveredFraction: 1 },
      { code: "content_overlap", severity: "warning", time: 1.63, selector: word(1), containerSelector: word(2), text: "FLAT?", message: "Two text blocks overlap and may render unreadable." },
    ] },
    contrast: { findings: [
      { code: "contrast_aa_failure", severity: "error", time: 1.63, selector: "div > div:nth-of-type(12) > span", text: "flat?", message: "Contrast is 2.23:1; WCAG AA requires 3:1." },
      { code: "contrast_aa_failure", severity: "error", time: 5, selector: "#cards > h1", text: "flat?", message: "Contrast is 2.1:1; WCAG AA requires 3:1." },
    ] },
  };
  const beats = [{ start: 0, onScreen: "Why do croissants go *flat*?" }, { start: 13.1, onScreen: "Listen for the *crackle*" }, { start: 16.8, onScreen: "Order for the *weekend*" }];
  // The headline's own contrast fault, at another moment, stays.
  assert.deepEqual(summarizeCheck(caption, 8, beats).counts, { contrast_aa_failure: 1 });
  const hidden = (time, text = "the crackle", covered = 1) => ({ code: "text_occluded", severity: "error", time, selector: "div.stackfx > span", containerSelector: "#cta", text, message: "Text is hidden beneath an opaque element.", coveredFraction: covered });
  const pair = (time) => ({ layout: { findings: [hidden(time), { ...hidden(time), code: "content_overlap", severity: "warning" }] } });
  assert.deepEqual(summarizeCheck(pair(18.17), 8, beats).counts, {});
  // The same words hidden while their own beat plays are a real fault, and so is a line only partly covered.
  assert.equal(summarizeCheck(pair(15), 8, beats).pass, false);
  assert.equal(leftUnder(hidden(18.17, "the crackle", 0.6), beats), false);
  assert.equal(leftUnder(hidden(18.17, "somebody else"), beats), false);
  assert.equal(leftUnder(hidden(18.17)), false);
  // Under the end card the check may see single words, half faded; nobody reads those either. On an ordinary beat it counts.
  const end = [...beats.slice(0, 2), { ...beats[2], visual: "end" }];
  const word1 = (time, code) => ({ code, severity: "error", time, selector: "div.bdcard > span", containerSelector: "#name > span", text: "crackle", message: "x" });
  for (const code of ["content_overlap", "contrast_aa_failure"]) assert.deepEqual([leftUnder(word1(18.6, code), end), leftUnder(word1(8, code), end), leftUnder({ ...word1(18.6, code), text: "weekend" }, end)], [true, false, false]);
  // A Look's running header under the end card is nobody's line; the end card's own words are, and so is a header hidden earlier.
  const header = (time, selector, covered = 1) => ({ ...hidden(time, "05 / 05", covered), selector });
  assert.deepEqual([leftUnder(header(18.6, "div.hudmeta > span"), end), leftUnder(header(18.6, "#url"), end), leftUnder(header(18.6, "#name > span"), end), leftUnder(header(8, "div.hudmeta > span"), end), leftUnder(header(18.6, "div.hudmeta > span", 0.5), end)], [true, false, false, false, false]);
  // A caption word measured against its own lit copy.
  const lit = { contrast: { findings: [{ code: "contrast_aa_failure", severity: "warning", time: 1.8, selector: "div > span", text: "early?", message: "Contrast is 2.23:1" }] } };
  const words = [{ w: "early?", start: 1.5, end: 1.9 }];
  assert.deepEqual([summarizeCheck(lit, 8, beats, words).warnings, summarizeCheck(lit, 8, beats, []).warnings, summarizeCheck(lit, 8, [{ start: 0, onScreen: "Out so early?" }], words).warnings], [0, 1, 1]);
});

test("a caption on its way out isn't faint: its first word was said a second ago", () => {
  const words = [{ w: "needs", start: 1.64, end: 1.9 }, { w: "the", start: 1.9, end: 2.1 }, { w: "cold.", start: 2.16, end: 2.38 }];
  const f = (text) => ({ contrast: { findings: [{ code: "contrast_aa_failure", severity: "warning", time: 2.63, selector: "div > div:nth-of-type(5) > div:nth-of-type(2) > span > span:nth-of-type(1)", text, message: "Contrast is 1.39:1" }] } });
  const beats = [{ start: 0, onScreen: "Order ahead" }];
  assert.equal(summarizeCheck(f("needs"), 8, beats, words).warnings, 0);
  assert.equal(summarizeCheck(f("ahead"), 8, beats, words).warnings, 1);
});

test("a flat text card may stand still under its spoken line, not under silence, a photo or for ever", () => {
  const info = { width: 1080, height: 1080, durationSeconds: 19, hasAudio: true };
  const card = (o = {}) => [{ start: 0, seconds: 9.2, visual: "photo" }, { start: 9.2, seconds: 4.2, visual: "text", voiceover: "But wipe off the rest.", ...o }, { start: 13.4, seconds: 5.6, visual: "end" }];
  const run = (beats, end = 12.4) => judge({ info, beats, freezes: [{ start: 9.47, end, seconds: Number((end - 9.47).toFixed(2)) }] }).gates.find((g) => g.id === "no-freeze").pass;
  assert.equal(run(card()), true);
  assert.equal(run(card({ voiceover: "" })), false);
  assert.equal(run(card({ visual: "photo" })), false);
  // A chart that has finished drawing is being read (2.97 s in a full render, 2026-12-23).
  assert.equal(run(card({ visual: "photo", chart: { kind: "bars" } })), true);
  assert.equal(run(card({ visual: "photo", map: { kind: "pin" }, voiceover: "" })), false);
  assert.equal(run(card({ seconds: 6 }), 13.6), false);
});

test("a letter's tail two pixels past its mask isn't cut-off text; a quarter of a letter is", () => {
  const x = (bottom) => ({ code: "text_box_overflow", severity: "error", time: 13.5, selector: "#cards > div > span", text: "opening,", message: "Text extends outside its nearest visual/container box.", rect: { width: 407.7, height: 101 }, overflow: { bottom } });
  assert.equal(barelyOver(x(2.21)), true);
  assert.equal(barelyOver(x(25)), false);
  assert.equal(barelyOver({ ...x(2), overflow: undefined }), false);
  assert.deepEqual([summarizeCheck({ layout: { findings: [x(2.21)] } }).pass, summarizeCheck({ layout: { findings: [x(25)] } }).pass], [true, false]);
});

test("a word leaving through its own mask isn't cut-off text; a word that is stays a fault", () => {
  // From `hyperframes check` on a full neon silhouette render, 2026-12-23: "First, flour and patience" on its way out.
  const word = { code: "text_box_overflow", severity: "error", time: 5.05, selector: "#cards > div:nth-of-type(2) > div:nth-of-type(1) > span:nth-of-type(1) > span:nth-of-type(1)", message: "Text extends outside its nearest visual/container box.", rect: { left: 86.39, top: 154.34, right: 322.47, bottom: 243.34, width: 236.08, height: 89 }, containerRect: { left: 86.39, top: 226.8, right: 322.47, bottom: 337.59, width: 236.08, height: 110.8 }, overflow: { top: 72.46 }, occurrences: 1 };
  const errors = (x) => summarizeCheck({ layout: { findings: [x] } }).errors;
  assert.equal(errors(word), 0);
  assert.equal(errors({ ...word, overflow: { top: 72, right: 40 } }), 1);
  assert.equal(errors({ ...word, occurrences: 3 }), 1);
  assert.equal(errors({ ...word, containerRect: { ...word.containerRect, width: 180 } }), 1);
  assert.equal(errors({ ...word, selector: "#end > div:nth-of-type(1)" }), 1);
});

test("the check running out of time says nothing about the video", () => {
  const late = { code: "check_budget_reached", severity: "error", message: "Check reached its --budget of 120 s while analyzing the samples (collectCraftFrame)." };
  const s = summarizeCheck({ runtime: { findings: [late] }, layout: { findings: [] } });
  assert.deepEqual([s.pass, s.errors, s.findings], [true, 0, []]);
});

test("a Look with its own layer: the next beats' lines wait under the picture, words they share with this beat included", () => {
  const real = JSON.parse(readFileSync(new URL("./fixtures/hf-check-showcase.json", import.meta.url), "utf8"));
  const beats = [
    { start: 0, onScreen: "Stop picking the *roundest* loaf" },
    { start: 2.7, onScreen: "Shaped by *hand*" },
    { start: 5.7, onScreen: "The oven opens the *crust*" },
    { start: 8.9, onScreen: "So no two *match*" },
    { start: 11.9, onScreen: "Uneven is the *point*" },
    { start: 14.9, visual: "end", onScreen: "Order for *Sunday*" },
  ];
  assert.equal(summarizeCheck(real, 8, beats).errors, 0);
  // The line of the beat on screen, covered, is still a missing line, whatever words it shares with another beat.
  const hidden = real.layout.findings.filter((x) => x.code === "text_occluded" && x.text === "the").slice(0, 1).map((x) => ({ ...x, selector: "div.stagefx > div:nth-of-type(2) > div:nth-of-type(2) > span:nth-of-type(3) > span:nth-of-type(1)" }));
  assert.equal(summarizeCheck({ layout: { findings: [...real.layout.findings, ...hidden] } }, 8, beats).errors, 1);
  // A caption cut at its side, or low in more than one sample, is really cut off.
  const word = real.layout.findings.find((x) => x.code === "text_box_overflow" && x.text === "wants.");
  assert.equal(summarizeCheck({ layout: { findings: [{ ...word, overflow: { right: 21 } }] } }, 8, beats).errors, 1);
  assert.equal(summarizeCheck({ layout: { findings: [{ ...word, occurrences: 2 }] } }, 8, beats).errors, 1);
});

test("leftUnder: a chart's labels, figures and source, and a map's places, are left under the end card like any line", () => {
  // Every race and data drop ends chart → end card; each label counted as hidden text, so the video failed and rendered twice.
  const beats = [
    { start: 0, seconds: 4, visual: "text", onScreen: "Rye wins", chart: { kind: "bars", items: [{ label: "White loaf", text: "2 days" }], source: "Our kitchen notes" }, map: { kind: "pin", places: ["Toronto"] } },
    { start: 4, seconds: 3, visual: "end", onScreen: "Which one?" },
  ];
  const hid = (text, at = 5) => leftUnder({ code: "text_occluded", coveredFraction: 1, text, time: at }, beats);
  for (const t of ["White loaf", "2 days", "Our kitchen notes", "Toronto"]) assert.ok(hid(t), t);
  assert.ok(!hid("2 days", 2), "on its own beat a covered figure is still a fault");
  assert.ok(!hid("Which one?"));
  assert.ok(!hid("Something else"));
});

test("an emphasised word leaving through its wider italic mask isn't cut-off text either", () => {
  // Recorded 2026-12-23: the hook's "oven", 25 px up on its way out; the video would have been rendered twice.
  const oven = { code: "text_box_overflow", severity: "error", message: "Text extends outside its nearest visual/container box.", time: 1.95, selector: "#cards > div:nth-of-type(1) > div:nth-of-type(1) > span:nth-of-type(6) > span:nth-of-type(1) > em:nth-of-type(1)", rect: { left: 674.81, top: 251.48, right: 915.41, bottom: 306.48, width: 240.6, height: 55 }, containerRect: { left: 666, top: 276.77, right: 928.63, bottom: 402.34, width: 262.63, height: 125.58 }, overflow: { top: 25.29 }, occurrences: 1 };
  const errors = (x) => summarizeCheck({ layout: { findings: [x] } }).errors;
  assert.equal(errors(oven), 0);
  assert.equal(errors({ ...oven, overflow: { top: 25.29, right: 9 } }), 1, "sideways is a real cut");
  assert.equal(errors({ ...oven, selector: oven.selector.replace(" > em:nth-of-type(1)", "") }), 1, "an upright word has a mask of its own width");
});

test("the split-flap stage counter's half numbers are no fault, a number cut off anywhere else is", () => {
  // As the check reported them for a stages video, 2026-12-24.
  const flap = { severity: "error", time: 6.3, selector: "div.flap > div:nth-of-type(3) > span:nth-of-type(1)", text: "2", rect: { width: 86.36, height: 116 }, containerRect: { width: 183.59, height: 113.39 }, overflow: { bottom: 59 }, occurrences: 2, firstSeen: 6.3, lastSeen: 8.25 };
  const cut = { ...flap, code: "text_box_overflow", message: "Text extends outside its nearest visual/container box." };
  const hid = { ...flap, code: "text_occluded", message: "Text is hidden beneath an opaque element." };
  const errors = (findings) => summarizeCheck({ layout: { findings } }).errors;
  assert.equal(errors([cut, hid]), 0);
  assert.equal(errors([{ ...cut, selector: "#fx > div:nth-of-type(3) > span:nth-of-type(1)" }]), 1);
  assert.equal(errors([{ ...hid, text: "Bake" }]), 1);
});

test("the steps behind a word-art word are depth, not text on top of text", () => {
  const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  const part = html.slice(html.indexOf("// text.wordart: a stepped extrude"));
  assert.match(part.slice(0, part.indexOf("e.appendChild(x)")), /x\.setAttribute\("data-layout-ignore", ""\)/);
});

test("a colour wipe under a sampled moment is no empty video; a video that really goes empty still fails", () => {
  const info = { width: 1080, height: 1080, durationSeconds: 24 };
  const flat = (t) => ({ t, min: 30, max: 33, avg: 31 });
  const full = (t) => ({ t, min: 10, max: 240, avg: 110 });
  // Eight beats of 3 s: the samples at 6, 12 and 18 s stand on cuts, each covered by the wipe for two frames.
  const film = (blank) => Array.from({ length: 720 }, (_, i) => i / 30).map((t) => (blank(t) ? flat(t) : full(t)));
  const samples = (track) => [0, 6, 12, 18, 23.8].map((t) => ({ ...track.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)), t }));
  const verdict = (track, withTrack = true) => judge({ info, frames: samples(track), track: withTrack ? track : [] }).gates.find((g) => g.id === "not-blank").pass;
  const wiped = film((t) => [6, 12, 18].some((c) => t >= c - 0.001 && t < c + 0.06));
  assert.equal(verdict(wiped), true);
  assert.equal(verdict(film((t) => t > 5 && t < 19)), false);
  // Without the frame by frame track the samples are all there is.
  assert.equal(verdict(wiped, false), false);
});

test("two pages of a Look passing each other at a cut aren't two texts on one spot; away from a cut they are", () => {
  // Recorded 2026-12-29: front page's next page spinning in at 11.69 s, its beat at 12 s.
  const page = (n) => `div.pressfx > div:nth-of-type(${n}) > div:nth-of-type(1) > span:nth-of-type(1)`;
  const x = (time, a = page(3), b = page(4)) => ({ code: "content_overlap", severity: "error", time, selector: a, containerSelector: b, text: "It stays in the", message: "Two text blocks overlap and may render unreadable." });
  const beats = [{ start: 0, onScreen: "One" }, { start: 8, onScreen: "It stays in the oven" }, { start: 12, onScreen: "The colour" }];
  assert.deepEqual([pagesCross(x(11.69), beats), pagesCross(x(10), beats), pagesCross(x(0.2), beats), pagesCross(x(11.69, page(3), page(3)), beats), pagesCross(x(11.69, "#cards > h1", "#caps > div"), beats)], [true, false, false, false, false]);
  assert.equal(summarizeCheck({ layout: { findings: [x(11.69)] } }, 8, beats).pass, true);
  assert.equal(summarizeCheck({ layout: { findings: [x(10)] } }, 8, beats).pass, false);
});
