# Look 26 Ink cartoon

Video styles run 24 (motion library run 98). A Look world: the Look sets `data.lookWorld = "ink"`, the world hides
the Director's pictures and headline cards and plays the whole video in `#fx` (z 6). Words are only the owner's.
(This run also built an engraved documentary; it was dropped because run 97 had built one in parallel.)

## How it works

- One comic panel per beat on a flat ground with a flat disc and band.
- The **photo itself becomes the cel** (one SVG filter per panel): blur + a morphological opening (erode then dilate)
  turns texture into flat shapes; brightness is mapped onto five flat brand tones (ink → accent → paper) with
  discrete transfer tables; outlines come from a Laplacian of the **flat fills** (so only borders between shapes get
  a line, never photo texture), thresholded, thickened and pushed by low-frequency noise so they run uneven. The noise
  seed cycles through three drawings, a new one every 1/12 s (the boil).
- Panel: thick ink border with uneven corners and a long flat 45° shadow (box-shadow steps). Caption box with its own
  long shadow, head font 800 upper case, `*emphasis*` on an accent block; kicker on a tilted ink tag.
- Everything moves on 12 fps steps (`steps()` eases): the push, the slam of each panel, the caption pop. Cuts: three
  thick speed strokes for three 1/12 s frames.

## Tested

Two Formats (ranked list, problem → fix) × two unrelated demo brands (The Enchanted Loaf photos from Pulse; North
Spoke Cycles from free Pexels photos kept outside the repo), 9:16 and 1:1. Scores and render costs are in the catalog
entry. Bright, low-contrast photos come out mostly in the two light tones (still readable as the product); the cel
filter runs every frame (the boil), so this is the heaviest CSS Look so far (≈1.4–1.7× a plain Director video).

It declares no `keeps` yet, so the picker keeps it off clip, compare and Arabic videos.
