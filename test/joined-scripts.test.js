// Arabic, Hebrew and Hindi words on screen: kept whole, in the right order, in a font that has their letters.
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { pageLanguage, scriptFonts } from "../src/build.js";
import { cardRoom, saysMore } from "../src/card-captions.js";
import { misread, placeWords } from "../src/heard-line.js";
import { normWord } from "../src/word-locks.js";
import { endsClause, endsSentence, fontLanguages, hasMarks } from "../src/lang.js";

const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
const block = html.split("// <letters>")[1].split("// </letters>")[0];
const letters = (rtl) => new Function("RTL", `${block}; return lettersOf;`)(rtl);

test("a word of joined letters is never taken apart, and nothing is in a right-to-left video", () => {
  const latin = letters(false);
  assert.deepEqual(latin("Loaf"), ["L", "o", "a", "f"]);
  assert.deepEqual(latin("cafe\u0301"), ["c", "a", "f", "é"]);
  assert.deepEqual(latin("السنبلة"), ["السنبلة"]);
  assert.deepEqual(latin("रोटी"), ["रोटी"]);
  // Letter by letter, "24" in an Arabic line came out as "42".
  assert.deepEqual(letters(true)("24"), ["24"]);
});

test("no text effect of the Director splits a planned word by itself", () => {
  assert.doesNotMatch(html, /Array\.from\(n\.textContent\)\.forEach/);
  assert.match(html, /const letters = words\.flatMap\(lettersOf\)/);
});

test("Arabic and Urdu punctuation ends a caption line", () => {
  assert.ok(endsSentence("الجميل؟") && endsSentence("ہے۔") && endsClause("الصبر،") && endsClause("أولا؛"));
  assert.ok(!endsSentence("الصبر،") && !endsClause("الخبز"));
});

const woff = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(2000)]);
const spec = (brand, line, language) => ({ brand, data: { language, beats: [{ onScreen: line }] } });

test("a brand font with Arabic in it draws the Arabic, in the weights its Latin files have", async () => {
  const dir = await mkdtemp(join(tmpdir(), "script-"));
  const faces = '@font-face { font-family: "Cairo"; src: url("a"); font-weight: 400; font-style: normal; }\n@font-face { font-family: "Cairo"; src: url("b"); font-weight: 700; font-style: normal; }';
  const css = await scriptFonts(spec({ font: "Cairo" }, "الخبز", "ar"), dir, async () => new Response(woff), faces);
  const cairo = [...css.matchAll(/font-family: "Cairo"; src: url\("assets\/fonts\/([^"]+)"\).*?font-weight: (\d+);.*unicode-range: U\+0600/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(cairo, [["cairo-arabic-400-normal.woff2", "400"], ["cairo-arabic-700-normal.woff2", "700"]]);
  assert.match(css, /font-family: "Pulse Sans"; src: url\("assets\/fonts\/noto-sans-arabic-arabic-500/);
  assert.ok((await readdir(join(dir, "assets", "fonts"))).includes("cairo-arabic-700-normal.woff2"));
});

test("a brand font without the script borrows an open one; Latin videos ask for nothing; no network is no fault", async () => {
  const dir = await mkdtemp(join(tmpdir(), "script-"));
  const css = await scriptFonts(spec({ font: "Lora" }, "الخبز", "fa"), dir, async (u) => (u.includes("/lora/") ? new Response("no", { status: 404 }) : new Response(woff)));
  assert.match(css, /font-family: "Lora"; src: url\("assets\/fonts\/noto-sans-arabic-arabic-400/);
  assert.equal(await scriptFonts(spec({ font: "Lora" }, "Bread", "es"), dir, async () => assert.fail("not asked")), "");
  assert.equal(await scriptFonts(spec({ font: "Lora" }, "रोटी", "hi"), dir, async () => { throw new Error("offline"); }), "");
});

test("a second script in one video is named even when one package covers both", () => {
  assert.deepEqual(fontLanguages(spec({ name: "مخبز" }, "रोटी", "hi")), ["hi"]);
  assert.deepEqual(fontLanguages(spec({ name: "مخبز" }, "रोटी", "hi"), { all: true }), ["hi", "ar"]);
});

test("the page of a right-to-left video runs right to left, and its words keep their spaces on the right side", async () => {
  assert.match(html, /#root\.rtl \{ direction: rtl; \}/);
  // A space set as marginRight stands on the wrong side of the word there: two words touched.
  const dir = new URL("../templates/director/lib/", import.meta.url);
  for (const f of ["bento-grid", "frutiger-aero", "ink-cartoon", "memphis-80s", "museum-plate", "poster-reel", "scifi-hud"]) assert.doesNotMatch(await readFile(new URL(`${f}.js`, dir), "utf8"), /spans\.length - 1\]\.style\.marginRight/, f);
});

test("letters the Latin file doesn't have come from the brand's own font, italics included", async () => {
  const dir = await mkdtemp(join(tmpdir(), "script-"));
  const faces = ["normal", "italic"].map((st) => `@font-face { font-family: "Lora"; src: url("a"); font-weight: 400; font-style: ${st}; }`).join("\n");
  const asked = [];
  const net = async (u) => (asked.push(u.split("/files/")[1]), new Response(woff));
  // Polish, and a Latin video with none of those letters.
  const css = await scriptFonts(spec({ font: "Lora" }, "Świeży *chleb* żytni", "pl"), dir, net, faces);
  assert.match(css, /"Lora"; src: url\("assets\/fonts\/lora-latin-ext-400-normal/);
  assert.match(css, /"Lora"; src: url\("assets\/fonts\/lora-latin-ext-400-italic/);
  assert.match(css, /"Pulse Sans"; src: url\("assets\/fonts\/dm-sans-latin-ext-500/);
  assert.ok(!asked.some((f) => /vietnamese|cyrillic|greek/.test(f)));
  assert.equal(await scriptFonts(spec({ font: "Lora" }, "Pain d’été, cœur fondant", "fr"), dir, async () => assert.fail("not asked"), faces), "");
  const viet = await scriptFonts(spec({ font: "Lora" }, "Ủ bột", "vi"), dir, net, faces);
  assert.match(viet, /lora-vietnamese-400-normal.*U\+1EA0-1EF9/);
  assert.match(await scriptFonts(spec({ font: "Lora" }, "Свежий хлеб", "ru"), dir, net, faces), /lora-cyrillic-400-normal/);
});

const marks = new Function(`${html.split("// <marks>")[1].split("// </marks>")[0]}; return marksOf;`)();

test("words with marks above their letters get the room for them; scripts with no italics are never slanted or spaced out", () => {
  assert.deepEqual(marks(["Fresh bread", "6 a.m.", undefined]), []);
  // A capital's accent stood above the mask: "BRÛLÉE" read as "BRÜLÉE" in capitals, "Ångström" lost its ring.
  for (const line of ["Été à Montréal", "Świeży chleb", "Überall", "Ångström".normalize("NFD")]) assert.deepEqual(marks(["Fresh bread", line]), ["accents"], line);
  assert.match(html, /#root\.accents \.mask \{ padding-top: 0\.24em; margin-top: -0\.24em; \}/);
  assert.deepEqual(marks(["Ấm"]), ["marks"]);
  // The same letter typed as a base and two marks.
  assert.deepEqual(marks(["Ấm".normalize("NFD")]), ["marks"]);
  for (const line of ["नहीं", "น้ำ", "রুটি"]) assert.deepEqual(marks([line]), ["marks", "upright"], line);
  // The Look guard asks the same question outside the page.
  for (const line of ["Fresh", "Été", "Świeży", "Ấm", "नहीं", "น้ำ", "الخبز"]) assert.equal(hasMarks(line), marks([line]).includes("marks"), line);
  assert.match(html, /#root\.marks \.mask \{ padding-top: 0\.26em/);
  assert.match(html, /RTL \|\| MARKS\.length \? 142/);
});

test("in a wide frame a right-to-left line stands at the right, and the product moves over to the left", () => {
  assert.match(html, /#root\.rtl\.wide \.card:not\(\.center\):not\(\.solo\) \{ left: 40%;/);
  assert.match(html, /#root\.rtl\.wide \.cut:not\(\.lift\),\s+#root\.rtl\.wide \.sweep \{ left: 32%; \}/);
});

test("the page is marked with the language of its words", async () => {
  assert.equal(pageLanguage('<html lang="en">', "tr"), '<html lang="tr">');
  for (const bad of [undefined, "", '"><script>', "Turkish"]) assert.equal(pageLanguage('<html lang="en">', bad), '<html lang="en">');
  const root = new URL("../templates/", import.meta.url);
  for (const t of await readdir(root)) assert.match(await readFile(new URL(`${t}/index.html`, root), "utf8").catch(() => '<html lang="en">'), /<html lang="en">/, t);
});

test("Hindi vowel signs are part of a word, Arabic vowel points aren't", () => {
  assert.notEqual(normWord("की"), normWord("का"));
  assert.equal(normWord("नहीं।"), "नहीं");
  assert.equal(normWord("خُبْز"), normWord("خبز"));
  // "जल्दी" and "जल्द" share their letters but not their signs; the voice says more than the card only by whole words.
  assert.equal(saysMore("जल्दी नहीं", "जल्दी नहीं"), false);
  assert.equal(saysMore("कभी नहीं", "रोटी सुबह बनती है"), true);
});

test("a taller row counts when captions share the frame with a text card", () => {
  const room = (line, size = "9:16", language) => cardRoom({ size, data: { language } }, line);
  assert.ok(room("जल्दी नहीं। कभी नहीं") && room("لا نستعجل أبدا", "9:16", "ar"));
  assert.ok(!room("हम अपनी रोटी में कभी जल्दी नहीं करते") && !room("जल्दी नहीं", "1:1") && !room("कभी जल्दी नहीं", "16:9"));
  assert.ok(room("We never rush the dough here"));
});

test("a Hindi line is matched with what the reader heard, breathed consonants and all", () => {
  const heard = ["जोबीस", "गंटे", "का", "देर्या"].map((w, i) => ({ w, start: i, end: i + 0.8 }));
  assert.ok(placeWords("चौबीस घंटे का धैर्य।", heard, 4, "hi").slice(1).every((w) => !w.guess));
  assert.equal(misread("चौबीस घंटे का धैर्य।", heard, "hi"), null);
  assert.equal(misread("चौबीस घंटे का धैर्य।", ["नमस्ते", "दुनिया", "आप", "कैसे"].map((w, i) => ({ w, start: i, end: i + 0.8 })), "hi")?.kind, "other");
});
