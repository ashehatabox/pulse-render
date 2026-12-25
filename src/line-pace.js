// How fast each line is read (Video styles E23's "emotion pass": a plan that counts words gives a sad line the same
// speed as a fun fact; found by the scout, our own code and numbers).
//
// The free voice read a whole video at one speed. Pulse already says what each beat is for (`beat.energy.intent`), so the
// line the story turns on, the one that should sink in and the payoff are read a little slower, and the items of a list a
// little quicker. Small steps: people should feel it, not hear a machine change gear. Beats take their length from the
// voice, so nothing is cut short.
const STEP = { turn: 0.86, linger: 0.86, payoff: 0.9, list: 1.05 };
/** A longer line read slowly drags instead of landing. */
export const SLOW_WORDS = 12;

/** The speed for one beat's line, from the plan's own speed. A calm video keeps its one slow pace; no intent, no change. */
export function lineSpeed(base, beat, { calm = false } = {}) {
  const speed = Number(base) || 0.95;
  const step = calm ? undefined : STEP[beat?.energy?.intent];
  if (!step) return speed;
  const words = String(beat.voiceover ?? "").trim().split(/\s+/).filter(Boolean).length;
  if (step < 1 && words > SLOW_WORDS) return speed;
  return Math.round(Math.min(1.1, Math.max(0.8, speed * step)) * 1000) / 1000;
}
