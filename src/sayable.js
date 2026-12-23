// How a written line has to be spelled for the free voice to say it right.
//
// Kokoro reads short forms by their letters. Heard on a test of 30 lines (2026-12-23): "Dec. 24" came out as "deck 24",
// "Mon. to Fri." as "Mon to fry", "48 hrs" as letters, "w/" as "w slash", "5-10" as "five dash ten", "Queen St." as
// "Queen saint", "1/2 a cup" as "one slash two". The caption keeps what was written; only the voice gets the long form.
//
// English only, and only forms with one meaning where they stand: "Sun." or "Mar." at the end of a sentence is left alone.
import { lang } from "./lang.js";

const DAYS = { mon: "Monday", tue: "Tuesday", tues: "Tuesday", wed: "Wednesday", thu: "Thursday", thur: "Thursday", thurs: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const MONTHS = { jan: "January", feb: "February", mar: "March", apr: "April", jun: "June", jul: "July", aug: "August", sep: "September", sept: "September", oct: "October", nov: "November", dec: "December" };
/** [one, more than one] */
const UNITS = {
  hr: ["hour", "hours"], hrs: ["hour", "hours"], min: ["minute", "minutes"], mins: ["minute", "minutes"], sec: ["second", "seconds"], secs: ["second", "seconds"],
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

/** The line as the voice should get it. Other languages, and lines with nothing to spell out, come back unchanged. */
export function sayable(text, language = "") {
  const l = lang(language);
  let s = String(text ?? "");
  if (l && l !== "en") return s;
  // Web addresses first, so their letters aren't taken for units.
  s = s.replace(/\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]{2,})\.(com|ca|org|net|io|co|shop|store|app)\b(?:\/(?=\s|$))?/gi, (_, name, end) => `${name} dot ${end.length === 2 && !/^co$/i.test(end) ? end.toUpperCase().split("").join(" ") : end.toLowerCase()}`);
  // Money with cents: "$4.50" is said "4 dollars 50".
  s = s.replace(/([$£€])(\d[\d,]*)\.(\d{2})(?!\d)/g, (_, sign, whole, cents) => {
    const unit = `${whole} ${MONEY[sign]}${whole === "1" ? "" : "s"}`;
    if (!Number(cents)) return `${sign}${whole}`;
    return Number(cents) < 10 ? `${unit} and ${Number(cents)} ${sign === "£" ? "pence" : Number(cents) === 1 ? "cent" : "cents"}` : `${unit} ${cents}`;
  });
  s = s.replace(/(\d)\s?\/\s?(mo|month|wk|week|day|hr|hour|yr|year|night|person|piece)\b(\.)?/gi, (m, n, per, dot, at, all) => `${n} per ${EACH[per.toLowerCase()]}${stop(dot, all.slice(at + m.length))}`);
  // Fractions and ranges.
  const FRACTION = { "1/2": ["half", "and a half"], "1/4": ["a quarter", "and a quarter"], "3/4": ["three quarters", "and three quarters"], "½": ["half", "and a half"], "¼": ["a quarter", "and a quarter"], "¾": ["three quarters", "and three quarters"] };
  s = s.replace(/(\d+)?(\s?)(?<![\d/])(1\/2|1\/4|3\/4|½|¼|¾)(?![\d/])/g, (_, n, gap, f) => (n ? `${n} ${FRACTION[f][1]}` : `${gap}${FRACTION[f][0]}`));
  s = s.replace(/\b24\/7\b/g, "24 7");
  // "5-10", "9am-5pm": to. Not a phone number, a date, or a size with a unit after a hyphen.
  s = s.replace(/(?<![\d-])([$£€]?\d{1,3}(?::\d{2})?\s?(?:am|pm|a\.m\.|p\.m\.)?)\s?[-–]\s?([$£€]?\d{1,3}(?::\d{2})?(?:\s?(?:am|pm)\b|\s?[ap]\.m\.)?)(?![\d-])/gi, "$1 to $2");
  // Areas before lengths.
  s = s.replace(/(\d)\s?-?sq\.?\s?(ft|m)\b(\.)?/gi, (m, n, u, dot, at, all) => `${n} square ${/m/i.test(u) ? "metres" : "feet"}${stop(dot, all.slice(at + m.length))}`);
  s = s.replace(/°\s?([CF])\b/g, (_, u) => ` degrees ${u === "C" ? "Celsius" : "Fahrenheit"}`).replace(/°(?=\s|$|[.,!?])/g, " degrees");
  // Measures: always after a figure.
  s = s.replace(/((?:\b(?:[Aa]n?|[Tt]he|[Oo]ur|[Yy]our|[Tt]his|[Tt]hat|[Ee]very|[Ee]ach|[Oo]ne)\s+)?)(\d[\d,]*(?:\.\d+)?|half|quarters?)([\s-]?)(km\/h|mph|hrs?|mins?|secs?|wks?|yrs?|mos?|lbs?|oz|kg|mg|g|mm|cm|km|ft|ml|tbsp|tsp)\b(?!['’])(\.)?/g, (m, lead, n, gap, unit, dot, at, all) => {
    const rest = all.slice(at + m.length);
    const thing = /^[\s-]+[a-z]/.test(rest) && !AFTER.test(rest);
    const one = n === "1" || gap === "-" || (lead && thing);
    return `${lead}${n} ${UNITS[unit][one ? 0 : 1]}${stop(dot, rest)}`;
  });
  // Days and months: with their full stop or beside a date, and only where a date goes on.
  s = s.replace(/\b(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b(\.)?(?=(?:\s?[-–]\s?|\s*[,&]\s*|\s+)(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b|\s+(?:to|and|or|until|till|through)\s+(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b)/g, (_, d) => DAYS[d.toLowerCase()]);
  s = s.replace(/(day)\s?[-–]\s?(?=(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b)/g, "$1 to ");
  s = s.replace(/((?:day|\bon|\bby|\bthis|\bnext|\bevery|\buntil|\btill)(?:,|\s+(?:to|and|or|until|till|through))?\s+)(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\b(\.)?/g, (m, before, d, dot, at, all) => `${before}${DAYS[d.toLowerCase()]}${stop(dot, all.slice(at + m.length))}`);
  s = s.replace(/\b(Tues|Thurs)\.(?=\s|$|,)/g, (m, d, at, all) => `${DAYS[d.toLowerCase()]}${stop(true, all.slice(at + m.length))}`);
  s = s.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b\.?(?=\s+\d)/g, (_, x) => MONTHS[x.toLowerCase()]);
  s = s.replace(/(\d(?:st|nd|rd|th)?\s+)(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b(\.)?/g, (m, n, x, dot, at, all) => `${n}${MONTHS[x.toLowerCase()]}${stop(dot, all.slice(at + m.length))}`);
  // Addresses: a house number, one to three names, then the short form.
  s = s.replace(/(\b\d+[A-Za-z]?\s+(?:[A-Z][\w'’-]*\s+){1,3})(St|Ave|Rd|Blvd)\b(\.)?/g, (m, name, x, dot, at, all) => `${name}${STREETS[x.toLowerCase()]}${/^\s+(?:West|East|North|South|[WENS]\b)/.test(all.slice(at + m.length)) ? "" : stop(dot, all.slice(at + m.length))}`);
  s = s.replace(/\b[Nn]o\.\s?(?=\d)/g, "number ").replace(/#\s?(?=\d)/g, "number ");
  s = s.replace(/\bvs\b\.?/gi, "versus").replace(/\bapprox\./gi, "approximately").replace(/\bw\/o\b/gi, "without").replace(/\bw\/\s?/gi, "with ").replace(/\s&\s/g, " and ");
  return s.replace(/ {2,}/g, " ");
}
