import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { captionGroups, tidyWords } from "../src/audio.js";
import { misread, misreadLine, pairWords, placeWords, saidGate } from "../src/heard-line.js";
import { sayable } from "../src/sayable.js";
import { wordGaps } from "../src/split-cuts.js";

// Recorded 2026-12-23: lines read by the free voices and transcribed by the worker's own word reader.
const LINES = JSON.parse(readFileSync(new URL("./fixtures/heard-lines.json", import.meta.url), "utf8")).map((l) => ({ ...l, heard: tidyWords(l.heard.map(([w, start, end]) => ({ w, start, end }))) }));
const line = (start) => LINES.find((l) => l.text.startsWith(start));
const at = (l) => Object.fromEntries(placeWords(l.text, l.heard, l.seconds).map((w) => [w.w, w.start]));
const heardAt = (l, w) => l.heard.find((h) => h.w === w).start;

test("placeWords: every written word comes back once, in order, with a time inside the line", () => {
  for (const l of LINES) {
    const placed = placeWords(l.text, l.heard, l.seconds);
    assert.deepEqual(placed.map((w) => w.w), l.text.split(/\s+/), l.text);
    placed.forEach((w, i) => assert.ok(w.end > w.start && (i === 0 || w.start >= placed[i - 1].start) && w.end <= l.seconds + 0.6, `${l.text}: ${w.w}`));
  }
});

test("placeWords: one word spelled another way no longer moves the rest of the line", () => {
  const bake = line("It's on this week's");
  assert.equal(bake.heard.length, 8, "heard as one word: Bakebook");
  assert.equal(at(bake)["for"], heardAt(bake, "for"));
  assert.equal(at(bake)["Bake"], heardAt(bake, "Bakebook"));
  const doors = line("Doors open");
  assert.equal(at(doors)["24-hour"], heardAt(doors, "24"));
  assert.equal(at(doors)["sourdough"], heardAt(doors, "sourdough"));
  const degrees = line("Twenty-four");
  assert.equal(at(degrees)["hours"], heardAt(degrees, "hours"), "number words and figures are the same");
  assert.equal(at(degrees)["450-degree"], heardAt(degrees, "450"));
});

test("placeWords: only the word nobody recognised is guessed, and it takes the time of what was heard there", () => {
  const cookie = line("Comment loaf");
  const placed = placeWords(cookie.text, cookie.heard, cookie.seconds);
  assert.ok(placed.filter((w) => w.guess).length <= 2);
  assert.equal(at(cookie)["cookie:"], heardAt(cookie, "cookie,"));
  const open = line("Open Mon.");
  assert.equal(at(open)["Fri."], heardAt(open, "Friday"));
  assert.equal(at(open)["from"], heardAt(open, "from"));
});

test("placeWords: nothing heard, or another line altogether, is spread as before; no-space languages keep their own way", () => {
  const none = placeWords("Post three photos", [], 1.5);
  assert.ok(none.every((w) => w.guess) && Math.abs(none.at(-1).end - 1.5) < 0.01);
  const other = placeWords("Post three photos", [{ w: "Thanks", start: 0.2, end: 0.5 }, { w: "everyone", start: 0.5, end: 1 }], 1.2);
  assert.ok(other.every((w) => w.guess));
  assert.deepEqual([other[0].start, other.at(-1).end], [0.2, 1]);
  assert.deepEqual(placeWords("", []), []);
});

test("pairWords: figures must be the same figure", () => {
  assert.equal(pairWords(["60"], [{ w: "16", start: 0, end: 1 }]).length, 0);
  assert.equal(pairWords(["$1,200"], [{ w: "$1", start: 0, end: 1 }, { w: ",200", start: 1, end: 2 }]).length, 1);
});

test("a picture cut never lands beside a guessed word", () => {
  const w = [{ start: 0, end: 0.4 }, { start: 0.5, end: 0.9, guess: true }, { start: 1, end: 1.4 }, { start: 1.6, end: 2 }];
  assert.deepEqual(wordGaps(w).map((g) => g.t), [1.5]);
});

test("misread: quiet on lines the voice said, whatever the reader made of names", () => {
  for (const l of LINES.filter((x) => !x.text.startsWith("Call"))) assert.equal(misreadLine(l.text, sayable(l.text), l.heard), null, l.text);
});

test("misread: a missing figure, a line cut short, another line, and words that aren't in the script", () => {
  const call = line("Call 416");
  const wrong = misreadLine(call.text, sayable(call.text), call.heard);
  assert.deepEqual([wrong.kind, wrong.word], ["figure", "24"]);
  const doors = line("Doors open");
  assert.equal(misread(sayable(doors.text), doors.heard.slice(0, 4)).kind, "short");
  assert.equal(misread("Every loaf is shaped by hand", doors.heard).kind, "other");
  assert.equal(misread(doors.text, []).kind, "silent");
  const bake = line("It's on this week's");
  const read = "Read this warmly and slowly please".split(" ").map((w, i) => ({ w, start: i * 0.3, end: i * 0.3 + 0.2 }));
  assert.equal(misread(bake.text, [...read, ...bake.heard.map((h) => ({ ...h, start: h.start + 2, end: h.end + 2 }))]).kind, "extra");
});

test("saidGate: a note with its time, never a failure of its own", () => {
  assert.equal(saidGate(null), null);
  assert.deepEqual(saidGate([]), { id: "voice-said", pass: true, soft: true });
  const g = saidGate([{ beat: 2, at: 6.1, kind: "figure", word: "24" }]);
  assert.equal(g.soft, true);
  assert.match(g.note, /at 6\.1s "24" isn't heard as written/);
  assert.deepEqual(g.at, [6.1]);
});

test("sayable: short forms the free voice reads by their letters are spelled out", () => {
  const says = {
    "We close at noon on Dec. 24.": "We close at noon on December 24.",
    "Open Mon-Fri, 9am-5pm.": "Open Monday to Friday, 9am to 5pm.",
    "Pick up Sat. and Sun. only.": "Pick up Saturday and Sunday only.",
    "It took 3 hrs. Then we ate.": "It took 3 hours. Then we ate.",
    "A 5 kg bag, 24 cm wide.": "A 5 kilogram bag, 24 centimetres wide.",
    "Add 2 tbsp. of honey at 230°C.": "Add 2 tablespoons of honey at 230 degrees Celsius.",
    "Find us at 12 Queen St. West.": "Find us at 12 Queen Street West.",
    "Only 1/2 a cup, or 1 1/2 cups.": "Only half a cup, or 1 and a half cups.",
    "It costs $4.50 a cup, $25/person.": "It costs 4 dollars 50 a cup, 25 dollars per person.",
    "$12, please. A $12 loaf, $5-10 a box.": "12 dollars, please. A 12 dollar loaf, 5 to 10 dollars a box.",
    "We raised $1.5M since 1998.": "We raised 1.5 million dollars since 19 98.",
    "Open Sat & Sun 9:00-5:30, or 5:00 p.m.": "Open Saturday and Sunday 9 o'clock to 5 30, or 5 p.m.",
    "Call 416-555-0199. Rated 9/10.": "Call 4 1 6, 5 5 5, 0 1 9 9. Rated 9 out of 10.",
    "Save 20% \u2192 our #1 seller, 10x faster": "Save 20%, our number 1 seller, 10 times faster",
    "Coffee w/ milk & no. 7": "Coffee with milk and number 7",
    "The cabin is 400 sq. ft.": "The cabin is 400 square feet.",
  };
  for (const [a, b] of Object.entries(says)) assert.equal(sayable(a), b);
});

test("sayable: words that only look like short forms, plain figures and other languages stay as written", () => {
  for (const s of ["See you there. It is warm in the sun. Sit in the Sun.", "We baked 1998 loaves in 2008.", "A 1:1 call on 5/12.", "St. John's bakes at 12.5% off.", "The dog sat. We may march on.", "iPhone 5G, a 3-in-1 kit"]) assert.equal(sayable(s), s);
  assert.equal(sayable("Ouvert de 8-10 h, 5 min. à pied", "fr"), "Ouvert de 8-10 h, 5 min. à pied");
});

test("captionGroups: a short form's full stop doesn't end the caption; a real sentence end does", () => {
  const lines = (s, o) => captionGroups(s.split(" ").map((w, i) => ({ w, start: i * 0.3, end: i * 0.3 + 0.25 })), 6, o).map((g) => g.words.map((w) => w.w).join(" "));
  assert.deepEqual(lines("Pick up Sat. or Sun. until Dec. 24."), ["Pick up Sat. or Sun.", "until Dec. 24."]);
  assert.deepEqual(lines("Doors open at 9 a.m. with coffee. We close at 5 p.m. Come early."), ["Doors open at 9 a.m. with coffee.", "We close at 5 p.m.", "Come early."]);
  assert.deepEqual(lines("The answer is no. Dr. Nguyen agrees."), ["The answer is no.", "Dr. Nguyen agrees."]);
  assert.deepEqual(lines("Kom om 5 min. eerder langs", { language: "nl" }), ["Kom om 5 min.", "eerder langs"]);
});
