import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { DRAWINGS, FULL_PHOTO, PLATES, UNDER_FOOT, clearOf, drawnLine, drawnRoom, patternLine, plainLine, rowsIn } from "../src/face-room.js";
import { directorFaces, facesTogether } from "../src/photo-faces.js";

const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
await import("../templates/director/lib/sheet-fit.js");
const { PulseSheetFit } = globalThis;
// Read from stock portraits by src/py/photo_faces.py on 2026-12-24.
const GLASSES = { x: 0.294, y: 0.279, w: 0.404, h: 0.326, ex: 0.493, ey: 0.38 };
const STREET = { x: 0.396, y: 0.431, w: 0.152, h: 0.25, ex: 0.47, ey: 0.511 };
const COOK = { x: 0.355, y: 0.156, w: 0.215, h: 0.148, ex: 0.42, ey: 0.214 };
const tall = { width: 1080, height: 1920, spoken: true, zoom: 1.1 };
const square = { width: 1080, height: 1080, spoken: true, zoom: 1.1 };

test("a face low in the frame keeps the line at the top", () => {
  assert.equal(clearOf(STREET, "She walks the *route* first", undefined, { ...tall, roomX: 2.667 }), null);
});

test("a line that would run over the eyes goes under the face", () => {
  // Capitals: four rows reach the glasses in an upright frame.
  const up = clearOf(GLASSES, "He tastes *every* batch before you do", 0.5, { ...tall, bold: true });
  assert.ok(up.under > 0.55 && up.under < UNDER_FOOT);
  assert.equal(up.crop, null);
  // In a square frame the photo has height to give: the face goes up and stays whole.
  const sq = clearOf(GLASSES, "He tastes *every* batch before you do", 0.299, { ...square, roomY: 1.5 });
  assert.ok(sq.under > 0 && sq.under < 0.62);
  assert.ok(sq.crop > 0.299);
  assert.ok(GLASSES.y * 1.5 - sq.crop * 0.5 > 0);
});

test("a wide frame keeps the line where it is and brings a cut-off head back in", () => {
  const w = clearOf(COOK, "Dinner starts at *noon* in this kitchen", 0.223, { width: 1920, height: 1080, spoken: true, tall: false, roomY: 2.667 });
  assert.equal(w.under, null);
  assert.ok(w.crop < 0.223);
});

test("a line that has to stay above the eyes ends at the brow", () => {
  const w = clearOf(GLASSES, "He tastes *every* batch before you do", 0.356, { width: 1920, height: 1080, bold: true, spoken: true, roomY: 2.667 });
  assert.equal(w.under, null);
  assert.ok(w.above > 0.2 && w.above < 0.42, String(w.above));
  const r = PulseSheetFit.free({ W: 1920, H: 1080, above: w.above });
  assert.equal(r.bottom, w.above * 1080);
  assert.ok(r.least >= 7);
});

test("only a plain photo with a line, alone in its frame", () => {
  const b = { recipe: "drift", media: "p0", onScreen: "Ask her" };
  assert.equal(plainLine(b), true);
  assert.equal(plainLine({ ...b, textFx: "highlight", kicker: "Today" }), true);
  for (const more of [{ checklist: ["a", "b"] }, { chips: ["a"] }, { calendar: {} }, { textFx: "echo" }, { recipe: "coin" }, { onScreen: "" }, { telop: {} }]) assert.equal(plainLine({ ...b, ...more }), false, JSON.stringify(more));
  for (const data of [{ lookWorld: "float" }, { pattern: "dump" }, { beats: [{ time: "9:00" }] }]) assert.equal(plainLine(b, data), false);
  assert.equal(rowsIn("Ask her about *colour* before you book", false, false), 3);
  assert.equal(rowsIn("Ask her about *colour* before you book", true, false), 5);
});

test("the spec carries it, and a focus the plan chose keeps its photo", async () => {
  const spec = (b, size = [1080, 1080]) => ({ template: "director", width: size[0], height: size[1], media: [{ id: "p0", kind: "image" }], files: { p0: "a.jpg" }, data: { style: "editorial", beats: [{ media: "p0", recipe: "drift", onScreen: "He tastes every batch before you do", voiceover: "He tastes them all", ...b }] } });
  const deps = { model: async () => "m", run: async () => JSON.stringify({ "/w/a.jpg": { w: 1000, h: 1500, faces: [GLASSES] } }) };
  const [b] = (await directorFaces(spec({}), "/w", deps)).data.beats;
  assert.ok(b.under > 0 && b.crop.y > 0.4 && b.face);
  const [kept] = (await directorFaces(spec({ focusX: 0.3, focusY: 0.7 }), "/w", deps)).data.beats;
  assert.equal(kept.crop, undefined);
  assert.equal(kept.focusY, 0.7);
});

// A stock photo of three people at a table, and one of three with books (read the same way).
const TABLE = [{ x: 0.825, y: 0.126, w: 0.11, h: 0.197, ex: 0.88, ey: 0.187 }, { x: 0.49, y: 0.144, w: 0.098, h: 0.17, ex: 0.54, ey: 0.207 }, { x: 0.259, y: 0.103, w: 0.091, h: 0.171, ex: 0.305, ey: 0.163 }];

const fixed = (n) => Math.round(n * 1000) / 1000;
test("two or three people count together, but only those in the frame", () => {
  const all = facesTogether(TABLE);
  assert.equal(all.x, 0.259);
  assert.equal(all.y, 0.103);
  assert.ok(Math.abs(all.y + all.h - 0.323) < 1e-9 && all.ey === 0.163 && all.tallest === 0.197);
  // An upright crop round the middle keeps one of them; the largest face stands outside it.
  const one = facesTogether(TABLE, 2.667, 0.6);
  assert.deepEqual([one.x, fixed(one.w), one.tallest], [0.49, 0.098, 0.17]);
  assert.equal(facesTogether([TABLE[0]], 2.667, 0), null);
  // Somebody small behind them is no reason to move a line.
  assert.equal(facesTogether([TABLE[0], { x: 0.1, y: 0.6, w: 0.04, h: 0.09, ex: 0.12, ey: 0.63 }]).y, 0.126);
});

test("a line that ran across two people's faces goes under both", async () => {
  const deps = { model: async () => "m", run: async () => JSON.stringify({ "/w/a.jpg": { w: 1200, h: 800, faces: TABLE } }) };
  const spec = { template: "director", width: 1080, height: 1080, media: [{ id: "p0", kind: "image" }], files: { p0: "a.jpg" }, data: { style: "editorial", beats: [{ media: "p0", recipe: "drift", onScreen: "Meet the people behind your order", voiceover: "Meet them" }] } };
  const [b] = (await directorFaces(spec, "/w", deps)).data.beats;
  assert.ok(b.under >= 0.3 && b.under < 0.62, String(b.under));
  assert.equal(b.face, undefined);
});

test("the template's own numbers agree", () => {
  assert.match(html, /\.card\.under \{\s*top: auto !important;\s*bottom: 27%;/);
  assert.equal(UNDER_FOOT, 0.73);
  assert.match(html, /\.cap \{[^}]*top: 76%/);
  for (const s of PLATES) assert.ok(html.includes(`.style-${s}`), s);
  const r = PulseSheetFit.free({ W: 1080, H: 1920, under: 0.6 });
  assert.ok(r.top > 0.6 * 1920 && r.bottom === Infinity && r.least >= 7);
  // The shade goes down with the line, and the top ones leave the face alone.
  assert.match(html, /tl\.set\("#shadeu", \{ opacity: 1 \}, 0\)/);
});

test("a drawing on a portrait: the face goes as high as the line allows, and the template hears where it is", () => {
  const seen = drawnRoom(GLASSES, "Shaped slowly by one baker", 0.299, { ...square, roomY: 1.5 });
  const [left, top, right, chin] = seen.box;
  assert.ok(left > 0.2 && right < 0.8 && top < chin);
  // Two rows end at 0.36 of a square frame: the photo comes down just far enough to bring the brow out from under them.
  assert.ok(seen.crop < 0.299 && seen.crop > 0.15 && seen.above === null, JSON.stringify(seen));
  // A photo as tall as the frame has nothing to give; the box is still told.
  const fixed = drawnRoom(STREET, "Pick it up on Friday", undefined, { ...tall, roomX: 2.667, cropX: 0.45 });
  assert.equal(fixed.crop, null);
  assert.ok(fixed.box[3] > 0.6 && fixed.box[3] < 0.8);
  // Somebody outside the frame is in nobody's way.
  assert.equal(drawnRoom({ ...STREET, x: 0.9, w: 0.09 }, "Hi there", undefined, { ...tall, roomX: 2.667, cropX: 0 }), null);
});

test("each drawing the worker looks for is marked in the template, and only a plain photo counts", () => {
  const b = { recipe: "drift", media: "p0", onScreen: "Ask her" };
  for (const k of DRAWINGS) assert.equal(drawnLine({ ...b, [k]: ["a", "b"] }), true, k);
  assert.equal(drawnLine(b), false);
  assert.equal(drawnLine({ ...b, chips: ["a"], recipe: "coin" }), false);
  assert.equal(drawnLine({ ...b, chips: ["a"] }, { lookWorld: "float" }), false);
  for (const c of ["checklist", "poll", "defn", "badgefx", "chipsfx", "creditsfx", "leaderfx", "tlinefx", "pinfx", "calfx", "askb", "ansb"]) assert.match(html, new RegExp(`(\\w+)\\.className = "${c}";\\s+\\1\\.dataset\\.beat = i;`), c);
  assert.equal(DRAWINGS.length, 12);
});

test("in a full-photo pattern the line stays at the top and the photo gives way", async () => {
  const b = { recipe: "drift", media: "p0", onScreen: "He tastes every batch before you do", voiceover: "He tastes them all" };
  assert.equal(patternLine(b, { pattern: "encore" }), true);
  for (const p of ["divide", "shapes", "widen", "dump", undefined]) assert.equal(patternLine(b, { pattern: p }), false);
  for (const p of Object.keys(FULL_PHOTO)) assert.ok(html.includes(`template.${p}`), p);
  const spec = (data, beat) => ({ template: "director", width: 1080, height: 1080, media: [{ id: "p0", kind: "image" }], files: { p0: "a.jpg" }, data: { style: "editorial", beats: [{ ...b, ...beat }], ...data } });
  const deps = { model: async () => "m", run: async () => JSON.stringify({ "/w/a.jpg": { w: 1000, h: 1500, faces: [GLASSES] } }) };
  const [on] = (await directorFaces(spec({ pattern: "stages" }), "/w", deps)).data.beats;
  assert.equal(on.under, undefined);
  assert.equal(on.faceBox, undefined);
  assert.ok(on.above > 0.1 || on.crop, JSON.stringify(on));
  // With nothing of the pattern's own down there it goes under the face, as in a plain video.
  const [low] = (await directorFaces(spec({ pattern: "encore" }), "/w", deps)).data.beats;
  assert.ok(low.under > 0);
  const [drawn] = (await directorFaces(spec({}, { checklist: ["Flour", "Salt"] }), "/w", deps)).data.beats;
  assert.equal(drawn.under, undefined);
  assert.equal(drawn.faceBox.length, 4);
});

test("placing a drawing asks the page, never the animations: a render collects those first and answers nothing", () => {
  const at = html.indexOf("// <off the face>");
  const code = html.slice(at, html.indexOf("// </off the face>", at)).split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.ok(at > 0 && code.includes("getBoundingClientRect"));
  assert.doesNotMatch(code, /getTweensOf|tl\.seek/);
});
