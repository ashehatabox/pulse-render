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
  // Run 2 — 2026-11-28
  base("template.process-reveal", "Process → reveal", "template", "punchy", ["bold", "editorial"], ["product", "detail"], { pattern: "process-reveal" }, {
    safe: "First photo beat carries the hook card (≤ 6 words) and it cuts out on the first cut; process beats 1.4–2.6 s, each cut into same-photo framings on a grid that tightens from ~0.95 s to ~0.5 s; the last photo beat is the reveal (≥ 3 s: close → eased pull-back, slow tilt, one glint, its card after 1 s). Hard cuts only, no wipes.",
    source: "Trend: instagram.com/reel/Df2xODXOc-y (nail tech 'come work with me', 47x median, Nov 2026; vidIQ watch: 14 hard cuts of 1–3 s, then a 7 s held reveal with a slow tilt and the light catching the gloss) — idea only, rebuilt with the client's photos, our type and colours. Code is our own.",
    differsFrom: "template.pov-montage — pov keeps one hook pinned for the whole video and adds a single punch-in per long beat; here the hook leaves at the first cut, every process beat is chopped into several framings on a beat grid that speeds up, and the video ends on a held reveal with a glint instead of cutting straight to the end card.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 9 },
  }),
  base("template.loop", "Payoff-first loop", "template", "lively", ["editorial", "playful"], ["product", "detail"], { pattern: "loop" }, {
    safe: "Beat 0 is the payoff photo with its card; hard cuts with a small camera move each; the end card needs ≥ 2.6 s, because its last 0.55 s fades back to beat 0 exactly as frame 0 (photo, framing, shade, card), so a replay is seamless. Captions off on beat 0.",
    source: "Trend: instagram.com/reel/DgLB0ppTeM2 (7-ingredient bars, 7.2x median, Nov 25 2026; vidIQ watch: opens on the finished bar, 1 s hard cuts through the steps, ends on the same finished shot and cuts back to 0:00 so it loops) — idea only. Code is our own.",
    differsFrom: "template.pov-montage — pov pins one hook and ends on the end card; here each beat keeps its own card, there are no punch-ins, and the end card hands back to a pixel-matched copy of frame 0 (a frozen clone of the first card over the first photo) so Instagram's replay continues without a jump.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("shot.break-open", "Break-open reveal", "shot", "lively", ["editorial", "playful"], ["product", "detail"], { recipe: "break", media: "<outside photo>", media2: "<inside photo>" }, {
    safe: "Two photos of the same product, outside then inside (whole loaf → crumb, whole cookie → broken, closed box → open); the seam opens 0.75 s in, the halves part in 0.9 s (power3.inOut, ≤ 4° turn) and the inside photo settles from 1.22×. Beat ≥ 2.4 s. Falls back to drift without the second photo.",
    source: "Trend: instagram.com/reel/DgDOBJxKMab (tamale announcement, 7.4x median, Nov 22 2026: the hook is a close-up of the product broken open) — idea only, rebuilt as a split of the client's own photo. Code is our own.",
    differsFrom: "shot.split — split slides two photos in from opposite sides into a fixed side-by-side frame; here one photo holds whole, an accent seam draws down its middle, its own two halves part like a door and the second photo is underneath (one picture opening into another, not two pictures compared).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("overlay.callout", "Feature callout", "overlay", "lively", ["editorial", "bold"], ["product", "detail"], { callout: "<label ≤ 24 chars>", calloutXY: "{ label, x, y } on the photo, default the focus point" }, {
    safe: "Label from the plan only (a real feature, ≤ 24 characters); only on steady photo shots (drift, macro, loop, reveal) of ≥ 1.8 s; skipped unless the point sits between 30% and 70% height, so headline and captions stay clear; the pill sits 17 units above or below the point inside the frame.",
    source: "Trend: instagram.com/reel/DgGONwKCsK_ (rapid-fire feature clips, each with a label snapped in beside the feature, Nov 23 2026) — idea only. Code is our own (SVG stroke draw + clip-path wipe).",
    differsFrom: "shot.split — split's labels are plain tags that fade in at fixed corners; here a dot pops on the exact detail with one ring ping, a leader line draws from it, and an accent pill wipes in from the line, all placed from the photo's focus point.",
    scores: { polish: 9, readability: 9, brand: 9, originality: 9, trend: 8 },
  }),
  base("transition.blackout", "Blackout cut", "transition", "punchy", ["bold", "cinematic"], ["product", "place", "detail"], { transition: "blackout" }, {
    safe: "Three frames (0.1 s) of the brand ground over the cut, then a hard cut in with the new photo 32% over-exposed settling in 0.5 s (expo.out); sits above cards; at most every other cut; not used by pov-montage.",
    source: "Trend: Instagram Edits' 'blackout' video effect (socialmediatoday.com/news/edits-gets-ig-links-weekly-ideas-and-new-video-effects-features/809644/) — idea only, in the brand's ground colour instead of black. Code is our own.",
    differsFrom: "transition.dissolve — the dissolve cross-fades through blur; here there is no cross-fade at all: a beat of solid brand colour, then the new picture snaps in bright and finds its exposure.",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8, trend: 8 },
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
