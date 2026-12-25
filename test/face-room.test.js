import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { PLATES, UNDER_FOOT, clearOf, plainLine, rowsIn } from "../src/face-room.js";
import { directorFaces } from "../src/photo-faces.js";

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
