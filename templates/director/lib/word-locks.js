/*
 * E13 render side: word-locked reveals (Video styles plan §6.1 E13; contract from the worker, src/word-locks.js on
 * the looks-worker branch, pulse-render PR #66).
 *
 * The worker gives every narrated beat:
 *   beat.locks  [{ text, w, at, end, kind: number | accent | word, from: onScreen | kicker }]  (video seconds)
 *   beat.stress { w, at, end } | null     the one word a punch-in may land on
 *   beat.said   { start, end } | null     first and last spoken word of the beat
 *   beat.job    "<one sentence>"          (from the brain) what the viewer should take in within ~3 s
 *
 * This file turns them into times the Director's headline card and the kinetic type card use:
 *   - each on-screen word that is heard comes in just before it is said (lead 0.18 s), the words between locks keep
 *     their style's stagger but never land after the next locked word, and nothing moves backwards in time;
 *   - no word waits long: the first is in within FIRST_WAIT of the card, and each next one within MAX_WAIT of the word
 *     before it. A word said later than that comes in at the style's own pace and only pulses when it is said, so half a
 *     line ("Then a …") or an empty card never stands there waiting for the voice;
 *   - a heard number or *accent* word gets a small pulse (scale 1 → 1.1 → 1) on the word itself when it is said;
 *   - beat.stress gets a gentle camera punch-in on a still photo shot (1 → 1.07, 0.3 s), about the focus point;
 *   - with beat.job the whole line is in by 3 s after the beat starts (the job's window), however late the voice is.
 * Without locks (no narration, or a template without the worker's fields) every time falls back to today's stagger.
 * Pure functions only (tested in test/word-locks.test.js); the template does the tweens.
 */
(function (G) {
  "use strict";

  var PEAK_LEAD = 0.2; // the payoff's punch-in starts this long before its word
  var LEAD = 0.18; // a word starts its entrance this long before it is said, so it is readable as it is heard
  var JOB_WINDOW = 3.0; // beat.job: the line is in within this many seconds of the beat's start
  var FIRST_WAIT = 0.7; // the card's first word waits at most this long for the voice
  var MAX_WAIT = 0.9; // and each next word at most this long after the one before it
  var ENTRY = 0.5; // about how long a word's entrance takes to read as landed (used for the job window)

  /** Lower-case letters and digits only (same rule as the worker's normWord). */
  function norm(w) {
    return String(w || "")
      .toLowerCase()
      .normalize("NFKC")
      .replace(/[\u2019']s$/u, "")
      .replace(/[\u0591-\u05C7\u0610-\u061A\u064B-\u065F\u0670]/g, "")
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  }

  /** Equal, or one is the other plus a plural "s" / "es" (the worker's sameWord). */
  function same(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    var s = a.length <= b.length ? a : b;
    var l = a.length <= b.length ? b : a;
    return s.length >= 3 && (l === s + "s" || l === s + "es");
  }

  function num(x) {
    return typeof x === "number" && isFinite(x);
  }

  /** The usable locks of a beat (on-screen words with a time), in time order. */
  function locksOf(beat) {
    var ls = beat && Array.isArray(beat.locks) ? beat.locks : [];
    return ls
      .filter(function (l) { return l && num(l.at) && (l.from || "onScreen") === "onScreen" && norm(l.text || l.w); })
      .slice()
      .sort(function (a, b) { return a.at - b.at; });
  }

  /**
   * Word k of the card → its lock (in order: each lock matches the first card word after the previous match).
   * `texts` are the card's words as shown. Returns an array of length texts.length: a lock or null.
   */
  function match(texts, locks) {
    var out = texts.map(function () { return null; });
    var ns = texts.map(norm);
    var after = -1;
    locks.forEach(function (l) {
      var n = norm(l.text || l.w);
      for (var k = after + 1; k < ns.length; k++) {
        if (same(ns[k], n)) {
          out[k] = l;
          after = k;
          return;
        }
      }
    });
    return out;
  }

  /**
   * Entrance delays (seconds after w0) for every card word.
   * o: { texts, beat, w0, step (the style's stagger), last (latest time a word may start; e.g. leave − reading) }
   * Returns null when nothing on the card is heard (keep the style's own stagger), else
   * { delays, marks: [{ k, at, kind }], done (time the last word starts), locked (count), job: bool }.
   */
  function plan(o) {
    var texts = o.texts || [];
    var beat = o.beat || {};
    var locks = locksOf(beat);
    if (!texts.length || !locks.length) return null;
    var hit = match(texts, locks);
    var locked = hit.filter(Boolean).length;
    if (!locked) return null;
    var w0 = num(o.w0) ? o.w0 : 0;
    var step = num(o.step) ? o.step : 0.075;
    var t0 = num(beat.start) ? beat.start : w0;
    var last = num(o.last) ? o.last : Infinity;
    var job = typeof beat.job === "string" && beat.job.trim().length > 0;
    if (job) last = Math.min(last, t0 + JOB_WINDOW - ENTRY);
    last = Math.max(w0, last);
    // Target start for each word: locked words just before they are said; the others follow the previous word.
    var start = [];
    var waits = {};
    var prev = w0 - step;
    for (var k = 0; k < texts.length; k++) {
      var t = hit[k] ? hit[k].at - LEAD : prev + step;
      if (hit[k] && t > (k ? Math.max(prev, w0) + MAX_WAIT : w0 + FIRST_WAIT)) t = prev + step; // said too late to wait for
      else if (hit[k]) waits[k] = true;
      t = Math.max(t, w0, prev + 0.04); // never before the card, never backwards, a little apart
      start.push(t);
      prev = t;
    }
    // An unlocked word may not wait past the next locked word: pull runs of free words back before it.
    for (var j = texts.length - 1; j >= 0; j--) {
      if (waits[j]) continue;
      var nx = j + 1 < texts.length ? start[j + 1] : Infinity;
      if (start[j] > nx - 0.04) start[j] = Math.max(w0, nx - 0.04);
    }
    // Squeeze into [w0, last] keeping the order (words heard after the card must already be standing).
    for (var m = 0; m < start.length; m++) start[m] = Math.min(start[m], last - (start.length - 1 - m) * 0.04);
    for (var q = 1; q < start.length; q++) start[q] = Math.max(start[q], start[q - 1]);
    var delays = start.map(function (s) { return Math.max(0, +(s - w0).toFixed(3)); });
    var marks = [];
    hit.forEach(function (l, k) {
      if (!l || (l.kind !== "number" && l.kind !== "accent")) return;
      // The pulse as the word is said, or as soon as its entrance has settled (0.35 s) if that is later; dropped when
      // that would come well after the word is over (speech squeezed into the reading window).
      var pa = Math.max(l.at, w0 + delays[k] + 0.35);
      var end = num(l.end) ? l.end : l.at + 0.3;
      if (pa <= end + 0.35) marks.push({ k: k, at: +pa.toFixed(3), kind: l.kind });
    });
    return { delays: delays, marks: marks, done: +(w0 + delays[delays.length - 1]).toFixed(3), locked: locked, job: job };
  }

  /** A GSAP stagger value: the plan's per-word delays (a function stagger) or the style's own number. */
  function stagger(p, step) {
    if (!p) return step;
    return function (k) { return p.delays[k] == null ? p.delays[p.delays.length - 1] : p.delays[k]; };
  }

  /**
   * The camera punch-in time for beat.stress on a still photo shot, or null.
   * o: { beat, from (earliest, e.g. beat start + 0.35), to (latest: the picture leaving minus the punch and a hold) }
   */
  function punch(o) {
    var beat = (o && o.beat) || {};
    var s = beat.stress;
    if (!s || !num(s.at)) return null;
    // On the line that lands the story, the picture moves a moment before the word (scout find S55), so the eye is there
    // when it is said; elsewhere it moves with the word. No room for the lead: it moves with the word there too.
    var e = beat.energy;
    var lands = !!e && (e.peak === true || e.intent === "payoff");
    var at = s.at - (lands ? PEAK_LEAD : 0.05);
    if (lands && num(o.from) && at < o.from) at = Math.min(o.from, s.at - 0.05);
    if (num(o.from) && at < o.from) return null;
    if (num(o.to) && at > o.to) return null;
    return +at.toFixed(3);
  }

  var api = { LEAD: LEAD, FIRST_WAIT: FIRST_WAIT, MAX_WAIT: MAX_WAIT, JOB_WINDOW: JOB_WINDOW, norm: norm, same: same, locksOf: locksOf, match: match, plan: plan, stagger: stagger, punch: punch };
  G.PulseWordLocks = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
