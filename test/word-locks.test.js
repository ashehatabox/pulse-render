import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// E13 render side (templates/director/lib/word-locks.js): word-locked reveals.
const require = createRequire(import.meta.url);
require("../templates/director/lib/word-locks.js");
const WL = globalThis.PulseWordLocks;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const typeCard = readFileSync(new URL("../templates/director/lib/type-card.js", import.meta.url), "utf8");

const beat = (extra) => ({ start: 4, seconds: 5, onScreen: "Baked *slow* for 48 hours", ...extra });
const texts = ["Baked", "slow", "for", "48", "hours"];

test("word locks: matching follows the worker's rules (normalised, plurals, in order)", () => {
  assert.equal(WL.norm("Loaves'"), "loaves");
  assert.equal(WL.norm("noon?"), "noon");
  assert.ok(WL.same("loaf", "loafs"));
  assert.ok(!WL.same("at", "ats"), "short words never match as plurals");
  const locks = [{ text: "slow", at: 5.2, kind: "accent" }, { text: "48", at: 5.9, kind: "number" }];
  const m = WL.match(texts, locks);
  assert.equal(m[1].text, "slow");
  assert.equal(m[3].text, "48");
  assert.equal(m.filter(Boolean).length, 2);
});

test("word locks: no locks (or nothing heard) keeps the style's stagger", () => {
  assert.equal(WL.plan({ texts, beat: beat(), w0: 4.3 }), null);
  assert.equal(WL.plan({ texts, beat: beat({ locks: [{ text: "rye", at: 5, kind: "word" }] }), w0: 4.3 }), null);
  assert.equal(WL.stagger(null, 0.075), 0.075);
  // kicker locks are not the headline's
  assert.equal(WL.plan({ texts, beat: beat({ locks: [{ text: "slow", at: 5, kind: "word", from: "kicker" }] }), w0: 4.3 }), null);
});

test("word locks: heard words come in just before they are said, others follow, never backwards", () => {
  const b = beat({ locks: [{ text: "slow", at: 5.2, end: 5.5, kind: "accent" }, { text: "48", at: 6.1, end: 6.4, kind: "number" }] });
  const p = WL.plan({ texts, beat: b, w0: 4.3, step: 0.075, last: 8 });
  assert.equal(p.locked, 2);
  const starts = p.delays.map((d) => 4.3 + d);
  assert.ok(Math.abs(starts[1] - (5.2 - WL.LEAD)) < 1e-6, "slow lands as it is said");
  assert.ok(Math.abs(starts[3] - (6.1 - WL.LEAD)) < 1e-6, "48 lands as it is said");
  for (let k = 1; k < starts.length; k++) assert.ok(starts[k] >= starts[k - 1], "monotone");
  assert.ok(starts[2] <= starts[3], "the free word waits no longer than the next locked word");
  assert.equal(p.marks.length, 2, "accent and number pulse");
  assert.deepEqual(p.marks.map((m) => m.kind), ["accent", "number"]);
  const fn = WL.stagger(p, 0.075);
  assert.equal(typeof fn, "function");
  assert.equal(fn(3), p.delays[3]);
});

test("word locks: late speech is squeezed into the reading window; beat.job keeps the line inside 3 s", () => {
  const late = [{ text: "hours", at: 9.5, kind: "word" }];
  const p = WL.plan({ texts, beat: beat({ locks: late }), w0: 4.3, last: 7 });
  assert.ok(4.3 + p.delays.at(-1) <= 7 + 1e-6, "inside last");
  const j = WL.plan({ texts, beat: beat({ locks: late, job: "Feel how long the dough rests." }), w0: 4.3, last: 9 });
  assert.ok(j.job);
  assert.ok(4.3 + j.delays.at(-1) <= 4 + WL.JOB_WINDOW, "the job's 3 s window");
  assert.equal(j.marks.length, 0);
});

test("word locks: the stress punch-in only inside the beat's window", () => {
  assert.equal(WL.punch({ beat: beat({ stress: { w: "48", at: 6.1, end: 6.4 } }), from: 4.35, to: 8 }), 6.05);
  assert.equal(WL.punch({ beat: beat({ stress: { w: "48", at: 4.2 } }), from: 4.35, to: 8 }), null);
  assert.equal(WL.punch({ beat: beat({ stress: { w: "48", at: 8.9 } }), from: 4.35, to: 8 }), null);
  assert.equal(WL.punch({ beat: beat(), from: 4.35, to: 8 }), null);
  // On the payoff the picture moves 0.2 s before the word; with no room for that it moves with the word.
  const lands = (at) => WL.punch({ beat: beat({ stress: { w: "48", at }, energy: { intent: "payoff", level: 92 } }), from: 4.35, to: 8 });
  assert.equal(lands(6.1), 5.9);
  assert.equal(lands(4.45), 4.35);
  assert.equal(lands(4.2), null);
  assert.equal(WL.punch({ beat: beat({ stress: { w: "48", at: 6.1 }, energy: { intent: "list", level: 50 } }), from: 4.35, to: 8 }), 6.05);
});

test("word locks: the Director and the type card are wired (and can be switched off)", () => {
  assert.match(html, /<script src="lib\/word-locks\.js"><\/script>/);
  assert.match(html, /const WLOCK = !!window\.PulseWordLocks && data\.wordLocks !== false;/);
  assert.ok((html.match(/stagger: ST\(0\.\d+\) \}, w0\)/g) || []).length >= 15, "word entrances use the lock stagger");
  assert.match(html, /window\.PulseWordLocks\.punch\(/);
  assert.match(typeCard, /WL\.plan\(/);
});

test("no word waits long for the voice: a late one comes in with the line and only pulses when it is said", () => {
  // "Then a *tin* turned up" while the voice says "In 1968, a baker pulled a tin…": "Then a" stood alone for three seconds.
  const line = ["Then", "a", "tin", "turned", "up"];
  const p = WL.plan({ texts: line, beat: { start: 10, seconds: 5, locks: [{ text: "tin", at: 13, end: 13.3, kind: "accent" }] }, w0: 10.3, step: 0.075, last: 14 });
  assert.ok(p.delays.at(-1) < 0.5, JSON.stringify(p.delays));
  assert.deepEqual(p.marks, [{ k: 2, at: 13, kind: "accent" }]);
  // An empty card: the quote is said two seconds in.
  const q = WL.plan({ texts: ["Keep", "going"], beat: { start: 10, seconds: 5, locks: [{ text: "Keep", at: 12.3, end: 12.5 }, { text: "going", at: 12.6, end: 13 }] }, w0: 10.3, step: 0.075, last: 14 });
  assert.ok(q.delays.at(-1) < 0.5, JSON.stringify(q.delays));
  // Words said one after another still land on the voice.
  const v = WL.plan({ texts: ["Keep", "going"], beat: { start: 10, seconds: 5, locks: [{ text: "Keep", at: 10.8, end: 11 }, { text: "going", at: 11.5, end: 12 }] }, w0: 10.3, step: 0.075, last: 14 });
  assert.deepEqual(v.delays, [0.32, 1.02]);
});
