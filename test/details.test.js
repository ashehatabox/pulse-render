// The small drawings Pulse's plans can ask for on a photo (Pulse's details.ts): a ticked list, tags, a date, a place,
// steps, menu rows, a word looked up.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { MOTION } from "../src/motion-catalog.js";
import { plannedLines, readGate } from "../src/read-back.js";

const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
/** One device's own piece of the Director's script. */
const piece = (id) => {
  const at = html.lastIndexOf(`// ${id}: b.`);
  assert.ok(at > 0, id);
  return html.slice(at, html.indexOf("\n      });\n", at));
};

test("the catalog names what each drawing shows, so Pulse only plans the ones this engine draws right", () => {
  const said = MOTION.filter((m) => m.kind !== "look" && m.use.details).map((m) => [m.use.details, m.id]);
  assert.deepEqual(said.sort(), [["date", "text.calendar"], ["list", "text.checklist"], ["place", "overlay.pin"], ["rows", "text.leader"], ["steps", "text.timeline"], ["tags", "text.chips"], ["word", "text.define"]]);
});

test("a list is ticked whole or not drawn: a missing ingredient is a false list", () => {
  const p = piece("text.checklist");
  assert.match(p, /const list = items\.slice\(0, 4\);\s+const STEP = Math\.min\(0\.75, room \/ \(list\.length - 1\)\);\s+if \(STEP < 0\.42\) return;/);
  assert.doesNotMatch(p, /Math\.floor\(room/);
  // Four rows in a square frame come down in size instead of running into the captions.
  assert.match(p, /panel\.offsetHeight > most/);
});

test("lines and labels on a photo read with a cream brand kit too", () => {
  assert.doesNotMatch(piece("overlay.measure"), /S\.brand\.ink/);
  assert.match(html, /\.calfx \.cmon \{[^}]*color: var\(--cta-ink, #2a1f18\)/);
});

test("menu rows: all of them or none, and the deep accent of a brand is lifted on the dark band", () => {
  const p = piece("text.leader");
  assert.match(p, /rows\.length !== raw\.length/);
  assert.match(p, /const lit = S\.brand\.captionAccent \|\| S\.brand\.accent/);
});

test("steps and meanings start under a two-row line in a square frame", () => {
  assert.match(piece("text.timeline"), /W < H \* 1\.4 \? 0\.45 : 0\.42/);
  assert.match(piece("text.define"), /even \? "43%" : "36%"/);
  // 4:5 too, where such a line ends at 34%.
  assert.match(piece("text.timeline"), /tall45 \? 0\.39 : 0\.35/);
  assert.match(piece("text.define"), /if \(tall45\) box\.style\.top = "38%"/);
});

test("a drawing is read back like a line, so one that was left out is named", () => {
  const base = { start: 2, seconds: 5, onScreen: "When to *order*" };
  const of = (o) => plannedLines([{ ...base, ...o }]).filter((x) => x.drawn).map((x) => x.line);
  assert.deepEqual(of({ leader: [["Batard", "Every day"], ["Boule", "$14"]] }), ["Batard Every day Boule $14"]);
  assert.deepEqual(of({ define: { word: "Batard", means: "A short oval loaf" } }), ["Batard A short oval loaf"]);
  assert.deepEqual(of({ timeline: ["Mix", "Rest"] }), ["Mix Rest"]);
  assert.deepEqual(of({ calendar: { month: "Dec", day: 28, label: "Market" } }), ["Dec 28 Market"]);
  assert.deepEqual(of({}), []);
  assert.deepEqual(plannedLines([{ ...base, visual: "end", checklist: ["Flour", "Salt"] }]), []);
  const g = readGate([{ beat: 1, at: 5.1, share: 1 }, { beat: 1, at: 5.1, share: 0, drawn: true }]);
  assert.equal(g.pass, false);
  assert.match(g.note, /^What is drawn on the photo couldn't be read back from the picture at 5\.1s/);
});
