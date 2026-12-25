# Looks 84 Swiss grid and 85 Split-flap board (Video styles run 64)

Both new picture worlds (`data.look`), each tested on two Formats (tips list, problem → fix) × two unrelated brands (The
Enchanted Loaf demo on its cream kit and its dark kit; North Spoke demo with free Pexels photos kept outside the repo),
9:16 + 1:1, with a words-only beat WITHOUT a kicker in every test. Timings in the catalog `renderCost`.

## look.swiss-grid (`lib/swiss-grid.js`, world `swiss`, `window.PulseSwiss`)
- From the plan's §6.3 queue ("Swiss / International grid"). One off-white page on one modular grid (six columns with
  gutters inside TikTok-safe margins, twelve fields down), the grid drawn as faint hairlines the whole time.
- Each beat the photo stands in full colour in a hard rectangle spanning whole grid fields (cover-fitted to its own
  field); asymmetric layouts alternate. The line is set flush left, ragged right, large and tight in the brand's body
  font, each word rising out of its own masked line; the kicker small over a hairline rule; one signal-colour bar where
  the eye starts and a small signal square in a corner field.
- Camera/cut with a reason: the cut is a change of layout, not a wipe — the next photo fades up inside the last field,
  then the field's edges travel along the grid lines to the next layout while the grid lights up in a signal tint.
- Words-only: the line set larger across the grid, the signal colour filling one block of fields that slides a column.
- Found: the old field still showed beside the shrinking new one during the re-flow (a split screen for 0.5 s) → the old
  pane goes when the new photo is up, before the edges move; two text blocks overlapped for the layout check during the
  cut → old words hidden 0.1 s before the beat, new ones shown 0.08 s after; 9:16 margins widened to 120 px (TikTok edge).

## look.split-flap (`lib/split-flap.js`, world `flap`, `window.PulseFlap`)
- After the general grammar of mechanical split-flap boards. One dark board drawn on one canvas from timeline time: the
  line on rows of large hinged flaps (one character grid for the whole video, sized for the longest line; upper case in
  the brand's head font; the emphasis in the brand colour, >= 4.5:1), each flap riffling through 2–5 seeded characters
  (0.07 s a fall, the upper half folding over the hinge with a cosine squash and a shadow) as a wave left to right, row
  by row. The kicker on small flaps after a blinking status lamp.
- The photo on a picture panel of hinged strips (6 on 9:16, 7 on 1:1); every cut the strips fall one after another
  from the top, the old picture's upper half folding over each hinge onto the next; the picture pushes in slowly inside
  its panel; a faint sheen travels across the board's glass so no held beat freezes.
- Words-only: the strips fall to blank flaps (9:16: the panel gives way to more rows of flaps).
- Found: the first render failed no-freeze (a small blinking lamp changes too few pixels) → panel push-in + sheen; and
  lines-shown (the text reader got 17–50% of the spaced letters with a hard hinge through them) → a softer hinge, tighter
  cells, letters up to 0.66 of the flap; `look-stills --read` then reads every beat.
- Never invents board content: no destinations, times, gates, numbers or names; only the owner's kicker and line.
