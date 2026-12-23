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
