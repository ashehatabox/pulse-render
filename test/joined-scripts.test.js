// Arabic, Hebrew and Hindi words on screen: kept whole, in the right order, in a font that has their letters.
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { scriptFonts } from "../src/build.js";
import { endsClause, endsSentence, fontLanguages } from "../src/lang.js";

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
