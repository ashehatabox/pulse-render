# Looks 46 Cave painting and 47 Duotone opening (Video styles run 39)

Both are Look worlds (`data.lookWorld`) that hide the Director's pictures and headline cards and draw the whole video
themselves in `#fx` (z 6), like the other picture worlds. Neither declares `use.captions` yet.

## look.cave-painting (`lib/cave-wall.js`, world `cave`, `window.PulseCave`)
- One long limestone wall: a seamless stone tile (periodic value noise, so the repeat has no seam) painted once at
  half size and repeated along a strip one frame wide per beat. At every cut the camera trucks along the wall to the
  next painting; the old ones stay where they were painted.
- Each photo is painted once into two canvases multiplied onto the rock: a charcoal outline (Sobel of the photo's
  light, broken by stone noise) and the pigment (value only, cut at the photo's own percentiles into charcoal, red
  ochre and yellow ochre from the accent; the lightest part is bare rock; an irregular fading edge, never a frame).
- Laid as made: outline drawn on left to right, then the pigment blown on from the focus point (stepped circle clip).
- One fire for the whole video: a warm pool and a dark falloff flickering on seeded steps 12×/s (`fireAt(t)`).
- Words in charcoal on the lit stone (≥ 7:1); emphasis on a red-ochre smear; kicker in spaced dark-red capitals.

## look.duotone-opening (`lib/duotone-cut.js`, world `duo`, `window.PulseDuo`)
- Exactly two colours, the brand accent and its darkest tone, pushed to ≥ 4.5:1. The ground swaps on every cut.
- The photo cut to two levels once (blur, threshold at the median of its middle, blur the mask, cut again) inside a
  shape that changes every beat (band, circle, slab, half ellipse).
- Everything on 24 fps steps; hard cuts with a two-frame inverse flash; heavy upper-case line, emphasis reversed.
- 9:16 keeps the lower part clear (room for captions later).

Checked on two Formats (tips list, problem → fix) × two unrelated brands (The Enchanted Loaf, North Spoke Cycles),
9:16 and 1:1. Tests: test/look-cave-duotone.test.js.
