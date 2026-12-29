import test from "node:test";
import assert from "node:assert/strict";

import { placeWords } from "../src/heard-line.js";
import { sayable, splitJoined, videoWords, withSounds } from "../src/sayable.js";

const spec = { brand: { name: "The Enchanted Loaf" }, data: { beats: [{ onScreen: "Sourdough, every Friday", voiceover: "Fresh bread from Nora. Follow @theenchantedloaf." }] } };
const words = videoWords(spec);
const say = (s, o) => sayable(s, "", { words, ...o });

test("said names: handles, tags and addresses are said in words", () => {
  const says = {
    "Follow @theenchantedloaf for more.": "Follow at the enchanted loaf for more.",
    "Find us at @the_enchanted.loaf.": "Find us at the enchanted loaf.",
    "Order at theenchantedloaf.ca/menu.": "Order at the enchanted loaf dot C A slash menu.",
    "Order at www.theenchantedloaf.ca/": "Order at the enchanted loaf dot C A",
    "Write to hello@theenchantedloaf.ca today.": "Write to hello at the enchanted loaf dot C A today.",
    "Go to shop.enchanted-loaf.co.uk now": "Go to shop enchanted loaf dot co dot U K now",
    "Tag us #SourdoughFriday": "Tag us hashtag Sourdough Friday",
    "Use the hashtag #freshbread": "Use the hashtag fresh bread",
    "Come by on Friday. #sourdough #freshbread": "Come by on Friday.",
    "Order at pulsetwins.com": "Order at pulsetwins dot com",
  };
  for (const [a, b] of Object.entries(says)) assert.equal(say(a), b);
});

test("said names: signs and smileys the voice reads by name", () => {
  const says = {
    "*Really* good _bread_ **now**": "Really good bread now",
    "Fresh bread \u{1F35E} on Friday \u2728!": "Fresh bread on Friday!",
    "Hi \u{1F44B}\u{1F3FD} Toronto \u{1F1E8}\u{1F1E6}": "Hi Toronto",
    "Rated 4.8\u2605 by you": "Rated 4.8 stars by you",
    "\u2605\u2605\u2605\u2605\u2605 from us": "5 stars from us",
    "It weighs ~500 g": "It weighs about 500 grams",
    "A 24 \u00D7 12 cm tin, or 24x12": "A 24 by 12 centimetres tin, or 24 by 12",
    "See you :)": "See you",
    "Eggs @ $5": "Eggs at 5 dollars",
    "10x faster": "10 times faster",
  };
  for (const [a, b] of Object.entries(says)) assert.equal(say(a), b);
});

test("said names: a joined name is split only when known words explain every letter", () => {
  assert.equal(splitJoined("theenchantedloaf", words), "the enchanted loaf");
  assert.equal(splitJoined("enchantedloaf2024", words), "enchanted loaf 2024");
  assert.equal(splitJoined("breadtopia", words), "breadtopia");
  assert.equal(splitJoined("ithaca", words), "ithaca");
  assert.equal(splitJoined("friday", words), "friday");
  assert.equal(splitJoined("BakeWithNora"), "Bake With Nora");
  assert.ok(!words.includes("theenchantedloaf"), "a handle in the script is not a word to split by");
});

test("said names: the owner's own sounds win, whole words only, in every language", () => {
  const says = [{ write: "Nguyen", say: "win" }, { write: "Siobhan", say: "shiv-awn" }, { write: "win", say: "x" }];
  assert.equal(say("Mrs. Nguyen's bread, by SIOBHAN.", { says }), "Mrs. win's bread, by shiv-awn.");
  assert.equal(withSounds("Nguyens and nguyen.ca and @nguyen", says), "Nguyens and nguyen.ca and @nguyen");
  assert.equal(sayable("Le pain de Nguyen", "fr", { says }), "Le pain de win");
  assert.equal(withSounds("A C++ class", [{ write: "C++", say: "see plus plus" }]), "A see plus plus class");
  for (const bad of [null, "x", [{ write: "", say: "a" }], [{}]]) assert.equal(withSounds("as written", bad), "as written");
});

test("said names: an address stays lit until its last part is said", () => {
  // As heard from the free voice, 2026-12-28.
  const heard = [["Order", 0, 0.2], ["at", 0.2, 0.38], ["the", 0.38, 0.5], ["Enchanted", 0.5, 1], ["Loaf", 1, 1.3], ["Dot,", 1.3, 1.62], ["see", 1.7, 1.9], ["a", 1.9, 2.1], ["slash", 2.1, 2.4], ["menu", 2.4, 2.84], ["by", 2.84, 3.14], ["Thursday.", 3.14, 3.42]].map(([w, start, end]) => ({ w, start, end }));
  const out = placeWords("Order at theenchantedloaf.ca/menu by Thursday.", heard, 3.5);
  assert.deepEqual(out.map((w) => [w.w, w.start, w.end]), [["Order", 0, 0.2], ["at", 0.2, 0.38], ["theenchantedloaf.ca/menu", 0.38, 2.84], ["by", 2.84, 3.14], ["Thursday.", 3.14, 3.42]]);
});
