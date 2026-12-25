# Looks 42 Mosaic and 43 Arched ornament (Video styles run 36)

Both are whole-video Looks from the Video styles plan, section 6.3. They are named by their visual grammar only and
work for any brand: both were checked on The Enchanted Loaf (bakery photos) and North Spoke Cycles (free Pexels
photos kept outside the repo), with two Formats (tips list, problem → fix), in 9:16 and 1:1.

## look.mosaic (`lib/mosaic.js`, world `mosaic`, `window.PulseMosaic`)
- The whole video is one tiled wall: irregular stone tiles in the brand's darkest tone on a light grout bed, painted
  once into a canvas at build.
- Each beat, the owner's photo is painted once into a canvas as irregular four-sided tesserae (a jittered grid; each
  tile takes the photo's own colour, posterised, with a bevel light), framed by an accent row and a light row.
- The tiles are set in 3 × 3 clusters outward from the focus point; at the cut they are lifted in a sweep from the left.
- The line is cut into a light marble plaque (dark serif, emphasis in the darkened accent); the kicker sits on an
  accent tile chip. Words-only beats get a large plaque.
- Lesson: a child with `visibility: visible` shows through a parent set to `visibility: hidden`. Hide a group that holds
  a painted canvas with `opacity` (or `display`), not `visibility`.

## look.arched-ornament (`lib/arched-ornament.js`, world `arcade`, `window.PulseArcade`)
- One symmetrical night wall: the brand's darkest tone pulled toward a night blue, a fixed lattice of eight-point stars
  in thin gold lines (the accent pulled toward gold), flat gold domes along the top.
- Every photo stands in the same pointed arch (CSS `clip-path: path()`), with a double gold outline, finial and spandrel
  stars, a slow push and a lamp glow in its crown.
- Each cut is a pair of ornamented doors clipped by the arch that close over the photo and open onto the next one.
- The line is in a gold-edged pointed cartouche below the arch (square: beside it); the kicker sits above in spaced gold
  capitals. Words-only beats keep the doors shut with the line large over them.

Neither declares `use.captions` (voice captions would sit on their own line area) or `use.page` (both are dark).
Both declare `use.keeps: ["words"]`.
