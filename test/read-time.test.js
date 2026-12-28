import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { beatImages } from "../src/build.js";
import { LEAD, LEAD_MIN, ON_BEAT_LEAD, OPENS_SLOWLY, holdLines, isTurnCut, landsAt, readHold, readableShots } from "../src/read-time.js";

const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const CATALOG = JSON.parse(readFileSync(new URL("../src/motion-catalog.json", import.meta.url), "utf8")).items;
const media = [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }, { id: "v0", kind: "video" }];
const files = { p0: "a.jpg", p1: "b.jpg", v0: "c.mp4" };
const full = (beats, data = {}) => ({ template: "director", durationSeconds: 20, media, files, data: { beats, ...data } });
// The opening of a live video of 2026-12-08 whose review said "the text is cut off at the top".
const opening = [
  { start: 0, seconds: 2, media: "p0", onScreen: "Team golden or team *amber* crust?" },
  { start: 2, seconds: 3, media: "p1", onScreen: "one *soft* middle" },
  { start: 5, seconds: 5, media: "p0", onScreen: "Yours" },
];

test("holdLines: a photo waits while the line before it is still being read", () => {
  const out = holdLines(full(opening)).data.beats;
  assert.equal(out[1].picLead, LEAD_MIN, "six words need more than a 2 s opening has");
  assert.equal(out[0].picLead, undefined);
  assert.ok(out[2].picLead > LEAD_MIN && out[2].picLead <= LEAD, "three words on 3 s need a little");
});

test("holdLines: a cut moved onto the music changes the picture on the beat, not half a second before it", () => {
  const second = (x, data) => holdLines(full([opening[0], { ...opening[1], onBeat: true, ...x }], data)).data.beats[1].picLead;
  assert.equal(second({}), ON_BEAT_LEAD);
  assert.equal(holdLines(full([{ ...opening[0], onScreen: "" }, { ...opening[1], onBeat: true }])).data.beats[1].picLead, ON_BEAT_LEAD, "also with no line before it");
  assert.equal(second({ transition: "burn" }), undefined, "a named transition keeps its own timing");
  assert.equal(second({ split: { kind: "j" } }), undefined);
  assert.equal(second({}, { lookWorld: "collage" }), LEAD_MIN);
  // The dissolve's own curve in the template (power2.out over at least 0.35 s) is half through after a fifth of it.
  assert.ok(html.includes("duration: Math.max(0.35, Math.min(0.7, t0 - mStart + 0.15)), ease: \"power2.out\" }, mStart)"));
  assert.ok(Math.abs(0.35 * (1 - Math.cbrt(0.5)) - ON_BEAT_LEAD) < 0.01);
});

test("a line over a clip stays until the clip ends: the next photo lies under it, so nothing changes before the beat", () => {
  const code = /const nextMediaAt = (\(i\) => \{[\s\S]*?\n      \});/.exec(html)[1];
  const at = (els, next = {}, wiped = []) => {
    const el = (id) => (id in els ? { getAttribute: () => String(els[id]) } : null);
    const off = "POV PROC LOOP CAT RANK ADVENT PING RECAP PEEK QUOTE DUMP STAGES COMEBACK ENCORE STORIES VEL".split(" ");
    return new Function("B", "el", "WIPED", "COVER", "lateCut", "covered", ...off, `return (${code})(0)`)([{ start: 0, seconds: 3 }, { start: 3, seconds: 3, ...next }], el, new Set(wiped), 0.15, () => null, () => false, ...off.map(() => false));
  };
  assert.equal(at({ bv0: 0, bi1: 2.4 }), 3);
  assert.equal(at({ bv0: 0, bi1: 2.4 }, {}, [1]), 2.85, "the panels need a moment");
  assert.equal(at({ bv0: 0, bi1: 2.4 }, { transition: "burn" }), 2.4, "a named transition keeps its own timing");
  assert.equal(at({ bi0: 0, bi1: 2.4 }), 2.4, "two photos dissolve as before");
  assert.equal(at({ bv0: 0, bv1: 2.8 }), 2.8, "a clip after a clip lies on top");
  // The clips come after the photos in the page, so they lie over them.
  assert.ok(html.indexOf("<!--__BEAT_IMAGES__-->") < html.indexOf("<!--__BEAT_VIDEOS__-->"));
});

test("landsAt: a line follows the voice, but doesn't wait for a word said much later", () => {
  const b = { start: 10, seconds: 4, onScreen: "Hold *still*" };
  const lock = (text, at) => ({ text, at, end: at + 0.3, from: "onScreen" });
  const plain = landsAt(b, false);
  assert.ok(Math.abs(landsAt({ ...b, locks: [lock("Hold", 10.8), lock("still", 11.5)] }, false) - 1.85) < 1e-9, "said soon after: waits for it");
  assert.equal(landsAt({ ...b, locks: [lock("still", 12.6)] }, false), plain, "the card would stand half empty for two seconds");
  assert.equal(landsAt({ ...b, locks: [lock("Hold", 10.4), lock("still", 12.6)] }, false), plain);
  assert.equal(landsAt(b, true), 0, "the opening line is there from the first frame");
  assert.equal(readHold(7), 2);
});

test("holdLines: named transitions, split cuts, clips, Looks with their own world and patterns keep their timing", () => {
  const second = (x) => holdLines(full([opening[0], { ...opening[1], ...x }])).data.beats[1].picLead;
  assert.equal(second({ transition: "burn" }), undefined);
  assert.equal(second({ split: { kind: "j" } }), undefined);
  assert.equal(second({ media: "v0" }), undefined);
  assert.equal(second({ transition: "wipe" }), LEAD_MIN);
  assert.equal(holdLines(full([{ ...opening[0], media: "v0" }, opening[1]])).data.beats[1].picLead, undefined, "a clip can't be held under the next photo");
  for (const d of [{ lookWorld: "planes" }, { pattern: "list-panel" }]) assert.equal(holdLines(full(opening, d)).data.beats[1].picLead, undefined);
});

test("holdLines: over a picture world that changes on the beat, the line stays until then, however short it is", () => {
  for (const lookWorld of ["collage", "drawn", "float"]) {
    const out = holdLines(full(opening, { lookWorld })).data.beats;
    assert.deepEqual(out.map((b) => b.picLead), [undefined, LEAD_MIN, LEAD_MIN], lookWorld);
    assert.equal(holdLines(full([opening[0], { ...opening[1], transition: "burn" }], { lookWorld })).data.beats[1].picLead, undefined);
  }
});

test("beatImages: a waiting photo starts later, over the photo before it", () => {
  const html = beatImages(holdLines(full(opening)));
  const at = (id, k) => Number(new RegExp(`id="${id}"[^>]*${k}="([\\d.]+)"`).exec(html)[1]);
  assert.equal(at("bi1", "data-start"), 1.85);
  assert.equal(at("bi0", "data-duration"), 2.45, "the opening photo stays under the late dissolve");
});

test("a line stays until a late cut begins: the template's table names real transitions and never waits past the cut", () => {
  const table = JSON.parse(/const LATE_CUTS = (\{[^}]*\});/.exec(html)[1].replace(/(\w+):/g, '"$1":'));
  const known = new Set(CATALOG.filter((x) => x.kind === "transition").map((x) => x.use.transition));
  for (const [name, late] of Object.entries(table)) {
    assert.ok(known.has(name), name);
    // Under the 0.6 s the next photo is on the page early, or the entry would take reading time away.
    assert.ok(late >= 0 && late < LEAD, name);
  }
  // These start to change the picture half a second before the cut or sooner, so their lines leave as before.
  for (const name of ["dissolve", "double", "fold", "grid", "shatter", "spot", "crumple", "swing", "flicker", "bite", "subject", "shred", "pleat", "rings", "lattice"]) assert.equal(table[name], undefined, name);
});

test("a line waits for frost or smoke to clear, and no longer than that", () => {
  const wait = (name) => Number(new RegExp(`b\\.transition === "${name}" && i > 0 && el\\("bi" \\+ i\\)\\) at \\+= ([\\d.]+);`).exec(html)[1]);
  // It stood on a picture that had been clear for a quarter of a second, and a line of eight was whole for 0.75 s of a 3 s beat.
  for (const name of ["frost", "smoke"]) assert.ok(wait(name) > 0 && wait(name) <= 0.3, name);
});

test("a shot that opens slowly gives way when its line couldn't be read", () => {
  const beat = (recipe, seconds, onScreen) => ({ start: 0, seconds, media: "p0", recipe, onScreen });
  const of = (...beats) => readableShots({ template: "director", data: { beats: [beat("drift", 3, "Hello there"), ...beats] } }).data.beats.slice(1).map((b) => b.recipe);
  // Measured on 4 s beats: five words stood whole for 1.15 s (stamp) and 1.3 s (crop) of the 1.5 s they need.
  assert.deepEqual(of(beat("stamp", 4, "The dough rests all *night*"), beat("crop", 4, "The dough rests all *night*"), beat("puzzle", 4, "Every loaf is shaped by *hand*")), ["drift", "drift", "drift"]);
  assert.deepEqual(of(beat("stamp", 5, "The dough rests all *night*"), beat("puzzle", 4.5, "Shaped by *hand*"), beat("filmstrip", 4, "The dough rests all *night*"), beat("crop", 4, ""), beat("macro", 2, "The dough rests all *night*")), ["stamp", "puzzle", "filmstrip", "crop", "macro"]);
  const look = { template: "director", data: { lookWorld: "collage", beats: [beat("drift", 3, "Hi"), beat("stamp", 3, "The dough rests all *night*")] } };
  assert.equal(readableShots(look), look, "a Look with its own pictures has its own timing");
  // The template's own waits.
  const waits = /let at = t0 \+ \((r === "hero"[^;]*)\);/.exec(html)[1];
  for (const [r, wait] of Object.entries(OPENS_SLOWLY)) {
    const own = r === "unwrap" ? /b\.recipe === "unwrap" && el\("bi" \+ i\)\) at = t0 \+ ([\d.]+)/.exec(html) : new RegExp(`r === "${r}" \\? ([\\d.]+)`).exec(waits);
    assert.equal(Number(own[1]), wait, r);
  }
});

test("a repeated frame (beat.again) cuts on its beat, and only when it really is the same photo", () => {
  const b = (id, start, again, media = "p0") => ({ start, seconds: 2, media, recipe: "drift", onScreen: id, ...(again ? { again: { label: id } } : {}) });
  const spec = (beats) => ({ template: "director", media: [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }], data: { beats } });
  const leads = (beats) => holdLines(spec(beats)).data.beats.map((x) => x.picLead);
  assert.deepEqual(leads([b("Mon", 0, true), b("Tue", 2, true), b("Wed", 4, true), b("Then", 6, false, "p1")]).slice(0, 3), [undefined, 0, 0]);
  assert.notEqual(leads([b("Mon", 0, true), b("Tue", 2, true, "p1")])[1], 0);
  assert.notEqual(leads([b("Mon", 0, false), b("Tue", 2, false)])[1], 0);
});

test("the story's turn (beat.turnCut) cuts hard, with or without a line before it, and the worker and the template agree on when", () => {
  const b = (media, x = {}) => ({ start: 0, seconds: 3, media, recipe: "drift", onScreen: "A line", ...x });
  const spec = (beats, data = {}) => ({ template: "director", media: [{ id: "p0", kind: "image" }, { id: "p1", kind: "image" }], data: { ...data, beats: beats.map((x, i) => ({ ...x, start: i * 3 })) } });
  const lead = (beats, data) => holdLines(spec(beats, data)).data.beats[1].picLead;
  assert.equal(lead([b("p0"), b("p1", { turnCut: true })]), 0);
  assert.equal(lead([b("p0", { onScreen: "" }), b("p1", { turnCut: true })]), 0);
  assert.notEqual(lead([b("p0"), b("p1", { turnCut: true })], { lookWorld: "collage" }), 0, "a Look's own pictures cut their own way");
  const turns = new Function(`return ${/const TURNS = (\(list, i\) => \{.*\});\n/.exec(html)[1]}`)();
  const cases = [{ turnCut: true }, {}, { turnCut: true, recipe: "iris" }, { turnCut: true, transition: "whip" }, { turnCut: true, transition: "cut" }, { turnCut: true, media: "p0" }, { turnCut: true, split: {} }, { turnCut: true, recipe: undefined }];
  const said = cases.map((x) => [isTurnCut(b("p1", x), b("p0")), turns([b("p0"), b("p1", x)], 1)]);
  assert.deepEqual(said, [true, false, false, false, true, false, false, true].map((v) => [v, v]));
});

test("with no voice to follow, every word of a long line has set off within 0.6 s, whatever the style's own pace", () => {
  const brisk = new Function("d", "words", `return (${/const brisk = (\(d\) => .*);\n/.exec(html)[1]})(d)`);
  const words = (n) => ({ length: n });
  assert.ok(Math.abs(brisk(0.2, words(8)) * 7 - 0.6) < 1e-9, "chalk, eight words");
  assert.equal(brisk(0.075, words(8)), 0.075, "the plain rise is quick enough");
  assert.equal(brisk(0.16, words(4)), 0.16, "a short line keeps the style's pace");
  assert.equal(brisk(0.2, words(1)), 0.2);
  // Every style's word entrance goes through it.
  for (const m of html.matchAll(/SP\.wordIn === "[a-z]+"[^\n]*fromTo\(words[^\n]*stagger: (?!ST\()[^\n]*/g)) assert.fail(m[0].slice(0, 80));
});
