// Where the music opens up (Video styles, plan 6.8: "a licensed track is slid so its drop lands on the film's one big moment").
//
// Every video used to play the first half minute of its track, whatever the story did: the intro, never the part where
// the music opens. Here the track is slid so its own lift lands on the video's peak (`beat.energy`, set by Pulse).
//   track   the track has a lift that fits: it starts as far in as it takes
//   return  the music had left for the key line (E21): it comes back in one step, on the cut after that line
//   step    neither: the bed plays 3 dB lower until the peak and opens on its cut
// The lifts and levels are measured once with scripts/measure-music.js and kept in music.json, so a render never guesses.

const fix = (n) => Math.round(n * 1000) / 1000;

/** What one bed may be under the usual level before it is brought up (dB, on the scale of `level` in music.json). */
export const LEVEL = { usual: -14, off: 3, most: 18 };
/** A peak earlier than this has had no build; one this near the end has no music left to enjoy. */
export const PEAK = { after: 4, before: 2.5 };
/** The music may wait this long after the key line for the cut it comes back on. */
const WAIT = 1.2;
const STEP_DB = 3;
/** How quickly it opens (s): short enough to be heard as one moment, long enough not to click. */
const OPEN = 0.12;

/** Tracks aren't mastered alike: "Relax Beat" is 17 dB under the others and couldn't be heard under a voice at all. */
export function levelGain(track) {
  const under = LEVEL.usual - Number(track?.level);
  return under > LEVEL.off ? Math.min(LEVEL.most, Math.round(under * 10) / 10) : 0;
}

/**
 * The cut the music should open on → {at, back} in seconds, or null. `beats` as timed, `hush` [start, end] the quiet
 * around the key line. `back` when it is the cut the music returns on.
 */
export function peakCut(beats = [], duration = 0, hush = null) {
  const fits = (t) => t >= PEAK.after && t <= duration - PEAK.before;
  if (hush) {
    const next = beats.find((b, i) => i > 0 && b.start >= hush[1] - 0.05);
    if (next && next.start - hush[1] <= WAIT && fits(next.start)) return { at: next.start, back: true };
  }
  const energy = (b) => b?.energy ?? {};
  const top = beats.findIndex((b) => energy(b).peak);
  const i = top > 0 ? top : beats.findIndex((b, k) => k > 0 && energy(b).intent === "payoff");
  return i > 0 && fits(beats[i].start) ? { at: beats[i].start, back: false } : null;
}

/** Seconds into the track to start at so one of its lifts lands on `at`, or null. The whole video has to fit between the track's soft intro and its ending. */
export function startFor(track, at, duration) {
  const lift = (track?.lifts ?? []).find((t) => t - at >= track.from && t - at + duration <= track.until);
  return lift === undefined ? null : fix(lift - at);
}

/** The bed's gain for a track with no lift of its own: a little lower, then open on the cut. */
export function stepExpression(at) {
  const low = fix(Math.pow(10, -STEP_DB / 20));
  return `${low}+${fix(1 - low)}*max(0,min(1,(t-${fix(at - OPEN)})/${OPEN}))`;
}

/** The quiet before a returning bed runs up to the cut itself → {span, up} for `hushExpression`. */
export function hushUntil(hush, at) {
  return { span: [hush[0], fix(Math.max(hush[1], at - OPEN))], up: OPEN };
}

/** How much later the line on that cut may start (s), so the opening music is heard: only the room its beat has to spare. */
export const BREATH = 0.45;
export function breath(beat, line) {
  const spare = beat.start + beat.seconds - 0.25 - (line.at + line.seconds);
  return spare >= 0.15 ? fix(Math.min(BREATH, spare)) : 0;
}
