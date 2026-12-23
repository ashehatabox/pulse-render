# Looks and shots (Video styles plan E5 + the render side of E11)

Every video = **Look** (visual and editing grammar) × **Format** (story structure) × **Content** (the brand's own
material). Looks are named only by their visual grammar, never by an industry or subject.

## The Look layer (`data.look`)

`src/looks.js` expands `data.look` (a registered id from `LOOKS`, or an inline object) into plain spec fields before
the template is filled (`buildProject` → `applyLook`). Fields:

| Field | Becomes | Notes |
|---|---|---|
| `style` | `data.style` | only when the spec sets none |
| `ground` | `data.ground = { shader }` (WebGL, `lib/gpu-ground.js`, CSS fallback) or a vendor layer placed `under` | `"glowfield"` or an E1 vendor name, or `{ shader \| vendor, amount, speed, vars }` |
| `layers` | appended to `data.layers` | E1 vendor layers (vignette, grain-overlay, …) |
| `stock`, `cadence`, `air`, `realism` | `data.shotBible.*` | the Look's camera grammar; light, weather and weight stay the brain's |
| `captionSkin` | `data.captionSkin` | read by E4 |
| `transitions` | each picture beat's transition (2–3 allowed, `"dissolve"` = plain) | others replaced in turn |
| `recipes` | beats with recipes outside the list become `drift` | drift/statement/footage/hero/end always allowed |
| `pacing` | `data.lookPacing`; `lookProblems(spec)` lists beats outside it | never retimes beats |
| `typePair` | brand fonts only when the brand has none | the brand's fonts always win |

| `film` | `data.film = { grain, flicker, weave }` | the Director's film layer: tiled grain re-placed 12×/s (overlay blend, over words too), a 12 fps exposure flicker, a gate weave of the graded picture wrappers |

**Looks in `LOOKS` (run 80, drafts — not in the catalog yet, so Pulse's picker can't choose them):**
`kinetic-type` (style bold, clean digital, 30 fps, no haze or handheld, whip/zoom cuts, recipes wordmask/snap/behind/punch,
beats 1.2–3 s) and `analog-film` (style cinematic, tungsten-500 stock, 24 fps, air 1, realism 2, vignette + film layer,
dissolve/leak/burn, recipes rack/dolly/filmstrip, beats 2.4–5 s). A Look gets its catalog entry (kind `look`,
`use: { look: id }`) only when its 20–30 s showcase scores 8+ in 9:16 and 1:1 on two unrelated brands and two Formats.

**The Look reaches every picture (run 80):** the stock grade is now one CSS filter on a wrapper round every picture
(`.lookgrade`, or added to the treatment wrapper), not only on drift beats with a `beat.shot`; the shot layer skips its
own grade then (`ctx.graded`). Whole-frame patterns (list-panel, layer-buildup) draw their own copies of the photos:
the Director builds the treatment filter without wrappers and hands the patterns `paint(node)` (treatment + grade).

## The shot layer (`data.shotBible`, `beat.shot`)

Contract from pulse `shot-bible.ts`: `data.shotBible = { stock, light: { setup, side }, air, weather, cadence, realism,
weight }`, `beat.shot = { size, lens, move, why, cues }`. `templates/director/lib/shot-layer.js` (`PulseShot`) reads
them on **drift** beats with a photo (other recipes keep their own motion; a beat without `shot` keeps the old drift):

- **lens** → crop round the focus point (24 ≈ the whole photo … 200 ≈ 2× crop); from 85 mm a softened copy of the photo
  with a radial mask keeps the focus point sharp (depth blur grows with the lens). A size alone picks its lens.
- **move** → one of the 22 named moves, sized by the lens (long lenses travel less) and always kept inside the photo
  (tested at every lens and focus point): hold, push-in, pull-back, dolly-zoom, pans, tilts, pedestal-up, arc, orbit,
  crane, rack-focus (whole frame soft, focus pulls onto the subject), macro-detail, speed-ramp (with motion blur),
  scale-reveal, spotlight (the rest darkens), follow, handheld; overhead/drone/pov push in (only used on material shot that way).
  `why` is written on the wrapper as `data-why`.
- **stock** → one grade (CSS filter) for the whole video; **light** → one fixed light/shade layer for the whole video
  (side + setup: window, practical, split, low-key, rim/backlit, blinds gobo, golden hour, moonlight, sodium,
  fluorescent, gels, flash, overcast, studio) that never moves with the camera — the continuity lock;
  **air** 1–3 → haze from the lit side, kept off the focus point.
- **cadence** 24/12 → the move advances in 1/24 or 1/12 s steps (30 = smooth); **weight** heavy → a damped landing bump,
  light → a slow float; **realism** 1–2 → handheld drift and an off-centre frame.

Test (run 77, Enchanted Loaf photos, 9:16): the same five beats with two shot bibles (tungsten + practical light from
the left + haze + 24 fps + heavy + realism 2, vs clean digital + blinds from the right + 30 fps) — clearly different
pictures, each move visible and matching its reason. Look test on an unrelated demo brand (bike workshop, Pexels
photos, 1:1): glowfield ground, vignette, minimal style, transition whitelist, a recipe outside the whitelist turned
into a drift. Render cost locally (2 CPUs, draft): 6.3–9.5 s per output second (the plain Director ≈ 6.4).

## Picture treatments (E17 batch 1)

`data.treatment` (or a Look's `treatment`) re-draws every photo and clip of a video in one print or sensor grammar.
One per video (continuity lock), built by `templates/director/lib/treatment.js` as one static SVG filter on a wrapper
round each picture (the wrapper keeps the picture's track z-index and is shown only while its picture is on screen).

| kind | options | what it does |
|---|---|---|
| `gradient-map` | `palette: "brand"` (default) \| `"iron"`, `amount` | brightness through a ramp: the brand's dark colour → accent → (light colour, 20% toward the accent), or the iron heat-camera ramp |
| `dither-1bit` | `cell` 2–6 (px per dot at 1080 wide, default 3), `amount` | one-bit ordered (8 × 8 Bayer) dither in the brand's dark and light colours |
| `riso-2ink` | `grain` 0–1 (default 0.5), `amount` | two spot inks over paper (the brand's light colour): accent plate for mid-tones, dark plate for deep shadows, each posterised and out of register (fixed for the video), static ink pinholes |

Brightness goes through a contrast curve first, so pale kitchen-counter photos still carry a picture. The constants
(iron stops, Bayer matrix, riso plate offsets) are ported from Lemo-Opuscar's MIT demo code (see `vendor/NOTICE`);
the map of all 99 Lemo-Opuscar styles onto Looks is in `docs/lemo-opuscar-map.md`.

## Looks 1–2 catalogued (run 81, 2026-12-19)

- **look.kinetic-type**: Look field `type: "slam"` → `data.typeCard = "slam"` → `templates/director/lib/type-card.js`
  replaces the kicker + headline card on every beat with a big centred word stack (12–22 units, ≤ 8 characters a line
  on 9:16 / ≤ 10 on square, the emphasis word on an accent block), words slammed in 0.11 s apart; photo beats get a
  55% brand-ground plane so the photo is an insert. Words leave 0.8 s before the next picture (its dissolve) or 0.42 s
  before a card.
- **look.analog-film**: Look field `shade: "deep"` → `data.lookShade = "deep"`: the deeper top band (#shade2) under every
  line over a photo, a heavier head (700) and 10.5 units on square; with a Look the cinematic scope bars are in place on
  frame 0.
- Showcases (local, two unrelated demo brands, two Formats each): kinetic-type = problem → fix list (Enchanted Loaf 9:16)
  and pain point (North Spoke 1:1); analog-film = day story with a shot bible (Enchanted Loaf 9:16) and process speedrun
  (North Spoke 1:1). Scores and render cost are in each catalog entry.

## Looks 3–4: paper worlds (run 82, 2026-12-21)

Both add a Look field `world`, which the worker turns into `data.lookWorld`. A world covers the pictures with its own
layer in `#fx` (z 6) for the whole video (like list-panel), drops the top/bottom shade (`.look-paper`) and skips the
brand wipe; cards stay on top, the end card covers the world. The Look's grade reaches the world's photo copies
through `paint`. Recipes, stickers and transitions under the world are covered, so both Looks whitelist only drift.

- **`look.cut-paper`** (`world: "collage"`, `templates/director/lib/paper-collage.js`, style scrapbook, stock
  faded-print, cadence 12): one sheet of brand-tinted paper; each photo beat tears its photo out as a taped print
  (seeded torn clip-paths, a cream torn backing, a crisp offset shadow made of the backing's shape — no blur filter,
  which tripled render time in the first test) and slaps it onto a pile in stop-motion (`ease: "steps(4)"`), then
  breathes in held steps. One torn accent block hops at every cut. Statement beats get a torn sheet of the brand
  ground behind their words (in 0.44 s before the beat, stepped out with the words).
- **`look.hand-drawn`** (`world: "drawn"`, `templates/director/lib/hand-drawn.js`, style editorial with the words in
  the brand's ground colour, 8.6 units on 9:16): a dotted sketchbook page; each photo beat draws a marker frame (four
  overshooting strokes, one path each — dashes restart at every subpath), shows the photo in three held steps and
  circles the focus in the accent. Frame, photo edge and loop boil: three seeded versions swapped 12 times a second
  from one clock proxy (`floor(t · 12) mod 3`). Between two photo beats a slanted marker scribble covers the frame and
  is pulled away (stroke-dashoffset L → 0 → −L). Statement beats get a boiling accent underline.

Tests: `test/look-worlds.test.js`.
