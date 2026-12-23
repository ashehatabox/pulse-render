# Looks 24 Engraved documentary and 25 Blueprint explainer

Video styles run 23 (motion library run 97). Both are Look worlds: the Look sets `data.lookWorld`, the world hides the
Director's pictures and headline cards and plays the whole video in `#fx` (z 6). Words are only the owner's; neither
adds a number of its own.

## Engraved documentary (`look.engraved-documentary`, world `engrave`, `lib/engraved-doc.js`)

- A book of plates on old parchment (the brand's light colour toward a warm paper, seeded foxing, laid lines).
- Every photo is a **line engraving**, CSS only: the grey photo multiplied by two `repeating-linear-gradient` hatch
  families (28° for the mid-tones, a crossing −52° family that only shows in the shadows), thresholded with a static
  `contrast(16)`, inked in the brand's darkest tone with a `lighten` layer and multiplied onto the paper. The lines
  thicken where the photo is dark, like a line screen.
- **One spot colour:** the hero (a soft oval round the focus point) is printed a second time in a deep red pulled from
  the brand accent, over its own paper, behind a static radial mask. It is the only colour in the video.
- Plates in a double rule with a hatched band; the kicker as a small-capitals title line; the caption under the plate
  in the head font, `*emphasis*` italic in the spot colour. 9:16 adds a wordless oval vignette of the hero enlarged.
- Piece by piece: page printed over the old one in 7 stepped bands, plate in 12 steps, caption word by word, the
  spot colour last (on `beat.stress.at` when given). Statements are title cards between rules.

## Blueprint explainer (`look.blueprint-explainer`, world `blueprint`, `lib/blueprint.js`)

- A drafting sheet per beat: the brand's deepest tone toward blueprint blue, fine and coarse grids, a border with
  margin ticks, a title block (brand name + the owner's kicker).
- Every photo becomes **line work**: the grey photo colour-dodged by a blurred negative of itself (edges only),
  inverted, its black turned clear (luminance to alpha), over the grid.
- Plotted left to right behind a pen; dimension lines with arrowheads and extension lines (no figures); a detail
  circle in the accent round the focus point with a leader to the lettered callout. The next sheet opens out of the
  last detail circle. A wordless detail view shows the focus point enlarged 2.3× in its own circle (blur scaled by
  the zoom, or the dodge cancels and no lines show). The line work's black is turned clear by an SVG colour matrix
  (luminance to alpha), so no blend with the sheet is needed. A sheet that opens out of a circle must stay hidden
  until its opening starts, or it shows through that circle on the sheet before it.

## Tested

Two Formats × two unrelated demo brands (The Enchanted Loaf photos from Pulse; North Spoke Cycles from free Pexels
photos kept outside the repo), 9:16 and 1:1. Scores and render costs are in the catalog entries.

Neither declares `keeps` yet (they hide clips like the other picture worlds), so the picker keeps them off clip,
compare and Arabic videos. High-key photos (white trays, bright walls) make heavier line work in the blueprint; very
dark photos print as dense hatching in the engraving — both still read as the style.
