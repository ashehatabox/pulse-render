// Beat times (Video styles E3, worker side).
//
// The chosen music track is measured once with `hyperframes audio` (signal
// only: no Chrome, nothing uploaded) and the result goes into the spec as
// `audio.music`: { bpm, beats, downbeats, sections, bars } in video seconds,
// cut to the video's length. The Director uses it for beat accents and
// pulses; `snapCuts` can move a scene cut onto a beat when the spec asks
// (`data.music.snap`, off by default, so today's timing doesn't change).
//
// Elastic bars (scout S9): each bar gets an energy class from the music's own
// loudness envelope, so the Director can put several short shots in a loud bar
// and hold one shot across quiet bars instead of cutting on every beat.
import { run, HYPERFRAMES } from "./render.js";

const fix = (n) => Math.round(n * 1000) / 1000;

/** The measuring command (fast = signal only on this machine; never `best`, which uploads). */
export function beatsArgs(file) {
  return ["-y", HYPERFRAMES, "audio", file, "--only", "beats,downbeats,bpm,sections,envelope", "--quality", "fast", "--json"];
}

/**
 * Bars from downbeats: [{ start, end, energy }] where energy is 0–1 from the
 * envelope's mean level in the bar, scaled to the loudest bar of the video.
 */
export function barsOf(downbeats = [], envelope = null, until = Infinity) {
  const bars = [];
  for (let i = 0; i < downbeats.length; i++) {
    const start = downbeats[i];
    if (start >= until) break;
    const next = downbeats[i + 1] ?? (i > 0 ? start + (start - downbeats[i - 1]) : until);
    bars.push({ start: fix(start), end: fix(Math.min(next, until)) });
  }
  // hyperframes gives the envelope in dB every `hopMs`; it is averaged as linear amplitude.
  const db = envelope?.scale === "db";
  const values = envelope && Array.isArray(envelope.values) ? envelope.values.map((v) => (db ? Math.pow(10, Number(v) / 20) : Number(v))) : null;
  const hop = envelope && Number(envelope.hopMs) > 0 ? Number(envelope.hopMs) / 1000 : null;
  const from = Number(envelope?.startsAt) || 0;
  if (!values || !hop || bars.length === 0) return bars.map((b) => ({ ...b, energy: null }));
  const mean = bars.map((b) => {
    const a = Math.max(0, Math.floor((b.start - from) / hop));
    const z = Math.max(a + 1, Math.ceil((b.end - from) / hop));
    const part = values.slice(a, z).filter(Number.isFinite);
    return part.length ? part.reduce((s, v) => s + v, 0) / part.length : 0;
  });
  const top = Math.max(...mean) || 1;
  return bars.map((b, i) => ({ ...b, energy: Math.round((mean[i] / top) * 100) / 100 }));
}

/**
 * Reads `hyperframes audio --json` into what the spec carries, cut to the
 * video's length. Null when the track has no steady beat (calm tracks often
 * don't): nothing then snaps or pulses.
 */
export function readBeats(json, duration = Infinity) {
  const item = json?.items?.[0];
  if (!item) return null;
  const within = (ts) => (Array.isArray(ts) ? ts.map(Number).filter((t) => Number.isFinite(t) && t >= 0 && t < duration).map(fix) : []);
  const beats = within(item.beats?.times);
  const bpm = Number(item.bpm?.value);
  if (!beats.length || !(bpm > 0)) return null;
  const downbeats = within(item.downbeats?.times);
  const sections = (Array.isArray(item.sections?.spans) ? item.sections.spans : [])
    .filter((s) => Number(s.start) < duration)
    .map((s) => ({ start: fix(Number(s.start)), end: fix(Math.min(Number(s.end), duration)), label: String(s.label ?? "") }));
  return {
    bpm: Math.round(bpm),
    beats,
    downbeats,
    meter: Number(item.downbeats?.meter) || null,
    confidence: item.downbeats?.confidence ?? null,
    sections,
    bars: barsOf(downbeats, item.envelope, duration),
  };
}

/** Measures a music file; null (with a warning) when the tool can't, so a render never fails on it. */
export async function measureBeats(file, duration, runImpl = run) {
  try {
    const out = await runImpl("npx", beatsArgs(file), { quiet: true, full: true });
    const text = typeof out === "string" ? out : out?.stdout ?? "";
    return readBeats(JSON.parse(text.slice(text.indexOf("{"))), duration);
  } catch (e) {
    console.warn(`Beat times skipped: ${String(e?.message ?? e).slice(0, 200)}`);
    return null;
  }
}

/**
 * Moves each scene cut later onto the next beat (a downbeat first) when one
 * falls within `window` seconds, never earlier, so a spoken line always keeps
 * its room. Later beats shift with it. Returns new beats; the first start
 * stays at 0. Footage and owner-audio videos should not call this.
 */
export function snapCuts(beats = [], music = null, { window = 0.3 } = {}) {
  if (!music || !beats.length) return beats;
  const strong = music.downbeats ?? [];
  const all = music.beats ?? [];
  const out = [];
  let shift = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = { ...beats[i], start: fix((beats[i].start ?? 0) + shift) };
    if (i > 0) {
      const cut = b.start;
      const pick = (ts) => ts.find((t) => t >= cut - 1e-6 && t - cut <= window);
      const to = pick(strong) ?? pick(all);
      if (to !== undefined && to > cut) {
        const d = fix(to - cut);
        out[i - 1] = { ...out[i - 1], seconds: fix(out[i - 1].seconds + d) };
        b.start = fix(to);
        shift = fix(shift + d);
      }
      if (to !== undefined) b.onBeat = true;
    }
    out.push(b);
  }
  return out;
}

/** With nothing said, a cut may also move this far earlier. */
const EARLIER = 0.3;

/**
 * The same for a video nobody speaks in: every cut goes to the beat nearest to where it was planned, a downbeat when one is
 * close. "Later, within 0.3 s" missed about a third of the beats of a track at 124 a minute, so three cuts of five fell
 * beside the music; and each move pushed the rest along. Held against the plan's own clock the video keeps its length.
 */
export function nearestCuts(beats = [], music = null) {
  const grid = music?.beats ?? [];
  if (grid.length < 2 || !beats.length) return beats;
  const strong = music.downbeats ?? [];
  const near = (ts, t) => ts.reduce((best, x) => (Math.abs(x - t) < Math.abs(best - t) ? x : best), Infinity);
  const at = beats.map((b, i) => {
    const t = Number(b.start) || 0;
    if (i === 0) return { t: fix(t) };
    const down = near(strong, t);
    const to = Math.abs(down - t) <= EARLIER / 2 ? down : near(grid, t);
    // A slow track, or one that stops: the cut stays where it was planned.
    return Math.abs(to - t) <= EARLIER ? { t: fix(to), on: true } : { t: fix(t) };
  });
  return beats.map((b, i) => ({ ...b, start: at[i].t, seconds: i + 1 < beats.length ? fix(at[i + 1].t - at[i].t) : b.seconds, ...(at[i].on ? { onBeat: true } : {}) }));
}

/** A run's first and last length may miss their plan by this share before a count is added. */
const SHORT_BY = 0.15;

/**
 * S86, cutting by count: the beats of a silent run (`data.cut` {from, to, hold}, planned by Pulse) last a whole number of
 * the track's own beats, never more than the one before, and the beat after them holds longer than any of the last. So the
 * run is heard to tighten, which "a little later, onto the next beat" can't promise. Counts are chosen against the plan's
 * own clock, so the video keeps its length to within about a beat. The cuts outside the run go to their nearest beat.
 */
export function countCuts(beats = [], music = null, run = null) {
  const snapped = nearestCuts(beats, music);
  const grid = music?.beats ?? [];
  const ok = run && Number.isInteger(run.from) && Number.isInteger(run.hold) && run.from > 0 && run.to === run.hold - 1 && run.from < run.to && run.hold < beats.length;
  if (!ok || grid.length < 8) return snapped;
  const gaps = grid.slice(1).map((t, i) => t - grid[i]).sort((a, b) => a - b);
  const beat = gaps[Math.floor(gaps.length / 2)];
  if (!(beat > 0.2)) return snapped;
  // The run starts on the beat the opening's cut went to.
  const planned = snapped[run.from].start;
  let at = grid.findIndex((t) => t >= planned - 1e-6);
  if (at < 0) return snapped;
  let want = planned;
  let most = Infinity;
  const starts = [];
  for (let i = run.from; i <= run.to; i++) {
    if (at >= grid.length) return snapped; // the music has no steady beat this far in
    starts.push(at);
    const s = Number(beats[i].seconds);
    want += s;
    const least = Math.max(1, Math.ceil((s * (1 - SHORT_BY)) / beat - 1e-6));
    // Later items may need as many: no item gets fewer than one after it.
    const later = Math.max(least, ...beats.slice(i + 1, run.to + 1).map((b) => Math.ceil((Number(b.seconds) * (1 - SHORT_BY)) / beat - 1e-6)));
    const n = Math.min(most, Math.max(later, Math.round((want - grid[at]) / beat)));
    most = n;
    at += n;
  }
  starts.push(at);
  // The hold lands on a downbeat when the first item can give or take a count for it.
  const strong = music.downbeats ?? [];
  const first = Math.ceil((Number(beats[run.from].seconds) * (1 - SHORT_BY)) / beat - 1e-6);
  const lands = [0, 1, -1].find((d) => strong.some((t) => Math.abs(t - grid[at + d]) < 0.05) && starts[1] - starts[0] + d >= Math.max(first, starts[2] - starts[1]));
  if (lands) for (let k = 1; k < starts.length; k++) starts[k] += lands;
  if (starts.at(-1) >= grid.length) return snapped;
  // Rounded to one count all through: nothing tightens, so nothing is claimed.
  const counts = starts.slice(1).map((s, i) => s - starts[i]);
  if (counts.at(-1) >= counts[0]) return snapped;
  const out = snapped.slice(0, run.from).map((b) => ({ ...b }));
  out[run.from - 1].seconds = fix(grid[starts[0]] - out[run.from - 1].start);
  for (let i = run.from; i <= run.hold; i++) {
    const k = i - run.from;
    const start = grid[starts[k]];
    // The hold lasts as planned, and at least a count longer than the last item.
    const seconds = i < run.hold ? grid[starts[k + 1]] - start : Math.max(Number(beats[i].seconds), (counts.at(-1) + 1) * beat);
    out.push({ ...beats[i], start: fix(start), seconds: fix(seconds), onBeat: true, ...(i < run.hold ? { counts: counts[k] } : {}) });
  }
  // What follows (the end card) starts where the hold ends, on a beat when one is near.
  const held = out.at(-1);
  const rest = beats.slice(run.hold + 1);
  let start = fix(held.start + held.seconds);
  const near = grid.find((t) => t >= start - 1e-6 && t - start <= EARLIER);
  if (rest.length && near !== undefined) {
    held.seconds = fix(near - held.start);
    start = fix(near);
  }
  rest.forEach((b, k) => {
    out.push({ ...b, start, ...(k === 0 && near !== undefined ? { onBeat: true } : {}) });
    start = fix(start + Number(b.seconds));
  });
  return out;
}

/** The change of picture may sit this far from its beat before an eye and an ear part (0.1 s is about three frames). */
const OFF_BEAT = 0.15;

/**
 * Whether the pictures really change on the beats their cuts were moved to, read from the finished video's own frames
 * (`dif`: how much each frame differs from the last). For each such cut: the moment by which half of the change near it
 * has happened. A note, never a failure; null with fewer than two cuts to go by.
 */
export function onBeatGate(beats = [], track = []) {
  const off = [];
  let read = 0;
  for (const [i, b] of beats.entries()) {
    // A named transition moves on purpose before and after its beat.
    if (!b.onBeat || i === 0 || !["", "dissolve", "cut"].includes(String(b.transition ?? ""))) continue;
    const near = track.filter((f) => Number.isFinite(f.dif) && f.t >= b.start - 0.7 && f.t <= b.start + 0.3);
    if (near.length < 10) continue;
    const base = near.map((f) => f.dif).sort((x, y) => x - y)[Math.floor(near.length / 2)];
    const over = near.map((f) => Math.max(0, f.dif - base));
    const all = over.reduce((x, y) => x + y, 0);
    if (all < 6) continue;
    read += 1;
    let sum = 0;
    const mid = near[over.findIndex((v) => (sum += v) >= all / 2)].t;
    if (Math.abs(mid - b.start) > OFF_BEAT) off.push({ beat: i, by: Math.round((mid - b.start) * 100) / 100 });
  }
  if (read < 2) return null;
  const pass = off.length * 2 < read;
  return { id: "on-beat", pass, ...(pass ? {} : { note: `The picture changes beside the music's beat, not on it: ${off.slice(0, 4).map((o) => `beat ${o.beat} by ${o.by} s`).join(", ")}.`, at: off.map((o) => beats[o.beat].start) }), soft: true };
}

/** An already-read measurement cut to the video's final length. */
export function cutTo(music, duration) {
  if (!music) return null;
  const within = (ts) => ts.filter((t) => t < duration);
  return {
    ...music,
    beats: within(music.beats),
    downbeats: within(music.downbeats),
    sections: music.sections.filter((s) => s.start < duration).map((s) => ({ ...s, end: fix(Math.min(s.end, duration)) })),
    bars: music.bars.filter((b) => b.start < duration).map((b) => ({ ...b, end: fix(Math.min(b.end, duration)) })),
  };
}
