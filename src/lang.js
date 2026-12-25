// Languages written without spaces between words (Chinese, Japanese, Thai,
// Lao, Burmese, Khmer) and the fonts each script needs on the render machine.
//
// Captions for these languages are cut into words with Intl.Segmenter, shown
// without spaces, and grouped by characters instead of words. The fonts are
// installed on the GitHub runner only when a video needs them, so other
// renders don't pay for the download.

import { run } from "./render.js";

const NO_SPACES = new Set(["zh", "ja", "th", "lo", "my", "km"]);

/** The two-letter language of a spec value ("ja", "zh-TW" → "zh"), or "". */
export function lang(language) {
  const m = typeof language === "string" ? /^([a-z]{2})(?:[-_].*)?$/i.exec(language.trim()) : null;
  return m ? m[1].toLowerCase() : "";
}

/** True when the language puts no spaces between words. */
export function noSpaces(language) {
  return NO_SPACES.has(lang(language));
}

const PUNCT = /^[\p{P}\p{S}\s]+$/u;

/**
 * The words of a script line. Spaced languages split on spaces; the others
 * are cut with Intl.Segmenter, and punctuation stays on the word before it.
 */
export function splitWords(text, language) {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t) return [];
  if (!noSpaces(language) || typeof Intl?.Segmenter !== "function") return t.split(/\s+/).filter(Boolean);
  const out = [];
  for (const { segment } of new Intl.Segmenter(lang(language), { granularity: "word" }).segment(t)) {
    const s = segment.trim();
    if (!s) continue;
    if (PUNCT.test(s) && out.length) out[out.length - 1] += s;
    else out.push(s);
  }
  return out;
}

/** The text between two caption words: a space, or nothing for languages without spaces. */
export function wordGap(language) {
  return noSpaces(language) ? "" : " ";
}

/** A sentence ends on this word (Latin, CJK and Devanagari full stops, question and exclamation marks). */
export function endsSentence(word) {
  return /[.!?…。！？।॥؟۔]["'»)\]」』）]?$/.test(word ?? "");
}

const SHORT_FORMS = /^["'(\[]?(?:mon|tues?|wed|thu(?:rs?)?|fri|sat|sun|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|hrs?|mins?|secs?|wks?|yrs?|mos?|lbs?|oz|kg|g|mm|cm|km|ft|sq|ml|tbsp|tsp|approx|vs|etc|no|ave|rd|blvd|[ap]\.m|e\.g|i\.e|u\.s)\.$/i;
const TITLES = /^["'(\[]?(?:dr|mr|mrs|ms|st|prof)\.$/i;

/**
 * A word whose full stop belongs to its short form, not to a sentence ("Dec."
 * before "24", "9 a.m." before "with"): the line goes on. English only, and
 * only when the next word goes on in lower case or with a figure; a title or a
 * saint ("Dr. Nguyen", "St. John's") always goes on.
 */
export function goesOn(word, next, language) {
  const l = lang(language);
  if ((l && l !== "en") || !next) return false;
  return TITLES.test(word ?? "") ? /^\p{L}/u.test(next) : SHORT_FORMS.test(word ?? "") && /^[\p{Ll}\d$&]/u.test(next);
}

/**
 * Words that finish the phrase before them and shouldn't open a caption on
 * their own: Hindi (and Marathi/Nepali) put the helping verb last ("बनाते हैं").
 */
const TAIL_WORDS = {
  hi: /^(है|हैं|था|थे|थी|थीं|हूँ|हूं|हो|गा|गी|गे)["')\]]?[,.!?।॥]?$/,
  mr: /^(आहे|आहेत|होता|होते|होती)["')\]]?[,.!?।॥]?$/,
  ne: /^(छ|छन्|छु|थियो|थिए)["')\]]?[,.!?।॥]?$/,
};
export function tailWord(word, language) {
  const re = TAIL_WORDS[lang(language)];
  return !!re && re.test(word ?? "");
}

/**
 * English words that join on to what comes next ("and", "the", "because"…):
 * a full caption line shouldn't end on one, so it opens the next line instead.
 * Only bare words count; "and," or "the." end a phrase and stay.
 */
const JOIN_WORDS = /^["'(\[]?(and|or|but|nor|so|because|the|a|an|to|of|for|with|from|at|into|onto|as|than|if|when|while|until|our|your|my|their|its)$/i;
export function joinWord(word, language) {
  const l = lang(language);
  return (l === "" || l === "en") && JOIN_WORDS.test(word ?? "");
}

/** A clause ends on this word (commas, including the CJK ones): a good place to break a long caption. */
export function endsClause(word) {
  return /[,、，;；:：،؛]["'»)\]」』）]?$/.test(word ?? "");
}

// Scripts → the Debian/Ubuntu font package that covers them, and a sample
// language fontconfig can check for.
const FONT_PACKAGES = [
  { langs: ["zh", "ja", "ko"], pkg: "fonts-noto-cjk" },
  { langs: ["hi", "mr", "ne", "bn", "pa", "gu", "ta", "te", "kn", "ml", "si", "th", "lo", "my", "km", "am", "hy", "ka", "he", "ar", "fa", "ur"], pkg: "fonts-noto-core" },
];

/** Scripts a line can hold beside its main language, and the language that stands for each when fonts are looked up. */
const SCRIPTS = [
  ["ar", /\p{Script=Arabic}/u],
  ["he", /\p{Script=Hebrew}/u],
  ["hi", /\p{Script=Devanagari}/u],
  ["bn", /\p{Script=Bengali}/u],
  ["pa", /\p{Script=Gurmukhi}/u],
  ["gu", /\p{Script=Gujarati}/u],
  ["ta", /\p{Script=Tamil}/u],
  ["te", /\p{Script=Telugu}/u],
  ["th", /\p{Script=Thai}/u],
  ["ko", /\p{Script=Hangul}/u],
  ["ja", /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ["zh", /\p{Script=Han}/u],
];

/**
 * The languages whose fonts a video needs: its own, plus any other script its words use (an English line with an
 * Arabic dish name, a Hindi caption in a Latin plan). Each font package is asked for once;
 * with `all`, every script is named even when one package covers several.
 */
export function fontLanguages(spec, { all = false } = {}) {
  const beats = Array.isArray(spec?.data?.beats) ? spec.data.beats : [];
  const labels = (b) => [...(Array.isArray(b?.chart?.items) ? b.chart.items.map((x) => x?.label) : []), b?.chart?.source, b?.countLabel, ...(Array.isArray(b?.scene?.props) ? b.scene.props.map((x) => x?.text) : [])];
  const text = [spec?.brand?.name, spec?.brand?.cta, spec?.data?.cta, ...beats.flatMap((b) => [b?.onScreen, b?.kicker, b?.voiceover, ...labels(b)])].filter((x) => typeof x === "string").join(" ");
  const own = lang(spec?.data?.language);
  const out = own ? [own] : [];
  const key = (l) => (all ? l : fontPackage(l));
  const have = new Set([key(own)]);
  for (const [l, re] of SCRIPTS) {
    if (re.test(text) && !have.has(key(l))) {
      out.push(l);
      have.add(key(l));
    }
  }
  return out;
}

/** The font package a language needs beyond the default Latin fonts, or null. */
export function fontPackage(language) {
  const l = lang(language);
  if (!l) return null;
  return FONT_PACKAGES.find((p) => p.langs.includes(l))?.pkg ?? null;
}

/**
 * Makes sure the render machine can draw the language's script. When
 * fontconfig has no font for it and this is a CI runner, installs the Noto
 * package (with a time limit). Never throws: a missing font is logged and the
 * render carries on with the fallback.
 */
export async function ensureFonts(language, { runImpl = run, env = process.env, log = console.log } = {}) {
  const l = lang(language);
  const pkg = fontPackage(l);
  if (!pkg) return { language: l, pkg: null, installed: false, present: true };
  const has = async () => {
    try {
      const out = await runImpl("fc-list", [`:lang=${l}`, "family"], { quiet: true });
      return typeof out === "string" && out.trim().length > 0;
    } catch {
      return false;
    }
  };
  if (await has()) return { language: l, pkg, installed: false, present: true };
  if (env.CI !== "true") {
    log(`No font for "${l}" here; install ${pkg} for this language's captions.`);
    return { language: l, pkg, installed: false, present: false };
  }
  try {
    await runImpl("timeout", ["240", "sudo", "apt-get", "install", "-y", "-qq", "--no-install-recommends", pkg], { quiet: true });
  } catch {
    try {
      await runImpl("timeout", ["180", "sudo", "apt-get", "update", "-qq"], { quiet: true });
      await runImpl("timeout", ["240", "sudo", "apt-get", "install", "-y", "-qq", "--no-install-recommends", pkg], { quiet: true });
    } catch (e) {
      log(`Couldn't install ${pkg} (${e?.message ?? e}); "${l}" text may show as boxes.`);
      return { language: l, pkg, installed: false, present: false };
    }
  }
  await runImpl("fc-cache", ["-f"], { quiet: true }).catch(() => {});
  const present = await has();
  if (!present) log(`${pkg} installed but fontconfig still has no "${l}" font.`);
  return { language: l, pkg, installed: true, present };
}

/** Words with marks standing above their letters (Hindi and its relatives, Thai, Vietnamese…), which need more room than Latin ones. The Director template has the same test (between its <marks> lines). */
export const hasMarks = (text) => /[\u1EA0-\u1EF9\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(String(text ?? "").normalize("NFC"));
