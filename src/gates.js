// Video styles E7: checks on the finished video, before Pulse's sheet review.
//
// Measured on the MP4 and the built project, never guessed. They never fail a
// render (live videos come first): the result goes to Pulse as `checks` so the
// review and the Director can re-plan the beat that failed.
//
//   G0  the video decodes, frame 0 isn't blank, the length matches the plan, sound is there when planned
//   G2  no frozen stretch inside the video (identical frames for 1.5 s or more reads as static)
//   G3  the end hold and the last beat aren't too long
//   G5  no unseeded randomness or wall-clock time in the project's scripts (every render must match)
//   sound   the sound track can be heard, runs as long as the picture and never drops out (sound-file.js)
//   lines   every beat's line can be read back from the finished picture (read-back.js; a note, never a failure)
//   pops    nothing shows for one to three frames and is gone again (pops.js; a note, never a failure)
//   on-beat a cut that was moved onto the music changes the picture there (music-beats.js; a note, never a failure)
//   layout  HyperFrames `check`: text outside the platform safe zone, text overlaps and contrast,
//           sampled at the contact-sheet times
//
// Numbers from the motionmaxxing corpus (S1 in the styles plan): end hold 0.6–1.4 s, last shot ≤ 25%.
// Our end card holds a call to action, so a long end hold is a note, not a failure.

import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";

import { HYPERFRAMES, run } from "./render.js";
import { findFlashes, tooMany } from "./flashes.js";
import { saidGate } from "./heard-line.js";
import { roomGate } from "./voice-room.js";
import { onBeatGate } from "./music-beats.js";
import { popGate, readPops } from "./pops.js";
import { PIECES, readBack, readGate } from "./read-back.js";
import { checkSound } from "./sound-file.js";
import { stimulation } from "./stimulation.js";

export const FREEZE_SECONDS = 1.5; // a still stretch this long is noted (a reading hold may be meant)
export const FREEZE_FAIL = 2.5; // this long, or across a cut, reads as static
/** A text card under a spoken line gets longer; past this it is dead air whatever the Look. */
const CARD_FREEZE_FAIL = 4;
/** A calm video (`data.calm`, S26) may hold a picture or a line this long before it reads as stuck. */
export const CALM_FREEZE_FAIL = 6;
export const END_HOLD_MAX = 1.4;
export const LAST_BEAT_SHARE = 0.25;
const BLANK_RANGE = 10; // luma max − min on 0–255: below this a frame is one flat colour

export const BLANK_FAIL = 0.2; // seconds of one flat colour inside the video that read as an empty gap
const FINAL_MOVING = 6; // average luma change over the last frames: above this the video ends mid-move

const round = (n) => Math.round(n * 100) / 100;

/** Runs of flat frames in a per-frame luma track → [{start, end, seconds}]. `step` is the time between frames. */
export function blankRuns(track, step = 1 / 30) {
  const out = [];
  let cur = null;
  for (const f of track) {
    if (f.max - f.min < BLANK_RANGE) {
      cur ??= { start: f.t, end: f.t };
      cur.end = f.t;
    } else if (cur) {
      out.push(cur);
      cur = null;
    }
  }
  if (cur) out.push(cur);
  return out.map((r) => ({ start: round(r.start), end: round(r.end + step), seconds: round(r.end - r.start + step) }));
}

/**
 * Where the whole picture flashes more than three times within a second, from the per-frame luma track. A flash is a
 * pair of opposite changes of 10% or more of full brightness whose darker side is under 80%. Read from each frame's
 * average; a flash in one part of the picture, or a red one, is flashes.js's to find.
 */
export function strobes(track) {
  const level = track.map((f) => ({ t: f.t, y: Math.max(0, Math.min(1, ((f.avg ?? 0) - 16) / 219)) ** 2.2 }));
  const changes = [];
  let dir = 0;
  let peak = level[0];
  for (const p of level.slice(1)) {
    const d = p.y - peak.y;
    // Still going the same way: the turning point moves along.
    if (dir !== 0 && Math.sign(d) === dir) peak = p;
    else if (Math.abs(d) >= 0.1 && Math.min(p.y, peak.y) < 0.8) {
      dir = Math.sign(d);
      peak = p;
      changes.push({ t: p.t });
    }
  }
  return tooMany(changes);
}

/** ffmpeg freezedetect lines → [{start, end, seconds}] (a freeze still open at the end runs to `duration`). */
export function parseFreezes(text, duration) {
  const out = [];
  let open = null;
  for (const line of String(text).split("\n")) {
    const s = line.match(/freeze_start:\s*(-?[\d.]+)/);
    const e = line.match(/freeze_end:\s*(-?[\d.]+)/);
    if (s) open = Number(s[1]);
    if (e && open !== null) {
      out.push({ start: round(open), end: round(Number(e[1])), seconds: round(Number(e[1]) - open) });
      open = null;
    }
  }
  if (open !== null && Number.isFinite(duration) && duration > open) out.push({ start: round(open), end: round(duration), seconds: round(duration - open) });
  return out;
}

/** signalstats lines → [{t, min, max, avg}] luma per sampled frame. */
export function parseLuma(text) {
  const out = [];
  let cur = null;
  for (const line of String(text).split("\n")) {
    const t = line.match(/pts_time:\s*(-?[\d.]+)/);
    if (t) {
      cur = { t: round(Number(t[1])) };
      out.push(cur);
    }
    const v = line.match(/lavfi\.signalstats\.(YMIN|YMAX|YAVG|YDIF)=(-?[\d.]+(?:e[+-]?\d+)?)/i);
    if (v && cur) cur[{ YMIN: "min", YMAX: "max", YAVG: "avg", YDIF: "dif" }[v[1]]] = Number(v[2]);
  }
  return out.filter((f) => Number.isFinite(f.min) && Number.isFinite(f.max));
}

/**
 * The gates from what was measured. `beats` are the beats as rendered ({start, seconds}),
 * `planned` the plan's length, `wantsSound` whether the spec mixed a voice or music.
 */
export function judge({ info, frames = [], freezes = [], beats = [], planned = null, wantsSound = false, scripts = [], track = [], calm = false, flash = null }) {
  const d = info?.durationSeconds ?? 0;
  const gates = [];
  const add = (id, pass, note, extra = {}) => gates.push({ id, pass, ...(note ? { note } : {}), ...extra });

  // G0
  add("decodes", Boolean(info && info.width > 0 && info.height > 0 && d > 0), info && d > 0 ? null : "The video doesn't decode.");
  const first = frames.find((f) => f.t <= 0.05) ?? frames[0];
  // The samples stand at a quarter, half and three quarters of the video: with beats of one length that is on the cuts,
  // where a colour wipe covers the frame for a moment. With every frame measured, only a stretch of flat frames counts.
  const empty = track.length > 1 ? blankRuns(track, track[1].t - track[0].t || 1 / 30).filter((r) => r.seconds >= BLANK_FAIL - 0.005) : null;
  const blanks = frames.filter((f) => f.max - f.min < BLANK_RANGE && (!empty || f.t <= 0.05 || empty.some((r) => f.t >= r.start - 0.05 && f.t <= r.end + 0.05)));
  add("first-frame", Boolean(first) && first.max - first.min >= BLANK_RANGE, first && first.max - first.min < BLANK_RANGE ? "Frame 0 is one flat colour: the hook frame shows nothing." : null);
  add("not-blank", blanks.length < Math.max(2, Math.ceil(frames.length / 3)), blanks.length ? `Flat frames at ${blanks.map((f) => `${f.t}s`).join(", ")}.` : null);
  // Every frame, not only the samples: a cut that passes through an empty ground reads as a gap (E23).
  if (track.length > 1) {
    const runs = blankRuns(track, track[1].t - track[0].t || 1 / 30).filter((r) => r.start > 0.05);
    const gaps = runs.filter((r) => r.seconds >= BLANK_FAIL - 0.005);
    const blinks = runs.filter((r) => !gaps.includes(r));
    add("no-gaps", gaps.length === 0, gaps.length ? `The screen is empty at ${gaps.map((r) => `${r.start}–${r.end}s`).join(", ")}.` : null, gaps.length ? { at: gaps.map((r) => r.start) } : {});
    const strobe = strobes(track);
    const says = [
      [strobe, "The picture"],
      [flash?.red ?? [], "A strong red"],
      [flash?.light ?? [], "Part of the picture"],
    ].find(([at]) => at.length);
    add("no-strobe", !says, says ? `${says[1]} flashes more than three times in a second at ${says[0].map((t) => `${t}s`).join(", ")}; that can trigger seizures.` : null, says ? { at: says[0] } : {});
    add("no-blinks", blinks.length === 0, blinks.length ? `One flat colour for a moment at ${blinks.map((r) => `${r.start}s`).join(", ")}; fine if the Look flashes on purpose.` : null, { soft: true, ...(blinks.length ? { at: blinks.map((r) => r.start) } : {}) });
    // The last frame is the hold and often the cover: it should be settled and show something.
    const end = track.slice(-4);
    const moving = Math.max(...end.map((f) => f.dif ?? 0));
    const empty = end.at(-1).max - end.at(-1).min < BLANK_RANGE;
    add("final-frame", !empty && moving <= FINAL_MOVING, empty ? "The last frame is one flat colour." : moving > FINAL_MOVING ? "The video ends in the middle of a move." : null, { soft: true });
  }
  if (Number.isFinite(planned) && planned > 0) {
    const off = Math.abs(d - planned);
    add("length", off <= Math.max(1, planned * 0.1), off > Math.max(1, planned * 0.1) ? `Plan ${planned}s, video ${d}s.` : null);
  }
  if (wantsSound) add("sound", Boolean(info?.hasAudio), info?.hasAudio ? null : "The plan has a voice or music but the video has no sound.");

  // G2: frozen stretches before the end hold. A still reading hold inside one beat is a note; a long one,
  // or one across a cut (the cut changed nothing: "identical neighbouring frames"), fails.
  const endHold = freezes.find((f) => f.end >= d - 0.1);
  const cuts = (beats ?? []).map((b) => Number(b?.start)).filter((t) => t > 0.1);
  const crossesCut = (f) => cuts.some((c) => f.start < c - 0.1 && f.end > c + 0.1);
  const inside = freezes.filter((f) => f !== endHold && f.seconds >= FREEZE_SECONDS);
  // A plain text card may stand still while the voice says its line: some Looks draw it as one flat plane on purpose.
  // So may a finished chart or map: it has been drawn, and now it is being read (no captions run over it, chart-captions.js).
  const spokenCard = (f) => (beats ?? []).some((b) => (b?.visual === "text" || b?.chart || b?.map) && String(b.voiceover ?? "").trim() && f.start >= b.start - 0.1 && f.end <= b.start + b.seconds + 0.1);
  const limit = (f) => Math.max(calm ? CALM_FREEZE_FAIL : FREEZE_FAIL, spokenCard(f) ? CARD_FREEZE_FAIL : 0);
  const bad = inside.filter((f) => f.seconds >= limit(f) || crossesCut(f));
  const holds = inside.filter((f) => !bad.includes(f));
  add("no-freeze", bad.length === 0, bad.length ? `Nothing moves at ${bad.map((f) => `${f.start}–${f.end}s${crossesCut(f) ? " (across a cut)" : ""}`).join(", ")}.` : null, bad.length ? { at: bad.map((f) => f.start) } : {});
  add("still-holds", holds.length === 0, holds.length ? `Still for ${holds.map((f) => `${f.seconds}s at ${f.start}s`).join(", ")}; fine as a reading hold, flat if it isn't one.` : null, { soft: true, ...(holds.length ? { at: holds.map((f) => f.start) } : {}) });

  // G3: end hold and last beat (notes; the end card may hold a call to action longer on purpose)
  const hold = endHold ? endHold.seconds : 0;
  add("end-hold", hold <= END_HOLD_MAX, hold > END_HOLD_MAX ? `The last ${hold}s don't move (aim for 0.6–${END_HOLD_MAX}s).` : null, { seconds: round(hold), soft: true });
  const last = [...(beats ?? [])].filter((b) => Number(b?.seconds) > 0).at(-1);
  if (last && d > 0) {
    const share = last.seconds / d;
    add("last-beat", share <= LAST_BEAT_SHARE, share > LAST_BEAT_SHARE ? `The last beat is ${Math.round(share * 100)}% of the video.` : null, { share: round(share), soft: true });
  }

  // G5
  add("seeded", scripts.length === 0, scripts.length ? `Unseeded randomness or clock time: ${scripts.slice(0, 4).map((s) => `${s.file}:${s.line} ${s.call}`).join("; ")}.` : null);

  const hard = gates.filter((g) => !g.soft);
  return { pass: hard.every((g) => g.pass), gates };
}

const UNSEEDED = /\b(Math\.random|Date\.now|performance\.now)\s*\(|\bnew Date\s*\(\s*\)/g;

/** Every Math.random(), Date.now(), performance.now() or new Date() in the project's own scripts (vendored code too). */
export function findUnseeded(files) {
  const out = [];
  for (const { file, text } of files) {
    String(text).split("\n").forEach((line, k) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      for (const m of line.matchAll(UNSEEDED)) out.push({ file, line: k + 1, call: m[0].replace(/\s+/g, "") });
    });
  }
  return out;
}

async function projectScripts(dir) {
  const files = [];
  const walk = async (d) => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name.startsWith(".")) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if ([".js", ".mjs", ".html"].includes(extname(e.name)) && e.name !== "spec.js") files.push({ file: relative(dir, p), text: await readFile(p, "utf8") });
    }
  };
  await walk(dir);
  return files;
}

/** The safe zone HyperFrames knows for this size: on 9:16 its default (the Reels, TikTok and Shorts bands together), title-safe margins otherwise. */
export function safeZoneFor(width, height) {
  return height > width * 1.5 ? null : "standard";
}

// Sections of `hyperframes check --json` worth sending on. `lint` already ran before the render (its
// template warnings repeat on every video), and info-level findings (e.g. "the film has no sound") are left out.
const CHECK_SECTIONS = ["runtime", "layout", "motion", "contrast", "craft", "audio"];

/**
 * A caption word drawn twice in one place, plain and lit (the caption skins fade one over the other), looks to the
 * check like two texts on top of each other. The two copies are neighbours inside one word of #caps.
 */
export function sameWordTwice(x) {
  const up = (s) => (typeof s === "string" && s.startsWith("#caps ") ? s.slice(0, s.lastIndexOf(" > ")) : null);
  return (x?.code === "content_overlap" || x?.code === "text_occluded") && up(x.selector) !== null && up(x.selector) === up(x.containerSelector) && (up(x.selector).match(/ > span/g) ?? []).length >= 2;
}

/** Letters and digits only, so "FLAT?" on screen meets "*flat*?" in the plan. */
const bare = (s) => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Everything a beat writes on the picture. */
const wordsOn = (b) => [`${b?.onScreen ?? ""} ${b?.kicker ?? ""}`, ...(b?.chart?.items ?? []).flatMap((i) => [i?.label, i?.text]), b?.chart?.source, ...(b?.map?.places ?? []), b?.map?.source].filter(Boolean);

/** The end card's own words: those have to be seen. */
const END_CARD = /^#(?:end|name|cta|url|credits)\b/;

/**
 * Looks that build their own layer leave the last beat's line lying under the next full picture or the end card,
 * where nobody sees it. The check still finds that text, wholly covered. It is a fault only when the words belong
 * to the beat on screen: then the viewer is missing a line.
 */
export function leftUnder(x, beats = []) {
  const covered = x?.code === "text_occluded" && Number(x.coveredFraction) >= 0.99;
  if (!covered && x?.code !== "content_overlap" && !/^contrast/.test(x?.code ?? "")) return false;
  const text = bare(x.text);
  const t = Number(x.time ?? x.times?.[0]);
  if (!text || !Number.isFinite(t) || !beats.length) return false;
  const now = beats.findLast((b) => Number(b.start) <= t + 0.05);
  // A chart's labels, figures and source, and a map's places, are the beat's words too: a ranking right before the end card is left under it like any line.
  // What a Look prints on every page (the brand's name, "05 / 05", the address) lies under the end card too, and no beat says it.
  if (covered && now?.visual === "end" && x.selector && !END_CARD.test(String(x.selector))) return true;
  const says = (b) => wordsOn(b).some((w) => ` ${bare(w)} `.includes(` ${text} `));
  // The end card fills the frame, so whatever an earlier beat left there is under it, however the check words it.
  return !!now && (covered || now.visual === "end") && !says(now) && beats.some((b) => b !== now && says(b));
}

/** One page, card or panel of a Look's own layer. */
const pageOf = (s) => /^(div\.[\w-]+fx) > (div:nth-of-type\(\d+\)) > /.exec(String(s ?? ""))?.slice(1);

/**
 * Two pages of a Look passing each other at a cut (the next front page spins in over the last): for those frames one
 * page's words cross the other's, which is the cut itself. Anywhere else two pages of words on one spot stay a fault.
 */
export function pagesCross(x, beats = []) {
  const [a, b] = [pageOf(x?.selector), pageOf(x?.containerSelector)];
  const t = Number(x?.time ?? x?.times?.[0]);
  return x?.code === "content_overlap" && !!a && !!b && a[0] === b[0] && a[1] !== b[1] && beats.some((q, i) => i > 0 && Math.abs(Number(q.start) - t) <= 0.5);
}

/** A caption stays until it can be read (holdCaptions in audio.js): its first word may be up this long after it was said. */
const SAID_STAYS = 3.5;

/** The contrast of a caption word against its own lit copy: the word is being said, and the beat's line doesn't have it. */
function saidNow(x, beats, words) {
  const t = Number(x.time ?? x.times?.[0]);
  const text = bare(x.text);
  const now = beats.findLast((b) => Number(b.start) <= t + 0.05);
  // The first word of a caption is long said when the caption fades away: caught in that tenth of a second it read as faint (1.39:1, every screen demo).
  return !!text && !` ${bare(now?.onScreen)} `.includes(` ${text} `) && words.some((w) => bare(w.w) === text && w.start - 0.7 <= t && w.end + SAID_STAYS >= t);
}

/** The line a word of a Look's own layer belongs to, at one moment: the path down to its first word mask. */
const lineAt = (x) => {
  const s = String(x?.selector ?? "");
  const i = s.indexOf(" > span");
  return i > 0 ? `${s.slice(0, i)}|${x?.time ?? x?.times?.[0]}` : null;
};

/** The same place and moment in two findings. */
const place = (x) => `${x?.selector}|${x?.time ?? x?.times?.[0]}`;
const said = (x) => `${bare(x?.text)}|${x?.time ?? x?.times?.[0]}`;

/** The words rise out of masks cut close to their line, and a tail may pass one by a pixel or two. Nobody sees that; a cut-off letter is far more. */
export const barelyOver = (x) => {
  const over = Object.values(x?.overflow ?? {}).map(Number).filter(Number.isFinite);
  return x?.code === "text_box_overflow" && over.length > 0 && Math.max(...over) <= Math.max(3, 0.05 * (Number(x.rect?.height) || 0));
};

/** How much wider than its word a caption's mask may be, in px. */
const CAPTION_AIR = 16;

/**
 * A word on its way through its own mask. Headline words rise into place and leave upward behind a mask cut to each
 * word, so a sample taken in that moment reads as a word far outside its box. Told apart from a word that is really cut
 * off: the box is the word's own (same width), it is passed only upward or downward, and it was seen in one moment only.
 * Two of the sheet's times can fall 0.03 s apart (a beat's still and an evenly spread one): that is one moment.
 */
const oneMoment = (x) => Number(x.occurrences ?? 1) <= 1 || Number(x.lastSeen) - Number(x.firstSeen) <= 0.3;
export const throughMask = (x) => {
  const caption = String(x?.selector ?? "").startsWith("#caps ");
  if (x?.code !== "text_box_overflow" || !(caption || String(x.selector ?? "").startsWith("#cards ")) || !oneMoment(x)) return false;
  const over = x.overflow ?? {};
  const sideways = [over.left, over.right].some((n) => Number(n) > 0);
  const [word, box] = [Number(x.rect?.width), Number(x.containerRect?.width)];
  // A caption word's mask has a little air at its sides (the accent skin).
  // An *emphasised* word is set in italics, and its mask is wider than its letters so their ends aren't cut.
  const slant = /> em\b[^>]*$/.test(String(x.selector)) ? 0.5 * (Number(x.rect?.height) || 0) : 0;
  return !sideways && word > 0 && box - word >= -2 && box - word <= Math.max(caption ? CAPTION_AIR : 2, slant);
};

/**
 * The stage counter is a split flap: each number is drawn twice, its upper half in one box and its lower half in another, so
 * the check calls both cut off and one hidden behind the other. Every video with that pattern failed on it (2026-12-24).
 */
export const splitFlap = (x) => (x?.code === "text_box_overflow" || x?.code === "text_occluded") && /(?:^|[ >])div\.flap > div:nth-of-type\(\d+\) > span/.test(String(x.selector ?? "")) && /^\d$/.test(String(x.text ?? "").trim());

/** The check speaking about itself (it ran out of its time on a slow machine): nothing about the video. */
const aboutTheCheck = (x) => /^check_/.test(x?.code ?? "");

/** A caption is heard while it is read and changes with the voice, so the check's reading floor isn't for it. */
const captionUnread = (x) => x?.code === "line_unread" && typeof x.selector === "string" && x.selector.startsWith("#caps");

/** `hyperframes check --json` → a short summary for Pulse (counts by kind and the first findings with their times). */
export function summarizeCheck(report, max = 8, beats = [], words = []) {
  const list = [];
  const layout = report?.layout?.findings ?? [];
  // One hidden line gives two findings (covered, overlapping), and the plain copy of a lit caption word a third one (its contrast against the lit copy).
  const under = new Set(layout.filter((x) => leftUnder(x, beats)).map(place));
  // A word both beats share ("the") can't be told by its text; the line it stands in can: when its neighbours are another beat's, so is it.
  const goneLines = new Set(layout.filter((x) => x?.code === "text_occluded" && leftUnder(x, beats)).map(lineAt).filter(Boolean));
  const twins = new Set(layout.filter(sameWordTwice).map(said));
  for (const name of CHECK_SECTIONS) {
    for (const x of report?.[name]?.findings ?? []) {
      const severity = x?.severity ?? "warning";
      if (typeof x?.code !== "string" || typeof x?.message !== "string" || severity === "info" || sameWordTwice(x) || captionUnread(x) || barelyOver(x) || throughMask(x) || splitFlap(x) || pagesCross(x, beats) || aboutTheCheck(x)) continue;
      if (name === "layout" && (under.has(place(x)) || ((x.code === "text_occluded" || x.code === "content_overlap") && goneLines.has(lineAt(x))))) continue;
      if (/^contrast/.test(x.code) && (twins.has(said(x)) || leftUnder(x, beats) || saidNow(x, beats, words))) continue;
      const t = x.time ?? x.times?.[0];
      list.push({ code: x.code, severity, message: x.message.replace(/\s+/g, " ").slice(0, 200), ...(Number.isFinite(Number(t)) ? { at: Math.round(Number(t) * 100) / 100 } : {}) });
    }
  }
  const seen = new Set();
  const findings = list.filter((f) => {
    const k = `${f.code}|${f.message}|${f.at ?? ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const counts = {};
  for (const f of findings) counts[f.code] = (counts[f.code] ?? 0) + 1;
  const errors = findings.filter((f) => f.severity === "error").length;
  const order = (f) => (f.severity === "error" ? 0 : 1);
  const faces = report?.layout?.faceCheck?.ran ? report.layout.faceCheck.faces ?? 0 : null;
  return { pass: errors === 0, errors, warnings: findings.length - errors, counts, ...(faces !== null ? { faces } : {}), findings: [...findings].sort((a, b) => order(a) - order(b) || (a.at ?? 0) - (b.at ?? 0)).slice(0, max) };
}

function stdoutOf(cmd, args, opts) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "ignore"], ...opts });
    const chunks = [];
    const timer = setTimeout(() => child.kill("SIGKILL"), 180_000);
    child.stdout.on("data", (c) => chunks.push(c));
    child.on("error", (e) => (clearTimeout(timer), reject(e)));
    child.on("close", () => (clearTimeout(timer), resolve(Buffer.concat(chunks).toString())));
  });
}

/** Runs HyperFrames' own check on the built project at the given times. Null when it can't run (never fails the render). */
export async function layoutCheck(workDir, width, height, times = [], beats = [], words = []) {
  if (process.env.PULSE_NO_LAYOUT_CHECK === "1") return null;
  const at = times.length ? ["--at", times.map((t) => t.toFixed(2)).join(",")] : [];
  const zone = safeZoneFor(width, height);
  try {
    // `check` exits non-zero when it finds errors; its JSON is still on stdout, so read stdout whatever the exit code.
    const out = await stdoutOf("npx", ["-y", HYPERFRAMES, "check", "--json", "--no-cache", "--budget", "120s", ...(zone ? ["--safe-zone", zone] : []), ...at], {
      cwd: workDir,
      env: { ...process.env, CI: "true", HYPERFRAMES_AGENT: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1" },
    });
    const json = JSON.parse(out.slice(out.indexOf("{")));
    const summary = summarizeCheck(json, 8, beats, words);
    // A refused flag is our mistake, not a finding about the video.
    const usage = summary.findings.find((f) => /usage/.test(f.code));
    return usage ? { pass: null, error: usage.message } : summary;
  } catch (e) {
    return { pass: null, error: String(e.message ?? e).slice(0, 300) };
  }
}

/** Photos with too few pixels for the frame (plain-photos.js): told with the size they came in, never a fault of the video. */
export function photoSizeGate(small, beats = []) {
  const hits = beats.filter((b) => b?.media && small?.[b.still ?? b.media]);
  if (!hits.length) return null;
  const [w, h] = small[hits[0].still ?? hits[0].media];
  const n = new Set(hits.map((b) => b.still ?? b.media)).size;
  return { id: "photo-size", pass: false, soft: true, note: `This photo is small (${w} by ${h} pixels), so it stands on a soft copy of itself.${n > 1 ? ` ${n} photos in this video are.` : ""} With a larger copy it would fill the screen.`, at: hits.map((b) => round(Number(b.start) || 0)) };
}

/** Measures the finished video and the project, and judges the gates. */
export async function checkVideo({ videoFile, workDir, info, beats = [], planned = null, wantsSound = false, sheetTimes = [], words = [], calm = false, lufs = null, groups = [], world = "", misreads = null, room = null, music = false, hush = null, smallPhotos = null }) {
  const d = info.durationSeconds;
  // Luma of frame 0 and a few frames across the video.
  const sample = [0, ...[0.25, 0.5, 0.75].map((f) => d * f), Math.max(0, d - 0.2)];
  const frames = [];
  for (const t of sample) {
    try {
      const out = await run("ffmpeg", ["-hide_banner", "-nostats", "-ss", t.toFixed(2), "-i", videoFile, "-frames:v", "1", "-vf", "signalstats,metadata=print", "-f", "null", "-"], { quiet: true });
      const [f] = parseLuma(out);
      if (f) frames.push({ ...f, t: round(t) });
    } catch {
      /* a frame that won't decode shows up as a missing sample */
    }
  }
  let track = [];
  try {
    const out = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", videoFile, "-map", "0:v:0", "-vf", "scale=270:-2,signalstats,metadata=print:file=-", "-f", "null", "-"], { quiet: true, full: true });
    track = parseLuma(out);
  } catch {
    /* no per-frame luma: the sampled frames still speak */
  }
  let freezes = [];
  try {
    const out = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", videoFile, "-map", "0:v:0", "-vf", `scale=270:-2,freezedetect=n=-55dB:d=0.5`, "-f", "null", "-"], { quiet: true });
    freezes = parseFreezes(out, d);
  } catch {
    /* no freeze data */
  }
  const scripts = workDir ? findUnseeded(await projectScripts(workDir).catch(() => [])) : [];
  const flash = await findFlashes(videoFile, info);
  const verdict = judge({ info, frames, freezes, beats, planned, wantsSound, scripts, track, calm, flash });
  // Has a sound track: can it be heard, and is it whole (sound-file.js)?
  const heard = wantsSound && info.hasAudio ? await checkSound(videoFile, { words, music, hush }) : null;
  if (heard) {
    verdict.gates.splice(verdict.gates.findIndex((g) => g.id === "sound"), 1, ...heard);
    if (heard.some((g) => !g.soft && !g.pass)) verdict.pass = false;
  }
  const layout = workDir ? await layoutCheck(workDir, info.width, info.height, sheetTimes, beats, words) : null;
  const profile = await stimulation(videoFile, info, lufs, beats);
  const read = PIECES.has(world) ? null : readGate(await readBack(videoFile, beats, { groups }));
  if (read) verdict.gates.push(read);
  const said = saidGate(misreads);
  if (said) verdict.gates.push(said);
  if (room) verdict.gates.push(roomGate(room));
  const size = photoSizeGate(smallPhotos, beats);
  if (size) verdict.gates.push(size);
  const pops = popGate(await readPops(videoFile, info), d, beats);
  if (pops) verdict.gates.push(pops);
  const beaten = onBeatGate(beats, track);
  if (beaten) verdict.gates.push(beaten);
  return { ...verdict, freezes, ...(layout ? { layout } : {}), ...(profile ? { stimulation: profile } : {}) };
}
