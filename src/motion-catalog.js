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
    safe: "Times come only from the plan (the owner's real schedule); ≤ 8 characters; the label ≤ 4 words; chip sits top-left in the headline zone; same time on the next beat → no roll; with the cinematic style the chip and card sit below the letterbox bars (audit run 4 fix: the bars hid the chip).",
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
  base("shot.sweep", "Before/after sweep", "shot", "lively", ["editorial", "bold", "minimal"], ["product", "place", "detail"], { recipe: "sweep", media: "<before photo>", media2: "<after photo>", labels: ["Before", "After"] }, {
    safe: "Two real photos of the same thing, before and after (best framed alike). The before holds ~0.9 s, then a white divider with a round handle slides left to right in 0.8–1.4 s (power2.inOut) and the after photo is uncovered behind it; a dark \"Before\" pill (right) gives way to an accent \"After\" pill (left). Beat ≥ 3 s. Falls back to drift without the second photo.",
    source: "The classic before/after slider (pulse-render templates/before-after); rebuilt in the Director for Abdallah's request of 2026-11-29: keep both reveal options and let the Director choose. Code is our own.",
    differsFrom: "transition.ink — ink paints the next picture in on a cut with a wobbly accent edge; here both photos share one beat, a straight white divider with a handle uncovers the after photo, and Before/After pills name each side (and unlike shot.split, nothing is shown side by side).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("overlay.tag", "Before/After tag", "overlay", "calm", ["editorial", "bold", "minimal", "cinematic", "playful"], ["product", "place"], { tag: "<Before | After | Now… ≤ 14 chars>" }, {
    safe: "A small pill low on the picture for the whole beat: words with after/now/today sit left in the accent, others right in dark. Only on photo beats; the sweep shot draws its own pair.",
    source: "Before/after reels keep a persistent label on each side (pulse-render templates/before-after). Code is our own.",
    differsFrom: "template.catalog — the catalog's name chip names a product mid-left in the accent on every product beat with progress dots; this pill is a fixed before/after label at the bottom, dark or accent by meaning, with no dots.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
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
  // Run 3 — 2026-11-28
  base("template.catalog", "Catalog rhythm", "template", "lively", ["editorial", "bold"], ["product"], { pattern: "catalog", chip: "<product name per beat>" }, {
    safe: "One product per photo beat, an even rhythm of 1.8–2.4 s; hard cuts; every product gets the same slow push and its name chip (b.chip or the kicker, ≤ 28 characters, names only from the plan) at 59% height with a row of dots that fills one by one (no numbers drawn); only the first beat (hook) and the last product beat (the offer line) show a headline card. Whip or blackout cuts allowed between products.",
    source: "Trend: instagram.com/reel/Df-lKZJTE9v (glass ornament collection drop, Nov 20 2026; vidIQ watch: 8 products on hard cuts every ~2 s, the launch line on the first shot only, the last shot carries the closing line) and instagram.com/reel/DgFmlJ5uBYF (product-by-product rhythm, 19x) — idea only. Code is our own.",
    differsFrom: "template.pov-montage — pov pins one hook over cuts that speed up and punch in; here the rhythm stays even, the frame and push are identical for every product, and each product is named by a chip in a fixed spot while progress dots fill, so it reads as a lineup rather than a story.",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8, trend: 8 },
  }),
  base("text.ask", "Question bubble + answer stamp", "text", "lively", ["playful", "editorial"], ["text", "product", "people"], { ask: "<a question customers really ask>", answer: "<short answer on a later beat>" }, {
    safe: "b.ask ≤ 48 characters and only a question the owner says customers ask (never invented); the bubble sits at 55% height, left, clear of the headline and captions, and pops from its tail (LAND) with the words following; b.answer ≤ 14 characters, stamped in the accent at 47% height with a 4° tilt, held ≥ 1.2 s. Either can be used alone.",
    source: "Trend: instagram.com/reel/DgPwHDeRg-K (spoon-ring cart, 21x median, Nov 27 2026; vidIQ watch: opens on a viewer-style question 'You sell spoons in the park?', the answer 'Yea…' lands mid-video on the beat) — idea only, rebuilt as our own bubble (accent bar, brand font), not Instagram's comment sticker. Code is our own.",
    differsFrom: "text.kicker-fade — a kicker is a small label above the headline; here a question appears as a white speech bubble with a tail and an accent bar, and its answer comes back later as a big tilted accent stamp, so the video plays as a question and its reply.",
    scores: { polish: 9, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("transition.whip", "Whip pan", "transition", "punchy", ["bold", "playful"], ["product", "place"], { transition: "whip" }, {
    safe: "Photo or clip on both sides; 0.22 s fling (power3.in, 14% stretch, 16 px blur) with the new picture riding the same strip a frame-width behind, then a 0.5 s brake (expo.out); direction alternates; works on dissolve shots and on hard-cut patterns (catalog, process, loop); at most every other cut.",
    source: "Trend: the fast shelf pan in instagram.com/reel/Df9zow0hzuc (local shop showcase, 18x median, Nov 20 2026) and the whip transition in Instagram Edits' transition set (socialmediatoday.com/news/instagram-edits-video-editing-app-adds-transitions-granular-editing/749718/) — idea only. Code is our own.",
    differsFrom: "transition.skew-wipe — the brand wipe hides the cut behind two coloured panels; here no panel is used: the pictures themselves swing sideways on one strip with a motion stretch and blur, like a camera whipping from one product to the next (and unlike zoom-through, the move is lateral, not in depth).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("text.outline", "Outline → fill", "text", "lively", ["bold", "editorial"], ["text", "product"], { textFx: "outline" }, {
    safe: "The line lands as a 0.03 em outline (photo ink, the emphasis word in the accent), then a filled twin wipes across it 0.75 s later in 0.7 s, so the outline is only a short beat and the line reads filled for the rest of its hold; over photos the shade stays on.",
    source: "Trend: Instagram Edits' text controls with a secondary colour around the text outline (gizbot.com, Edits templates update) and the queue's outline-to-fill idea — rebuilt as an animated wipe. Code is our own.",
    differsFrom: "text.highlight — highlight wipes a marker band behind one emphasis word; here the whole line arrives hollow (outline only) and a filled copy of the line wipes over it left to right, no band.",
    scores: { polish: 8, readability: 8, brand: 9, originality: 8, trend: 8 },
  }),
  base("shot.snap", "Snap zoom on the detail", "shot", "punchy", ["bold", "playful"], ["detail", "product"], { recipe: "snap", zoom: "1.6–2.2" }, {
    safe: "One photo with a real detail at the focus point; holds wide on a slow push for 40% of the beat (0.8–1.4 s), snaps in to 1.85× in 0.32 s (back.out 1.3, a 5 px blur peak), then holds close; beat ≥ 2.6 s; falls back to the footage or a card without a photo.",
    source: "Queue (shot recipes: video-shotcraft 'snap zoom', Apache-2.0 idea); the snap-in to a detail is a staple of the fast product Reels scouted this week (e.g. instagram.com/reel/DgBqvNDpJGn). Code is our own.",
    differsFrom: "shot.macro — macro opens close and slowly pulls back; here the photo starts wide and the camera snaps in fast to the detail with a blur peak and a small overshoot (and unlike the pov-montage punch-in, it is a visible camera move, not a cut).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  // Run 4 — 2026-11-29
  base("template.pingpong", "Ping-pong cut", "template", "punchy", ["bold", "playful"], ["product", "detail"], { pattern: "pingpong" }, {
    safe: "The last photo beat is the finished product (the payoff); every earlier photo beat alternates its own framing (0.7 s, wide then close on the focus) with a 0.45 s flash of the payoff photo, hard cuts only; the first beat carries the hook card, process beats show no card, the payoff holds ≥ 3 s with an eased settle and its card. Whip, blackout or bounce cuts allowed between beats.",
    source: "Trend: instagram.com/reel/DgPqGnTosJu (crochet keychain packing, 14x median, Nov 27 2026: fast cuts alternating a process close-up and the finished product under one line) and instagram.com/reel/DgSQ-EehapG (handmade quilted clothing, 9.7x, Nov 28: quick cuts between stages of production and finished pieces) — idea only. Code is our own.",
    differsFrom: "template.process-reveal — process-reveal chops each process photo into tighter and tighter framings and shows the finished product only once at the end; here the finished product flashes in on every other cut from the first second (a promise repeated), on a steady 0.7 / 0.45 s ping-pong, and the end holds it without the glint.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("shot.wordmask", "Word window dive", "shot", "punchy", ["bold", "editorial"], ["product", "text", "detail"], { recipe: "wordmask", word: "<one word ≤ 10 letters>" }, {
    safe: "One word (b.word, else the *emphasis* word, else the first word of the line; ≤ 10 letters, upper case, from the plan) fills ~82% of the width at 47% height on the brand ground with the photo seen through its letters and a thin accent rim; it lands (1.16 → 1, 0.8 s), holds ≥ 1.3 s to be read, then the word rushes past the camera toward its thickest letter stroke (scale 9, 0.6 s power3.in) while the ground melts away (0.42 s) into the full photo. Beat ≥ 2.4 s; the beat shows no card (the word is the text). Works as frame 0 (a strong thumbnail).",
    source: "Trend: instagram.com/reel/DgDeHumpHdv (skincare 'Hand-made' one-word hook, 63x median, Nov 19 2026: a single huge word over a close-up) + the queue's 'mask wipe through text' (video-shotcraft idea, Apache-2.0). Code is our own (SVG mask + canvas search for the dive point).",
    differsFrom: "shot.stack — stack punches huge words in as solid type over a card; here one word is a window cut out of the brand ground, the photo is only visible through its letters, and the shot ends by flying through a letter into the photo (the text becomes the transition).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9, trend: 8 },
  }),
  base("text.countdown", "Countdown to the reveal", "text", "punchy", ["bold", "playful"], ["product", "text"], { countdown: 3 }, {
    safe: "Only when the plan sets b.countdown (2–5) on the beat before a reveal; the numbers tick in the last part of the beat (0.34–0.5 s each) so the cut lands on 'go'; each numeral punches in (1.55 → 1, power4.out) inside a dark disc while an accent ring redraws; centred at 50% height (clear of the headline and captions), gone 0.1 s before the cut. Not a claim: it counts beats, nothing else.",
    source: "Trend: instagram.com/reel/Df48X9WKyTC (knitwear 'yarn → sweater' transition edit, 66.7x median, Nov 18 2026; vidIQ watch: the maker counts '1, 2, 3' on the beat and the one cut lands on the reveal) — idea only, rebuilt as an on-screen count in our type and colours. Code is our own.",
    differsFrom: "text.time-roll — time-roll keeps a chip of the owner's real clock times that rolls like an odometer per task block; here a short count ticks down on the beat in a ring at the centre and vanishes on the cut, building anticipation for the next shot.",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9, trend: 8 },
  }),
  base("transition.bounce", "Bounce land", "transition", "lively", ["playful", "bold"], ["product", "place"], { transition: "bounce" }, {
    safe: "Photo or clip on both sides; hard cut, the new picture drops 3% while stretched to 109% tall, squashes to 106% wide in 0.14 s (power2.in) and settles with back.out(2.2) in 0.5 s; it runs on a wrapper so the shot's own move continues, and both stretch and squash stay ≥ 100% so no ground shows. At most every other cut.",
    source: "Trend: Instagram Edits' 'bounce' video effect (socialmediatoday.com/news/edits-gets-ig-links-weekly-ideas-and-new-video-effects-features/809644/) — idea only. Code is our own.",
    differsFrom: "transition.blackout — blackout dips to brand colour and snaps in over-exposed; here there is no dip or flash: the new picture itself lands with a small physical squash-and-settle, like it was dropped into the frame (and unlike text.pop, it moves the whole picture, not the words).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("text.typewriter", "Typewriter with caret", "text", "calm", ["editorial", "minimal"], ["text"], { textFx: "type" }, {
    safe: "The beat's line types on at ~0.035 s a letter (+0.06 s between words) behind a thin accent caret that rides the newest letter, then blinks twice and goes; keep lines ≤ 6 words so typing ends inside 1.2 s; not on beat 0 (frame 0 stays a finished frame).",
    source: "Queue (text animations: typewriter); the typing reveal is common in Canva text animations and CodePen GSAP picks. Code is our own.",
    differsFrom: "text.rise — rise lifts whole words out of a mask with a tilt; here nothing moves: letters appear one at a time in place with a caret leading them, like the line is being written live.",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8 },
  }),
  // Run 5 — 2026-11-29
  base("template.recap", "Moments recap → grid", "template", "lively", ["editorial", "playful"], ["product", "place", "people"], { pattern: "recap", chip: "<the owner's month, day or step per beat>" }, {
    safe: "Beat 0 carries the hook card (e.g. the plan's own 'I thought this year was quiet…'); then one photo per beat at ~1 s (0.8–1.4 s), hard cuts, a small push that alternates in/out; each moment's label (b.chip ≤ 14 characters, only real months/days from the owner) rises big in the brand italic at 60% height with an accent tick and a soft dark scrim, and cuts away with its picture; the last photo beat (≥ 3.5 s) becomes a grid of every moment as white-bordered prints (3 columns, 33–69% height) landing one after another (0.09 s apart, LAND), then breathing under the closing card. Needs ≥ 4 moments.",
    source: "Trend: 'I feel like I haven't done much this year' year-recap Reels (e.g. instagram.com/reel/DfnKK0av0w-, 480K views, spotted Nov 20 2026 in chatfuel.com/blog/instagram-reels-trends: opening line over the first clip, then one ~1 s clip per month labelled with the month, cut on the beat) — idea only, no song; the grid payoff is the queue's 'grid mosaic assemble' (video-shotcraft idea, Apache-2.0). Code is our own.",
    differsFrom: "template.catalog — catalog runs an even ~2 s product lineup with a name chip in a pill and progress dots; here the cuts are twice as fast, each moment is labelled by a big italic date word rising out of a mask (no pill, no dots), and the video pays off by putting every moment back on screen at once as a grid of prints.",
    scores: { polish: 8, readability: 8, brand: 9, originality: 9, trend: 9 },
  }),
  base("template.peek", "Peek teaser → open", "template", "punchy", ["bold", "cinematic"], ["product", "detail"], { pattern: "peek" }, {
    safe: "Beat 0 carries the tease card (≤ 5 words, no product name); every photo beat but the last is seen only through a band 16–20% tall (centred 43–51% height, a different one each cut) with the photo at 1.5× panning behind it and two accent lines on the band's edges; hard cuts, 1.2–1.8 s each, no cards. The last photo beat holds the band 0.4 s, then the band opens to the full frame in 0.9 s (power3.inOut) while the photo settles 1.5 → 1.06, and its card (the offer, from the plan) lands at +1.3 s. Leak or blackout cuts allowed (a leak stays inside the bands).",
    source: "Trend: 'The Black Friday story reveal' (e.g. tiktok.com/@indigo.ca/video/7710295695953251602, 425K views, week of Nov 23 2026, per chatfuel.com/blog/instagram-reels-trends: a short story that hides the brand and product until the last beat, then the offer) — idea only, rebuilt as glimpses of the client's own photos. Code is our own.",
    differsFrom: "shot.iris — iris opens one shot through a growing circle; here the whole video withholds the picture behind a narrow moving band (glimpses, not an opening), and only the final shot opens the band to full frame with the offer.",
    scores: { polish: 8, readability: 8, brand: 9, originality: 9, trend: 8 },
  }),
  base("text.toggle", "Switch flips on", "text", "lively", ["playful", "editorial", "minimal"], ["text", "place", "product"], { toggle: "<short label, e.g. 'Holiday hours'>" }, {
    safe: "b.toggle ≤ 26 characters, the plan's own words for something that is really on (hours, pre-orders, a new service); a white settings row at 44% height (10 units from each side, clear of the headline and captions) pops in (0.45 s), 0.6 s later the knob slides with a small stretch (back.out 1.6) and the track fills with the accent, the row nods once; it leaves at the card's exit (0.25 s ease-in). On beat 0 the row is already there (frame 0) and flips at 0.6 s.",
    source: "Trend: 'Toggle on' news-alert hook (e.g. instagram.com/reel/De1zHpsRXMa, 68K views, listed in chatfuel.com/blog/instagram-reels-trends, Nov 2026: an animated ON switch announces holiday hours / a new service) — idea only, rebuilt as our own row (brand font, accent track), not any app's UI. Code is our own.",
    differsFrom: "text.ask — ask pops a speech bubble with a question and stamps an answer later; here a settings-style row with a real switch flips from off to on (a state change, no question or reply), which reads as 'now available'.",
    scores: { polish: 9, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("transition.leak", "Light leak flash", "transition", "lively", ["cinematic", "editorial"], ["place", "product", "people"], { transition: "leak" }, {
    safe: "Photo or clip on both sides; a soft warm-white + accent light (two radial glows, screen blend, no rainbow) drifts in over 0.5 s (power1.in) while the old picture flares to 145%, the cut lands at the peak, the new picture starts 138% bright and settles in 0.7 s (expo.out) as the light drifts off; in template.peek the light stays inside the bands. Not in pov-montage; at most every other cut.",
    source: "Queue (transitions: light-leak flash); light-leak transitions are a staple of Instagram Edits' and Canva's transition sets — idea only. Code is our own (CSS radial gradients, no footage overlay).",
    differsFrom: "transition.blackout — blackout dips to solid brand colour for three frames and snaps in over-exposed; here there is no dip: a moving warm light washes over the old picture, hides the cut at its brightest point and drifts off the new one.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("text.circle", "Hand-drawn circle around the word", "text", "lively", ["editorial", "cinematic", "minimal"], ["text", "product"], { textFx: "circle", onScreen: "*word*" }, {
    safe: "One emphasis word; an accent loop (stroke ≈ 0.75 units, round caps) is drawn around it in 0.65 s (power2.inOut) after the words land, overshooting its own start like a pen; the word's mask opens only while the loop shows and the word gets 0.14 em air each side. Editorial, cinematic and minimal only (playful and bold already box the word; there it falls back to their own emphasis).",
    source: "Queue (text animations: circle-around the key word); the marker-circle note is common in Canva text animations and CodePen SVG stroke demos — idea only. Code is our own (SVG path, pathLength 1, stroke-dashoffset).",
    differsFrom: "text.underline — underline draws a straight line under the word; here a loose hand-drawn loop encircles the whole word (and unlike text.highlight, nothing fills behind it).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8 },
  }),  // Run 6 — 2026-11-29
  base("shot.behind", "Word behind the subject", "shot", "lively", ["bold", "editorial"], ["product", "text"], { recipe: "behind", word: "<one word ≤ 10 letters>", word2: "<optional second word>" }, {
    safe: "One photo whose subject has a clear top edge between 24% and 72% of the frame (checked at render, else a drift); the subject is cut out of its own photo (rembg, whole frame) and sits exactly on it. One word (b.word, else the *emphasis* word, ≤ 10 letters, upper case, from the plan) in the brand's bold body font, ~86% wide, dark (brand ground) over a bright room or light over a dark one (measured above the subject); it rises out of the subject's top edge (0.9 s, expo.out) so the subject covers its lower ~40%, holds ≥ 1.5 s, can swap once for b.word2 (old word sinks 0.42 s, new rises), then sinks back behind the subject (0.45 s power3.in). The beat shows no card (the word is the text). Works as frame 0.",
    source: "Trend: the 'Goodbye 2026 / Welcome 2027' and 'Goodbye November, Welcome December' text-behind-subject edits (e.g. instagram.com/reel/DgP7OXlIxgP, CapCut/Edits tutorial, Nov 2026: bold year text behind the subject that fades into the new year) — idea only, no template, song or text copied. Code is our own (SVG text between the photo and its rembg cut-out).",
    differsFrom: "shot.wordmask — wordmask cuts the word out of the brand ground so the photo is seen only through its letters, then dives through a letter; here the photo stays whole and the word stands inside the scene, between the room and the subject, rising out of and sinking back behind the subject (and unlike shot.parallax, the cut-out is used for depth with type, not a 2.5D move).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 9 },
  }),
  base("template.quote", "Quote builds across cuts", "template", "calm", ["editorial", "cinematic", "minimal"], ["product", "place", "people"], { pattern: "quote", onScreen: "<the next line of the quote per photo beat>", quoteBy: "<who said it>" }, {
    safe: "Only the owner's own words (or a real customer's with their OK); each photo beat's b.onScreen is the next line (≤ 6 words, ≤ 5 lines in all); hard cuts 1.8–2.6 s with a small move each; the block sits in the headline zone (top 10%–30%) under an accent opening mark, its size shrinks with the line count and the longest line so each line fits on one row; a new line rises from its mask (0.6 s power4.out) while the earlier ones step back to 62%; on the last line (≥ 3 s) the whole quote lights up again and data.quoteBy (≤ 32 characters) lands under it; the lines leave upward (ease-in) before the end card. Ink, leak, whip or blackout cuts allowed.",
    source: "Trend: the inspirational-line-over-product-cuts Reels scouted run 4 (e.g. instagram.com/reel/Df2JFK1MXJ1, ceramic cups, 5.7x median, Nov 18 2026: a long line held over rapid product cuts) — idea only, rebuilt so the line is revealed line by line, one per cut. Code is our own.",
    differsFrom: "template.pov-montage — pov keeps one short hook pinned and unchanged over cuts that speed up; here the text grows: every cut adds the next line of one longer quote, earlier lines stay (dimmed while the new one is read), and the full quote is lit and signed at the end.",
    scores: { polish: 8, readability: 8, brand: 9, originality: 8, trend: 8 },
  }),
  base("shot.spotlight", "Spotlight onto the detail", "shot", "calm", ["cinematic", "editorial"], ["detail", "product"], { recipe: "spotlight" }, {
    safe: "One photo with a real detail at the focus point (kept between 30% and 70% height); the room dims to ~66% black around a soft circle of light (radius 17 units, 13 on wide frames) that starts on the far side, glides onto the detail in 1.3 s (power2.inOut), opens 12% as it lands and keeps breathing wider; the dim lifts (0.35 s ease-in) before the shot leaves. The card above reads better on the dimmed room. Beat ≥ 2.8 s.",
    source: "Queue (shot recipes: video-shotcraft 'spotlight', Apache-2.0 idea). Code is our own (one radial-gradient layer moved with transforms).",
    differsFrom: "shot.iris — iris opens a circle onto a hidden photo while it settles; here the whole photo is visible from the start and a moving pool of light travels across a dimmed room to the detail (attention is guided, nothing is revealed), and unlike overlay.callout no marker or label is drawn.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("transition.ink", "Ink edge wipe", "transition", "lively", ["editorial", "playful"], ["product", "place", "people"], { transition: "ink" }, {
    safe: "Photo or clip on both sides; the new picture is painted in behind a slanted, wobbly edge (fixed sine wobble, no randomness) led by a 6%-wide band of the accent, sweeping across in ~0.6 s (power2.inOut) and finishing on the beat while the old picture is still underneath; direction alternates with whip; works on dissolve shots and hard-cut patterns. At most every other cut.",
    source: "Queue (transitions: ink/brush mask wipe); brush and torn-edge reveals are common in Canva's and Instagram Edits' transition sets — idea only. Code is our own (clip-path polygon driven by a tween).",
    differsFrom: "transition.skew-wipe — the brand wipe covers the whole frame with two straight skewed panels and hides the cut; here nothing covers the frame: the new picture itself is revealed behind a ragged painted edge with only a thin accent stroke at the front (and unlike transition.circle, the edge is organic and travels sideways).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8 },
  }),
  base("overlay.sparkle", "Sparkle on the detail", "overlay", "lively", ["playful", "editorial"], ["detail", "product"], { sparkle: true }, {
    safe: "Only when the plan sets b.sparkle on a steady photo shot (drift, macro, snap, reveal, catalog, loop, ping-pong payoff, spotlight, peek opening, quote) of ≥ 1.8 s with the focus point between 32% and 68% height; three accent four-point stars (7, 3.8 and 4.8 units, thin white rim, soft glow) pop in one after another around the detail (back.out, 0.14 s apart), twinkle once, and spin away before the shot leaves. Placed, not scattered: never more than three, never over the headline or captions.",
    source: "Queue (overlays: Lottie layer — sparkle); the twinkle accent is common in LottieFiles' free library (Lottie Simple License) and Canva stickers — idea only, our own SVG and timing, no Lottie file used.",
    differsFrom: "overlay.callout — the callout marks a detail with a dot, a ring ping, a leader line and a label; here there is no text or line: three small stars twinkle beside the detail to say 'look how good this is' (and unlike the process-reveal glint, nothing sweeps across the photo).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  // Run 7 — 2026-11-29
  base("template.dump", "Photo-dump pile (flick the top print away)", "template", "lively", ["playful", "editorial"], ["product", "place", "people"], { pattern: "dump" }, {
    safe: "4–8 photo beats of 1.5–2.5 s (first ≥ 2.2 s with the hook line, last ≥ 2.5 s with the closing line; the cards in between can stay empty); every photo is a white-bordered print on the brand ground at a fixed tilt (−4° to +4.4°, alternating sides) over two blank prints that land with the first one; 0.45 s before each cut the next print is already lying under the top one and the top print is flicked off sideways (0.42 s power3.in, +26° spin, alternating direction); each print breathes 3.5% while it is on top; the last print lifts away (0.4 s ease-in) before the end card. Prints sit at 32–72% height, clear of the headline and captions. Plan transitions are ignored inside the pile.",
    source: "Trend: the 'Hello December' / December photo-dump CapCut and Edits templates (e.g. tiktok.com/@emmabeme/video/7710903192598482206, Nov 2026; the year-end dump wave scouted runs 6–7) — idea only: a pile of photos dealt one after another. No template, song, sticker or text copied; code is our own.",
    differsFrom: "shot.polaroid — the polaroid drops one print in from above and lifts it away; here a whole pile is dealt across the video: the next print is already underneath and each cut flicks the top one off the pile sideways (and unlike template.recap's grid, the prints never spread out — they stack in one place).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("transition.double", "Double-exposure cut", "transition", "calm", ["cinematic", "editorial", "minimal"], ["place", "product", "people"], { transition: "double" }, {
    safe: "Photo on both sides (falls back to the normal cut for clips); ~0.95 s before the beat a ghost of the new photo (screen blend, 72% at most, 1.2→1.1× scale, drifting 5→2% sideways, direction alternates) grows over the old photo while the old one dims to 74% brightness, so both are seen at once for ~0.6 s; the new photo then takes the frame in 0.3 s and finishes on the beat. Best between two photos with different shapes (a close-up into a wide shot). At most every other cut; not inside hard-cut patterns' fast cuts (< 1.5 s).",
    source: "Trend: the 'End of 2026 / New Beginning' double-exposure photo templates (e.g. facebook.com/Monishtailor0/videos/2233362920909890, scouted run 6, and the year-end template wave of late Nov 2026) — idea only, no template or music used. Code is our own (one screen-blended layer).",
    differsFrom: "transition.dissolve — the dissolve is a quick blurred crossfade; here the new photo is overlaid as a light, offset and larger ghost that holds with the old photo for ~0.6 s like two exposures on one frame, before a short handover (and unlike transition.leak, no light is added — the picture itself is the second exposure).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8, trend: 8 },
  }),
  base("shot.arch", "Arch window opens to full frame", "shot", "calm", ["editorial", "minimal", "cinematic"], ["product", "detail", "place"], { recipe: "arch" }, {
    safe: "One photo; on the brand ground an accent arch outline (0.5 units) draws in 0.6 s, the photo fades in inside the arch window (60% of the width, 31%–69% of the height, so the headline above and captions below stay clear; on wide frames the arch sits right of the card) while it settles from 1.24× to 1.06×; after 45% of the beat (1.3–2.2 s) the arch opens out to the full frame in 0.9 s (power3.inOut) as the outline fades, and the top shade comes in. Beat ≥ 2.8 s. Works as frame 0 (arch already drawn).",
    source: "Queue (shot recipes: 'shape reveal — arch/pill mask'; arch frames are a common Canva and Instagram Edits layout) — idea only. Code is our own (one clip-path inset with rounded top corners driven by a tween, plus an SVG outline).",
    differsFrom: "shot.iris — the iris opens a circle from a point straight to full frame in 1 s; here the photo first sits framed in an arch window on the brand ground with a drawn accent outline (a held, composed frame the card reads against), then the window itself grows out to the frame edges (and unlike template.peek, the window is a shape with a rounded top, not a band, and it opens once).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8 },
  }),
  base("text.split", "Split halves meet", "text", "lively", ["editorial", "bold", "minimal"], ["text"], { textFx: "split" }, {
    safe: "Any style; every word of the card is drawn twice, a top half and a bottom half (clipped on the middle line), which slide in from opposite sides inside the word's own mask (0.8 s expo.out, 0.07 s between words, the bottom half 0.05 s later) and meet; exit is the normal word exit. Not with typewriter, highlight or circle on the same card. Card ≤ 6 words.",
    source: "Queue (text animations: 'split top/bottom reveal'); the sliced-text entrance is common in Animista/Splitting.js demos (MIT / free) and Edits text presets — idea only, our own code.",
    differsFrom: "text.rise — rise lifts each whole word up out of its mask; here each word arrives in two horizontal halves sliding in from left and right that lock together on the middle line (and unlike text.outline, nothing is redrawn after landing).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("text.slot", "Slot-reel emphasis word", "text", "lively", ["playful", "editorial", "minimal"], ["text"], { textFx: "slot", slot: ["<plan word>", "<plan word>"], onScreen: "… *word*" }, {
    safe: "b.slot = 1–3 real words from the plan (≤ 12 letters each, true for the business); the line lands with the first of them in the emphasis spot, then the word rolls like a slot reel (0.2 s steps, power3.inOut, 0.36 s apart) and lands on the real *emphasis* word with a small overshoot (0.5 s back.out); punctuation after it waits for the landing. Best when the emphasis word ends its line (longer reel words run to the right). Not in the bold style (its accent box) — falls back to the plain emphasis. Beat ≥ 3 s so the final word holds ≥ 1 s.",
    source: "Queue (text animations: 'word slot-machine roll'); rolling-word headlines are common in CodePen GSAP picks and Canva text animations — idea only, our own code (one em translated in steps inside a clipped mask).",
    differsFrom: "text.time-roll — the time chip rolls numbers in a separate chip beside a task; here the headline's own emphasis word rolls through the plan's alternative words and lands on the real one (and unlike text.typewriter, whole words swap vertically instead of letters appearing).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  // Run 8 — 2026-11-29
  base("text.wordart", "WordArt pop (stepped brand extrude)", "text", "lively", ["playful", "editorial", "bold"], ["text"], { textFx: "wordart", onScreen: "… *word*" }, {
    safe: "Editorial, cinematic, minimal and festive (bold and playful keep their own emphasis boxes); once the line has landed the *emphasis* word lifts up-left 3 steps, grows to 110% and tilts −4° (0.55 s back.out(1.6)) while six stacked copies in darker steps of the accent step out behind it (0.5 s power3.out) into a solid extrude; the face turns cream with a thin dark rim so it reads on any photo; it holds still to be read and folds back in (0.25 s ease-in) before the line leaves. One emphasis word, ≤ 12 letters.",
    source: "Trend: the late-Nov 2026 'WordArt is the hottest holiday design trend' wave (e.g. instagram.com/p/DgFluA-AXlL — retro Microsoft-WordArt-style text) — idea only: chunky extruded display text. Brand accent only (no rainbow gradients); code is our own (stacked spans moved with transforms).",
    differsFrom: "text.outline — outline lands hollow and a filled twin wipes across it (flat, nothing comes off the page); here the emphasis word physically pops out of the line on a deep stepped extrude and tilts, like retro WordArt (and unlike text.highlight, nothing is drawn behind the word as a band).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9, trend: 8 },
  }),
  base("text.chat", "Message thread (typing, then the bubble)", "text", "lively", ["playful", "editorial", "minimal"], ["text", "people", "product"], { chat: ["<plan line>", "<plan line>"] }, {
    safe: "b.chat = 1–3 short lines (≤ 40 characters) in the business's own words (strings, accent bubbles on the right); { from: \"them\", text } (white bubble, left) only for a message a customer really sent — never invented. Each message gets ≥ 1.3 s: a typing bubble pops (0.25 s back.out), its three dots bounce once, then the message pops from its corner (0.42 s back.out(1.4)) and the thread slides up (0.35 s) to make room for the next; extra lines are dropped when the beat is short. The thread sits between ~45% and 67% height (headline and captions clear); text 5.2 units. Beat ≥ 2.6 s.",
    source: "Trend: the CapCut 'Text Bubble Edit' (e.g. facebook.com/kevkevkiwi/videos/…/1126776600158173, late Nov 2026: message bubbles narrating a trip) — idea only, no template or font copied; code is our own.",
    differsFrom: "text.ask — ask shows one white speech-bubble question (and later an answer stamp); here a whole message thread unfolds over the beat: typing dots, bubbles popping one after another from their corner and the thread scrolling up like a chat (and unlike overlay.captions, it is not the spoken words).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8, trend: 8 },
  }),
  base("transition.clock", "Clock wipe", "transition", "lively", ["editorial", "playful", "minimal"], ["product", "place", "people"], { transition: "clock" }, {
    safe: "Photo or clip on both sides; ~0.72 s before the beat an accent hand (0.7 units, soft shadow) sweeps once clockwise from 12 o'clock around the frame centre (power2.inOut) and the new picture fills in behind it like a pie; finishes on the beat while the old picture (and a rack shot's cut-out) is still underneath. Good for countdowns, 'time' stories and advent-style posts. At most once or twice a video.",
    source: "Queue (transitions: 'radial clock wipe'); the clock wipe is a classic editor transition (CapCut / Edits transition sets) — idea only. Code is our own (clip-path polygon driven by a tween + one rotated div).",
    differsFrom: "transition.circle — the playful circle wipe grows an accent disc from the centre that covers the whole frame; here nothing covers the frame: the new picture itself is revealed by a sweeping hand, angle by angle (and unlike transition.ink, the edge is a straight radius turning round the centre, not a ragged edge travelling sideways).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8 },
  }),
  base("shot.rack", "Rack focus onto the subject", "shot", "calm", ["cinematic", "editorial", "minimal"], ["product", "detail"], { recipe: "rack" }, {
    safe: "One photo with a clear subject (cut out of its own photo, like the 2.5D lift; no clear subject → a drift). The room is sharp and the subject soft (the photo is blurred under a sharp copy masked to everything but the cut-out); ~40% into the shot (1.1–2.2 s) the focus pulls in 0.8 s (power2.inOut): the sharp room blurs away, the sharp subject comes in, the room ends at blur 13 and 90% brightness; a slow 105→112% push throughout. The cut-out stacks with the pictures, so the next transition covers it. Beat ≥ 2.8 s; not as frame 0 (a soft subject is a weak thumbnail). Works best when the room has detail (shelves, a window).",
    source: "Queue (shot recipes: video-shotcraft 'rack focus', Apache-2.0 idea). Code is our own (CSS mask-composite exclude with the cut-out PNG, filters on three aligned layers).",
    differsFrom: "shot.parallax — parallax moves the cut-out nearer than the room (depth by motion); here nothing moves apart: the focus itself travels from the room to the subject, so the eye is led by sharpness (and unlike shot.spotlight, by focus rather than light).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("style.festive", "Festive (snow + warm)", "style", "calm", ["cinematic", "playful", "editorial"], ["product", "place", "people"], { style: "festive" }, {
    safe: "A style pack: ~34 seeded snowflakes (0.55–1.6 units, far ones blurred, near ones with a soft glow) fall slowly at three depths with a gentle sway over the pictures but under the words and the end card's text; a warm multiply vignette; the serif headline with a soft warm glow; words settle in from a blur (1.0 s expo.out, 0.1 s apart); no brand wipes (dissolves and the plan's own transitions), light grain. For December / holiday posts only — the strategist picks it by date, never all year.",
    source: "Trend: the December 2026 Christmas Reel template wave (snow overlays and cosy holiday edits, e.g. tiktok.com/discover/christmas-reel-templates and instagram.com/p/DgNqrf1Ep-T) — idea only, no overlay file, sticker or music used; the snow is our own seeded code.",
    differsFrom: "style.cinematic — cinematic adds letterbox bars, heavy grain and blur-fade words; festive has no bars, light grain, a warm vignette, falling snow and words that settle out of a soft glow (and unlike style.playful, no word boxes, rotation or circle wipes).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  // Run 9 — 2026-11-29
  base("shot.unwrap", "Wrapping-paper tear reveal", "shot", "lively", ["playful", "editorial", "bold"], ["product", "detail"], { recipe: "unwrap" }, {
    safe: "Not on the first beat (paper is a weak thumbnail) and not with a b.transition. On the beat the frame hard-cuts to wrapping paper in the brand accent (soft white diagonal stripes, gentle shading); at 0.32 s a jagged tear across the middle gives a little (1.2%), at 0.5 s the halves are pulled apart (0.55 s power2.in: top up and tilting −7°, bottom down +5°) with a cream torn-fibre edge and a soft shadow, and the photo underneath settles out of a slight brightness lift. The headline waits until the paper is gone (t0 + 1.0 s). The photo starts on its beat (no early dissolve under the paper). Beat ≥ 2.6 s; once a video. Best for gifts, new arrivals, December drops.",
    source: "Trend: the late-Nov 2026 'Christmas wrapping-paper reveal' Reels (hand or camera tears through paper to reveal the item, 6–12 s; listed in newengen.com/insights/instagram-trends, updated Nov 27 2026) — idea only: a tear through paper as the reveal. Our accent paper, our code (clip-path polygons with a seeded jagged edge); the client's own photo.",
    differsFrom: "shot.break-open — break-open splits the product photo itself along a seam and its halves part onto a second inside photo; here nothing of the photo breaks: a separate sheet of brand paper covers the frame and is torn open to reveal one photo (and unlike transition.ink, the edge is a torn paper sheet pulled apart in two halves, not a brush edge painting the next picture in).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9, trend: 9 },
  }),
  base("overlay.loading", "Loading bar across the cuts (1% → 100%)", "overlay", "lively", ["playful", "bold", "editorial"], ["product", "people", "place"], { loading: "<plan label>" }, {
    safe: "data.loading = a short label from the plan (≤ 18 characters, e.g. 'Christmas mode', 'Holiday menu'). Needs ≥ 3 picture beats; not with time-roll chips or the story film. A white battery-style bar (accent fill) + a percentage + the label sits top-left for the whole video (below the cinematic bars); on each picture cut the fill and number climb (0.55 s power3.out) from 1% on the first picture to 100% on the last, which pops once (110%). The number is progress through the video, never a stat. Cards move down under it like with the time chip.",
    source: "Trend: Instagram 'Recharged, 1% to 100%' and 'Daily GRWM loading' Reels (later.com/blog/instagram-reels-trends, Oct 30 and Oct 2 2026, e.g. instagram.com/p/DfF598PSvPe and instagram.com/p/Dd6juBzOBIz) — idea only: a percentage that climbs with each cut until 100%. Our own bar and type; code is our own.",
    differsFrom: "template.catalog — its progress dots fill one dot per product (a count of items) under a name chip; here one battery bar and a number climb continuously across every cut of any pattern toward a 100% payoff (and unlike text.countdown, it counts up across the whole video instead of 3-2-1 inside one beat).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8, trend: 9 },
  }),
  base("shot.triptych", "Three-panel collage", "shot", "lively", ["editorial", "playful", "minimal"], ["product", "place", "people"], { recipe: "triptych", media: "<id>", media2: "<id>", media3: "<id>", labels: ["a", "b", "c"] }, {
    safe: "Three photos of one story (e.g. made / packed / served). Portrait and square: three rows (on square frames the rows leave the top 36% to the headline on the brand ground, so no gutter runs through the line — audit run 12; not on light grounds); wide: three columns; ~0.8-unit gutters on the brand ground. Hard cut to the ground, then the panels are dealt in middle → first → last (0.6 s back.out(1.15), 0.16 s apart, from 84%) and each photo pushes 100→109%. Labels (b.labels, ≤ 12 characters, the plan's words) pop on each panel's edge, clear of the headline zone and the captions. Missing photos fall back to split (2) or drift (1). Beat ≥ 2.8 s.",
    source: "Trend: the Instagram 'What I did' three-panel collage (three stills in one frame, each labelled; later.com/blog/instagram-reels-trends, e.g. instagram.com/reel/DaAnOYMsX-j) — idea only. Our gutters, labels and motion; code is our own.",
    differsFrom: "shot.split — split shows two photos sliding in from opposite ends with a drawn divider; here three photos are dealt in as separate panels that land one by one on the brand ground (and unlike template.recap's grid, it is one beat of three, not the closing pile of every moment as tilted prints).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("text.beat", "Word-by-word flash on the beat", "text", "punchy", ["bold", "playful", "editorial"], ["text"], { textFx: "beat", onScreen: "… *word* …" }, {
    safe: "2–7 words on a photo beat (not the first card, not a statement card); beat ≥ 0.34 s × words + 2.6 s, else the normal entrance. The words flash in one at a time at the same spot in the headline zone, big (up to 17 units, smaller for long words so every word fits), each replacing the last every 0.34 s with a short 118→100% snap (0.22 s power3.out); the emphasis word is italic with an accent underline; the last word holds a little longer, then the full line lands as usual and holds to be read.",
    source: "Trend: 'word-by-word text on the beat' Reels (quick cuts with text appearing one word at a time, synced to the beat; later.com/blog/instagram-reels-trends, Oct 9 2026) — idea only; code is our own.",
    differsFrom: "shot.stack / text.stack — stack punches big words in and keeps them stacked; here only one word is ever on screen, each replacing the last at the same spot on a steady rhythm, before the normal line lands (and unlike text.typewriter it swaps whole words, not letters).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("overlay.loupe", "Magnifier loupe on the detail", "overlay", "calm", ["editorial", "minimal", "playful"], ["detail", "product"], { loupe: true }, {
    safe: "b.loupe = true on a steady photo beat (drift, macro, reveal and the hard-cut pattern shots) ≥ 2.4 s with a real detail at the focus point (crumb, stitching, a stone). A lens of 30 units (white rim, thin accent ring, accent handle) glides in from the side onto the focus point (0.85 s expo.out, 55→100%) while its view grows to ~1.75× (more shows the photo's pixels), floats very slightly, then shrinks away (0.3 s ease-in) before the shot leaves. The lens stays between 30% and 70% height; one per video.",
    source: "Queue (shot recipes: 'magnifier loupe over the detail'); a common product-detail move in Canva / CapCut templates — idea only. Code is our own (a background-image lens tracking the focus point).",
    differsFrom: "shot.snap / shot.macro — those zoom the whole frame onto the detail; here the frame stays wide and only a lens shows the detail magnified, so the viewer sees both (and unlike shot.spotlight it magnifies rather than lights the spot, and unlike overlay.callout it shows the detail itself, not a label).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 9 },
  }),
  base("template.story-film", "Story film: three scenes, one arc", "template", "calm", ["cinematic", "editorial"], ["product", "people", "place"], { pattern: "story-film", story: "{ intro, scenes: [{ media, name, line, voiceover, move, from, reverse, crop }], callback }" }, {
    safe: "25–35 s. Intro (≈4 s) on a macro of the hero material with a 2–3 word mood line; 1–4 scenes (5–7 s each), each one clip whose only motion is a camera move over a real-looking photo (the person stays frozen, hands still or out of frame, the product is the subject), kicker = the item's name, headline = its selling line with one emphasis word, voice says both; a callback card naming the items; the end card. One distinct camera move per scene (the render refuses two scenes with the same b.move); scene light follows the arc (bright first, dark or sunset last); cuts go zoom → whip → blackout, no brand wipes. A scene may reframe its clip (crop: x, y 0–1, scale 1–3, e.g. to raise the camera) and play it backwards (reverse, only when nothing in it shows time's direction); a scene whose media is a photo becomes a Director photo shot (drift, parallax, snap, macro in turn) at no extra cost. Words only from the plan.",
    source: "Our own: the Terrera FW26 demo film (2026-11-28), approved by Abdallah after three rounds of remarks; rules in the project doc claude/story-film-style-spec.md. Code is our own.",
    differsFrom: "template.catalog — catalog is an even ~2 s lineup of photos with a name chip and progress dots; here there are only a few long scenes, each an AI camera move over one photo, tied together as one small story (intro mood line, name + selling line per scene, a callback card), with its own cut order and clip reframing.",
    scores: { polish: 9, readability: 9, brand: 9, originality: 8 },
  }),
  // Run 10 (2026-11-29).
  base("template.stages", "Numbered stages with a split-flap counter", "template", "lively", ["editorial", "bold", "playful"], ["product", "detail", "text"], { pattern: "stages", beats: "title beat, then 3–9 photo beats = the stages (b.onScreen = the stage line)" }, {
    safe: "data.pattern = \"stages\". Beat 0 is the title (\"4 stages of a Saturday bake\", the owner's words); every later photo beat is one stage on a hard cut with the same slow push. From the first stage a dark split-flap tile (accent seam, cream numeral, \"/N\" beside it) sits at 56% height on the left; on each cut the old number's top half falls (0.16 s ease-in, darkening) and the new number's bottom half lands (0.22 s back.out). Stage lines sit in the headline zone; no brand wipes. 3–9 stages, each ≥ 2.2 s; the tile leaves before the end card. Stages must be the owner's real steps.",
    source: "Trend: the \"5 stages of being…\" Reels (five numbered clips, 2–3 s each, escalating; later.com/blog/instagram-reels-trends Nov 13 2026, still listed in the Nov 27 update; example https://www.instagram.com/reel/DeweozVRBpC/) — idea only: a numbered run of stages. Split-flap counter from the queue's 'split-flap reveal'; our own code (four half-flaps per number, rotateX).",
    differsFrom: "template.catalog — catalog is an even product lineup with a name chip and progress dots filling; here the beats are numbered steps of one story under a title, counted by a mechanical split-flap numeral that flips on every cut (and unlike text.countdown, the count goes up across the whole video, one number per cut, not 3-2-1 inside one beat).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("text.blank", "Fill-in-the-blank line", "text", "lively", ["editorial", "playful", "minimal"], ["text", "product"], { textFx: "blank" }, {
    safe: "b.textFx = \"blank\" on a line with one *emphasis* word (the answer). The line lands with an empty, word-wide accent blank (thick accent underline with a soft shadow) where the word goes; it is read like that for ~1 s, then the word drops onto the blank (0.5 s back.out(1.7), from above with a −3° tilt) and the line nods once. On beat 0 the blank is the thumbnail and the word lands at 1.25 s. Needs ≥ 1.2 s after the landing, else the word is simply there. Editorial, cinematic, minimal, festive, luxe (bold and playful keep their own emphasis boxes). Not with typewriter.",
    source: "Trend: the fill-in-the-blank hooks of late Nov 2026 — \"Nobody cares what you wear to…\" (later.com, Nov 27 2026, https://www.instagram.com/p/DfwinAwtmA5/) and \"Dear Santa, I'm a size…\" (completion text on the beat, https://www.instagram.com/reel/DfSiCRHofa5/) — idea only: the line is read with its gap before the answer lands. Our words, our code.",
    differsFrom: "text.slot — slot rolls the emphasis word through the plan's other words like a reel and lands on itself; here there is no reel: the line is shown with an empty accent blank first and the one word drops onto it later (and unlike text.ask's answer stamp, the answer completes the same line, in place, not a separate tilted stamp).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8, trend: 8 },
  }),
  base("transition.blinds", "Venetian blinds", "transition", "lively", ["editorial", "minimal", "cinematic"], ["product", "place", "detail"], { transition: "blinds" }, {
    safe: "b.transition = \"blinds\" on a photo beat (not the first). The new picture opens through 9 horizontal slats (7 on wide frames) that turn open one after another from the top, each growing from its own centre line with a thin accent edge riding its opening, over the ~0.6 s before the beat; it finishes on the beat, the old picture stays underneath (no ground shows). No brand wipe on that cut. Works on dissolve shots and on hard-cut patterns (catalog, stages…). At most twice a video.",
    source: "Queue (transitions: 'venetian blinds'), backed by the Oct 2026 'fan transition' Reels where a moving cut-out masks in the next look (later.com, https://www.instagram.com/p/Dd02_YquCP0/) — idea only; slatted reveals are classic in Animista/CodePen (free to use). Code is our own (one clip-path polygon of slats driven by a progress value).",
    differsFrom: "transition.clock — clock reveals the new picture as one pie behind a single sweeping hand; blinds reveal it through many horizontal slats opening in a top-to-bottom ripple (and unlike the bold style's three slamming bars, no brand-colour panels cover the frame: the slats are windows onto the new photo).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("overlay.marquee", "Running marquee band", "overlay", "lively", ["bold", "playful", "editorial"], ["product", "text"], { marquee: "<short line, ≤ 26 characters>" }, {
    safe: "b.marquee = a short true line (\"Fresh every Saturday\", \"Baked this morning\") on a photo beat ≥ 2.6 s; once a video. A tilted (−3°) accent band at 61% height (44% in catalog and stages, above their chip/tile) wipes in from the left (0.55 s expo.out), the line runs across it repeated with dot separators at a slow linear 11 units/s so it reads at any moment, and the band wipes out (0.3 s ease-in) before the shot leaves. Headline (top 30%) and captions (70–85%) stay clear. Not on split, triptych, wordmask, behind, recap-grid or brand-card beats.",
    source: "Running ticker/marquee bands are a staple of 2026 Edits/CapCut text presets and shop Reels ('new drop' tapes) — idea only, no preset or font copied; queue item 'marquee band'. Code is our own.",
    differsFrom: "overlay.loading — loading is a battery bar + percentage pinned at the top for the whole video that climbs on each cut; marquee is one beat's tilted accent band with a short line scrolling across the lower middle (and unlike template.catalog's name chip, the text moves continuously along a full-width tape).",
    scores: { polish: 8, readability: 8, brand: 9, originality: 8 },
  }),
  base("style.luxe", "Luxe (hairline frame, slow unveil)", "style", "calm", ["minimal", "editorial", "cinematic"], ["product", "detail", "place"], { style: "luxe" }, {
    safe: "data.style = \"luxe\". No grain, no wipes, no letterbox; a fine double hairline frame (accent outer line, light inner line) draws in over the first 1.4 s and stays until the end card; kickers small with wide spacing; each word is unveiled left to right by a soft mask (1.25 s power2.inOut, 0.16 s apart) with a tiny settle; photos dissolve. Best for jewellery, cakes, gift boxes, calm premium posts. Keep lines short (≤ 7 words) — the unveil is slow.",
    source: "Queue (style packs: 'luxury slow'); the quiet-luxury look of premium product Reels — idea only. Code is our own.",
    differsFrom: "style.minimal — minimal fades words in with a blur and has no frame; luxe unveils each word left to right behind a mask and adds a drawn double hairline frame for the whole video (and unlike style.cinematic, no letterbox bars or grain).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8 },
  }),
  // Run 11 (2026-11-29).
  base("template.comeback", "Setback → comeback", "template", "lively", ["cinematic", "editorial", "bold"], ["product", "place", "people"], { pattern: "comeback", turn: "true on the beat where things turn (default: the second beat)" }, {
    safe: "data.pattern = \"comeback\". The beats before the turn are the setback (the owner's real story: \"Monday. The oven quit.\"): the photo is muted (saturation 16%, a little darker) and sags — the camera droops 2% and tilts −1.3° (sine.in) while it slowly pulls back. On the turn beat (b.turn, else the second) a hard cut: the colour floods back over-bright and settles (0.8 s expo.out), the shot springs up from 6% low (0.8 s expo.out) and a thin accent line rises through the frame in 0.42 s. Every later photo beat is a hard cut in full colour that keeps rising slowly. No brand wipes or other transitions on these cuts. 1–2 setback beats, ≥ 2 beats after the turn; the setback must be true.",
    source: "Trend: the \"Get up, diva\" setback → comeback Reels (a setback clip, then a comeback clip; the cut between them carries the message; later.com/blog/instagram-reels-trends Nov 20 2026, example https://www.instagram.com/p/Dd4ee-TPx6a/) — idea only: the low → high arc on one cut. Our own grade, moves and code; no audio.",
    differsFrom: "template.process-reveal — process-reveal accelerates sub-cuts of one product toward a held reveal; comeback is a mood arc: muted, sagging setback shots, then one turn cut where colour floods back and the camera springs up, and rising shots after (and unlike the before-after template it doesn't compare one scene twice: the photos can all differ).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 9 },
  }),
  base("transition.glitch", "Glitch slices", "transition", "punchy", ["bold", "playful"], ["product", "text"], { transition: "glitch" }, {
    safe: "b.transition = \"glitch\" on a photo beat (not the first), best in bold or playful posts; at most twice a video. Over the last ~0.42 s before the beat, six slices of the new picture flick in at seeded heights and jump sideways in 7 stepped looks (about one every two frames), growing and settling as the beat nears; a thin accent bar rides one slice edge and the old picture shivers sideways in the same steps. On the beat the whole new picture holds still. Deterministic (seeded by the beat); no RGB split or noise.",
    source: "Queue (transitions: 'glitch slice (deterministic clip steps)'); the slice-glitch cut is a staple of CapCut's 'viral transition' templates (capcut.com/explore/trending-instagram-reels-2026) and Animista/CodePen glitch demos — idea only. Code is our own (background-image slices with stepped inset clips).",
    differsFrom: "transition.blinds — blinds open the new picture through even slats in a smooth top-to-bottom ripple, every slat in place; glitch flicks in uneven slices at random heights that jump sideways in stepped, jerky looks (and unlike transition.whip, the frame never travels as one strip).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8 },
  }),
  base("text.scramble", "Letter scramble lock-in", "text", "lively", ["bold", "editorial", "minimal"], ["text", "product"], { textFx: "scramble", onScreen: "… *word* …" }, {
    safe: "b.textFx = \"scramble\" on a line with one *emphasis* word of 3–14 letters, not the first card (frame 0 must read). The word enters with the line already shuffled — seeded anagrams of its own letters, a new look every ~0.07 s — and the letters lock in from left to right over 0.95 s; the word keeps its final width so the line doesn't move. Needs ≥ 2.2 s of card after the entrance, else the word is simply there. Not with typewriter, slot or blank.",
    source: "Queue (text: 'scramble-to-text (seeded)'); the decode/scramble headline is a classic of CodePen GSAP demos and Splitting.js examples (MIT) — idea only. Code is our own (seeded anagram frames driven by one progress value).",
    differsFrom: "text.typewriter — typewriter reveals letters one by one behind a caret (nothing changes once shown); scramble shows the whole word at once with its letters shuffled and lets them lock into place left to right (and unlike text.slot, the word doesn't roll through other plan words: it decodes itself).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8 },
  }),
  base("overlay.series", "Series tab (Part 1 / 3)", "overlay", "calm", ["editorial", "bold", "playful", "minimal"], ["text", "product", "people"], { series: "{ part, of, next?, label? }" }, {
    safe: "data.series = { part, of (2–8), next: \"<next part's short title>\" (optional), label: \"Part\" (or the post's language) } — only for a real series the owner is posting. A white tab \"PART 2 / 3\" with one segment per part (done parts white, this part accent) sits on the left at 63% height from frame 0 (it reads on the thumbnail), nods once at 0.6 s and slides away when the first shot leaves. When more parts follow, an accent pill \"Part 3 · <next> →\" pops onto the end card 1.3 s in (above the name on portrait, under the link on square/wide) and its arrow nudges twice. Not with b.marquee.",
    source: "Series-style Reels ('Part 1 of 3' with a 'Part 2' nudge) as recommended in klap.app/blog/instagram-reels-trends (series formats keep viewers coming back); queue item 'series tag' — idea only. Code is our own.",
    differsFrom: "overlay.loading — loading is a battery bar + percentage at the top that climbs on every cut through one video; series marks where this video sits in a run of posts (a fixed Part n / N tab on the first shot, segments per part) and points to the next post on the end card (and unlike template.stages, it counts posts, not steps inside the video).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("style.scrapbook", "Scrapbook (paper strips + tape)", "style", "lively", ["playful", "editorial"], ["product", "people", "detail"], { style: "scrapbook" }, {
    safe: "data.style = \"scrapbook\". Every photo line sits on cream paper strips (one per line, dark ink, the emphasis word italic with a thick accent underline) and the card is slapped down from a bigger, tilted pose (0.5 s back.out) to ±1.2°; the kicker is a strip of accent washi tape with jagged ends, a piece of translucent tape holds the card's corner; light grain; photos dissolve, no brand wipes; the card peels away upwards with a twist. Brand-ground cards and the end card stay as usual. Best for handmade goods, bakeries, crafts, gift guides.",
    source: "Queue (style packs: 'handmade/scrapbook'); the cut-paper, taped-label look of handmade-shop Reels and Canva scrapbook templates — idea only, no template, texture or sticker copied. CSS and code are our own.",
    differsFrom: "style.playful — playful puts each word in its own white rounded box that pops in with a bounce and uses circle wipes; scrapbook lays whole lines on cream paper strips with dark serif ink, slaps the card down as one piece, adds washi-tape kicker and corner tape, and peels it off (no wipes).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("text.strike", "Strike-through correction", "text", "lively", ["editorial", "playful", "minimal"], ["text", "product"], { textFx: "strike", strike: "<the wrong word, ≤ 16 characters>", onScreen: "… *word* …" }, {
    safe: "b.textFx = \"strike\" + b.strike on a line with one *emphasis* word (the right word), not the first card and not in bold. The line lands with the wrong word (b.strike) where the word goes; ~0.25 s later a thin accent line crosses it out (0.38 s), then it lifts away small — it stays above the right word, half size and tilted, when the word is on the card's first line, else it floats up and fades — and the right word rises into place (back.out). Needs a beat of ≥ 4.2 s (with a hard cut next, ≥ 4.8 s), else the line simply lands corrected. Only true corrections (\"Baked ~~quickly~~ slowly\", \"real ~~margarine~~ butter\" only when that is the real difference); never a competitor's name.",
    source: "Trend: correction / \"NO\" text Reels of late November 2026 — \"It's NO-vember\" (short crossed-out \"no\" lines over one clip, newengen.com/insights/instagram-trends, Nov 27) and the \"Nobody cares what you wear to…\" text-led opener (later.com, Nov 27, https://www.instagram.com/p/DfwinAwtmA5/) — idea only: the crossed-out word corrected on screen. Our own accent line, timing and code.",
    differsFrom: "text.blank — blank shows an empty accent line and drops the word onto it; strike shows a wrong word first, crosses it out with an accent line and replaces it (the struck word stays small above as the correction), and unlike text.slot the line never rolls through words: one deliberate crossing-out.",
    scores: { polish: 8, readability: 8, brand: 9, originality: 9, trend: 8 },
  }),
  base("overlay.steam", "Rising steam", "overlay", "calm", ["editorial", "cinematic", "minimal"], ["product", "detail"], { steam: true }, {
    safe: "b.steam = true on a steady photo shot (drift, macro, snap, catalog/stages/loop cuts…) of something really served warm (fresh bread, coffee, soup) — it reads as \"hot\", so never on cold goods. Three soft white wisps (S-curves, screen blend, ~1.25-unit blur) rise ~10 units from just above the product at the focus point, sway ±1.2 units and fade in a slow loop (2.7–3.4 s, fixed offsets), from ~0.35 s into the shot until just before it leaves. The base stays at 50–68% height, so the headline and captions stay clear.",
    source: "Queue (overlays: 'Lottie layer … steam'); the steam overlay common in café and bakery Reels and LottieFiles free steam animations — idea only, no file used. SVG paths and motion are our own.",
    differsFrom: "overlay.sparkle — sparkle pops three accent stars around the detail that twinkle and spin away; steam is soft white wisps that keep rising and fading in a slow loop above the product (no accent, no pop), and unlike style.festive's snow it rises from one spot instead of falling across the frame.",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9 },
  }),
  base("transition.tiles", "Tile mosaic", "transition", "lively", ["editorial", "playful", "bold"], ["product", "detail", "place"], { transition: "tiles" }, {
    safe: "b.transition = \"tiles\" on a photo beat (not the first); at most twice a video. Over the ~0.64 s before the beat the new picture opens through a grid of square tiles (6 across on portrait/square, 10 on wide) that pop open from their centres in a fixed scattered order (seeded by the beat); about one tile in five flashes an accent square just before its photo tile covers it. It finishes on the beat with the old picture still underneath (no ground shows). No brand wipe on that cut.",
    source: "Queue (shot recipes: 'tile flip', done flat — no 3D flip) and the pixel/mosaic reveal presets of CapCut and Edits transitions — idea only. Code is our own (one clip-path of growing squares driven by a progress value, plus an accent layer).",
    differsFrom: "transition.blinds — blinds open the new picture through full-width slats in an orderly top-to-bottom ripple; tiles open it through many small squares in a scattered order with a few accent squares flashing first (and unlike transition.glitch nothing jumps sideways: each tile simply grows in place).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("shot.filmstrip", "Film strip run", "shot", "lively", ["editorial", "cinematic", "playful", "bold"], ["product", "place", "people"], { recipe: "filmstrip", media: "<id>", media2: "<id>", media3: "<id>" }, {
    safe: "b.recipe = \"filmstrip\" with media (the main photo) + media2 + media3 (two more photos of the same story); portrait and square only (wide falls back to a drift). Hard cut to a dark film strip with cream sprocket holes on the brand ground: it runs up fast through the other photos and brakes on the main photo's frame (1.25 s expo.out, a little motion blur while fast), holds, then at ~45% of the beat (≥ 1.8 s) the main frame opens out to the full picture (0.8 s) while the strip grows and fades. The line lands once the strip has braked (+1.2 s). No brand wipe into it; ≥ 3.8 s beat.",
    source: "Trend: the \"Lately on my SD card\" camera-roll openers (a camera-roll graphic, then a fast run of recent shots ending on the best one; newengen.com/insights/instagram-trends, Nov 27 2026) and the queue's 'film strip slide' — idea only. Our own strip, sprockets and code.",
    differsFrom: "shot.triptych — triptych deals three photos in as static panels side by side; filmstrip runs the photos past on a moving film strip that brakes on one frame and opens it to full screen (and unlike shot.arch the window travels with the strip and the other photos are seen first).",
    scores: { polish: 9, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("style.pastel", "Soft pastel", "style", "calm", ["minimal", "playful", "editorial"], ["product", "people", "detail"], { style: "pastel" }, {
    safe: "data.style = \"pastel\". Every photo line sits on one rounded frosted cream panel (dark ink, the emphasis word italic with a rounded accent underline, kicker as a small pale-accent pill); the panel floats up a little (0.75 s sine.out) as the words float in (yPercent 38 → 0, 0.09 s apart). A light wash over the pictures — a pale tint of the accent in screen blend plus 28% less saturation — from frame 0 until the end card; no grain, no wipes, photos dissolve. Brand-ground cards and the end card stay as usual. Best for cakes, florals, baby goods, beauty, gentle gift posts.",
    source: "Queue (style packs: 'soft pastel'); the soft, airy pastel look of Canva and Edits 'soft aesthetic' templates — idea only, no template copied. CSS and code are our own.",
    differsFrom: "style.scrapbook — scrapbook lays each line on its own tilted paper strip with tape and slaps it down; pastel puts the whole line on one rounded, frosted, untilted panel that floats in gently and softens the photos with a pale wash (and unlike style.minimal the words sit on a panel in dark ink, not straight on the photo).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  // Run 13 (2026-11-29).
  base("template.encore", "Encore (same shot, again, tighter)", "template", "punchy", ["bold", "editorial", "playful"], ["product", "detail", "text"], { pattern: "encore", beats: "2–4 beats in a row with the same media and the same line, a different *word* stressed each time" }, {
    safe: "data.pattern = \"encore\". Beats that repeat the previous beat's photo are encores: hard cuts; each repeat starts a step tighter on the focus point (scale +0.18 per repeat, up to 3 repeats) and is punched in with a small overshoot (0.38 s back.out, a little stronger each time), then holds on a slow push; just before a repeat the shot flicks back sideways with a short blur (0.2 s, a rewind jolt). The stressed *word* is in the accent and a step bigger on each repeat (+18%, max 1.45×). A beat with a new photo plays normally (no rewind into it). Lines stay short (≤ 6 words) so the bigger word fits; ≥ 2.2 s per repeat. No brand wipes on these cuts.",
    source: "Trend: \"Paid Me No Mind\" Reels — one take repeated two or three times, stressing a different word with a bigger reaction on each repeat (newengen.com/insights/instagram-trends, Nov 27 2026) — idea only: the escalating replay. Our own punch-ins, rewind flick and code; no audio, no footage.",
    differsFrom: "template.pingpong — pingpong alternates two different framings (process vs finished product) on every cut; encore replays the same shot several times, each replay tighter after a rewind flick, while the stressed word moves and grows (and unlike shot.snap the punch-in happens across repeated beats, not inside one shot).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("text.wave", "Letter wave", "text", "lively", ["playful", "editorial", "minimal"], ["text", "product"], { textFx: "wave" }, {
    safe: "b.textFx = \"wave\" on any line except the first card (frame 0 must be still). Once the line has landed and been read for ~0.45 s, one ripple passes through its letters left to right (each lifts 18% of its height and settles, 0.44 s, letters ≤ 0.035 s apart; the stressed word's letters lift 30%). Once only, then the line is still. Skipped when the card is too short (needs ~1 s after the ripple) and on stacked cards.",
    source: "Queue (text: 'wave — a ripple through the landed line's letters, once'); the wavy-letter text presets of Edits/CapCut and Splitting.js char demos (MIT) — idea only. Code is our own (per-letter spans, one staggered yoyo).",
    differsFrom: "text.letter-drop — letter-drop drops the end card's name in letter by letter as its entrance; wave is an accent after any line has landed: one ripple runs through the letters and they settle back (and unlike text.beat no word is replaced or flashed).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("transition.peel", "Print peel", "transition", "lively", ["editorial", "playful"], ["product", "place", "detail"], { transition: "peel" }, {
    safe: "b.transition = \"peel\" on a photo beat (not the first); at most twice a video. Over the ~0.7 s before the beat (power2.inOut) the old picture is peeled off from a corner like a photo print — top-right on even beats, bottom-right on odd — flat, no 3D: the fold line sweeps diagonally across the frame, the new picture shows where the print has lifted, and the print's paper back (warm white, shaded towards the fold, a thin accent fold edge, a soft shadow) lies folded over the old picture. Finishes on the beat. No brand wipe on that cut.",
    source: "Queue (transitions: 'page turn (no gratuitous 3D flip)'); the page-curl/peel transitions of CapCut and Edits templates — idea only. Code is our own (one fold line driving a clip-path and its mirrored paper flap).",
    differsFrom: "transition.ink — ink spreads the new picture from a blot in soft organic edges; peel lifts the old picture off along a straight diagonal fold with its paper back showing (and unlike transition.skew-wipe no brand panels cross the frame: the old photo itself is the moving sheet).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9 },
  }),
  base("overlay.bokeh", "Soft bokeh lights", "overlay", "calm", ["cinematic", "editorial", "minimal"], ["product", "place", "detail"], { bokeh: true }, {
    safe: "b.bokeh = true on a steady photo shot (drift, macro, snap, catalog/stages/encore cuts…), best on mid-tone or dark photos (evening, warm interiors, dark trays) — on white backgrounds the screen blend makes them nearly vanish. Seven soft out-of-focus discs (warm white, two in the accent, brighter rims, 0.9-unit blur) sit at the sides of the frame (3–22% and 78–97% across, 28–70% down), drift up a few units over the shot and breathe on fixed offsets; they fade in over 0.6 s and out before the shot leaves. Product, headline and captions stay clear.",
    source: "Queue (overlays: 'bokeh'); the bokeh-light overlays of holiday product Reels and free light-overlay packs — idea only, no file used. Code is our own (radial-gradient discs, seeded positions).",
    differsFrom: "overlay.sparkle — sparkle pops three accent stars beside the detail that twinkle and spin away; bokeh is soft round out-of-focus lights that float and breathe at the frame's sides for the whole shot (and unlike style.festive's snow they don't fall across the frame; unlike overlay.steam they don't rise from the product).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("style.retro", "Retro 70s", "style", "lively", ["playful", "bold", "editorial"], ["product", "people", "place"], { style: "retro" }, {
    safe: "data.style = \"retro\". A warm faded grade over the pictures (warm soft-light wash, lifted blacks) and a rounded dark vignette from frame 0 until the end card; light grain; photos dissolve, no brand wipes. Every photo line has two flat offset shadows (accent, then deep accent) under the ink, the stressed word in ink over a deep-accent shadow; three racing stripes (accent, deep accent, light accent) draw in over the line (0.6 s, 0.08 s apart) and the words groove in from the left with a skew that straightens (0.7 s back.out). Brand-ground cards and the end card stay as usual. Best for cafés, diners, vintage shops, records, sweets.",
    source: "Queue (style packs: 'retro 70s'); the warm 70s throwback look of Canva and Edits retro templates — idea only, no template copied. CSS and code are our own.",
    differsFrom: "style.festive — festive is a warm slow look with falling snow and words settling out of a glow; retro is a faded 70s grade with a vignette, flat double offset shadows on the words, racing stripes and a skewed groove-in (and unlike text.wordart the shadows are on the whole line, flat, from the start — no word pops off the page).",
    scores: { polish: 8, readability: 8, brand: 9, originality: 8 },
  }),
  // Run 14 (2026-11-29).
  base("shot.tree", "Photo tree (my kind of Christmas tree)", "shot", "lively", ["playful", "editorial"], ["product", "detail"], { recipe: "tree" }, {
    safe: "b.recipe = \"tree\" on a photo beat, ≥ 4.5 s, in a video with at least 3 different photos (the beat's photo + 2 others; up to 5 others are used). A hard cut to the brand ground; a tree is drawn in one hand-drawn accent line (0.9 s) with a trunk and two pale garlands; the video's other photos pop onto its branches one by one as round baubles with an accent rim and a cap (back.out, 0.12–0.24 s apart, lower tier first), plain accent baubles fill the empty spots, and last the beat's own photo lands on top as a star on an accent star (0.7 s back.out). Baubles sway from their caps until the cut. The tree sits under the headline (portrait 28–87% height; square/wide 41–94%, baubles and star 0.72× smaller). The card is ink on the ground. Fewer than 3 photos → a drift. No brand wipe on that cut.",
    source: "Trend: \"My Kind of Christmas Tree\" — products placed on a tree graphic as ornaments with the best seller as the star (newengen.com/insights/instagram-trends, Nov 27 2026) — idea only; recreated as motion with the client's own photos. Our own drawing and code; no template, sticker or layout copied.",
    differsFrom: "template.catalog — catalog shows each product full-frame one after another on hard cuts; tree gathers all the photos at once as small baubles hung on a drawn tree, with the beat's photo as the star (and unlike shot.triptych it isn't a three-panel layout: one drawn object assembles piece by piece).",
    scores: { polish: 8, readability: 8, brand: 9, originality: 9, trend: 8 },
  }),
  base("text.neon", "Neon switch-on", "text", "lively", ["bold", "cinematic", "playful"], ["text", "place"], { textFx: "neon" }, {
    safe: "b.textFx = \"neon\" on any line except the first card (frame 0 must be still), not on stacked cards. The stressed *word* lands as an unlit tube (warm white at 38%); once the line has been read (~0.35 s after it lands) it flickers on in fixed steps (lit, dim, lit, dim, lit over 0.5 s, each step ≥ 2 frames) and glows in the accent (three soft drop-shadows); the glow then hums gently (75–100%, 1.6 s cycles) until the card leaves. The word's mask opens while it glows so the light isn't clipped. Short cards just light it. Best for evenings, late hours, bars, cafés, events.",
    source: "Queue (text: 'neon flicker (seeded)'); neon-sign text presets of Edits/CapCut and CodePen neon demos — idea only. Code is our own (fixed flicker steps, filter glow).",
    differsFrom: "text.highlight — highlight sweeps a marker band behind the word; neon turns the word itself into a lit tube that flickers on and glows (and unlike text.beat nothing is replaced or flashed big; unlike text.outline the letters are filled light, not outlined).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("transition.switch", "TV switch-off", "transition", "punchy", ["playful", "bold"], ["product", "place", "people"], { transition: "switch" }, {
    safe: "b.transition = \"switch\" on a photo beat whose previous beat is a plain photo shot (drift, macro, snap, iris, spotlight, footage); otherwise it's ignored. At most twice a video. Over ~0.3 s before the beat the old picture squashes into a bright horizontal line (power3.in, brightness up), the line shrinks to a dot (0.1 s) on a dark screen; on the beat the new picture opens out of a line, over-bright, and settles (0.5 s expo.out). Each picture squashes on its own wrapper so the shots' own moves keep working. No brand wipe on that cut.",
    source: "Queue (transitions); the old-TV switch-off/on transition of CapCut and Edits retro templates — idea only. Code is our own (scaleY/scaleX on wrappers, brightness filter).",
    differsFrom: "transition.blinds — blinds opens the new picture through many slats from the top; switch collapses the whole old picture into one bright line and a dot, then opens the new one out of a line (and unlike transition.blackout the dark moment is an old-TV squash, not a dip to the brand colour; unlike the cinematic letterbox no bars stay on screen).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("overlay.arrow", "Hand-drawn arrow", "overlay", "lively", ["playful", "editorial"], ["detail", "product"], { arrow: true }, {
    safe: "b.arrow = true on a steady photo shot (drift, macro, snap, reveal, catalog/loop/stages/encore/quote cuts), ≥ 2.4 s, whose focus point sits between 38% and 72% height and 15–85% across. About 0.9 s in, a hand-drawn arrow in the accent (one wobbly line with a small loop, soft shadow) draws from just under the headline on the side with more room down to a point a little short of the focus point (0.7 s power2.out), its two-stroke head flicks on (0.14 s), then it nudges at the detail twice; it fades before the shot leaves. The headline (top 30%) and captions stay clear.",
    source: "Queue (overlays: 'Lottie-style elements — arrow'); the hand-drawn arrow stickers of Instagram Stories/Edits and LottieFiles free doodle arrows — idea only, no file used. Code is our own (fixed wobble, SVG stroke draw).",
    differsFrom: "overlay.callout — callout pins a dot on the detail with a straight leader line to a label pill; arrow is an unlabelled, hand-drawn looping arrow that sweeps in from the headline side and nudges at the detail (and unlike text.circle it points at the picture, not at a word).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8 },
  }),
  base("style.zine", "Street zine", "style", "punchy", ["bold", "playful"], ["product", "people", "text"], { style: "zine" }, {
    safe: "data.style = \"zine\". A photocopy look over the pictures from frame 0 until the end card: mono, a light accent tint and a fine halftone screen; heavier grain; no brand wipes. On photo lines every word sits on its own black label (warm white text) and is stamped down one by one at a small fixed tilt (0.2 s power4.out, 0.11 s apart); the stressed word is on an accent label (dark or white ink by contrast); the kicker is a white label; labels are pulled off last word first. Brand-ground cards and the end card stay as usual. Best for streetwear, coffee, records, food trucks, events, bold sales.",
    source: "Queue (style packs: 'street/zine'); ransom-note / label-maker text and photocopy looks of Canva and Edits zine templates — idea only, no template copied. CSS and code are our own.",
    differsFrom: "style.scrapbook — scrapbook keeps colour photos and puts each line on a cream paper strip with washi tape; zine turns the photos mono with a halftone and puts every single word on its own black label stamped down one at a time (and unlike text.highlight the label is under every word, not a marker sweep on one).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("text.checklist", "Tick-off list", "text", "lively", ["playful", "editorial", "minimal"], ["text", "product"], { checklist: ["item", "item", "item"] }, {
    safe: "b.checklist = 2–4 short items in the owner's own words (≤ 24 characters each: what's in the box, what's baked today, what a service includes) on a photo beat (not split, triptych, filmstrip, tree, pip, recap grid or brand-card beats). A dark rounded panel (66% black, warm-white text, body font bold) sits at 35% height (41% on square and wide, under a two-line headline) and fades up 0.5 s in; one item at a time writes in from the left (0.4 s power3.out clip wipe) and 0.34 s later a hand-drawn accent tick draws into its box (0.26 s) and the box nods (116%); items are 0.75 s apart. Items that can't be ticked and read ≥ 0.9 s before the picture leaves are dropped (so ~0.75 s per item + 2.1 s); the panel lifts away with the picture. On beat 0 the panel is there at frame 0. Headline (top 30%) and captions (70–85%) stay clear.",
    source: "Trend: \"Guys, I'm looking for a job\" (SocialBee weekly roundup, Nov 19 2026, https://socialbee.com/blog/latest-instagram-trends/) — a list of lines over a clip; plus ManyChat's 2026 'repeatable formats' (https://manychat.com/blog/instagram-trends-for-creators-2026/). Rebuilt as a product checklist — the list rhythm only, no text, sticker or layout copied. Code is our own (SVG stroke ticks, clip wipes).",
    differsFrom: "text.stack — stack piles the headline's own words as big type; checklist is a separate panel of short list items that write in and get ticked one by one (and unlike text.toggle it is a list with drawn ticks, not one settings switch; unlike template.stages nothing is numbered and the picture doesn't change).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("text.poll", "This-or-that pick", "text", "lively", ["playful", "bold"], ["product", "text"], { poll: { q: "<question>", a: "<option>", b: "<option>", pick: "a" } }, {
    safe: "b.poll = { q, a, b, pick } on a photo beat ≥ 2.6 s (not tree, triptych, filmstrip, pip, recap grid or brand-card beats): q ≤ 34 characters (may be empty), options ≤ 12 characters each, pick \"a\" or \"b\" — the owner's own choice or recommendation, never a vote count; no numbers or percentages are drawn. A cream sticker (question in the heading font, two grey pills) pops in at 37% height (41% on square/wide) 0.4 s into the beat (0.5 s back.out); 0.9 s later a tap ring lands on the picked pill, which squeezes, fills with the accent from the left (0.42 s power3.out; label ink picked by contrast) while the other pill fades to 42%, and the sticker nods once; it lifts away with the picture. Headline and captions stay clear.",
    source: "Trend: 'Games' — this-or-that and side-by-side picks in ManyChat's 2026 creator trends (https://manychat.com/blog/instagram-trends-for-creators-2026/), and Instagram's own poll-sticker look in Reels/Stories — idea only, no sticker artwork copied. Code is our own.",
    differsFrom: "text.toggle — toggle is one settings row whose switch flips on; poll is a two-option sticker where a tap picks one and it fills with the accent while the other fades (and unlike text.ask there's no speech bubble or stamped answer; unlike shot.split the two choices are words on a sticker, not two photos).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 8, trend: 8 },
  }),
  base("overlay.burst", "Comic burst lines", "overlay", "punchy", ["playful", "bold"], ["product", "detail"], { burst: true }, {
    safe: "b.burst = true on a steady photo shot (drift, macro, snap, spotlight, reveal, catalog/loop/stages/encore/quote cuts), ≥ 2.2 s, whose focus point sits between 38% and 66% height and 18–82% across. About 0.85 s in, a ring of 12 short accent strokes (white under-stroke for contrast, alternating long/short, fixed jitter) shoots out around the detail: each draws from its inner end outwards (0.24 s power3.out, 0.012 s apart) and then flies off its outer end (power2.in); a smaller, wider ring follows 1 s later on longer shots. Nothing stays on screen; the headline and captions stay clear. Once or twice a video at most (it's an exclamation).",
    source: "Queue (overlays: 'Lottie-style elements — star burst'); comic emphasis/impact lines of Edits and CapCut sticker packs and LottieFiles free 'burst' animations — idea only, no file used. Code is our own (SVG stroke dashes).",
    differsFrom: "overlay.sparkle — sparkle pops three four-point stars that twinkle and spin away; burst shoots a full ring of straight impact lines out from the detail and lets them fly off (and unlike overlay.arrow nothing points from the headline; unlike text.circle it rings the picture, not a word).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8 },
  }),
  base("transition.burn", "Paper burn", "transition", "punchy", ["cinematic", "playful", "bold"], ["product", "place", "people"], { transition: "burn" }, {
    safe: "b.transition = \"burn\" on a photo or clip beat with a picture before it. Over the last ~0.78 s before the beat a hole burns through the old picture from a fixed off-centre point (seeded by the beat): an irregular, slightly flickering edge, a warm-white hot rim, an accent ember glow and a charred dark ring just outside it; the new picture shows through the hole, which spreads faster as it grows (power2.in) and covers the frame on the beat. The old picture warms a little (sepia/saturation) while it burns. No brand wipe on that cut. At most twice a video.",
    source: "Queue (transitions: 'film burn'); the burn / paper-burn transitions of CapCut and Edits template packs — idea only. Code is our own (clip-path polygons with seeded harmonics, blurred rings).",
    differsFrom: "transition.ink — ink sweeps a wobbly accent-edged band across the frame in one direction; burn opens a ragged hole from a point with a glowing ember rim and charred ring (and unlike transition.circle the edge is irregular and burning, not a clean accent circle; unlike transition.leak the old picture is eaten away, not washed with light).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9 },
  }),
  base("shot.pip", "Picture-in-picture swap", "shot", "lively", ["editorial", "playful"], ["product", "detail", "place"], { recipe: "pip", media: "<main photo>", media2: "<second photo>", focus2X: 0.5, focus2Y: 0.6 }, {
    safe: "b.recipe = \"pip\" with media (the main photo) + media2 (a second photo of the same story: another product, the detail, the shop), beat ≥ 3.2 s (else a drift); b.focus2X/Y aim the window's 4:5 crop of the second photo (default 0.5/0.6). The main photo fills the frame with a slow push; 0.55 s in, the second photo slides in from the right as a small window (cream border, rounded corners, soft shadow) at 34.5% height on the right; around mid-beat the window grows to fill the frame (0.75 s power3.inOut; border and corners melt away). On beats with room (≈ 5 s+ before a cut, or before the end card) the main photo pops back in as the window (0.5 s back.out) and slides out before the cut. The window is gone before the next transition starts; best followed by a dissolve, hard cut, burn or ink (transitions that move the old picture are skipped). Headline (top 30%) and captions (70–85%) stay clear.",
    source: "Picture-in-picture overlays and 'overlay templates' of the Instagram Edits app (Edits update notes, fonearena.com/blog/?p=486573) and PiP-swap reels — idea only, no template copied. Code is our own (transform + clip-path inset on wrappers, background clone).",
    differsFrom: "shot.triptych — triptych deals three photos into fixed panels; pip shows one photo full frame with a second as a floating window that then grows to take over (and unlike overlay.loupe the window is a different photo, not a magnified part of the same one; unlike shot.split there is never a divided frame).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  // Run 16 (2026-11-30)
  base("template.ranking", "Blind ranking board", "template", "lively", ["playful", "bold"], ["product"], { pattern: "ranking", beats: "a hook beat, then 3–5 photo beats with b.rank (1..N, each once) and the item's name as onScreen" }, {
    safe: "data.pattern = \"ranking\". The first beat is the hook (e.g. \"Ranking this week's *bakes*\"); then 3–5 photo beats, each with b.rank (1..N, every number once, in any order — the owner's own ranking, revealed blind) and the item's name as the headline; ranked beats ≥ 2.2 s, the last one ≥ 3.6 s. Hard cuts with the catalog push. With the first ranked beat a board of N numbered empty slots (dark number discs, dashed wells) slides in on the left at 33–69% height; ~1 s before each cut a bordered card of that beat's photo pops up mid-frame (0.25 s back.out) and flies into its slot (0.5 s power3.inOut) while the slot's number flashes the accent. After the last drop the photo dims and the full board slides to the middle one size up and holds ≥ 1.2 s, then leaves before the end card. The numbers are slot positions only (never scores or votes). Headline (top 30%) and captions (70–85%) stay clear. Built and checked on 9:16; on square the slots are small.",
    source: "Instagram 'Games' trend — blind ranking (manychat.com/blog/instagram-trends-for-creators-2026/, numbered slots filled one by one without knowing what comes next) — idea only, no template copied. Code is our own (flex board, background-image cards, GSAP).",
    differsFrom: "template.catalog — catalog gives each product an even beat with a name chip and nothing carries over; ranking builds a persistent numbered board that fills in the owner's order and ends on the full ranking (unlike template.stages' single split-flap counter, the board shows every item at once; unlike template.recap's grid, slots are ranked and filled out of order).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 9, trend: 8 },
  }),
  base("transition.ripple", "Liquid ripple", "transition", "calm", ["playful", "cinematic"], ["product", "place", "detail"], { transition: "ripple" }, {
    safe: "b.transition = \"ripple\" on a photo beat whose previous beat is a plain photo or clip shot (drift, macro, snap, iris, spotlight, footage, catalog cut); otherwise it's ignored. At most twice a video. Over ~0.45 s before the beat the old picture starts to wave like heat haze (SVG turbulence displacement up to 9 units, waves travelling upward, scaled 5% so no edge shows); the new picture fades in through the same waves 0.22 s before the beat and they calm to a still frame by ~0.6 s after it (power2.out). Deterministic (seeded noise). Best between calm shots of warm or liquid things (bread, coffee, soup).",
    source: "CapCut / Instagram Edits 'liquid' and 'wave' transitions (a common Reels transition) — idea only. Code is our own (SVG feTurbulence + feDisplacementMap on wrappers).",
    differsFrom: "transition.dissolve — a blur dissolve softens both pictures; ripple bends them with travelling waves (unlike transition.glitch's stepped slices or transition.double's held double exposure).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("text.redact", "Redacted line reveal", "text", "lively", ["playful", "editorial"], ["text", "product"], { redact: "The secret is *time*" }, {
    safe: "b.redact = a line in the owner's own words (≤ 5 words, ≤ 30 characters; one *word* may be stressed — the reveal) on a photo beat ≥ 4.2 s (not split, triptych, filmstrip, tree, pip, recap grid or brand-card beats), else it's skipped. A cream sheet (37% height, 41% on square/wide) rises in 0.45 s with every word under a black redaction bar; the bars lift one at a time left to right (each wipes off to the right in 0.3 s, 0.2 s apart), the stressed word's bar (thin accent edge) lifts last after a 0.3 s pause and the word shows in italic in a deep accent (darkened until it reads ≥ 4.5:1 on the sheet), nodding once. The whole line is read ≥ 0.9 s before the sheet leaves. Good for 'the secret is…', 'what's inside', 'today's special is…' — only true words, never a fake 'classified' claim.",
    source: "'Redacted / secret recipe' text reveals in Reels and Canva animated text (blacked-out words revealed one by one) — idea only. Code is our own (spans + scaleX bars).",
    differsFrom: "text.blank — blank shows an empty accent line that the stressed word drops onto; redact hides every word under a black bar and lifts the bars one by one (unlike text.strike, nothing is crossed out; unlike text.highlight, the bar covers the word instead of marking it).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("overlay.like", "Double-tap heart", "overlay", "lively", ["playful"], ["product", "detail"], { like: true }, {
    safe: "b.like = true on a steady photo shot (drift, macro, snap, spotlight, reveal, catalog/loop/stages/encore/quote cuts), ≥ 2.2 s, not the first beat, whose focus point sits between 38% and 66% height and 18–82% across. ~0.9 s in a white tap ring pulses on the detail and a big accent heart with a cream outline pops there (0.22 s back.out with a small tilt, settles), holds ~1 s, then floats up and fades (0.4 s ease-in) while three small hearts drift up behind it. At most twice a video; it reads as 'we love this one', never as a like count (no numbers).",
    source: "Instagram's own double-tap-to-like gesture, as used in Reels edits ('tap if you'd eat this') — idea only. Drawn heart, our own SVG and motion (no emoji, no sticker copied).",
    differsFrom: "overlay.sparkle — sparkle twinkles small stars on the detail; like is one big tap-and-heart gesture with rising small hearts (unlike overlay.burst's radiating lines).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("transition.spin", "Spin cut", "transition", "punchy", ["bold", "playful"], ["product", "people", "place"], { transition: "spin" }, {
    safe: "b.transition = \"spin\" on a photo beat whose previous beat is a plain photo or clip shot (drift, macro, snap, iris, spotlight, footage, catalog cut); otherwise it's ignored. At most twice a video, never twice in a row. Over 0.3 s before the beat the old picture turns 24°, scales up (enough that no ground shows in the corners) and blurs with the speed (power2.in); on the beat the new picture comes out of the same spin from the other side and brakes (0.55 s power3.out). Direction alternates. Turns and scales on wrappers, so the shots' own moves keep working.",
    source: "CapCut / Edits 'spin' transitions, a classic Reels cut on the beat — idea only. Code is our own (GSAP on wrappers).",
    differsFrom: "transition.whip — whip flings the pictures sideways along one strip; spin turns them around the centre (unlike transition.zoom-through, which rushes in depth with no turn).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  // Run 17 — 2026-11-30
  base("style.digicam", "Digicam (point-and-shoot flash)", "style", "lively", ["playful", "editorial", "bold"], ["product", "people", "place"], { style: "digicam", stamp: "<optional real date, e.g. '26 11 30>" }, {
    safe: "data.style = \"digicam\". Over the pictures (under the words) until the end card: a cool flash cast (soft-light), a hot centre and dark corners; a short white flash pop (0.05 s up to 62%, 0.32 s out) as each new photo arrives (never on frame 0, never on the end card); an orange camera stamp on the right at 64% height (square/wide: bottom right) — data.stamp (≤ 14 characters, only a real date from the plan, e.g. the post date) or, without one, a running counter 00:00:00 driven by the timeline. Words flash on out of over-exposure (brightness 2.6 + 5 px blur → clear, 0.36 s, stagger 0.07). No wipes; dissolves and the plan's own cuts.",
    source: "Trend: the 2025–26 digicam / point-and-shoot look on Instagram (flash-lit photo dumps with the orange date stamp, CapCut and Edits 'digicam' filters) — idea only. Our own grade, stamp and code; no filter, sticker or template copied.",
    differsFrom: "style.retro — retro is a warm faded 70s grade with flat offset shadows and racing stripes; digicam is a cool flash-lit grade with a camera flash on every new photo and an orange date stamp or counter, and words that flash on (unlike style.festive or overlay.leak, the light is a white camera flash on the cut, not warm light).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("transition.swing", "Swing off the hinge", "transition", "lively", ["playful", "editorial"], ["product", "place", "people"], { transition: "swing" }, {
    safe: "b.transition = \"swing\" on a photo beat whose previous beat is a plain photo or clip shot (drift, macro, snap, iris, spotlight, footage, catalog cut); otherwise it's ignored. At most twice a video. 0.6 s before the beat the old picture drops 6° on one top corner (a small jolt, back.out), hangs a moment, then swings 90° down off the frame around that corner (power2.in) with a soft shadow, finishing on the beat; the new picture already sits still under it, shaded (brightness 0.55) and brightens as it's uncovered. The hinge corner alternates. Rotation runs on a wrapper, so the shots' own moves keep working.",
    source: "CapCut / Edits 'swing' style transitions (a picture falling off one hinge) — idea only. Code is our own (GSAP rotation on a wrapper, z-order + drop shadow).",
    differsFrom: "transition.spin — spin turns both pictures around the centre with motion blur; swing hangs the old picture on one top corner and lets it fall away by gravity while the new one sits still under it (unlike transition.peel, the picture stays flat and rigid — no curl or paper back).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("shot.droste", "Endless zoom (picture in picture in picture)", "shot", "lively", ["playful", "editorial"], ["product", "place", "detail"], { recipe: "droste", focusX: "<focus>", focusY: "<focus>" }, {
    safe: "b.recipe = \"droste\" on a photo beat ≥ 2.4 s (else a drift). The photo holds four smaller copies of itself nested around the focus point (each 0.36× the last, a thin brand-ink frame and a soft shadow outside it); the camera zooms into them at a steady rate (one copy per 2.6–3.6 s) and, each time the next copy fills the frame, folds back — the same picture — so the zoom never ends. Frames sit outside each copy, so the loop is seamless. Busy: keep the line short (≤ 5 words); at most once a video.",
    source: "Trend: the 'infinite zoom' / Droste effect in Instagram Edits and CapCut (a picture that zooms into itself forever) — idea only. Code is our own (background clones + a folded exponential scale).",
    differsFrom: "transition.zoom-through — zoom-through rushes into the camera to cut to the next picture; droste stays on one picture and keeps zooming into nested copies of itself (unlike shot.pip, the copies are the same photo and never swap; unlike shot.macro, it never stops).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 9, trend: 8 },
  }),
  base("text.shine", "Glint through the letters", "text", "calm", ["editorial", "cinematic", "minimal"], ["text", "product"], { textFx: "shine", onScreen: "<line with *word*>" }, {
    safe: "b.textFx = \"shine\" on any line except the first card, not on stacked or typed cards; the beat must leave ≥ 1.1 s after the glint (else it's skipped). Once the line has landed and been read (~0.4 s), one glint runs through its letters left to right (each letter flares: brightness 1.7 + a warm accent glow, 0.12 s up, 0.22 s down, ≤ 0.8 s across the line), then a second quicker glint on the stressed word only; then the line is still (filters cleared). Shows best on dark-ink panels (pastel, scrapbook) and dark photos.",
    source: "Shine / shimmer text presets of Canva, CapCut and Edits (light catching foil lettering) — idea only. Code is our own (per-letter filter stagger).",
    differsFrom: "text.neon — neon flickers one word on like a tube and keeps it glowing; shine is a single smooth glint that travels through every letter and leaves the line as it was (unlike text.highlight, nothing is drawn behind the words; unlike text.wave, letters don't move).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("shot.miniature", "Tilt-shift miniature", "shot", "calm", ["playful", "cinematic", "editorial"], ["place", "product"], { recipe: "miniature", focusY: "<the band's height, 0.3–0.78>" }, {
    safe: "b.recipe = \"miniature\" on a photo beat ≥ 2.6 s (else a drift); best on photos with depth (a counter, a shop, a tray seen at an angle). The photo opens sharp; 0.45 s after the cut everything above and below a band through b.focusY melts into soft blur (2.2 units) and the colours lift (saturate 1.45, contrast 1.08) over 0.9 s, so the scene reads as a tiny model; the camera drifts slowly sideways (scale 1.06 → 1.12). The sharp band is a masked copy of the photo; the blurred edges stay off frame.",
    source: "Tilt-shift / 'miniature' effects of CapCut and Edits and miniature-world Reels — idea only. Code is our own (masked background clone over a filter-blurred photo).",
    differsFrom: "shot.rack — rack pulls focus between the cut-out product and the background over time; miniature keeps one sharp band across the whole photo with blur above and below and lifted colour, so the scene looks like a toy model (unlike shot.spotlight, nothing is darkened).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
  }),
  base("shot.mirror", "Mirror slide", "shot", "lively", ["playful", "editorial", "bold"], ["product", "detail"], { recipe: "mirror" }, {
    safe: "b.recipe = \"mirror\" on a photo beat ≥ 2.6 s (else a drift); best on a photo with a clear subject near the middle (the mirror makes a symmetric pattern from its left half). Comes in on a hard cut. For ~0.9 s the frame is a perfect mirror image — the photo's left half and its reflection meeting on a thin cream line at the centre — then the line slides to the right edge (0.95 s, power3.inOut), the reflection shrinking with it, and the real photo is uncovered; it then drifts (1.04 → 1.1). The reflection is a flipped background copy of the photo clipped to the mirror's side; both get the same slow push. Text stays above it. transition.pixel may follow it.",
    source: "Edits / CapCut 'mirror' effect (symmetric mirrored frames in photo Reels) — idea only. Code is our own (flipped background clone, clip-path driven by one tween).",
    differsFrom: "shot.break-open — break-open splits the photo down a seam and parts the halves to show a second photo underneath; the mirror slide shows one photo as a symmetric reflection of itself and uncovers it by sliding the mirror line off the edge (unlike shot.split, there is no second photo or divider panel).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("transition.pixel", "Mosaic cut", "transition", "lively", ["playful", "bold"], ["product", "place"], { transition: "pixel" }, {
    safe: "b.transition = \"pixel\" on the beat after a plain photo or clip shot (drift, footage, macro, snap, iris, spotlight, catalog cut, mirror); else the usual cut. Over ~0.42 s before the beat the old picture breaks into ever bigger square blocks (6, 12, 22, 38, 60 px on a 1080 frame, stepped), the new picture takes over inside the coarsest blocks 0.07 s before the beat and resolves step by step back to a sharp frame in 0.6 s. Each block takes its area's average colour (blur, sample, dilate); the filter is off at 1 px. ≤ 2 a video.",
    source: "CapCut / Edits 'mosaic' and 'pixelate' transitions — idea only. Code is our own (SVG feFlood/feTile/feMorphology pixelate filter whose block size steps with the tween).",
    differsFrom: "transition.glitch — glitch tears the frame into shifted, colour-split slices for a few frames; the mosaic cut coarsens the whole picture into even square blocks and resolves the new one from them (unlike transition.tiles, nothing flips or moves — the picture's own detail steps down and back up).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("overlay.focus", "Autofocus hunt", "overlay", "lively", ["editorial", "playful", "cinematic"], ["detail", "product"], { focus: true, focusX: "<detail x>", focusY: "<detail y>" }, {
    safe: "b.focus = true on a steady photo beat ≥ 3.2 s (the lock lands 1.15 s in and holds 1.1 s before the picture starts to leave; shorter beats skip it — audit run 20) (drift, macro, catalog-style cuts, spotlight), never the first beat; the detail (focusX/Y) must land at 30–70% height and 15–85% across. The photo opens soft (a 1.5-unit backdrop blur over the photos only, never the words) while a cream autofocus box hunts: wide in the middle, a jump to the side (0.2 s power3.out), a near miss (the blur eases), then it snaps onto the detail (back.out(1.6)) ~1.15 s in, turns accent and blinks twice as the picture goes sharp; it holds ~1 s and fades. Skips itself when the beat is too short to finish.",
    source: "Camera autofocus UI used in digicam / 'POV: my camera' Reels and CapCut focus effects — idea only. Code is our own (SVG brackets, backdrop-filter blur).",
    differsFrom: "overlay.corners — corners are four fixed viewfinder marks at the frame edges for the whole shot; the autofocus box is a small moving bracket that hunts and locks onto the detail while the picture goes from soft to sharp (unlike shot.rack, which shifts focus between the cut-out and the background without any camera UI).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("overlay.confetti", "Confetti pop", "overlay", "punchy", ["playful", "bold"], ["product", "text"], { confetti: true }, {
    safe: "b.confetti = true on the payoff beat (≥ 2.6 s, not the first beat); only the first such beat in a video fires. 0.35 s in, two paper cannons fire from just off the sides at 64% height: 40 seeded brand-coloured pieces (accent, cream, deep accent, light accent; every 6th a thin streamer) fly up and inward (apex 36–48% height, ~35% of the width in from each side), slow with air drag, then flutter down tumbling and fade within 2.15 s, before the captions. Drawn under the words; the middle of the frame stays mostly clear. Best on mid or dark photos (the cream pieces carry it on light ones).",
    source: "LottieFiles free confetti animations and Edits/CapCut celebration effects — idea only (no Lottie file used). Code is our own (seeded drag-and-gravity paths, flip by scaleY).",
    differsFrom: "overlay.burst — burst draws comic emphasis lines that shoot out of the detail and vanish; confetti is a one-time shower of paper pieces fired from the frame sides that falls with gravity (unlike overlay.sparkle, which twinkles a few stars in place).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 8 },
  }),
  base("text.receipt", "Till receipt", "text", "lively", ["playful", "editorial"], ["text", "product"], { receipt: ["<line>", "<line>"], receiptFoot: "<optional line>" }, {
    safe: "b.receipt = 2–5 of the owner's own short lines (≤ 20 characters each; square/wide frames show 3 at most and no header), optional b.receiptFoot (≤ 20). Not on the first beat or on grid/split shots. A dark printer slot slides in below the headline zone (receipt top at 33% height, 39% on square/wide) and a cream paper strip with a torn zigzag top edge rises out of it line by line, header first (stepped feeds 0.12 s, 0.2 s apart): the brand name, a dashed rule, the lines in spaced caps, a rule and the foot. It holds ≥ 1.4 s and until every line has been read, then is torn off and lifts away. Needs ~4.4 s (2 lines) to ~5.4 s (3 lines + foot); otherwise it skips itself. No prices or numbers unless the owner typed them.",
    source: "'Receipt' format posts (the receipt-of-my-week / order-receipt aesthetic in Reels and carousels) — idea only. Code is our own (CSS conic-gradient zigzag mask, stepped yPercent feed).",
    differsFrom: "text.checklist — the checklist ticks off items on a list that is already on screen; the receipt prints its lines out of a slot one feed at a time, header first, on a torn paper strip that is torn off at the end (unlike text.redact, nothing hides the words).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
  }),
  base("template.advent", "Advent doors", "template", "lively", ["playful", "editorial"], ["product", "detail"], { pattern: "advent", day: "<optional number per beat>", adventFrom: "<optional first number>" }, {
    safe: "data.pattern = \"advent\": every photo beat becomes a calendar door — on a hard cut a door in the brand ground (a fine accent inset, a big accent number, a small knob) covers the frame, ~0.4 s later it swings open on its left hinge away from the camera (0.8 s, power2.in, darkening as it turns) and the photo behind it eases back from a close crop (1.16 → 1.06, then a slow pull). Numbers count up from data.adventFrom (default 1); b.day (≤ 3 characters, the owner's real date) overrides one door. Photo beats ≥ 2.6 s (the door takes ~1.2 s). On square/wide frames the number sits lower (62%) and smaller, clear of a two-line headline. Hard cuts only: no brand wipes; other transitions are skipped on its beats.",
    source: "Advent-calendar posts and '12 days of…' December countdown Reels by small shops (a door a day revealing the product) — idea only. Code is our own (CSS 3D rotationY with transformPerspective on a door layer).",
    differsFrom: "shot.unwrap — unwrap tears wrapping paper off one photo; the advent doors are a whole-video pattern where every photo sits behind a numbered calendar door that swings open on its hinge, counting up through the video (unlike template.catalog, each cut is a door, not a plain hard cut).",
    scores: { polish: 8, readability: 9, brand: 9, originality: 9, trend: 8 },
  }),
  base("shot.gallery", "Museum push-in", "shot", "calm", ["editorial", "cinematic", "playful"], ["product", "detail"], { recipe: "gallery", label: "<optional title ≤ 28 chars>" }, {
    safe: "b.recipe = \"gallery\" on a photo beat ≥ 3 s (else a drift). On the cut the photo hangs on a lit gallery wall in the brand ground, in a thin gilded frame (the accent) with a deep mat, and a small museum label under the frame's right corner (the brand name, plus b.label — the owner's title for the piece, ≤ 28 characters). The camera holds ~0.95 s (a slow 3.5% creep), then pushes in through the frame (1.3 s, power3.inOut) until the photo fills the screen; the real photo takes over at exactly that size and drifts on (1 → 1.07). The headline sits above the frame; the label is decoration (gone after the push). Best on a photo with the product near the middle.",
    source: "'If my bakes were in a museum' / museum-label Reels and gallery-wall photo templates (Canva, Edits) — idea only. Code is our own (a background clone in a frame-shaped box, one scale + translate on the wall layer).",
    differsFrom: "shot.polaroid — the polaroid drops the photo in as a tilted white print on the brand ground and lifts it away; the museum push-in hangs it straight in a gilded frame with a mat and label and then flies the camera through the frame into the photo (unlike shot.droste, there is no recursive copy — one frame, one push).",
    scores: { polish: 8, readability: 8, brand: 9, originality: 9, trend: 8 },
  }),
  base("transition.luma", "Luma fade", "transition", "calm", ["cinematic", "editorial", "minimal"], ["place", "product", "people"], { transition: "luma" }, {
    safe: "b.transition = \"luma\" on any beat after the first with a photo or clip. Over ~0.68 s before the beat the new picture appears through its own brightness: its brightest parts (a crust's highlight, a window, a white plate) burn through the old picture first and the shadows fill in last, with a soft edge; it finishes on the beat. Best when the new picture has clear highlights; on a very flat, dark photo it reads as a plain dissolve. An SVG luminance-to-alpha filter on a wrapper of the new picture, switched off once it is whole.",
    source: "CapCut / Edits 'luma fade' and light-fade transitions (a classic editing luma key) — idea only. Code is our own (SVG feColorMatrix luminance → alpha + feFuncA threshold moved by the tween).",
    differsFrom: "transition.dissolve — the blur dissolve fades the whole new picture in evenly out of a blur; the luma fade lets the new picture in by brightness, highlights first and shadows last (unlike transition.leak, no light is added over the cut and nothing flares).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("text.track", "Tracking-in title", "text", "calm", ["cinematic", "editorial", "minimal"], ["text"], { textFx: "track" }, {
    safe: "b.textFx = \"track\" on a headline beat (not the first beat, typewriter or stacked cards). The line arrives like a film title: each line starts spread wide (every letter 35% further from its own line's centre), soft (0.09 em blur) and faint, and closes into normal spacing in 1.5 s (expo.out) — readable after ~0.7 s, the last pixels settling slowly; then it is still. Lines are measured on the first update (fonts loaded), so two-line headlines track per line. Best on short lines (≤ 5 words) in calm or cinematic videos.",
    source: "Cinematic 'tracking' / expanding-letter title presets in Edits and CapCut title templates (and classic film title sequences) — idea only. Code is our own (per-letter spans, one progress tween driving translateX).",
    differsFrom: "text.blur-fade — blur-fade fades whole words in out of a blur in place; the tracking-in title closes the letter spacing of each line from wide to normal while it sharpens (unlike text.wave, which ripples letters up and down once after the line has landed).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("style.halation", "Film halation", "style", "calm", ["cinematic", "editorial"], ["product", "place", "people"], { style: "halation" }, {
    safe: "data.style = \"halation\": over the pictures, under the words, until the end card — a warm orange halation round every highlight (the photos' brights thresholded, blurred 2.4 units, tinted and screened back at 42–54%, breathing slowly), a light diffusion mist (0.7-unit blur at 10%) and warm dark corners. No wipes (slow dissolves), light grain, words fade in out of a blur. Best on warm, backlit or window-lit photos; on very bright white photos keep it to calm videos. Renders slower (backdrop filters: ~1.7× a plain 9:16 render).",
    source: "Film halation / dreamy 'film look' filters trending in CapCut and Edits and on photo Reels (CineStill-style red-orange glow) — idea only. Code is our own (CSS backdrop-filter threshold + blur + tint, screen blend).",
    differsFrom: "style.cinematic — cinematic adds letterbox bars and heavier grain over a plain picture; halation leaves the frame open and makes the photos' highlights glow warm with a soft mist (unlike style.retro, there is no faded 70s grade, offset-shadow type or stripes).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
  }),
  base("overlay.lights", "Fairy-light garland", "overlay", "calm", ["playful", "editorial", "cinematic"], ["product", "place", "detail"], { lights: true }, {
    safe: "b.lights = true on a steady photo beat ≥ 2.4 s (drift, macro, snap, catalog-style cuts, spotlight, mirror, miniature; on beat 0 it is lit at frame 0). A string of fairy lights drapes along the very top of the frame in three soft swags (wire 0.6 units from the edge, sag 6.5 units, bulbs no lower than ~11 units, so a headline from 14 units down stays clear): the dark wire draws across from the left (SVG stroke, 0.7 s power2.out), each of the 15 bulbs pops on warm as the wire reaches it, then the bulbs twinkle on fixed seeded offsets (warm white, every third in the brand accent) while the string breathes 0.5 units; it fades out (0.35 s ease-in) before the shot leaves. Under the words. For December / festive / evening posts; one or two beats a video, not with style.festive's snow on the same beat.",
    source: "December seasonal string-light overlays in Instagram Edits / CapCut effect packs and holiday Reels templates (lights strung along the top of a photo, twinkling) — idea only, no stickers or assets copied. Code is our own (SVG path + radial-gradient glows, seeded twinkle).",
    differsFrom: "overlay.bokeh — bokeh floats soft out-of-focus circles over the sides of the picture; the garland is a sharp, visible string of bulbs hung along the top edge that light up in turn along a drawn wire and then twinkle (unlike overlay.sparkle, nothing sits on the product).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
    added: "2026-12-01",
  }),
  base("text.block", "Block reveal", "text", "lively", ["editorial", "bold", "minimal"], ["text"], { textFx: "block" }, {
    safe: "b.textFx = \"block\" on any beat after the first with a headline (not typed, stacked or split lines). Word by word, 0.09 s apart, an accent block wipes in across the word from the left (0.26 s, power3.out), the word appears under it and the block wipes off to the right (0.22 s, power2.in), leaving the word; the emphasis word's block is a deeper accent. A 4-word line is whole ~0.8 s after it starts, so it suits beats ≥ 2.4 s. Works in every style (on playful's chips the block covers the chip).",
    source: "The classic 'block reveal' title (Animista-style reveal / CodePen GSAP block-reveal demos, free to use) — idea only. Code is our own (a scaleX block per word mask, origin flipped mid-way).",
    differsFrom: "text.highlight — highlight wipes a marker band behind the emphasis word that stays there; the block reveal passes a solid accent block over every word and takes it away again, so nothing is left behind but the words (unlike text.rise, the words don't move at all — they appear under the block).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8 },
    added: "2026-12-01",
  }),
  base("transition.fold", "Paper fold", "transition", "lively", ["playful", "editorial"], ["product", "place", "detail"], { transition: "fold" }, {
    safe: "b.transition = \"fold\" on a photo beat right after a plain photo shot (drift, macro, snap, iris, spotlight, catalog cut) whose picture is a photo, not a clip; otherwise the beat falls back to its normal cut. Over ~0.62 s before the beat the old picture folds in half like a printed sheet: its bottom half lifts on the middle crease and folds up over the top half in perspective (darkening as it turns; past upright it shows the cream back of the paper), then the folded half-sheet flies up out of frame, uncovering the new picture, which comes out of the fold's shadow (brightness 0.5 → 1). The flap is a background copy of the old photo that follows its drift every frame. Give it a plain photo beat before it, like swing and spin.",
    source: "CapCut / Edits 'fold' and paper-fold transitions (the clip folds like paper to reveal the next) — idea only. Code is our own (two clipped halves, a perspective rotateX flap driven from one progress value).",
    differsFrom: "transition.peel — the peel curls the old print off from one corner; the fold creases the whole picture across the middle, folds the bottom half up over the top and flies the folded sheet away (unlike transition.blinds, it is one fold of the whole picture, not many slats turning; unlike transition.swing, nothing hinges off the side).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
    added: "2026-12-01",
  }),
  base("overlay.shadows", "Window-light shadows", "overlay", "calm", ["editorial", "cinematic", "minimal"], ["product", "detail", "place"], { shadows: true }, {
    safe: "b.shadows = true on a steady photo beat ≥ 2.6 s (drift, macro, snap, catalog-style cuts, spotlight, mirror). Soft shadows of a window frame (two mullions and a transom, slanted 14° as if the sun came in low from one side, blurred 1.6 units, multiply at 80%) and a few plant leaves lie across the picture, with a faint warm light where the sun falls (screen); they fade in (0.8 s sine.out), drift 3.2 units as if the sun moved while the leaves sway, and fade out (0.4 s ease-in) before the shot leaves. Under the words, so headline and captions read as before. Side alternates by beat. Best on light, matte photos (a counter, a plate, bread); on a very dark photo the shadows barely show.",
    source: "The 'sunlight shadow' / window-light photo aesthetic on Instagram (gobo shadows across product shots) and CapCut / Edits shadow overlays — idea only. Code is our own (CSS gradients + blurred ovals, multiply / screen blends).",
    differsFrom: "transition.blinds — blinds is a cut where slats turn to open onto the next picture; the shadows are a held, soft light pattern lying over one picture, drifting slowly (unlike overlay.shade, it is a shaped window-and-leaves shadow, not a top/bottom gradient; unlike style.halation, nothing glows).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
    added: "2026-12-01",
  }),
  base("text.gifttag", "Hanging gift tag", "text", "calm", ["playful", "editorial"], ["product", "text"], { giftTag: "<the owner's short line ≤ 18 chars: who it's for, what's inside>" }, {
    safe: "b.giftTag = a short line in the owner's own words (≤ 18 characters: 'For the weekend', 'For Mom', 'Gift box') on a photo beat ≥ 3 s (not split, triptych, filmstrip, tree, pip, gallery, droste or brand-card beats). A cream paper gift tag (cut top corners, punched hole with an accent ring) hangs on an accent string from a small pin just under the headline zone (33% height, 39% on square/wide, 62% across): it drops in from the pin (0.35 s power3.out) and swings like a damped pendulum (13°, about two visible swings, settled by 2.2 s), then sways ±1° while it's read and lifts away (0.3 s power2.in) before the picture leaves. The line sits on the tag in the heading font, italic (up to 9 characters on one line, longer lines on two at a smaller size). The template adds no words of its own. For December gift posts, gift guides, 'for her / for him' beats.",
    source: "December gift-guide and 'gift ideas' Reels / carousel templates with hanging paper gift tags (Edits / Canva holiday templates) — idea only, no stickers or layouts copied. Code is our own (CSS tag + a damped-pendulum rotation driven from one tween).",
    differsFrom: "overlay.tag — the Before/After tag is a flat label chip that slides into a corner; the gift tag is a paper tag on a string that hangs from a pin over the picture and swings to rest like a real tag (unlike text.poll or text.checklist, it carries one short line, not a sticker panel).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
    added: "2026-12-01",
  }),
  base("shot.fisheye", "Fisheye lens pop", "shot", "punchy", ["playful", "bold"], ["product", "detail", "place"], { recipe: "fisheye" }, {
    safe: "b.recipe = \"fisheye\" on a photo beat ≥ 2.2 s (shorter beats fall back to drift). The photo cuts in through a strong round fisheye bulge centred on the frame (the middle swells to ~2x, the edges squeeze in, a dark round lens rim) and the lens relaxes to a flat, true picture over 1.2 s (power3.out) while the camera pushes in slowly; on beats ≥ 3 s the bulge kicks back in (to 60%, 0.45 s power2.in) just before the cut. The product is shown true for the whole hold. Takes the beat's transition (scan, blackout, whip…) or a hard cut. An SVG displacement map drawn once on a canvas (deterministic), switched off while flat. One or two beats a video, for lively product and detail shots; on beat 0 frame 0 is the bulged frame.",
    source: "The Instagram Edits 'fisheye' video effect (one of the 25 effects added to Edits in 2026, with bounce and blackout) and the skate-video fisheye punch-in trend in Reels — idea only, nothing copied. Code is our own (canvas displacement map + feDisplacementMap).",
    differsFrom: "transition.zoom-through — zoom-through pushes the camera through the old picture into the new one; the fisheye pop bends the new picture itself with a lens bulge that relaxes to flat (unlike shot.droste or overlay.loupe, nothing is copied or magnified in a frame: the whole photo is warped and un-warped).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
    added: "2026-12-01",
  }),
  base("transition.scan", "Scanner pass", "transition", "lively", ["editorial", "minimal", "bold"], ["product", "detail", "place"], { transition: "scan" }, {
    safe: "b.transition = \"scan\" on any picture beat after the first (works after any shot). A bright scan line (a white core in an accent glow, with a soft light band trailing above it) travels down the frame over ~0.72 s, finishing on the beat; above the line the new picture is already there but 'just scanned' (mono, contrasty, a little bright), below it the old picture; once the line has passed the colour develops into the full photo (~0.5 s, power2.in). The line passes over the frame for 0.7 s only, after the old headline has left.",
    source: "CapCut / Edits 'scan' and photocopier-style transitions in current Reels templates (a light bar sweeps the frame revealing the next clip) — idea only. Code is our own (clip-path at the line + a gradient bar + a filter develop).",
    differsFrom: "transition.luma — luma lets the new picture burn through by its own brightness, all over at once; the scan reveals it behind one travelling light line, top to bottom, in a mono 'scanned' look that develops into colour (unlike the skewed brand wipe, there is no colour panel, and unlike transition.leak it is a hard line, not a soft glow).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
    added: "2026-12-01",
  }),
  base("text.echo", "Echo repeat", "text", "lively", ["bold", "editorial", "playful"], ["text"], { textFx: "echo" }, {
    safe: "b.textFx = \"echo\" on a top headline over a picture (not the first beat, not centred, low, stacked, typed or pinned cards, not on the scrapbook/zine/pastel paper styles). Once the line has landed it throws outlined echoes of itself (accent stroke, no fill, fainter each time; three on tall frames, two on square/wide) down the frame one line apart (0.6 s, expo.out, 0.07 s apart) while the solid line gives a small kick; they hold 0.7-0.9 s, then snap back up into the line and vanish (0.4 s, power2.in, last first). The solid line never moves, so it reads throughout. Needs ~1.9 s after the line lands: beats ≥ 3.8 s for a 3-4 word line (it skips itself on shorter beats). Best on one-line headlines.",
    source: "The repeated / echo kinetic-type text animation in Edits and CapCut text presets and current Reels title templates (a line repeats in outline and collapses back) — idea only. Code is our own (outlined clones of the line driven by yPercent).",
    differsFrom: "text.outline — outline lands the line as an outline and fills it in place; the echo keeps the solid line and throws outlined copies down the frame and pulls them back (unlike shot.stack or template.encore, the copies are a moving afterimage of the same line, not new words or a re-cut).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 9, trend: 8 },
    added: "2026-12-01",
  }),
  base("overlay.ribbon", "Gift ribbon and bow", "overlay", "calm", ["playful", "editorial"], ["product", "detail"], { ribbon: true }, {
    safe: "b.ribbon = true on a steady photo beat ≥ 2.6 s (drift, macro, snap, catalog-style cuts, spotlight, mirror, miniature, fisheye). The photo gets gift-wrapped: a satin ribbon in the accent (lighter sheen down its middle, darker edges, soft shadow) runs across the frame at ~58% height (62% on square/wide) from the left (0.55 s, power3.out), a second one rises from the bottom edge through the right third (74% across; its top end fades out from 31% height, below the headline), and a bow pops onto the crossing with a small twist (0.55 s, back.out(1.4)); the bow breathes while the shot holds and everything fades out (0.34 s ease-in) before the shot leaves. Under the words. For December gift posts, gift boxes and hampers; once or twice a video. It does cover a strip of the photo: keep it off beats where the product detail sits on those lines.",
    source: "December 'gift-wrapped' product reveals and gift-guide Reels / Edits holiday templates (a ribbon and bow over the product photo) — idea only, no stickers copied. Code is our own (two CSS gradient ribbons + an SVG bow).",
    differsFrom: "shot.unwrap — unwrap tears wrapping paper away to reveal the photo; the ribbon dresses the photo as a gift with a crossing ribbon and a bow that stay while it's seen (unlike text.gifttag, there are no words: it's a held overlay, not a hanging tag).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
    added: "2026-12-01",
  }),
  base("style.bauhaus", "Bauhaus blocks", "style", "lively", ["bold", "minimal", "editorial"], ["product", "place", "text"], { style: "bauhaus" }, {
    safe: "data.style = \"bauhaus\". A flat geometric poster look: on every photo beat ≥ 1.8 s three flat shapes in the accent, a deep accent and cream (circle, half-disc, bar / quarter-circle, upright bar, dot / square, half-disc, ring) slide in from the frame edges 0.12 s apart (0.6 s, power4.out; circles land with a tiny overshoot), sit mostly off-frame along the side and bottom edges (never in the headline band; the bottom ones sit below the caption band on 9:16), drift a couple of units while the shot holds and slide back out before the cut (0.3 s, power2.in); three layouts take turns so neighbouring shots never repeat. The kicker sits on a solid accent block, words slide in sideways out of their masks (0.7 s, power4.out), no wipes or grain. Brand fonts and colours only.",
    source: "Bauhaus / mid-century geometric poster aesthetics in current Canva and Edits graphic templates (flat circles, half-discs and bars framing a photo) — idea only. Code is our own (plain divs with border-radius shapes).",
    differsFrom: "style.zine — zine is a photocopy look (mono halftone photos, every word on a black label); bauhaus keeps the photos as they are and frames them with flat geometric colour shapes on the edges, with clean sideways word slides (unlike style.retro, no grade, stripes or offset shadows; unlike style.luxe, colour blocks instead of a hairline frame).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9 },
    added: "2026-12-01",
  }),
  base("transition.pass", "Lens pass", "transition", "lively", ["bold", "editorial", "playful"], ["product", "people", "detail"], { transition: "pass" }, {
    safe: "b.transition = \"pass\" on any picture beat after the first (works after any shot). The camera stays locked: a soft, dark, out-of-focus body in the brand ground (like an arm or a coat sweeping close past the lens; rounded, heavily blurred, a slight tilt) crosses the frame left to right in ~0.6 s, covering it completely on the beat; the old picture darkens as it comes, the new one is swapped in under the cover and uncovered in its own framing, coming out of the shadow (0.55 s). Nothing moves the pictures themselves, so it suits two photos framed alike (same product, same spot). Once or twice a video.",
    source: "The 'outfit change' / cover transition trend in Reels (Later, Instagram Reels trends, Nov 13 2026: camera locked in one spot, one simple movement swaps the look; https://www.later.com/blog/instagram-reels-trends) and the hand/body-swipe cover cuts in CapCut / Edits — idea only, no footage. Code is our own (one blurred gradient body in #wipes + brightness on the pictures).",
    differsFrom: "transition.whip — whip pans both pictures sideways on one blurred strip; the lens pass keeps the camera and both pictures still and only a dark out-of-focus body crosses in front (unlike transition.skew-wipe or transition.bars, there are no hard-edged brand panels, and unlike transition.blackout the frame is covered by a moving shape, not a dip).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
    added: "2026-12-01",
  }),
  base("transition.frost", "Frosted window", "transition", "calm", ["editorial", "cinematic", "minimal"], ["product", "place", "detail"], { transition: "frost" }, {
    safe: "b.transition = \"frost\" on any picture beat after the first (works after any shot). Over ~0.5 s before the beat frost creeps in over the old picture from the corners and edges along an uneven, crystalline front (seeded noise + distance from the middle) while the picture behind blurs, until the frame is iced over; the new picture is swapped in under the ice and the frost clears from the middle outwards (0.72 s, power2.out), like a breath on a cold window; the new photo sharpens as it clears and the headline waits ~0.45 s longer so it lands on a clear frame. The ice is the brand's ink colour with a cool tint and its own fine grain. For winter / December posts; once a video.",
    source: "Frost / freeze transitions and 'frosted window' winter edits in CapCut and Edits seasonal effects and December Reels templates (frost grows over the clip, a wipe clears it) — idea only. Code is our own (an SVG filter: two feTurbulence fields, a radial distance map and a moving alpha threshold).",
    differsFrom: "transition.luma — luma lets the new picture burn through by its brightness; the frost covers the old picture with an ice layer from the edges in and clears it from the middle out (unlike transition.ink or transition.burn, the cover is a translucent frost texture that comes and goes on both sides of the beat, not an edge that eats the old picture; unlike style.festive's snow, it is a one-off transition, not falling flakes).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9, trend: 8 },
    added: "2026-12-01",
  }),
  base("text.glass", "Frosted glass pane", "text", "calm", ["minimal", "editorial", "cinematic"], ["text", "product"], { textFx: "glass" }, {
    safe: "b.textFx = \"glass\" on a headline over a picture (not the first beat, not statement cards, not on the zine/scrapbook/pastel/retro styles). A frosted-glass pane (backdrop blur of the photo behind, a little darker, a light rim, soft shadow, rounded) slides up and clears into place just before the words (0.5 s, power3.out), the line lands on it as usual, and one sheen of light crosses the pane after the line has landed (1 s); the pane leaves with the card. Helps a line read over a busy or bright photo without a solid block. One or two lines.",
    source: "Glass / frosted text backgrounds in current Edits and Canva text styles and 'glassmorphism' Reels title templates — idea only. Code is our own (a backdrop-filter pane + a gradient sheen).",
    differsFrom: "text.highlight — highlight paints a solid marker stroke behind the emphasis word; the glass pane sits behind the whole line and shows the photo through it, blurred (unlike text.block, nothing wipes over the words, and unlike overlay.shade it is a small rounded pane, not a frame-wide gradient).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 8, trend: 8 },
    added: "2026-12-01",
  }),
  base("shot.dolly", "Dolly zoom (vertigo)", "shot", "lively", ["cinematic", "bold"], ["product", "place"], { recipe: "dolly" }, {
    safe: "b.recipe = \"dolly\" on a photo beat ≥ 2.4 s where the product stands clear of its background (a cut-out is made automatically from the photo, like the parallax lift; no clear subject → a drift). The photo and its cut-out start aligned and close (1.4x on the focus point); after 0.4 s the room falls away behind the product (the photo pulls back to 1.04x, power2.inOut) while the product itself keeps its size, so the space around it seems to stretch; 0.5 s before the shot leaves the product catches up with the room (0.42 s, power2.in) and the cut-out is dropped once both match. Set focusX/Y on the product. Once a video.",
    source: "The classic dolly-zoom / 'vertigo' camera move as used in product and food Reels and CapCut 3D zoom presets — idea only. Code is our own (two scale tweens on the photo and its own cut-out).",
    differsFrom: "shot.parallax — parallax drifts the cut-out and the photo slightly apart so the product floats nearer; the dolly zoom holds the product's size while the room behind it pulls far back, the vertigo stretch (unlike shot.macro, which pulls back on everything together, here product and room move against each other).",
    scores: { polish: 8, readability: 9, brand: 8, originality: 9 },
    added: "2026-12-01",
  }),
  base("shot.puzzle", "Jigsaw assemble", "shot", "lively", ["playful", "editorial"], ["product", "detail"], { recipe: "puzzle" }, {
    safe: "b.recipe = \"puzzle\" on a photo beat ≥ 3.4 s, not the first beat (frame 0 must be a picture). A hard cut to the brand ground; the photo's jigsaw pieces (3x4 on tall frames, 3x3 square, 4x3 wide, real interlocking tabs, seeded) fly in from around the frame with a small spin and a soft shadow, staggered, and land in place (0.6 s each, power3.out); the piece holding the focus point drops in last from above with a small overshoot (0.55 s, back.out). The seam shadows fade, the finished photo takes over and pushes in slowly; the headline waits 1.7 s. Set focusX/Y on the product so it is the last piece. Once a video.",
    source: "Puzzle-piece photo reveals in Canva and CapCut animation templates and 'the last piece' product reveal posts — idea only. Code is our own (per-piece clip-path polygons traced from shared seeded tab edges).",
    differsFrom: "transition.tiles — tiles flips a square mosaic from one picture to the next; the puzzle builds one photo from interlocking pieces that fly in from outside the frame onto the brand ground, the product's piece last (unlike template.dump, the pieces are parts of one photo, not separate prints).",
    scores: { polish: 8, readability: 8, brand: 8, originality: 9 },
    added: "2026-12-01",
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

/** The directory as the JSON file Pulse reads (src/motion-catalog.json): every item, retired ones marked. */
export function catalogJson(list = MOTION) {
  return JSON.stringify({ version: 1, count: list.length, items: list }, null, 1) + "\n";
}
