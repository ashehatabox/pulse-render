# Looks 44 Watercolour storybook and 45 Embroidery hoop (Video styles run 38)

Both are whole-video Looks from the Video styles plan, section 6.3. They are named by their visual grammar only and
work for any brand: both were checked on The Enchanted Loaf (bakery photos) and North Spoke Cycles (free Pexels photos
kept outside the repo), with two Formats (tips list, problem → fix), in 9:16 and 1:1.

## look.watercolour (`lib/watercolour.js`, world `wash`, `window.PulseWash`)
- The whole video is one sheet of cold-press paper (the brand's light tone, always light; tooth painted once).
- Each beat the owner's photo is painted once, at build, into four canvases: a pencil underdrawing (Sobel edges,
  broken by noise), a light wash, a body wash (pools by value only, so the hue stays the photo's own) and a last pass
  with pigment gathered at the pool edges and granulation. Every wash is multiplied onto the paper colour and cut by one
  ragged, round-cornered edge with a darker rim where the water stopped. The plan's p5.brush note asked for a lighter
  wash than per-frame brushes: this is it, nothing is repainted per frame.
- The painting is laid in the order it is made: pencil draws on left to right, then the washes land light to dark.
- The cut is wet: the old painting blurs and fades while a soft accent bloom spreads where the next is laid.
- The line is lettered on the paper (serif, ≥ 9:1); the emphasis sits on a painted accent swash; the kicker in spaced
  pencil capitals. Words-only beats: large lettering over a wide swash.
- Lesson: posterising each colour channel on its own gives olive and cyan fringes; posterise the value and keep the
  hue, and never let a wash reach full density, or it reads as a filter instead of paint.

## look.embroidery (`lib/embroidery.js`, world `hoop`, `window.PulseHoop`)
- The whole video is one piece of linen (a plain weave painted once in a light tone from the brand).
- Each beat a wooden embroidery hoop (two rings, grain, brass screw, a shadow on the cloth) holds the owner's photo in
  cross-stitch: painted once as a regular grid of X stitches in the photo's own colours, posterised like a thread
  chart, the linen showing between the arms.
- The rows are sewn top to bottom in stepped bands while a needle runs back and forth along the working row; the hoop
  then breathes slowly. At the cut it slides off to the left and the next one slides in from the right onto fresh linen.
- The line is sewn on a cotton tape (dark thread serif, a running-stitch border in the accent thread, the emphasis in
  accent thread with a satin bar); the kicker is a woven tag sewn onto the tape's top edge.
- Layout: 9:16 hoop over tape; square hoop centred over a full-width tape; 16:9 hoop left, words right.

Both declare `use.page: "light"`, `use.keeps: ["words"]` and no `use.captions` (voice captions would sit over their
own line area).
