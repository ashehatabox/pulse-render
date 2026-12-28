import test from "node:test";
import assert from "node:assert/strict";
import { guardLook, lookLoses, lookNeeds } from "../src/look-guard.js";
import { applyLook, LOOKS } from "../src/looks.js";

const quiet = () => {};
const media = [{ id: "p0", kind: "image" }, { id: "f0", kind: "video" }, { id: "before", kind: "image" }, { id: "after", kind: "image" }];
const spec = (beats, o = {}) => ({ template: "director", type: o.type ?? 5, media, data: { style: "editorial", beats, look: o.look ?? "cut-paper", ...o.data } });
const end = { visual: "end", media: null, recipe: "end" };
const photo = { visual: "photo", media: "p0", recipe: "drift" };
const clip = { visual: "footage", media: "f0", recipe: "footage" };

test("a photo video keeps every Look", () => {
  for (const look of Object.keys(LOOKS)) assert.equal(guardLook(spec([photo, end], { look }), LOOKS, quiet).data.look, look);
});

test("a clip is never put inside a Look that only draws photos", () => {
  const s = spec([photo, clip, end]);
  const out = guardLook(s, LOOKS, quiet);
  assert.equal(out.data.look, undefined);
  assert.deepEqual(out.data.lookLeftOff, { look: "cut-paper", loses: ["clips", "footage"] });
  assert.equal(applyLook(out).data.lookWorld, undefined);
  assert.equal(s.data.look, "cut-paper", "the spec it was given is untouched");
  // Every Look with its own picture world, whatever its name.
  for (const [look, l] of Object.entries(LOOKS)) if (l.world || l.scene) assert.deepEqual(lookLoses(spec([clip], { look })), ["clips", "footage"], look);
  // Kinetic type: over a stock clip yes, over the owner talking no.
  assert.deepEqual(lookLoses(spec([{ ...clip, visual: "stock" }], { look: "kinetic-type" })), []);
  assert.deepEqual(lookLoses(spec([clip], { look: "kinetic-type" })), ["footage"]);
});

test("a before/after keeps its reveal", () => {
  const sweep = { visual: "after", media: "before", media2: "after", recipe: "sweep" };
  const s = spec([{ visual: "before", media: "before", recipe: "macro" }, sweep, end], { look: "analog-film", type: 11 });
  // What happened without the guard: the reveal became a drift over the before photo.
  assert.deepEqual([applyLook(s).data.beats[1].recipe, applyLook(s).data.beats[1].media], ["drift", "before"]);
  const out = applyLook(guardLook(s, LOOKS, quiet));
  assert.equal(out.data.beats[1].recipe, "sweep");
});

test("the 3D move stays where it is the video, and may go where it is one shot of many", () => {
  const depth = { visual: "photo", media: "p0", recipe: "depth" };
  assert.deepEqual(lookNeeds(spec([depth, end], { type: 1 })), ["depth"]);
  assert.deepEqual(lookNeeds(spec([photo, depth, end], { type: 5 })), []);
});

test("designed slides and story films stay as they are", () => {
  assert.deepEqual(lookNeeds(spec([{ ...photo, visual: "slide", fit: "contain" }], { type: 9 })), ["slides"]);
  assert.deepEqual(lookNeeds(spec([photo], { type: 17, data: { pattern: "story-film" } })), ["story"]);
});

test("a video of words only stays out of the Looks that are built on photos", () => {
  const card = { visual: "text", media: null, recipe: "statement", onScreen: "Ovens lie" };
  assert.deepEqual(lookNeeds(spec([card, card, end])), ["words", "cards"]);
  assert.deepEqual(lookNeeds(spec([card, photo, end])), ["cards"]);
  const looks = { "liquid-glass": { world: "glass" }, documentary: { world: "doc" }, ready: { world: "glass" } };
  for (const look of ["liquid-glass", "documentary"]) assert.equal(guardLook(spec([card, end], { look }), looks, quiet).data.look, undefined, look);
  assert.equal(guardLook(spec([card, end], { look: "ready" }), looks, quiet).data.look, "ready");
  assert.equal(guardLook(spec([card, end], { look: "liquid-glass" }), { "liquid-glass": { keeps: ["words"] } }, quiet).data.look, "liquid-glass");
  // Every other Look sets a bare card (poster reel loses the words of every other one).
  for (const look of Object.keys(LOOKS).filter((l) => !["liquid-glass", "showcase-3d", "documentary", "poster-reel"].includes(l))) assert.equal(guardLook(spec([card, end], { look }), LOOKS, quiet).data.look, look);
});

test("a text card between photos stays out of the Look that prints it in cream on cream", () => {
  const card = { visual: "text", media: null, recipe: "statement", onScreen: "Each batard: hand-shaped" };
  const looks = { "poster-reel": { world: "reel" }, risograph: { world: "riso" } };
  assert.equal(guardLook(spec([photo, card, end], { look: "poster-reel" }), looks, quiet).data.look, undefined);
  assert.equal(guardLook(spec([photo, end], { look: "poster-reel" }), looks, quiet).data.look, "poster-reel");
  assert.equal(guardLook(spec([photo, card, end], { look: "risograph" }), looks, quiet).data.look, "risograph");
  assert.equal(guardLook(spec([photo, card, end], { look: "poster-reel" }), { "poster-reel": { keeps: ["cards"] } }, quiet).data.look, "poster-reel");
});

test("right-to-left words only go into Looks that set them right to left", () => {
  const ar = (look, language = "ar") => guardLook(spec([photo, end], { look, data: { language } }), LOOKS, quiet).data.look;
  for (const look of ["fast-cut", "bold-minimal", "liquid-glass", "risograph", "poster-reel"]) assert.equal(ar(look), undefined, look);
  for (const look of ["analog-film", "cut-paper", "hand-drawn", "pov-doodle", "neon-silhouette", "kinetic-type", "designed-board", "museum-catalogue"]) assert.equal(ar(look), look);
  assert.equal(ar("fast-cut", "es"), "fast-cut");
});

test("words with marks above their letters stay out of the Looks that cut them off", () => {
  const said = (look, onScreen, looks = LOOKS) => guardLook(spec([{ ...photo, onScreen }, end], { look }), looks, quiet).data;
  for (const look of ["bold-minimal", "kinetic-type", "neobrutalist-poster", "risograph", "ink-cartoon"]) {
    assert.deepEqual(said(look, "कभी नहीं").lookLeftOff, { look, loses: ["marks"] });
    assert.equal(said(look, "Ổ bánh mì").look, undefined);
    assert.equal(said(look, "Été à Montréal").look, look);
  }
  assert.equal(said("video-essay", "कभी नहीं").look, "video-essay");
  assert.equal(said("risograph", "कभी नहीं", { risograph: { keeps: ["marks"] } }).look, "risograph");
});

test("a Look that says it keeps clips gets them; other templates pass through", () => {
  const looks = { mine: { world: "collage", keeps: ["clips", "footage"] } };
  assert.equal(guardLook(spec([clip], { look: "mine" }), looks, quiet).data.look, "mine");
  const other = { template: "slideshow", data: { look: "cut-paper", beats: [clip] }, media };
  assert.equal(guardLook(other, LOOKS, quiet), other);
});

test("a time ladder keeps the Looks whose own words fill its band off the video (audit 25)", () => {
  const rung = (n) => ({ start: n * 3, seconds: 3, media: "p0", recipe: "drift", onScreen: "Into the *oven*", rung: { label: `${n + 1} hours`, n: n + 1, of: 2 } });
  const s = spec([rung(0), rung(1), end]);
  assert.deepEqual(lookNeeds(s), ["ladder"]);
  for (const id of ["kinetic-type", "fast-cut", "bold-minimal", "poster-reel"]) assert.deepEqual(lookLoses(s, id), ["ladder"], id);
  for (const id of ["documentary", "scifi-hud", "mid-century-tv", "chalkboard"]) assert.deepEqual(lookLoses(s, id), [], id);
  assert.deepEqual(lookNeeds({ ...s, data: { ...s.data, devices: false } }), []);
});
