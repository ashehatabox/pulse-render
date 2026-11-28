// The Director's motion library: every shot, transition, text animation,
// overlay, style and whole-video template the director template can draw.
// Pulse's planner picks from here by tags and skips retired items; the
// motion-library autopilot adds 5 checked items per run (no repeats).
//
// Each entry:
//   id, name, kind (shot | transition | text | overlay | style | template)
//   tags: { energy: calm|lively|punchy, mood: [...], bestFor: [...] }
//   use: how a plan asks for it in the spec (beat or data fields)
//   safe: settings that keep it readable and on brand
//   source: inspiration link + licence note
//   differsFrom: the closest other id and how this one differs (new items)
//   scores: quality check 1-10 (polish, readability, brand, originality, trend)
//   retired: true + retiredWhy when an audit drops it (the Director stops using it)

const base = (id, name, kind, energy, mood, bestFor, use, extra = {}) => ({
  id,
  name,
  kind,
  tags: { energy, mood, bestFor },
  use,
  safe: extra.safe ?? "",
  source: extra.source ?? "pulse-render #19–#26 (original)",
  differsFrom: extra.differsFrom ?? null,
  scores: extra.scores ?? null,
  added: extra.added ?? "2026-11-28",
  ...(extra.retired ? { retired: true, retiredWhy: extra.retiredWhy } : {}),
});

// Seeded from what the Director already had before the autopilot (pulse-render #19–#26).
const EXISTING = [
  base("shot.macro", "Macro pull-back", "shot", "calm", ["editorial", "cinematic"], ["detail", "product"], { recipe: "macro", zoom: "1.3–1.8" }),
  base("shot.hero", "Hero cut-out", "shot", "calm", ["editorial", "minimal"], ["product"], { recipe: "hero" }),
  base("shot.drift", "Drift (push / pan / pull / rise)", "shot", "calm", ["editorial", "cinematic", "minimal"], ["place", "people", "product"], { recipe: "drift" }),
  base("shot.iris", "Iris open", "shot", "lively", ["playful", "editorial"], ["product", "detail"], { recipe: "iris" }),
  base("shot.parallax", "2.5D parallax lift", "shot", "calm", ["cinematic", "editorial"], ["product"], { recipe: "parallax" }),
  base("shot.split", "Split screen", "shot", "lively", ["editorial", "bold"], ["product", "people"], { recipe: "split", media2: "<id>", labels: ["a", "b"] }),
  base("shot.statement", "Brand statement card", "shot", "calm", ["editorial", "minimal", "bold"], ["text"], { recipe: "statement" }),
  base("shot.stack", "Stacked big words", "shot", "punchy", ["bold"], ["text"], { style: "stack" }),
  base("shot.footage", "Owner footage", "shot", "lively", ["editorial"], ["people", "place"], { recipe: "footage" }),
  base("shot.custom", "Custom per-video shot", "shot", "lively", ["editorial", "playful"], ["detail", "product"], { recipe: "custom", code: "<checked code>" }),
  base("shot.end", "End card", "shot", "calm", ["editorial", "minimal"], ["text"], { recipe: "end" }),
  base("transition.dissolve", "Blur dissolve", "transition", "calm", ["editorial", "cinematic", "minimal"], ["place", "people", "product"], { transition: "dissolve" }),
  base("transition.skew-wipe", "Skewed two-panel brand wipe", "transition", "lively", ["editorial"], ["product", "place"], { transition: "wipe", style: "editorial" }),
  base("transition.bars", "Three slamming bars", "transition", "punchy", ["bold"], ["product", "text"], { transition: "wipe", style: "bold" }),
  base("transition.circle", "Circle wipe", "transition", "lively", ["playful"], ["product", "people"], { transition: "wipe", style: "playful" }),
  base("transition.letterbox", "Letterbox", "transition", "calm", ["cinematic"], ["place", "people"], { style: "cinematic" }),
  base("text.rise", "Word rise from a mask with tilt", "text", "lively", ["editorial"], ["text"], { style: "editorial" }),
  base("text.punch", "Punch-in (scale 1.6 → 1)", "text", "punchy", ["bold"], ["text"], { style: "bold" }),
  base("text.pop", "Pop (bouncy, rotated)", "text", "lively", ["playful"], ["text"], { style: "playful" }),
  base("text.blur-fade", "Blur fade", "text", "calm", ["cinematic", "minimal"], ["text"], { style: "cinematic" }),
  base("text.stack", "Stacked words", "text", "punchy", ["bold"], ["text"], { style: "stack" }),
  base("text.underline", "Underline draw under the emphasis word", "text", "calm", ["editorial"], ["text"], { onScreen: "*word*" }),
  base("text.kicker-fade", "Kicker fade", "text", "calm", ["editorial", "minimal"], ["text"], { kicker: "<text>" }),
  base("text.letter-drop", "Letter drop (end name)", "text", "lively", ["editorial"], ["text"], { recipe: "end" }),
  base("text.hairline", "Hairline draw", "text", "calm", ["editorial", "minimal"], ["text"], { recipe: "statement" }),
  base("overlay.corners", "Viewfinder corners", "overlay", "calm", ["editorial"], ["place", "product"], { style: "editorial" }),
  base("overlay.grain", "Film grain (stepped)", "overlay", "calm", ["cinematic", "editorial"], ["place", "people"], { style: "cinematic" }),
  base("overlay.glow", "Accent glow", "overlay", "calm", ["editorial", "minimal"], ["product", "text"], {}),
  base("overlay.sweep", "Light sweep masked to the product", "overlay", "calm", ["editorial"], ["product"], { recipe: "hero" }),
  base("overlay.brand-frame", "Brand frame (Canva kit PNG)", "overlay", "calm", ["editorial"], ["text"], { brandFrame: "<id>" }),
  base("overlay.logo", "Logo", "overlay", "calm", ["editorial", "minimal"], ["product", "place"], { logo: "<id>" }),
  base("overlay.captions", "Captions with the spoken word lit", "overlay", "lively", ["editorial", "bold", "playful"], ["text"], { captions: true }),
  base("overlay.shade", "Top / bottom shade", "overlay", "calm", ["editorial"], ["place", "people"], {}),
  base("style.editorial", "Editorial", "style", "calm", ["editorial"], ["product", "place"], { style: "editorial" }),
  base("style.bold", "Bold", "style", "punchy", ["bold"], ["product", "text"], { style: "bold" }),
  base("style.playful", "Playful", "style", "lively", ["playful"], ["product", "people"], { style: "playful" }),
  base("style.cinematic", "Cinematic", "style", "calm", ["cinematic"], ["place", "people"], { style: "cinematic" }),
  base("style.minimal", "Minimal", "style", "calm", ["minimal"], ["product", "detail"], { style: "minimal" }),
];

// Added by the motion-library autopilot. Newest last.
const ADDED = [
  // Run 1 — 2026-11-28
  base("template.pov-montage", "POV pinned-hook montage", "template", "lively", ["editorial", "bold"], ["place", "product", "people"], { pattern: "pov-montage" }, {
    safe: "Hook line ≤ 7 words, it stays pinned in the top 30% for the whole video; photo beats 1.4–3 s each (beats ≥ 2.4 s get a punch-in cut to the focus point halfway); hard cuts only; the end card unchanged.",
    source: "Trend: instagram.com/reel/Df0RR1qzfSE (bakery 'POV: you open your dream bakery', 11.7x median, Nov 2026) — idea only: one pinned hook line over hard-cut b-roll that speeds up toward the payoff. Our type, colours and the client's own photos.",
    differsFrom: "shot.drift — drift dissolves photo to photo with a new card each beat; this keeps one line pinned, cuts hard (no dissolves or wipes) and adds a same-photo punch-in cut so few photos still feel fast.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 9 },
  }),
  base("text.time-roll", "Timestamp roll (day-in-the-life log)", "text", "lively", ["editorial", "playful"], ["people", "place", "product"], { time: "8:10am", kicker: "<task>" }, {
    safe: "Times come only from the plan (the owner's real schedule); ≤ 8 characters; the label ≤ 4 words; chip sits top-left in the headline zone; same time on the next beat → no roll.",
    source: "Trend: instagram.com/reel/Df4yV9wKcEN (small-business 'morning as a full-time owner' log, 11.6x median, Nov 2026) — idea only: [time] + [task] markers that change per task block. Rebuilt as a brand chip whose digits roll like a flip clock.",
    differsFrom: "text.kicker-fade — the kicker fades in per beat; here one persistent chip stays on screen and only the characters that change roll up (odometer), with the task label wiping in beside the time.",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9, trend: 8 },
  }),
  base("text.highlight", "Highlighter stroke behind the emphasis word", "text", "lively", ["editorial", "playful", "bold"], ["text", "product"], { textFx: "highlight", onScreen: "*word*" }, {
    safe: "One emphasis word per line; the band is the accent with the CTA text colour on it (contrast checked in the template); drawn left→right in 0.55 s after the words land.",
    source: "Queue (text animations) — marker-highlight idea seen across Canva text animations and CodePen GSAP picks; code is our own.",
    differsFrom: "text.underline — a thin line draws under the word; here a full-height marker band wipes across the word and the word flips to ink-on-accent inside it (a clipped twin of the word, so no colour tween).",
    scores: { polish: 9, readability: 9, brand: 9, originality: 8 },
  }),
  base("transition.zoom-through", "Zoom-through", "transition", "punchy", ["bold", "playful"], ["product", "place", "detail"], { transition: "zoom" }, {
    safe: "Photo or clip on both sides; 0.28 s in (ease-in) + 0.5 s out (expo.out); 14 px blur at the peak; at most every other cut.",
    source: "Queue (transitions: zoom blur); the in-camera zoom transition is a staple of Instagram Edits' transition set (socialmediatoday.com/news/instagram-edits-video-editing-app-adds-transitions-granular-editing/749718/). Code is our own.",
    differsFrom: "transition.dissolve — the dissolve fades through blur in place; here the old photo rushes toward the camera (3D depth, not scale, so it stacks on any drift) and the new one lands out of the same rush.",
    scores: { polish: 8, readability: 8, brand: 8, originality: 9 },
  }),
  base("shot.polaroid", "Print drop", "shot", "lively", ["playful", "editorial"], ["product", "people", "detail"], { recipe: "polaroid" }, {
    safe: "One photo; the print sits between 32% and 72% height (clear of the headline and captions); lands with a 1.15 overshoot, settles a few degrees off, exits upward at half length.",
    source: "Queue (shot recipes, video-shotcraft 'polaroid drop', Apache-2.0 idea); scrapbook print drops are common in bakery and cafe Reels. Code is our own.",
    differsFrom: "shot.hero — the hero floats a cut-out with a glow; here the whole photo becomes a white-bordered print that drops in tilted, lands, and settles on the brand ground.",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9 },
  }),
];

export const MOTION = [...EXISTING, ...ADDED];

export const KINDS = ["shot", "transition", "text", "overlay", "style", "template"];

/** Items the Director may still use (audits retire weak or look-alike items). */
export const activeMotion = () => MOTION.filter((m) => !m.retired);

/** Items of one kind, optionally matching an energy and a mood. */
export function pickable(kind, { energy, mood } = {}) {
  return activeMotion().filter((m) => m.kind === kind && (!energy || m.tags.energy === energy) && (!mood || m.tags.mood.includes(mood)));
}

/** Counts by kind (for the status doc). */
export function countsByKind(list = activeMotion()) {
  return Object.fromEntries(KINDS.map((k) => [k, list.filter((m) => m.kind === k).length]));
}
