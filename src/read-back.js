// Reads the finished video back (Video styles plan 6.9; idea from "Make Room for the Text", arXiv 2612.36434).
//
// A line can be in the plan and in the page and still never reach the viewer: a Look that skips a kind of card, words
// the colour of their ground, a panel drawn over them. Every one of those was found by a person looking at stills. Here
// each beat's line is looked for in the finished picture, at the moments it should be up, with a text reader (tesseract).
//
// It is a reader, not a judge. Script faces, outlined or very large cropped words can defeat it when a person reads them
// easily, so a line it can't find is a note for the look and never fails a video. Words are compared here and dropped:
// only the beat, the share found and the moment are reported.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ensureReader } from "./measure.js";
import { run } from "./render.js";

/** A line counts as shown once this share of its words has been read. */
export const READ_SHARE = 0.6;
/** Where in a beat to look, best moment first: settled, then later (words that wait for the voice), then earlier. */
const LOOKS_AT = [0.62, 0.82, 0.42, 0.25];
/** Then once this many seconds into the beat: a silent film shows its line on a card first and the picture after, so in a long beat the card is gone by a quarter of it. */
const EARLY = 0.9;
/** Frames read per video at most (about half a second each). */
const MAX_READS = 40;
/** Looks (by their `world`) that show a line a word or two at a time: a few moments of a beat never hold all of it. */
export const PIECES = new Set(["stack"]);
const r2 = (n) => Math.round(n * 100) / 100;

const letters = (s) => String(s ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
/** A line's words as the reader would see them; one-letter words are left out, a lone figure stays. */
export const wordsOf = (line) => String(line ?? "").replace(/\*/g, "").split(/[\s\u2013\u2014/-]+/).map(letters).filter((w) => w.length > 1 || /\p{N}/u.test(w));
/** The reader's own English model reads Latin letters; other scripts, and one word on its own (which it often misses), are left alone rather than guessed at. */
export const readable = (line) => {
  const all = String(line ?? "").match(/\p{L}/gu) ?? [];
  return all.every((c) => /\p{Script=Latin}/u.test(c)) && wordsOf(line).length > 1;
};

/** How alike two words are, 0 to 1 (edit distance over the longer one). */
export function alike(a, b) {
  if (a === b) return 1;
  const n = Math.max(a.length, b.length);
  if (!n || Math.abs(a.length - b.length) > n / 3) return 0;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return 1 - row[b.length] / n;
}

/** Tesseract's TSV → lines of text, each with its place down the frame (0 top, 1 bottom). */
export function linesOf(tsv, height = 1280) {
  const lines = new Map();
  for (const c of String(tsv).split("\n").slice(1).map((l) => l.split("\t"))) {
    if (c.length < 12 || !(Number(c[10]) >= 30)) continue;
    const w = letters(c[11]);
    if (!w) continue;
    const key = c.slice(1, 5).join(".");
    const line = lines.get(key) ?? { words: [], y: 0 };
    line.words.push(w);
    line.y = (Number(c[7]) + Number(c[9]) / 2) / height;
    lines.set(key, line);
  }
  return [...lines.values()];
}

/**
 * The voice captions often say the line too, and would vouch for a headline that isn't there. The lowest line made of the
 * caption on screen right now is that caption, and is left out.
 */
export function withoutCaption(lines, caption) {
  const said = wordsOf(caption);
  if (!said.length) return lines;
  const is = (l) => l.y > 0.5 && l.words.filter((w) => w.length > 1).length > 0 && l.words.filter((w) => w.length > 1).every((w) => said.some((s) => alike(s, w) >= 0.75));
  const own = lines.filter(is).sort((a, b) => b.y - a.y)[0];
  if (!own) return lines;
  // A caption may run over two lines, close together.
  return lines.filter((l) => !(is(l) && own.y - l.y < 0.06));
}

/** The voice caption up at this moment: the newest, since a caption now stays until the next one takes its place. */
export const captionAt = (groups, t) => (groups ?? []).findLast((g) => t >= g.start - 0.05 && t <= g.end + 0.4)?.words?.map((w) => w.w).join(" ") ?? "";

/** Which of the line's words were read. A word split or joined by the reader still counts. */
export function found(words, lines) {
  const seen = lines.flatMap((l) => l.words);
  const joined = lines.map((l) => l.words.join("")).join(" ");
  return words.map((w) => seen.some((s) => alike(w, s) >= 0.74) || (w.length >= 4 && joined.includes(w)));
}

/** What a plan's detail writes on its photo (Pulse's details.ts), as one line. Each drawing leaves itself out when the beat is too short to read it, and then nobody was told. */
export function drawnWords(b) {
  const flat = (v) => (Array.isArray(v) ? v.flat().join(" ") : "");
  return [flat(b?.checklist), flat(b?.chips), flat(b?.timeline), flat(b?.leader), b?.define ? `${b.define.word ?? ""} ${b.define.means ?? ""}` : "", b?.calendar ? `${b.calendar.month ?? ""} ${b.calendar.day ?? ""} ${b.calendar.label ?? ""}` : "", typeof b?.pin === "string" ? b.pin : "", typeof b?.ask === "string" ? b.ask : "", b?.poll ? `${b.poll.a ?? ""} ${b.poll.b ?? ""}` : ""].join(" ").replace(/\s+/g, " ").trim();
}

/**
 * The lines to look for: every beat's own line. Not the end card: its words are the call to action on a small button,
 * which defeats the reader in every Look and is plain to see (the layout check already times it).
 */
export function plannedLines(beats) {
  return (beats ?? [])
    .flatMap((b, beat) => {
      const at = { beat, start: Number(b?.start), seconds: Number(b?.seconds) };
      if (b?.visual === "end" || b?.recipe === "end") return [];
      const drawn = drawnWords(b);
      return [{ ...at, line: b?.onScreen }, ...(drawn ? [{ ...at, line: drawn, drawn: true }] : [])];
    })
    .filter((x) => Number.isFinite(x.start) && x.seconds > 0.3 && readable(x.line));
}

/** The gate: a note naming the beats whose line, or whose drawing, was hardly seen. Null when there was nothing to read or no reader. */
export function readGate(read) {
  if (!read?.length) return null;
  const missing = read.filter((r) => r.share < READ_SHARE);
  if (!missing.length) return { id: "lines-shown", pass: true, soft: true };
  const at = missing.map((r) => r.at);
  // Not one line in the whole video: as likely a typeface the reader doesn't know as a video with no words on it.
  if (read.length > 1 && read.every((r) => r.share === 0)) return { id: "lines-shown", pass: false, soft: true, note: "None of the lines could be read back from the picture: a typeface the reader doesn't know, or no words on screen at all.", at };
  const say = (what, of) => (of.length ? [`${what} couldn't be read back from the picture at ${of.map((r) => `${r.at}s (${Math.round(r.share * 100)}% of its words)`).join(", ")}: missing, covered or hard to see.`] : []);
  return { id: "lines-shown", pass: false, soft: true, note: [...say("The line", missing.filter((r) => !r.drawn)), ...say("What is drawn on the photo", missing.filter((r) => r.drawn))].join(" "), at };
}

/**
 * How a picture is read: in its red light and in its blue, each as one block of text, then smaller and as loose words.
 * Dark words on a warm accent stand out in red, light words on it in blue, and grey shows neither. Chosen from 27 ways on
 * stills of every Look but fast-cut (2026-12-23): the best single one found 82 of 96 lines, red and blue together 94; on
 * 214 other stills (square, a second brand, longer lines) red and blue found 188 and the third pass 12 more.
 */
const PASSES = [
  { tone: "r", height: 1280, psm: "6" },
  { tone: "b", height: 1280, psm: "6" },
  { tone: "r", height: 800, psm: "11" },
];

/** Which of `words` can be read in this picture (or this moment of a video, with `at`). */
export async function readPicture(file, words, { at = null, caption = "", dir, runImpl = run }) {
  const got = words.map(() => false);
  for (const { tone, height, psm } of PASSES) {
    const img = join(dir, `read-${tone}.png`);
    await runImpl("ffmpeg", ["-y", "-v", "error", ...(at === null ? [] : ["-ss", at.toFixed(2)]), "-i", file, "-frames:v", "1", "-vf", `scale=-2:${height},format=gbrp,extractplanes=${tone}`, img], { quiet: true });
    const tsv = await runImpl("tesseract", [img, "stdout", "--psm", psm, "tsv"], { quiet: true, full: true });
    found(words, withoutCaption(linesOf(tsv, height), caption)).forEach((f, i) => (got[i] ||= f));
    if (got.filter(Boolean).length >= got.length * READ_SHARE) break;
  }
  return got;
}

/** Reads every beat's line back: [{beat, at, share}], or null when there is no reader. Never throws. */
export async function readBack(videoFile, beats, { groups = [], runImpl = run, ready = ensureReader } = {}) {
  const lines = plannedLines(beats);
  if (!lines.length || !(await ready({ runImpl }).catch(() => false))) return null;
  const dir = await mkdtemp(join(tmpdir(), "pulse-read-"));
  const out = [];
  let reads = 0;
  try {
    for (const x of lines) {
      const words = wordsOf(x.line);
      const got = words.map(() => false);
      const share = () => got.filter(Boolean).length / got.length;
      for (const into of [...LOOKS_AT.map((k) => x.seconds * k), ...(x.seconds * 0.25 > EARLY + 0.2 ? [EARLY] : [])]) {
        if (reads >= MAX_READS) return out; // out of time: nothing is said about this beat and the rest
        reads += 1;
        const at = x.start + into;
        (await readPicture(videoFile, words, { at, caption: captionAt(groups, at), dir, runImpl })).forEach((f, i) => (got[i] ||= f));
        if (share() >= READ_SHARE) break;
      }
      out.push({ beat: x.beat, at: r2(x.start + x.seconds * LOOKS_AT[0]), share: r2(share()), ...(x.drawn ? { drawn: true } : {}) });
    }
    return out;
  } catch (e) {
    console.warn(`The lines weren't read back: ${String(e?.message ?? e).slice(0, 200)}`);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
