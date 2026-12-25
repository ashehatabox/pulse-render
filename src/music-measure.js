// Where a music track opens up, from its loudness every 0.05 s (`levels` in sound-file.js). Used by
// scripts/measure-music.js when a track is added; a render only reads the result (music.json).

const STEP = 0.05;
/** Seconds compared before and after a moment. */
const BEFORE = 4;
const AFTER = 6;
/** A lift: this much louder (dB), and it stays so. */
const RISE = 3;
/** This far under its full parts (dB), a passage is an intro or an ending. */
const QUIET = 12;

const r = (n, k = 100) => Math.round(n * k) / k;

/** → {level (dB of its full parts), from and until (s, the stretch worth playing), lifts [{t, rise}] strongest first}. */
export function liftsOf(db) {
  const sums = [0];
  for (const d of db) sums.push(sums.at(-1) + 10 ** (d / 10));
  const mean = (a, b) => {
    const i = Math.max(0, Math.round(a / STEP));
    const j = Math.min(db.length, Math.round(b / STEP));
    return j > i ? 10 * Math.log10((sums[j] - sums[i]) / (j - i) + 1e-10) : -100;
  };
  const end = db.length * STEP;
  const parts = [];
  for (let t = 0; t + 2 <= end; t += 2) parts.push(mean(t, t + 2));
  const level = [...parts].sort((a, b) => a - b)[Math.floor(parts.length * 0.8)] ?? -100;
  // The longest stretch that never falls far under its full parts: what a video may play. A soft half minute of intro
  // can't be heard under a voice, and an ending says the video is over.
  let from = 0;
  let until = 0;
  for (let i = 0, a = 0; i <= parts.length; i++) {
    if (i < parts.length && parts[i] >= level - QUIET) continue;
    if ((i - a) * 2 > until - from) [from, until] = [a * 2, i * 2];
    a = i + 1;
  }
  const found = [];
  for (let k = Math.round((from + BEFORE) / STEP); k * STEP + AFTER <= until; k++) {
    const t = k * STEP;
    const before = mean(t - BEFORE, t);
    const rise = mean(t, t + AFTER) - before;
    // Out of near-silence isn't a lift but a start; into a part that is still quiet isn't one either.
    if (rise < RISE || before < level - 22 || mean(t, t + AFTER) < level - 2.5) continue;
    if ([0, 2, 4].some((s) => mean(t + s, t + s + 2) < before + 2)) continue;
    found.push({ t: r(t), rise: r(rise, 10), score: rise + (mean(t, t + 0.3) - mean(t - 0.3, t)) / 2 });
  }
  found.sort((a, b) => b.score - a.score);
  const lifts = [];
  for (const f of found) if (lifts.length < 3 && lifts.every((l) => Math.abs(l.t - f.t) > AFTER)) lifts.push({ t: f.t, rise: f.rise });
  return { level: r(level, 10), from, until, lifts };
}
