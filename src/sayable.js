// How a written line has to be spelled for the free voice to say it right.
//
// Kokoro reads short forms by their letters. Heard on a test of 30 lines (2026-12-23): "Dec. 24" came out as "deck 24",
// "Mon. to Fri." as "Mon to fry", "48 hrs" as letters, "w/" as "w slash", "5-10" as "five dash ten", "Queen St." as
// "Queen saint", "1/2 a cup" as "one slash two". Its own phonemes show more, which a word reader hides by writing the
// figures back: "$12" is said "dollar twelve", "5:00" "five zero zero", a phone number "four hundred sixteen dash…".
// The caption keeps what was written; only the voice gets the long form.
//
// English only, and only forms with one meaning where they stand: "Sun." or "Mar." at the end of a sentence is left alone.
import { lang } from "./lang.js";

const DAYS = { mon: "Monday", tue: "Tuesday", tues: "Tuesday", wed: "Wednesday", thu: "Thursday", thur: "Thursday", thurs: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const MONTHS = { jan: "January", feb: "February", mar: "March", apr: "April", jun: "June", jul: "July", aug: "August", sep: "September", sept: "September", oct: "October", nov: "November", dec: "December" };
/** [one, more than one] */
const UNITS = {
  h: ["hour", "hours"], hr: ["hour", "hours"], hrs: ["hour", "hours"], min: ["minute", "minutes"], mins: ["minute", "minutes"], sec: ["second", "seconds"], secs: ["second", "seconds"],
  wk: ["week", "weeks"], wks: ["week", "weeks"], yr: ["year", "years"], yrs: ["year", "years"], mo: ["month", "months"], mos: ["month", "months"],
  lb: ["pound", "pounds"], lbs: ["pound", "pounds"], oz: ["ounce", "ounces"], kg: ["kilogram", "kilograms"], g: ["gram", "grams"], mg: ["milligram", "milligrams"],
  mm: ["millimetre", "millimetres"], cm: ["centimetre", "centimetres"], km: ["kilometre", "kilometres"], ft: ["foot", "feet"],
  ml: ["millilitre", "millilitres"], tbsp: ["tablespoon", "tablespoons"], tsp: ["teaspoon", "teaspoons"],
  "km/h": ["kilometre an hour", "kilometres an hour"], mph: ["mile an hour", "miles an hour"],
};
const STREETS = { st: "Street", ave: "Avenue", rd: "Road", blvd: "Boulevard" };
const EACH = { mo: "month", month: "month", wk: "week", week: "week", day: "day", hr: "hour", hour: "hour", yr: "year", year: "year", night: "night", person: "person", piece: "piece" };
const MONEY = { $: "dollar", "£": "pound", "€": "euro" };

/** The full stop of a short form is also the sentence's when nothing follows, or a new sentence does. */
const stop = (dot, rest) => (dot && /^\s*(?:$|["')\]]|\s[A-Z])/.test(rest) ? "." : "");
/** Words after a measure that belong to the sentence, not to the thing measured: "24 centimetres wide", but "a 5 kilogram bag". */
const AFTER = /^[\s-]+(?:of|and|or|to|in|on|at|for|from|with|by|per|a|an|each|wide|long|tall|deep|high|thick|across|apart|away|ago|later|before|after|is|are|was|then|until|while|so|but)\b/i;

// Words that run together in handles, hashtags and web addresses, beside the video's own.
const GLUE = "a and at best by for from get go in it is love made my new now of on our shop the this to we with your".split(" ");
const bare = (w) => w.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "");

/** The words a joined name in this video can be made of: the brand's name, and every word shown or said that isn't itself joined. */
export function videoWords(spec) {
  const beats = Array.isArray(spec?.data?.beats) ? spec.data.beats : [];
  const texts = [spec?.brand?.name, ...beats.flatMap((b) => [b?.onScreen, b?.voiceover])].filter((t) => typeof t === "string");
  const words = texts.flatMap((t) => t.split(/\s+/)).filter((w) => !/[@#]|[\p{L}\p{N}][./][\p{L}\p{N}]/u.test(w)).flatMap((w) => w.replace(/['\u2019]s\b/, "s").split(/[^\p{L}\p{N}'\u2019]+/u)).map(bare);
  return [...new Set(words.filter((w) => w.length >= 3))];
}

/**
 * "theenchantedloaf" → "the enchanted loaf", with the words given. The voice says a joined name as one made-up word
 * ("theen-chanted-loaf"). Split only when words explain every letter, in as few pieces as can be; else it stays whole.
 */
export function splitJoined(name, words = []) {
  if (/[._-]/.test(name)) return name.split(/[._-]+/).filter(Boolean).map((p) => splitJoined(p, words)).join(" ");
  const known = new Set([...GLUE, ...words]);
  const low = name.toLowerCase();
  if (!known.has(low) && low.length <= 60) {
    const best = [[]]; // best[i]: the fewest words that make the first i letters
    for (let i = 1; i <= low.length; i++) {
      for (let j = 0; j < i; j++) {
        const w = low.slice(j, i);
        if (best[j] && (known.has(w) || (/^\d+$/.test(w) && !/\d/.test(low[i] ?? "") && !/\d/.test(low[j - 1] ?? ""))) && (!best[i] || best[j].length + 1 < best[i].length)) best[i] = [...best[j], name.slice(j, i)];
      }
    }
    // Small words alone make anything ("ithaca" has "it", "a"): one longer word has to be in there.
    const whole = best[low.length];
    if (whole?.length > 1 && whole.some((w) => w.length >= 3 && !GLUE.includes(w.toLowerCase()))) return whole.join(" ");
  }
  return name.replace(/(\p{Ll})(?=\p{Lu})/gu, "$1 ").replace(/(\p{Lu})(?=\p{Lu}\p{Ll})/gu, "$1 ");
}

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The owner's own spellings of how a name sounds, put in place of the written name; whole words, in any case and language. */
export function withSounds(text, says) {
  let s = String(text ?? "");
  const list = (Array.isArray(says) ? says : []).filter((x) => typeof x?.write === "string" && typeof x?.say === "string" && x.write.trim() && x.say.trim()).sort((a, b) => b.write.length - a.write.length);
  if (!list.length) return s;
  // One pass, so what one entry puts in isn't changed by the next.
  const by = new Map(list.map((x) => [x.write.trim().toLowerCase(), x.say.trim()]));
  const any = new RegExp(`(?<![\\p{L}\\p{N}@#])(?:${list.map((x) => escaped(x.write.trim())).join("|")})(?![\\p{L}\\p{N}])(?!\\.\\p{L})`, "giu");
  return s.replace(any, (m) => by.get(m.toLowerCase()) ?? m);
}

const ENDS = "co\\.uk|com\\.au|com|ca|org|net|io|co|shop|store|app|bakery|cafe|coffee|kitchen|studio|gallery|salon|clinic|photography|biz|uk|us|eu|fr|de|ie|nz|au";
const SITE = new RegExp(`(?<![\\p{L}\\p{N}])(?:https?:\\/\\/)?(?:www\\.)?((?:[a-z0-9-]+\\.)*?[a-z0-9-]{2,})\\.(${ENDS})(?![\\p{L}\\p{N}])((?:\\/[\\w%.-]*[\\w%-])*)\\/?`, "giu");
const ending = (end) => end.split(".").map((e) => (e.length === 2 && !/^co$/i.test(e) ? e.toUpperCase().split("").join(" ") : e.toLowerCase())).join(" dot ");

/** The line as the voice should get it: `words` from videoWords, `says` the owner's own sounds. Other languages get only the sounds. */
export function sayable(text, language = "", { words = [], says = null } = {}) {
  const l = lang(language);
  let s = withSounds(text, says);
  if (l && l !== "en") return s;
  // Smileys, flags, skin tones, keycaps and stars, and the marks of a stressed word ("*really*" is read "asterisk really").
  s = s.replace(/(\d)\uFE0F?\u20E3/g, "$1").replace(/(\d(?:\.\d)?)\s?[\u2605\u2B50]\uFE0F?(?![\u2605\u2B50])/g, "$1 stars").replace(/(?:[\u2605\u2B50]\uFE0F?){2,5}/g, (m) => ` ${m.replace(/\uFE0F/g, "").length} stars `);
  s = s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D]/gu, "").replace(/(^|\s)(?:[:;]-?[)(DP]|<3)(?=\s|$|[.,!?])/g, "$1");
  s = s.replace(/(?<![\p{L}\p{N}*])\*{1,2}([^*\s](?:[^*]*[^*\s])?)\*{1,2}(?![\p{L}\p{N}*])/gu, "$1").replace(/(?<![\p{L}\p{N}_@#])_([^_\s](?:[^_]*[^_\s])?)_(?![\p{L}\p{N}_])/gu, "$1");
  // Hashtags piled up after the sentence are for the post, not for the ear; one inside a sentence is said.
  s = s.replace(/^(.*[\p{L}\p{N}].*?[.!?\u2026])(?:\s+#\p{L}[\p{L}\p{N}_]*)+\s*$/u, "$1");
  // Addresses first, so their letters aren't taken for units.
  s = s.replace(/(?<![\p{L}\p{N}])([\w.+-]*[a-z0-9])@(?=[a-z0-9-]+\.[a-z])/giu, (_, who) => `${splitJoined(who, words)} at `);
  s = s.replace(SITE, (_, name, end, path) => `${splitJoined(name, words)} dot ${ending(end)}${path.split("/").filter(Boolean).map((p) => ` slash ${splitJoined(p, words)}`).join("")}`);
  s = s.replace(/(?<![\p{L}\p{N}])@([\p{L}\p{N}_](?:[\p{L}\p{N}_.]*[\p{L}\p{N}_])?)/gu, (m, name) => (/\p{L}/u.test(name) ? `at ${splitJoined(name, words)}` : m)).replace(/\bat at (?=\p{L})/giu, (m) => m.slice(0, 3));
  s = s.replace(/(?<![\p{L}\p{N}&])#(\p{L}[\p{L}\p{N}_]*)/gu, (_, tag) => `hashtag ${splitJoined(tag, words)}`).replace(/\bhashtag hashtag\b/gi, "hashtag");
  s = s.replace(/\s@\s/g, " at ");
  // "~500" is "tilde 500", "24 × 12" "24 times 12".
  s = s.replace(/(?<!\S)[~\u2248]\s?(?=[$£€]?\d)/g, "about ").replace(/(\d)\s?(?:\u00D7|x)\s?(?=\d)/g, "$1 by ");
  s = s.replace(/(\d)\s?\/\s?(mo|month|wk|week|day|hr|hour|yr|year|night|person|piece)\b(\.)?/gi, (m, n, per, dot, at, all) => `${n} per ${EACH[per.toLowerCase()]}${stop(dot, all.slice(at + m.length))}`);
  // Phone numbers, one figure at a time.
  s = s.replace(/(?<![\d-])(?:(\d)[-. ])?\(?(\d{3})\)?[-. ](\d{3})[-. ](\d{4})(?![\d-])/g, (_, one, ...parts) => [...(one ? [one] : []), ...parts.slice(0, 3)].map((p) => p.split("").join(" ")).join(", "));
  // "5-10", "9am-5pm": to. Not a phone number, a date, or a size with a unit after a hyphen.
  s = s.replace(/(?<![\d-])([$£€]?\d{1,3}(?::\d{2})?\s?(?:am|pm|a\.m\.|p\.m\.)?)\s?[-–]\s?([$£€]?\d{1,3}(?::\d{2})?(?:\s?(?:am|pm)\b|\s?[ap]\.m\.)?)(?![\d-])/gi, "$1 to $2");
  // The clock: "5:00" is "5 o'clock", "5:00 p.m." is "5 p.m.", "9:05" is "9 oh 5".
  s = s.replace(/(?<![\d:])(\d{1,2}):([0-5]\d)(?![\d:])(\s?(?:[ap]m\b|[ap]\.m\.))?/gi, (_, h, m, half = "") => (m === "00" ? (half ? `${h}${half}` : Number(h) >= 1 && Number(h) <= 12 ? `${h} o'clock` : `${h} hundred`) : `${h} ${m.replace(/^0/, "oh ")}${half}`));
  // Years and decades: "19 98", "nineties".
  s = s.replace(/\b((?:in|since|from|until|till|by|before|after|during|of|est\.?|to|early|late|spring|summer|fall|autumn|winter|January|February|March|April|May|June|July|August|September|October|November|December|\d{1,2},)\s+)(1[89]|20)(\d{2})\b(?![,.]?\d)/gi, (m, lead, c, y) => (y === "00" || (c === "20" && y < "10") ? m : `${lead}${c} ${y.replace(/^0/, "oh ")}`));
  s = s.replace(/(?<!\w)(?:['\u2019]|(19|20))?([2-9])0s\b/g, (_, c, d) => `${c ? `${c} ` : ""}${{ 2: "twenties", 3: "thirties", 4: "forties", 5: "fifties", 6: "sixties", 7: "seventies", 8: "eighties", 9: "nineties" }[d]}`);
  // Fractions and ranges.
  const FRACTION = { "1/2": ["half", "and a half"], "1/4": ["a quarter", "and a quarter"], "3/4": ["three quarters", "and three quarters"], "½": ["half", "and a half"], "¼": ["a quarter", "and a quarter"], "¾": ["three quarters", "and three quarters"] };
  s = s.replace(/(\d+)?(\s?)(?<![\d/])(1\/2|1\/4|3\/4|½|¼|¾)(?![\d/])/g, (_, n, gap, f) => (n ? `${n} ${FRACTION[f][1]}` : `${gap}${FRACTION[f][0]}`));
  s = s.replace(/\b24\/7\b/g, "24 7");
  // Money: "$12" is "12 dollars", "a $12 loaf" "a 12 dollar loaf", "$4.50" "4 dollars 50", "$5-10" "5 to 10 dollars".
  s = s.replace(/([$£€])(\d+(?:,\d{3})*)\s?(?:[-–]|to)\s?\1?(\d+(?:,\d{3})*)(?![\d.]|\s?[KkMm]\b)/g, (_, sign, a, b) => `${a} to ${b} ${MONEY[sign]}s`);
  s = s.replace(/((?:\b(?:[Aa]n?|[Tt]he|[Oo]ur|[Yy]our|[Tt]his|[Tt]hat|[Ee]very)\s+)?)([$£€])(\d+(?:,\d{3})*)(?:\.(\d{1,2})(?!\d))?(?:\s?(k|m|bn?|thousand|million|billion)\b)?/gi, (m, lead, sign, whole, cents, scale, at, all) => {
    const rest = all.slice(at + m.length);
    const thing = lead && /^[\s-]+[a-z]/.test(rest) && !AFTER.test(rest);
    const name = MONEY[sign];
    if (scale) return `${lead}${whole}${cents ? `.${cents}` : ""} ${{ k: "thousand", m: "million", b: "billion", bn: "billion" }[scale.toLowerCase()] ?? scale} ${name}${thing ? "" : "s"}`;
    const unit = `${lead}${whole} ${name}${whole === "1" || (thing && !cents) ? "" : "s"}`;
    if (!cents || cents.length !== 2 || !Number(cents)) return cents && Number(cents) ? `${lead}${whole}.${cents} ${name}s` : unit;
    return Number(cents) < 10 ? `${unit} and ${Number(cents)} ${sign === "£" ? "pence" : Number(cents) === 1 ? "cent" : "cents"}` : `${unit} ${cents}`;
  });
  s = s.replace(/(dollars?(?: \d{2})?) CAD\b/g, "$1 Canadian").replace(/(dollars?(?: \d{2})?) USD\b/g, "$1 US");
  // Areas before lengths.
  s = s.replace(/(\d)\s?-?sq\.?\s?(ft|m)\b(\.)?/gi, (m, n, u, dot, at, all) => `${n} square ${/m/i.test(u) ? "metres" : "feet"}${stop(dot, all.slice(at + m.length))}`);
  s = s.replace(/°\s?([CF])\b/g, (_, u) => ` degrees ${u === "C" ? "Celsius" : "Fahrenheit"}`).replace(/°(?=\s|$|[.,!?])/g, " degrees");
  // Measures: always after a figure.
  s = s.replace(/((?:\b(?:[Aa]n?|[Tt]he|[Oo]ur|[Yy]our|[Tt]his|[Tt]hat|[Ee]very|[Ee]ach|[Oo]ne)\s+)?)(\d+(?:,\d{3})*(?:\.\d+)?|half|quarters?)([\s-]?)(km\/h|mph|hrs?|h|mins?|secs?|wks?|yrs?|mos?|lbs?|oz|kg|mg|g|mm|cm|km|ft|ml|tbsp|tsp)\b(?!['’])(\.)?/g, (m, lead, n, gap, unit, dot, at, all) => {
    const rest = all.slice(at + m.length);
    const thing = /^[\s-]+[a-z]/.test(rest) && !AFTER.test(rest);
    const one = n === "1" || gap === "-" || (lead && thing);
    return `${lead}${n} ${UNITS[unit][one ? 0 : 1]}${stop(dot, rest)}`;
  });
  s = s.replace(/(\d)['\u2032](?=\s|$|[.,])/g, "$1 feet").replace(/(\d)["\u2033](?=\s+(?:wide|long|tall|deep|high|thick|across|by|x)\b)/g, "$1 inches");
  s = s.replace(/(\d)x\b/g, "$1 times");
  // Days and months: with their full stop or beside a date, and only where a date goes on.
  s = s.replace(/\b(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b(\.)?(?=(?:\s?[-–]\s?|\s*[,&]\s*|\s+)(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b|\s+(?:to|and|or|until|till|through)\s+(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b)/g, (_, d) => DAYS[d.toLowerCase()]);
  s = s.replace(/(day)\s?[-–]\s?(?=(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b)/g, "$1 to ");
  s = s.replace(/((?:day|\bon|\bby|\bthis|\bnext|\bevery|\buntil|\btill)(?:,|\s+(?:to|and|or|until|till|through|&))?\s+)(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b(\.)?/g, (m, before, d, dot, at, all) => `${before}${DAYS[d.toLowerCase()]}${stop(dot, all.slice(at + m.length))}`);
  s = s.replace(/\b(Tues|Thurs)\.(?=\s|$|,)/g, (m, d, at, all) => `${DAYS[d.toLowerCase()]}${stop(true, all.slice(at + m.length))}`);
  s = s.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b\.?(?=\s+\d)/g, (_, x) => MONTHS[x.toLowerCase()]);
  s = s.replace(/(\d(?:st|nd|rd|th)?\s+)(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b(\.)?/g, (m, n, x, dot, at, all) => `${n}${MONTHS[x.toLowerCase()]}${stop(dot, all.slice(at + m.length))}`);
  // Addresses: a house number, one to three names, then the short form.
  s = s.replace(/(\b\d+[A-Za-z]?\s+(?:[A-Z][\w'’-]*\s+){1,3})(St|Ave|Rd|Blvd)\b(\.)?/g, (m, name, x, dot, at, all) => `${name}${STREETS[x.toLowerCase()]}${/^\s+(?:West|East|North|South|[WENS]\b)/.test(all.slice(at + m.length)) ? "" : stop(dot, all.slice(at + m.length))}`);
  s = s.replace(/\b[Nn]o\.\s?(?=\d)/g, "number ").replace(/#\s?(?=\d)/g, "number ");
  s = s.replace(/\bvs\b\.?/gi, "versus").replace(/\bapprox\./gi, "approximately").replace(/\bw\/o\b/gi, "without").replace(/\bw\/\s?/gi, "with ").replace(/\s&\s/g, " and ");
  // A score, then any other slash between words, and signs that would be read by name.
  s = s.replace(/(?<![\d/])(\d{1,2}(?:\.\d)?)\/(5|10)(?![\d/])/g, (m, a, b) => (Number(a) <= Number(b) ? `${a} out of ${b}` : m));
  s = s.replace(/\band\/or\b/gi, "and or").replace(/\b(minute|hour|day|week|month|year)s?\/(day|week|month|year)\b/gi, (m, _a, per) => `${m.split("/")[0]} per ${per}`).replace(/(\p{L})\s?\/\s?(?=\p{L})/gu, "$1 or ");
  s = s.replace(/\s*[\u2190-\u21FF\u2794\u27A1\u2022\u00B7|]\uFE0F?\s*/g, ", ").replace(/\p{Extended_Pictographic}\uFE0F?/gu, "");
  return s.replace(/ {2,}/g, " ").replace(/ (?=[.,!?])/g, "").trim();
}
