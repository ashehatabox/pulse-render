// Clean cuts on the owner's talking clips (Video styles scout find S22, worker side).
//
// Pulse plans each footage beat as a piece of a clip: `from`, `seconds`. A
// planned edge can clip the last word, stop on a face with its eyes half shut,
// or open on one. Editors nudge such a cut by a few frames. This does the same
// just before the sound is cut, moving an edge a little when that is clearly
// better and leaving it alone when it is already clean:
//
//   - a word the beat plays is heard to its end, and no other word leaks in;
//   - neither the last nor the first frame falls inside a blink (cutting just
//     before a blink is fine, that is where editors cut);
//   - among equally clean places, one where the picture is moving (a gesture, a
//     turn of the head) wins, because a cut on movement is seen less.
//
// Two beats that run straight on in one take (a punch-in) keep their join. The
// beats keep the words the plan chose; only their edges move, together with
// their sound. Ideas from "Micro-Edits" (arXiv 2610.40653, CC BY 4.0).
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { run } from "./render.js";

export const FACE_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const FACES = fileURLToPath(new URL("./py/faces.py", import.meta.url));

/** Seconds, except the scores (`shut`) and the picture's change per frame (`still`). `gain` is how much better a new place must be before an edge moves. */
export const CLEAN = { early: 0.35, late: 0.5, head: 0.3, after: 0.06, before: 0.04, keep: 1.2, join: 0.05, step: 1 / 30, gain: 0.05, shut: 0.45, blinkMax: 0.6, blink: 1, lid: 0.07, settle: 0.15, moving: 2, still: 0.012, action: 0.2 };

const fix = (n) => Math.round(n * 1000) / 1000;

/** The blinks in a run of frames [[t, eyes, yaw, move]]: [{start, end}]. Eyes down for longer than a blink isn't one. */
export function blinks(frames = [], fps = 30) {
  const out = [];
  let open = null;
  let last = null;
  const close = () => {
    if (open !== null && last - open <= CLEAN.blinkMax) out.push({ start: fix(open), end: fix(last + 1 / fps) });
    open = null;
  };
  for (const [t, eyes] of frames) {
    // A new window: a run of shut eyes never spans the gap.
    if (last !== null && t - last > 2.5 / fps) close();
    if (eyes !== null && eyes >= CLEAN.shut) open ??= t;
    else close();
    last = t;
  }
  close();
  return out;
}

/** Whether the picture moves clearly more than usual around a time. */
function moving(frames, t) {
  // Frames repeated to reach 30 fps don't move at all; they say nothing about how lively the clip is.
  const seen = frames.map((f) => f[3]).filter((m) => m !== null && m >= 0.0015).sort((a, b) => a - b);
  if (seen.length < 6) return false;
  const usual = seen[Math.floor(seen.length / 2)];
  const here = frames.filter((f) => f[3] !== null && Math.abs(f[0] - t) <= 0.07).map((f) => f[3]);
  return here.length > 0 && Math.max(...here) >= Math.max(CLEAN.still, usual * CLEAN.moving);
}

/** The best place for one edge in [lo, hi], or the planned one when nothing is clearly better. */
function place(planned, lo, hi, look, side) {
  if (!(hi >= lo)) return planned;
  const shut = blinks(look.frames, look.fps);
  // The last frame of a beat is the one before its end; the first frame is the one at its start.
  const frameAt = (t) => (side === "out" ? t - 1 / look.fps : t);
  const cost = (t) => {
    const f = frameAt(t);
    // The lids are still half down for a moment after a blink. And a picture that opens right before one opens on a blink.
    const lead = side === "in" ? CLEAN.settle : 0.001;
    const inBlink = shut.some((b) => f >= b.start - lead && f < b.end + CLEAN.lid - 0.001);
    return Math.abs(t - planned) + (inBlink ? CLEAN.blink : 0) - (moving(look.frames, t) ? CLEAN.action : 0);
  };
  const allowed = planned >= lo - 0.001 && planned <= hi + 0.001;
  let best = null;
  let least = Infinity;
  const tries = [lo, hi];
  for (let k = -30; k <= 30; k++) tries.push(planned + k * CLEAN.step);
  for (const t of tries) {
    if (t < lo - 0.001 || t > hi + 0.001) continue;
    const c = cost(t);
    if (c < least - 1e-9) [best, least] = [t, c];
  }
  if (best === null) return planned;
  return !allowed || cost(planned) - least > CLEAN.gain ? best : planned;
}

/** The parts of each clip worth looking at: around every edge that may move. {media: [[start, end], …]} */
export function edgeWindows(footage = []) {
  const out = {};
  for (const f of footage) {
    const e = edges(footage, f);
    const add = (a, b) => (out[f.media] ??= []).push([fix(Math.max(0, a)), fix(b)]);
    if (e.head) add(f.from - CLEAN.head - 0.1, f.from + CLEAN.head + 0.1);
    if (e.tail) add(f.from + f.seconds - CLEAN.early - 0.1, f.from + f.seconds + CLEAN.late + 0.1);
  }
  return out;
}

const runsOn = (a, b) => a && b && a.beat + 1 === b.beat && a.media === b.media && Math.abs(a.from + a.seconds - b.from) <= CLEAN.join;

/** Which edges of a footage beat are real cuts (not a join inside one take). */
function edges(footage, f) {
  const i = footage.indexOf(f);
  return { head: !runsOn(footage[i - 1], f), tail: !runsOn(f, footage[i + 1]) };
}

/**
 * Moves the edges. `footage` is footageVoices' list; `heard[beat]` are the
 * words around that beat in the clip's own time; `looks[media]` is what
 * faces.py saw; `lengths[media]` is the clip's length. Returns the new
 * footage list and, per moved beat, by how much: {beat, head, tail}.
 */
export function cleanCuts(footage = [], { heard = {}, looks = {}, lengths = {} } = {}) {
  const out = footage.map((f) => ({ ...f }));
  const moved = [];
  for (const [i, f] of footage.entries()) {
    const e = edges(footage, f);
    const end = f.from + f.seconds;
    const words = heard[f.beat] ?? [];
    const mine = words.filter((w) => (w.start + w.end) / 2 >= f.from && (w.start + w.end) / 2 < end);
    const earlier = words.filter((w) => (w.start + w.end) / 2 < f.from);
    const later = words.filter((w) => (w.start + w.end) / 2 >= end);
    const look = looks[f.media] ?? { fps: 30, frames: [] };
    const near = (a, b) => ({ fps: look.fps || 30, frames: look.frames.filter((x) => x[0] >= a - 0.11 && x[0] <= b + 0.11) });
    let head = f.from;
    let tail = end;
    if (e.head) {
      let lo = Math.max(0, f.from - CLEAN.head);
      let hi = f.from + CLEAN.head;
      if (earlier.length) lo = Math.max(lo, earlier.at(-1).end + CLEAN.after);
      if (mine.length) hi = Math.min(hi, mine[0].start - CLEAN.before);
      // The same clip, earlier in the video: don't play its last moment twice.
      const before = out[i - 1];
      if (before && before.media === f.media && before.from + before.seconds <= f.from + 0.001) lo = Math.max(lo, before.from + before.seconds);
      head = place(f.from, lo, hi, near(f.from - CLEAN.head, f.from + CLEAN.head), "in");
    }
    if (e.tail) {
      let lo = Math.max(head + CLEAN.keep, end - CLEAN.early);
      let hi = end + CLEAN.late;
      if (lengths[f.media] > 0) hi = Math.min(hi, lengths[f.media]);
      if (mine.length) lo = Math.max(lo, mine.at(-1).end + CLEAN.after);
      if (later.length) hi = Math.min(hi, later[0].start - CLEAN.before);
      const next = footage[i + 1];
      if (next && next.media === f.media && next.from >= end - 0.001) hi = Math.min(hi, next.from);
      tail = place(end, lo, hi, near(end - CLEAN.early, end + CLEAN.late), "out");
    }
    if (Math.abs(head - f.from) < 0.001 && Math.abs(tail - end) < 0.001) continue;
    out[i] = { ...f, from: fix(head), seconds: fix(tail - head) };
    moved.push({ beat: f.beat, head: fix(head - f.from), tail: fix(tail - end) });
  }
  return { footage: out, moved };
}

/** What faces.py sees around the edges of each clip; a clip that can't be read has no entry, and its cuts follow the words only. */
export async function readFaces(windows, files, dir, { fetchImpl = fetch, runImpl = run } = {}) {
  const out = {};
  const ids = Object.keys(windows);
  if (!ids.length) return out;
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  const model = join(dir, "face_landmarker.task");
  if (!existsSync(model)) {
    const res = await fetchImpl(FACE_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status} for the face model`);
    await writeFile(model, Buffer.from(await res.arrayBuffer()));
  }
  for (const id of ids) {
    try {
      const text = await runImpl(py, [FACES, files[id], model, windows[id].map((w) => w.join(":")).join(",")], { quiet: true, full: true });
      const line = String(text).trim().split("\n").filter((l) => l.startsWith("{")).at(-1);
      const r = JSON.parse(line);
      if (Array.isArray(r.frames)) out[id] = { fps: Number(r.fps) || 30, frames: r.frames };
    } catch (e) {
      console.warn(`Couldn't look at the faces in ${id}: ${String(e?.message ?? e).slice(0, 160)}`);
    }
  }
  return out;
}
