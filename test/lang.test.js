import { test } from "node:test";
import assert from "node:assert/strict";

import { endsSentence, ensureFonts, fontLanguages, fontPackage, joinWord, lang, noSpaces, splitWords, wordGap } from "../src/lang.js";
import { alignWords, captionGroups, whisperModel } from "../src/audio.js";

test("lang: two-letter code from the spec value", () => {
  assert.equal(lang("ja"), "ja");
  assert.equal(lang("zh-TW"), "zh");
  assert.equal(lang("pt_BR"), "pt");
  assert.equal(lang("Japanese"), "");
  assert.equal(lang(undefined), "");
});

test("noSpaces and wordGap: Chinese, Japanese and Thai have no spaces; Korean and Hindi do", () => {
  for (const l of ["zh", "ja", "th"]) {
    assert.equal(noSpaces(l), true, l);
    assert.equal(wordGap(l), "");
  }
  for (const l of ["ko", "hi", "es", "ar", ""]) assert.equal(noSpaces(l), false, l);
  assert.equal(wordGap("es"), " ");
});

test("splitWords: Japanese cut into words with punctuation kept on the word before", () => {
  const w = splitWords("毎朝、生地を三回たたみます。", "ja");
  assert.ok(w.length > 4, w.join("|"));
  assert.equal(w.join(""), "毎朝、生地を三回たたみます。");
  assert.ok(w.every((x) => !/^[、。]/.test(x)), w.join("|"));
  assert.ok(w.at(-1).endsWith("。"));
  assert.deepEqual(splitWords("Cada pan empieza.", "es"), ["Cada", "pan", "empieza."]);
  assert.deepEqual(splitWords("  ", "ja"), []);
});

test("endsSentence: Latin and CJK full stops", () => {
  for (const w of ["now.", "why?", "す。", "吗？", "好！", "「はい。」", "है।"]) assert.equal(endsSentence(w), true, w);
  for (const w of ["now", "、", "and,"]) assert.equal(endsSentence(w), false, w);
});

test("captionGroups: Japanese groups by characters and sentence ends, not six words", () => {
  const text = "毎朝、生地を三回たたみます。パンは前の晩から始まります。";
  const words = splitWords(text, "ja").map((w, i) => ({ w, start: i * 0.2, end: i * 0.2 + 0.18 }));
  const g = captionGroups(words, 6, { language: "ja" });
  const lines = g.map((x) => x.words.map((w) => w.w).join(""));
  assert.equal(lines.join(""), text);
  assert.ok(lines.every((l) => [...l].length <= 16), lines.join(" / "));
  assert.deepEqual(lines, ["毎朝、生地を三回たたみます。", "パンは前の晩から始まります。"]);
  const long = splitWords("パンはどれも、前の晩から始まります。", "ja").map((w, i) => ({ w, start: i * 0.2, end: i * 0.2 + 0.18 }));
  assert.deepEqual(captionGroups(long, 6, { language: "ja" }).map((x) => x.words.map((w) => w.w).join("")), ["パンはどれも、", "前の晩から始まります。"]);
  // The English rule is unchanged.
  const en = "One two three four five six seven. Done".split(" ").map((w, i) => ({ w, start: i * 0.3, end: i * 0.3 + 0.25 }));
  assert.equal(captionGroups(en).length, 2);
});

test("alignWords: a Japanese script line gets one time per word, not one for the whole line", () => {
  const placed = alignWords("パンは前の晩から始まります。", [{ w: "パン", start: 0.1, end: 0.4 }, { w: "は前の晩から始まります", start: 0.4, end: 2.0 }], 2.1, "ja");
  assert.ok(placed.length > 3);
  assert.equal(placed[0].start, 0.1);
  assert.ok(Math.abs(placed.at(-1).end - 2.0) < 0.01);
});

test("whisperModel: region codes use the multilingual model", () => {
  assert.equal(whisperModel("zh-TW").language, "zh");
  assert.equal(whisperModel("en-US").model, process.env.WHISPER_MODEL ?? "base.en");
});

test("fontPackage: CJK and Indic scripts", () => {
  assert.equal(fontPackage("ja"), "fonts-noto-cjk");
  assert.equal(fontPackage("ko"), "fonts-noto-cjk");
  assert.equal(fontPackage("hi"), "fonts-noto-core");
  assert.equal(fontPackage("es"), null);
});

test("ensureFonts: nothing to do when fontconfig has the script", async () => {
  const calls = [];
  const runImpl = async (cmd, args) => (calls.push([cmd, ...args]), cmd === "fc-list" ? "Noto Sans CJK JP\n" : "");
  const r = await ensureFonts("ja", { runImpl, env: { CI: "true" }, log: () => {} });
  assert.equal(r.present, true);
  assert.equal(r.installed, false);
  assert.deepEqual(calls, [["fc-list", ":lang=ja", "family"]]);
});

test("ensureFonts: installs the package on CI when missing, never throws", async () => {
  let installed = false;
  const calls = [];
  const runImpl = async (cmd, args) => {
    calls.push([cmd, ...args].join(" "));
    if (cmd === "fc-list") return installed ? "Noto Sans CJK SC\n" : "";
    if (cmd === "timeout" && args.includes("install")) installed = true;
    return "";
  };
  const r = await ensureFonts("zh", { runImpl, env: { CI: "true" }, log: () => {} });
  assert.equal(r.installed, true);
  assert.equal(r.present, true);
  assert.ok(calls.some((c) => c.includes("apt-get install -y -qq --no-install-recommends fonts-noto-cjk")));

  const fail = async (cmd) => {
    if (cmd === "fc-list") return "";
    throw new Error("no network");
  };
  const logs = [];
  const r2 = await ensureFonts("hi", { runImpl: fail, env: { CI: "true" }, log: (m) => logs.push(m) });
  assert.equal(r2.present, false);
  assert.ok(logs[0].includes("fonts-noto-core"));

  const local = await ensureFonts("ja", { runImpl: async () => "", env: {}, log: () => {} });
  assert.equal(local.installed, false);
  assert.equal((await ensureFonts("es", { runImpl: fail, env: { CI: "true" } })).pkg, null);
});

test("captionGroups: a Hindi verb's last word stays with its line, and long lines break after a comma", () => {
  const said = "हम हर सुबह ताज़ी रोटी बनाते हैं, आज शाम दुकान पर आये और गरम रोटी का स्वाद लिजे.".split(" ");
  const words = said.map((w, i) => ({ w, start: i * 0.4, end: i * 0.4 + 0.35 }));
  const g = captionGroups(words, 6, { language: "hi" }).map((x) => x.words.map((w) => w.w).join(" "));
  assert.equal(g[0], "हम हर सुबह ताज़ी रोटी बनाते हैं,");
  assert.ok(g.every((line) => !/^(हैं|है|था|थे)[,.।]?(\s|$)/.test(line)), g.join(" / "));
  // Whisper often drops the comma: the helping verb still stays with its line.
  const bare = "हम हर सुबह ताजी रोटी बनाते है अज़ शाम दुकान पर आए और गरम रोटी का स्वाद लिजे".split(" ").map((w, i) => ({ w, start: i * 0.4, end: i * 0.4 + 0.35 }));
  const g2 = captionGroups(bare, 6, { language: "hi" }).map((x) => x.words.map((w) => w.w).join(" "));
  assert.equal(g2[0], "हम हर सुबह ताजी रोटी बनाते है");
  assert.ok(!g2.some((line) => line.startsWith("है ")), g2.join(" / "));
  // English: a comma after three or more words ends the caption there.
  const en = "Every loaf rests overnight, then we bake it at dawn for you.".split(" ").map((w, i) => ({ w, start: i * 0.3, end: i * 0.3 + 0.25 }));
  assert.equal(captionGroups(en)[0].words.map((w) => w.w).join(" "), "Every loaf rests overnight,");
});

test("whisperModel: Hindi uses the small model (base writes it in Urdu script)", () => {
  assert.deepEqual(whisperModel("hi"), { model: "small", language: "hi" });
  assert.deepEqual(whisperModel("hi-IN"), { model: "small", language: "hi" });
  assert.deepEqual(whisperModel("ur"), { model: "base", language: "ur" });
});

test("joinWord: bare English joining words only", () => {
  for (const w of ["and", "The", "because", "a", "\"our"]) assert.equal(joinWord(w, ""), true, w);
  for (const w of ["and,", "the.", "bread", "sand", "a?"]) assert.equal(joinWord(w, "en"), false, w);
  assert.equal(joinWord("and", "es"), false);
  assert.equal(joinWord("and", "en-GB"), true);
});

test("fontLanguages: the video's language plus any other script its words use, each package once", () => {
  const spec = (data, brand = {}) => ({ brand, data });
  assert.deepEqual(fontLanguages(spec({ beats: [{ onScreen: "Fresh bread" }] })), []);
  // An English line with an Arabic dish name: without this its letters drew as boxes on the runner.
  assert.deepEqual(fontLanguages(spec({ beats: [{ onScreen: "Try our *كنافة*" }] })), ["ar"]);
  assert.deepEqual(fontLanguages(spec({ language: "ar", beats: [{ onScreen: "خبز 新鮮 हर दिन" }] })), ["ar", "zh"]);
  assert.deepEqual(fontLanguages(spec({ language: "ja", beats: [{ onScreen: "焼きたて" }] })), ["ja"]);
  assert.deepEqual(fontLanguages(spec({ beats: [{ chart: { items: [{ label: "빵" }] } }] }, { name: "Demo" })), ["ko"]);
  assert.deepEqual(fontLanguages({}), []);
});
