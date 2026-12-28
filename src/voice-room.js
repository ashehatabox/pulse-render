// Can you follow the voice on a phone? (Video styles E21 and the phone-speaker
// pass of E23: list every spoken moment where the music or an effect comes too
// close to the voice, and fix it. The idea is from the scout's reading of
// kelano86/what-if-animation, MIT; our own code and numbers.)
//
// The mix used to turn the music down by the same amount under every voice,
// whatever track it was and however softly the owner spoke into their phone.
// Here the voice and everything under it are heard apart, the way a small
// speaker plays them (no lows, no highs, one channel), and compared word by
// word. When the music is too close it goes down further, and only then.
import { readFileSync } from "node:fs";

/** What a phone's own speaker plays, near enough. */
export const PHONE = "pan=mono|c0=0.5*c0+0.5*c1,highpass=f=300,highpass=f=300,lowpass=f=3400,aresample=8000";
export const RATE = 8000;
/** How far the voice stands above the rest: the middle word, and the weakest tenth. House numbers, from our own tracks and voices. */
export const ROOM = { middle: 12, weak: 6 };
/** The music never goes down by more than this on top of its usual dip; past it, the voice itself is the trouble. */
export const MOST_EXTRA = 12;
/** An effect this close to a word covers it. */
export const COVERED = 3;

const power = (x, from, to) => {
  let s = 0;
  const a = Math.max(0, Math.floor(from * RATE));
  const b = Math.min(x.length, Math.ceil(to * RATE));
  for (let i = a; i < b; i++) s += x[i] * x[i];
  return b > a ? s / (b - a) : 0;
};
const db = (p) => 10 * Math.log10(Math.max(p, 1e-10));
const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

/** For each word that is really heard: how many dB the voice stands above what plays under it. */
export function wordMargins(voice, under, words = []) {
  const out = [];
  for (const w of words) {
    if (w.guess || !(w.end - w.start >= 0.06)) continue;
    const v = power(voice, w.start, w.end);
    if (v < 1e-7) continue; // nothing said there: the time is wrong, not the mix
    out.push({ w: w.w, at: w.start, db: Math.round((db(v) - db(power(under, w.start, w.end))) * 10) / 10 });
  }
  return out;
}

/** How much further the music has to go down, in dB (0 = it is fine as it is). */
export function extraDuck(margins) {
  if (margins.length < 3) return 0;
  const sorted = margins.map((m) => m.db).sort((a, b) => a - b);
  const short = Math.max(ROOM.middle - at(sorted, 0.5), ROOM.weak - at(sorted, 0.1));
  return short < 1 ? 0 : Math.min(MOST_EXTRA, Math.ceil(short));
}

/** Up to this much of it only while a line plays; the rest off the whole track, or the music would jump up in every pause. */
export const DUCK_MORE = 4;

/** The same mix with the music `lower` dB further down under the voice. */
export function quieter(plan, lower) {
  const under = Math.min(DUCK_MORE, lower);
  return { ...plan, duckDb: plan.duckDb + under, music: { ...plan.music, volume: plan.music.volume * 10 ** (-(lower - under) / 20) } };
}

/** What the mix is like in the end: the middle word's lead, and the words that are still covered. */
export function roomLeft(margins) {
  const sorted = margins.map((m) => m.db).sort((a, b) => a - b);
  return { middle: at(sorted, 0.5), covered: margins.filter((m) => m.db < COVERED).map(({ w, at: t }) => ({ w, at: Math.round(t * 100) / 100 })).slice(0, 8) };
}

const LITTLE = /^(?:a|an|and|as|at|be|by|for|from|if|in|is|it|its|of|on|or|our|so|that|the|then|this|to|up|we|when|with|you|your)$/i;

/** A soft gate: words that matter and still can't be followed on a phone. */
export function roomGate(room) {
  const gate = { id: "voice-clear", pass: true, soft: true };
  const lost = (room?.covered ?? []).filter((c) => {
    const w = c.w.replace(/[^\p{L}\p{N}']/gu, "");
    // A clipped little word ("cut") measures low and is still understood.
    return (w.length >= 4 || /\d|[^\p{ASCII}]/u.test(w)) && !LITTLE.test(w);
  });
  if (!lost.length) return gate;
  return { ...gate, pass: false, note: `Listen on a phone: the music or an effect covers ${lost.slice(0, 3).map((c) => `"${c.w.replace(/[.,!?;:]+$/, "")}"`).join(", ")}.`, at: lost.map((c) => c.at) };
}

/** The two channels of a 16-bit stereo WAV, as −1…1. */
export function readStems(file) {
  const b = readFileSync(file);
  let p = 12;
  while (p + 8 <= b.length && b.toString("latin1", p, p + 4) !== "data") p += 8 + b.readUInt32LE(p + 4) + (b.readUInt32LE(p + 4) % 2);
  const n = Math.max(0, Math.floor((b.length - p - 8) / 4));
  const voice = new Float32Array(n);
  const under = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    voice[i] = b.readInt16LE(p + 8 + i * 4) / 32768;
    under[i] = b.readInt16LE(p + 10 + i * 4) / 32768;
  }
  return { voice, under };
}
