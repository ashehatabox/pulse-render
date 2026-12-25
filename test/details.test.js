// The small drawings Pulse's plans can ask for on a photo (Pulse's details.ts): a ticked list, tags, a date, a place,
// steps, menu rows, a word looked up, a question with its answer, a pick of two, a round badge, opening credits.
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
  assert.deepEqual(said.sort(), [["ask", "text.ask"], ["badge", "text.badge"], ["credits", "text.credits"], ["date", "text.calendar"], ["list", "text.checklist"], ["pick", "text.poll"], ["place", "overlay.pin"], ["rows", "text.leader"], ["steps", "text.timeline"], ["tags", "text.chips"], ["word", "text.define"]]);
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

test("a question is read before its answer lands, and neither comes without the other", () => {
  const p = piece("text.ask");
  assert.match(p, /const said = .*0\.35 \+ reading\(q\)/);
  assert.match(p, /if \(both && \(.*> 48 .*> 18 \|\| out - said < 1\.5\)\) return;/);
  assert.match(p, /const at = both \? said : t0 \+ 0\.25;/);
  // The answer stands under the bubble, whose top is under a two-row line.
  assert.match(p, /under = top \+ bub\.offsetHeight/);
});

test("names are never cut, and nobody is left out of the credits", () => {
  assert.match(piece("text.poll"), /oa\.length > 12 \|\| ob\.length > 12\) return/);
  assert.match(piece("text.poll"), /"--opt", Math\.min\(5\.6, room \/ \(0\.62 \* Math\.max\(oa\.length, ob\.length\)\)\)/);
  const c = piece("text.credits");
  assert.match(c, /all !== b\.credits\.length \|\| at \+ span\(pairs\) > out/);
  assert.doesNotMatch(c, /while \(pairs\.length/);
  assert.match(c, /ro\.style\.color = S\.brand\.captionAccent/);
});

test("a drawing is read back like a line, so one that was left out is named", () => {
  const base = { start: 2, seconds: 5, onScreen: "When to *order*" };
  const of = (o) => plannedLines([{ ...base, ...o }]).filter((x) => x.drawn).map((x) => x.line);
  assert.deepEqual(of({ leader: [["Batard", "Every day"], ["Boule", "$14"]] }), ["Batard Every day Boule $14"]);
  assert.deepEqual(of({ define: { word: "Batard", means: "A short oval loaf" } }), ["Batard A short oval loaf"]);
  assert.deepEqual(of({ timeline: ["Mix", "Rest"] }), ["Mix Rest"]);
  assert.deepEqual(of({ calendar: { month: "Dec", day: 28, label: "Market" } }), ["Dec 28 Market"]);
  assert.deepEqual(of({ ask: "Can I freeze it?", answer: "Yes, sliced" }), ["Can I freeze it?"]);
  assert.deepEqual(of({ poll: { a: "Batard", b: "Boule", pick: "b" } }), ["Batard Boule"]);
  // Turned round a ring, or one name after the other: the reader can't tell those from a missing one.
  assert.deepEqual(of({ badge: "Baked to order" }), []);
  assert.deepEqual(of({}), []);
  assert.deepEqual(plannedLines([{ ...base, visual: "end", checklist: ["Flour", "Salt"] }]), []);
  const g = readGate([{ beat: 1, at: 5.1, share: 1 }, { beat: 1, at: 5.1, share: 0, drawn: true }]);
  assert.equal(g.pass, false);
  assert.match(g.note, /^What is drawn on the photo couldn't be read back from the picture at 5\.1s/);
});

test("the web address and a typed accent word read on a cream page", () => {
  assert.match(html, /\.end \.url \{[^}]*color: var\(--end-link,/);
  assert.match(html, /set\("--end-link", contrast\(link, S\.brand\.ground\) >= 4\.5 \? link : S\.brand\.ink\)/);
  assert.match(html, /\.style-bold \.card\.solo\.typed \.head em \{\s+color: var\(--accent-ground/);
});
