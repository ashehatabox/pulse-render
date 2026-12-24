# Looks 68 Constructivist montage and 69 Oscilloscope trace (Video styles run 54)

Both from the Video styles plan section 6.3 candidates ("Constructivism poster vs industrial-poster" from the motion
library Next steps; "Oscilloscope art: a phosphor beam drawing the subject as one continuous vector line, faint graticule,
afterglow"), ideas only, each the whole video's picture world (`data.look`), tested on two Formats (tips list, problem →
fix) × two unrelated brands (The Enchanted Loaf demo on its cream kit; North Spoke Cycles demo with free Pexels photos
kept outside the repo), 9:16 + 1:1. Full renders: all gates pass (see the catalog `renderCost` for timings).

## look.constructivist-montage (`lib/constructivist.js`, world `constr`, `window.PulseConstr`)
- One cream paper (fibre painted once, under the posters), three inks only: the brand's darkest tone, the accent as the
  signal, the paper. No symbols, slogans or emblems of any movement or state: geometry, the owner's photo and words only.
- Each photo beat a poster built on ONE diagonal axis that flips side every beat (−7° / +7°): a big accent circle off
  centre, an ink wedge from a top corner pointing at the product (`data-why`), the photo printed once as a hard
  black-and-white plate in a tilted ink frame with an accent offset shadow, the line in heavy upper case on a slanted ink
  bar (emphasis in the signal lifted to ≥ 4.5:1), the kicker on a paper tag along the axis, three thin rules.
- Motion along the axis: the bar slides in on its own axis, the wedge thrusts, the circle grows, the print drifts, the bar
  creeps (no frozen hold). Every cut a diagonal push (old out along its axis, new in from the other end).
- Found: the words faded in after the bar had already carried them in (a flicker) → the words ride in with the bar; the
  9:16 kicker's turned box rose above 288 px → moved to 19.6%; a full-frame fibre canvas on top was read as covering the
  text (layout `text_occluded`) → painted under the posters; the first wedge looked like a stray stick under the bar →
  moved to a top corner, pointing at the circle and the product.

## look.oscilloscope (`lib/oscilloscope.js`, world `scope`, `window.PulseScope`)
- One dark instrument: a rounded CRT screen with a dotted 10 × 8 graticule and a ticked centre cross (no figures) in a
  bezel; the phosphor is the brand accent lifted until it glows (≥ 7:1).
- Each photo is read once at build: a 170 px grey crop at the focus, Sobel edges weighted toward the middle (the subject),
  the strongest 11% thinned and chained nearest-first into one beam path (blanking on jumps), short runs dropped, runs
  smoothed. Drawn as SVG (glow + core strokes, `stroke-dashoffset`) while a beam dot rides the head of the trace
  (`getPointAtLength`); then a hot refresh dash keeps travelling it while it is read, and the trace zooms in slowly.
- The kicker as a channel tag ("CH1 ▸ …", never a figure), the line typed word by word on the readout. Every cut a sine
  sweep across the screen while the old trace decays. Words-only beats: a slow 3:2 Lissajous figure.
- Found: the first 9:16 render failed `no-freeze` (0–3.3 s: only the thin refresh dash moved) → a slow 1 → 1.07 zoom per
  beat and a longer refresh dash; the refresh dash showed the next picture whole at the cut before it was drawn → hidden
  until the draw ends; busy backgrounds (a kitchen) drowned the subject → edges weighted toward the focus and runs under 6
  points dropped; pixel staircases → two smoothing passes.

Neither declares `use.captions` (both set their own line; the 9:16 lower third stays free); both `use.keeps: ["words"]`.
