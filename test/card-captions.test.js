import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";

import { captionCards, cardRoom, saysMore } from "../src/card-captions.js";

// Card and voice lines from live plans of 2026-12-08.
const CARDS = [
  ["Hand-shaped, then *cracked* in the oven", "In steady heat, the hand-formed dough turns golden brown and cracks on top."],
  ["Perfectly round looks *right*...", "We assume the neat, even one is the good one."],
  ["Slice it first, that's *gone*", "Slice it in the kitchen and nobody sees it."],
];

test("a card keeps its captions only when the voice says more than it shows", () => {
  for (const [card, voice] of CARDS) assert.equal(saysMore(card, voice), true, card);
  assert.equal(saysMore("The fridge makes it *worse*.", "And the fridge makes it worse."), false);
  assert.equal(saysMore("Shape it by hand", "We shaped it by hand."), false);
  assert.equal(saysMore("خبزنا طازج", "خبزنا طازج"), false);
});

test("only a card that ends above the caption row has room", () => {
  const spec = (size, data = {}) => ({ template: "director", size, data });
  assert.equal(cardRoom(spec("9:16"), CARDS[0][0]), true);
  assert.equal(cardRoom(spec("9:16"), "Perfectly round only looks right until you taste one of ours"), false);
  assert.equal(cardRoom(spec("1:1"), CARDS[0][0]), false);
  assert.equal(cardRoom(spec("1:1"), CARDS[2][0]), true);
  // Four words are four rows: the captions stood on the last one (render, 2026-12-23). Three rows end above them.
  assert.equal(cardRoom(spec("1:1"), "That one sold *first*"), false);
  assert.equal(cardRoom(spec("4:5"), "That one sold *first*"), true);
  assert.equal(cardRoom(spec("1:1"), "It sold *first*"), true);
  assert.equal(cardRoom(spec("1:1", { style: "cinematic" }), CARDS[2][0]), false);
  // Wide: the card stands in the middle, the captions on the bottom edge (stills of all 24 styles, run 33).
  assert.equal(cardRoom(spec("16:9"), "Wait, then *slice*"), true);
  assert.equal(cardRoom(spec("16:9"), "Two hours, one *clean* cut"), true);
  assert.equal(cardRoom(spec("16:9"), "That one sold *first*"), false);
  assert.equal(cardRoom(spec("16:9", { style: "cinematic" }), "Wait, then *slice*"), false);
  assert.equal(cardRoom(spec("16:9", { style: "cinematic" }), "Two hours, one *clean* cut"), true);
  assert.equal(cardRoom(spec("9:16", { style: "bold" }), CARDS[0][0]), false);
  assert.equal(cardRoom(spec("9:16", { style: "bold" }), CARDS[2][0]), true);
  for (const d of [{ look: "picture-book" }, { captionSkin: "chips" }, { pattern: "wins" }]) assert.equal(cardRoom(spec("9:16", d), "Short"), false);
});

test("marks the groups said over such a card and leaves the rest alone", () => {
  const g = (start, end) => ({ start, end, words: [] });
  const full = {
    template: "director",
    size: "9:16",
    data: {
      beats: [
        { start: 0, seconds: 3, recipe: "drift", media: "p0", onScreen: "Bread", voiceover: "Look at this bread from the morning." },
        { start: 3, seconds: 4, recipe: "statement", onScreen: CARDS[0][0], voiceover: CARDS[0][1] },
        { start: 7, seconds: 3, recipe: "statement", onScreen: "Baked at dawn", voiceover: "Baked at dawn." },
        { start: 10, seconds: 3, visual: "end", recipe: "end", onScreen: "Order", voiceover: "Come and order one for the weekend." },
      ],
    },
    audio: { groups: [g(0.2, 2.5), g(3.1, 5), g(5, 6.9), g(7.1, 8), g(10.2, 12)] },
  };
  const out = captionCards(full);
  assert.deepEqual(out.audio.groups.map((x) => x.overCard === true), [false, true, true, false, false]);
  assert.equal(full.audio.groups[1].overCard, undefined);
  assert.equal(captionCards({ ...full, template: "slideshow" }).audio.groups[1].overCard, undefined);
  assert.equal(captionCards({ ...full, data: { ...full.data, language: "ja" } }).audio.groups[1].overCard, undefined);
  assert.deepEqual(captionCards({ template: "director", data: {} }), { template: "director", data: {} });
});

test("the film bars never cover a caption, and no card style sets a label in em of nothing", () => {
  const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  // The bars take 9% at the bottom in every shape; the wide and square rules lift the captions onto them.
  for (const shape of ["wide", "square"]) assert.match(html, new RegExp(`\\.style-cinematic\\.${shape} \\.cap \\{ top: auto; bottom: calc\\(9% \\+`));
  // A kicker's em is the page's 16 px, so 0.62em came out as a 10 px label.
  for (const rule of html.match(/\.style-[a-z]+ \.card:not\(\.solo\) \.kicker \{[^}]*\}/g)) assert.doesNotMatch(rule, /font-size: 0?\.\d+em/);
});

test("card captions: a Look has them over a text card only when its card stands clear of them", () => {
  const look = (id, size = "9:16", more = {}) => cardRoom({ size, data: { look: id, lookWorld: "x", captionSkin: "mono", ...more } }, "Let it cool before you *cut* it");
  for (const id of ["golden-hour", "lowpoly-world", "split-flap", "swiss-grid"]) assert.deepEqual([look(id), look(id, "1:1"), look(id, "16:9"), look(id, "9:16", { language: "ar" })], [true, true, false, false], id);
  for (const id of ["tarot-card", "analog-film", "vhs-tape"]) assert.equal(look(id), false, id);
});
