// A screen demo's steps stay until the screen has answered (Video styles scout find S78: every action shows a result).
//
// Pulse plans a step from the sentence that explains it, so the cut comes when the voice stops. The click comes with the
// last word and the page answers half a second later: the viewer saw somebody press a button and never what it did. Just
// before the sound is cut, the end of such a step moves on until the new screen has stood for a moment. It never runs into
// the next sentence, a part of the recording the video plays next, or past what was listened to.
//
// What counts as an answer is measured on the recording: a good part of the screen changes and then stands still. The
// pointer and typed letters are too small to count; scrolling, or a video playing on the page, goes on too long.
//
// The step's zoom stands on the button. What the button did is often a whole new page, and half of it was outside the
// picture, so the step also carries `answer`: when it comes, and the part of the screen that changed. The template turns
// to it.
//
// And when nobody could say what part of the screen a step is about (no `focus` from Pulse), the picture used to glide from
// corner to corner, also over the empty half of a page. Whoever records a screen points at the thing they talk about, so
// the step then looks where the pointer, or the typing, came to rest (`hands`).
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "./render.js";

/** Seconds, except `share` (of the picture that changes from one look to the next) and `levels` (of 255). */
export const STEP = { fps: 10, share: 0.015, levels: 20, join: 0.35, long: 1.5, wait: 1.3, hold: 0.7, least: 0.3, before: 0.04, gap: 0.05, turn: 0.6, edge: 0.02, hand: 0.12, dots: 2 };
const WIDE = 192;

const fix = (n) => Math.round(n * 1000) / 1000;

/** Where the changed pixels lie along one side, without a stray few at its ends: [from, to] as shares. */
function span(counts, all) {
  const few = all * STEP.edge;
  let [a, z] = [0, counts.length - 1];
  for (let sum = counts[a]; a < z && sum < few; ) sum += counts[++a];
  for (let sum = counts[z]; z > a && sum < few; ) sum += counts[--z];
  return [fix(a / counts.length), fix((z + 1) / counts.length)];
}

/** Grey frames of `size` pixels, `wide` a row, the first at `offset` seconds of the clip → [{start, end, box}]: when the screen changes, when it stands still again, and where (shares of the screen). */
export function screenChanges(raw, size, offset = 0, wide = WIDE) {
  const frames = Math.floor(raw.length / size);
  const tall = Math.ceil(size / wide);
  const out = [];
  for (let f = 1; f < frames; f++) {
    let n = 0;
    const cols = new Uint32Array(wide);
    const rows = new Uint32Array(tall);
    for (let i = 0; i < size; i++) {
      if (Math.abs(raw[f * size + i] - raw[(f - 1) * size + i]) <= STEP.levels) continue;
      n += 1;
      cols[i % wide] += 1;
      rows[Math.floor(i / wide)] += 1;
    }
    if (n / size < STEP.share) continue;
    const box = [...span(cols, n), ...span(rows, n)];
    const [start, end] = [fix(offset + (f - 1) / STEP.fps), fix(offset + f / STEP.fps)];
    const last = out.at(-1);
    if (last && start - last.end <= STEP.join) {
      last.end = end;
      last.box = [Math.min(last.box[0], box[0]), Math.max(last.box[1], box[1]), Math.min(last.box[2], box[2]), Math.max(last.box[3], box[3])];
    } else out.push({ start, end, box });
  }
  return out;
}

/**
 * `footage` is footageVoices' list, `changes[beat]` what the screen does around that step, `heard[beat]` the words around
 * it (both in the clip's own time), `lengths[media]` the clip's length. Returns the new list and {beat, tail} per step that
 * stays longer.
 */
export function stayForAnswers(footage = [], { changes = {}, heard = {}, lengths = {} } = {}) {
  const moved = [];
  const out = footage.map((f, i) => {
    const end = f.from + f.seconds;
    const next = footage[i + 1];
    // The next step carries straight on in the recording: the answer shows there.
    if (next && next.beat === f.beat + 1 && next.media === f.media && Math.abs(next.from - end) <= STEP.gap) return f;
    const seen = changes[f.beat] ?? [];
    const short = (r) => r.end - r.start <= STEP.long;
    // Cut while the screen was changing, or before anybody could look at it; else an answer that comes right after, when the step showed none.
    const cutOff = seen.findLast((r) => r.start < end && r.end > end - STEP.hold);
    const answered = seen.some((r) => r.start >= f.from && r.start < end);
    const answer = cutOff ?? (answered ? null : seen.find((r) => r.start >= end && r.end <= end + STEP.wait));
    if (!answer || !short(answer)) return f;
    let most = end + STEP.wait;
    if (lengths[f.media] > 0) most = Math.min(most, lengths[f.media]);
    const later = (heard[f.beat] ?? []).find((w) => (w.start + w.end) / 2 >= end);
    if (later) most = Math.min(most, later.start - STEP.before);
    const after = seen.find((r) => r.start >= answer.end);
    if (after) most = Math.min(most, after.start);
    // A part of the recording the video plays anywhere else isn't shown twice.
    for (const o of footage) if (o !== f && o.media === f.media && o.from >= end - 0.001) most = Math.min(most, o.from);
    const to = Math.min(most, answer.end + STEP.hold);
    if (to < answer.end + STEP.least || to < end + 0.1) return f;
    moved.push({ beat: f.beat, tail: fix(to - end) });
    return { ...f, seconds: fix(to - f.from) };
  });
  return { footage: out, moved };
}

/** What each step's screen answered, when there is time left to turn to it: beat → {at (seconds into the step), box}. The last answer counts. */
export function answers(footage = [], changes = {}) {
  const out = {};
  for (const f of footage) {
    const end = f.from + f.seconds;
    const a = (changes[f.beat] ?? []).findLast((r) => r.box && r.start > f.from + 0.2 && r.end - r.start <= STEP.long && end - r.end >= STEP.turn);
    if (a) out[f.beat] = { at: fix(a.start - f.from), box: a.box };
  }
  return out;
}

/** Grey frames → [{t, x, y}]: the moments only something small moved (the pointer, a letter being typed), and where (shares of the screen). */
export function smallMoves(raw, size, offset = 0, wide = WIDE) {
  const tall = Math.ceil(size / wide);
  const out = [];
  for (let f = 1; f < Math.floor(raw.length / size); f++) {
    let [n, sx, sy, x0, x1, y0, y1] = [0, 0, 0, wide, 0, tall, 0];
    for (let i = 0; i < size; i++) {
      if (Math.abs(raw[f * size + i] - raw[(f - 1) * size + i]) <= STEP.levels) continue;
      const [x, y] = [i % wide, Math.floor(i / wide)];
      n += 1;
      sx += x;
      sy += y;
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
    // A pointer on its way is seen in two places at once; when it slows down the two are one.
    if (n < STEP.dots || n / size >= STEP.share || (x1 - x0) / wide > STEP.hand || (y1 - y0) / tall > STEP.hand * 1.8) continue;
    out.push({ t: fix(offset + f / STEP.fps), x: fix((sx / n + 0.5) / wide), y: fix((sy / n + 0.5) / tall) });
  }
  return out;
}

/** Where each step's pointer came to rest before the screen answered (or by the step's end): beat → {x, y}. */
export function hands(footage = [], moves = {}, seen = {}) {
  const out = {};
  for (const f of footage) {
    const until = seen[f.beat] ? f.from + seen[f.beat].at : f.from + f.seconds;
    const last = (moves[f.beat] ?? []).findLast((m) => m.t > f.from && m.t <= until + 0.001);
    if (last) out[f.beat] = { x: last.x, y: last.y };
  }
  return out;
}

/** What the screen does during each step and just after it; a clip that can't be read has none, and its steps end as planned. */
export async function readScreens(footage, files, sizes = {}, runImpl = run) {
  const out = {};
  const moves = {};
  const dir = await mkdtemp(join(tmpdir(), "pulse-screen-"));
  try {
    for (const f of footage) {
      try {
        const [w, h] = sizes[f.media] ?? [16, 9];
        const tall = Math.max(2, Math.round((WIDE * h) / w / 2) * 2);
        const file = join(dir, `${f.beat}.gray`);
        await runImpl("ffmpeg", ["-v", "error", "-y", "-ss", f.from.toFixed(3), "-i", files[f.media], "-t", (f.seconds + STEP.wait + STEP.hold).toFixed(3), "-map", "0:v:0", "-vf", `fps=${STEP.fps},scale=${WIDE}:${tall}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", file], { quiet: true });
        const raw = await readFile(file);
        out[f.beat] = screenChanges(raw, WIDE * tall, f.from, WIDE);
        moves[f.beat] = smallMoves(raw, WIDE * tall, f.from, WIDE);
      } catch (e) {
        console.warn(`Couldn't watch the screen in step ${f.beat}: ${String(e?.message ?? e).slice(0, 160)}`);
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  return { changes: out, moves };
}
