# Looks 8 and 9: Video-essay collage and Documentary

Video styles plan §3, run 18 of the motion library (2026-12-23). Both are Look worlds: `data.look` sets
`data.lookWorld`, the world draws every beat in `#fx` (z 6) and the Director's own pictures and headline cards are hidden.

## look.video-essay (`lib/video-essay.js`, world `essay`, `window.PulseEssay`)
- One composed frame per beat on brand-tinted grid paper; hard cuts with a 0.32 s push.
- Words in the brand's body font at 800 (dark ink on the paper), kicker in the accent; `*emphasis*` gets a marker band.
- Photo beats: a tilted white-bordered print, a hand-drawn loop round the focus point; every second photo beat a
  2.2× magnifier of the focus point on a leader line.
- `beat.chart` (E8 contract: `kind` count | bars | compare | line, `items [{label, value, text}]`, `highlight`, `source`):
  drawn in reading order, figures exactly as `text`, the highlighted item circled, the source line under it.
- `beat.map` (`kind` pin | route | area, `places`, `source`): a schematic only (no coordinates yet) — named stops on a
  route in travel order, or one circled pin. Never a real map's look.
- Pure helpers for tests: `layout`, `palette`, `loop`, `bars`.

## look.documentary (`lib/documentary.js`, world `doc`, `window.PulseDoc`)
- Every photo full frame under the Look's one grade; moves in a fixed order push → drift → hold, each with a
  `data-why`; 0.9 s cross-fades ending on the beat.
- Lower third: drawn accent rule, spaced-capital kicker, the line at 600 over a soft shade to the frame's foot;
  9:16 bottom at 64% (1229 px), square/wide 88%.
- Statements are quiet intertitles in the head font on the brand ground.
- Pure helpers: `move`, `camera`, `third`.

Tests: `test/look-essay-doc.test.js`.
