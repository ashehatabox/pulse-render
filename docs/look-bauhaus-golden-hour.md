# Looks 80 Bauhaus grid and 81 Golden hour (Video styles run 62)

Both from the Video styles plan section 6.3 (photo treatments: "Bauhaus"; drawn scenes / queue: "folk horror: one warm
light", "dusk silhouette", taken toward golden-hour backlit photography), ideas only, each the whole video's picture world
(`data.look`), tested on two Formats (tips list, problem → fix) × two unrelated brands (The Enchanted Loaf demo on its
cream kit and its dark kit; North Spoke demo with free Pexels photos kept outside the repo), 9:16 + 1:1, with a
words-only beat WITHOUT a kicker in every test (audit 32's lesson). Timings in the catalog `renderCost`; all render gates
pass on the five full renders.

## look.bauhaus-grid (`lib/bauhaus.js`, world `bauhaus`, `window.PulseBauhaus`)
- One off-white sheet with a faint modular grid (6 / 8 / 12 columns). Each beat one composition of the three primitives:
  the photo printed once as a hard black-and-white print in a circle or a square (alternating, `frameOf()`), a right
  triangle in the accent, a thick black bar, a small striped counter circle (hue + 150°) rolling along its grid line,
  a thick rule, the kicker after an accent square, the line flush left.
- Every cut a grid shift: parts slide off along rows or columns only (`slideOf()`), one flat band (accent / ink, with the
  grid and a paper circle on it) sweeps across, the next composition slides in part by part.
- Words-only: the line large over a big accent circle that drifts along its row (`wordsCircle()` keeps it under the words).
- Found: the first cut overlapped the old and new words and the band was a thin strip → exits end before the cut and the
  band covers the change; a held words-only beat was flat → the circle drifts; the print's lights were the paper colour,
  so a white-wall photo had no edge → lights a shade under the paper; 9:16 kicker 4 u; 1:1 line allowed 4 lines.

## look.golden-hour (`lib/golden-hour.js`, world `dusk`, `window.PulseDusk`)
- One evening: a painted sky (deep blue-violet to amber), one low sun on the horizon as the only light, each photo under
  the horizon graded once as a backlit picture (shadows toward the sky, lights toward amber with highlights rolled off,
  the sun's bloom on its side, a soft top edge into the far hill line), grass blades in silhouette at the foot swaying
  on 12 steps a second, the line in the dark upper sky.
- The light falls with a reason (the day ends as the story ends): the sun sinks, a night layer deepens, stars come out
  off the words. Every cut a dip into the grass (it rises over the frame, the photo changes, it falls back).
- Words-only: open sky over the far hills, a haze band and the sun's path on the fields.
- Found: a white-wall photo washed out under the bloom → highlights rolled off and the bloom weaker on lights; the
  words-only beat's lower half was a flat slab → hills fade into lit fields with haze and the sun's path (a striped
  path read as a ladder → one soft blurred beam); 9:16 line base 8.2 u (serif on a photo-lit sky).
