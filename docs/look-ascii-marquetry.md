# Looks 48 ASCII type picture and 49 Marquetry (Video styles run 40)

Both are Look worlds (`data.lookWorld`) that hide the Director's pictures and headline cards and draw the whole video
themselves in `#fx` (z 6), like the other picture worlds. Neither declares `use.captions` yet.

## look.ascii-type (`lib/ascii-type.js`, world `ascii`, `window.PulseAscii`)
- One dark page of monospaced type: the brand's darkest tone near black, its light tone as the ink, the accent lifted
  to 4.5:1.
- Each photo is turned once at build into characters chosen by **shape**, not by a brightness ramp: every cell reads
  the photo's light in six zones (2 × 3) and takes the glyph whose own six-zone ink is nearest. The glyph atlas is
  measured from DejaVu Sans Mono bold at build; edges print as `/ \ | _ ( )`. A tone curve puts the photo's median
  at 0.35 so a bright photo is not a wall of dense letters; the brightest 3.5% prints in the accent.
- The picture prints row by row under an accent block cursor; the line is typed after a `> ` prompt; every cut is hard
  with a three-frame scramble of the old picture's glyphs (a second canvas painted once with seeded glyphs).
- Typed letters appear by **opacity**, never `visibility`: a child set visible shows through its hidden page.
- Idea: the Codrops shape-aware ASCII renderer (scout 2026-12-23 run 27), no code copied.

## look.marquetry (`lib/marquetry.js`, world `inlay`, `window.PulseInlay`)
- Lacquered walnut panels; the panel sheet is painted once at half size without a repeat (a tiled sheet showed seams).
- Each photo cut once into four pieces by its own light (30/55/78 percentiles, masks blurred and cut again), each a
  veneer with its own grain direction: walnut, a veneer dyed in the brand accent, oak, maple. One 1024 px grain sheet
  per veneer, so the picture shows no tile seam. Dark seams on every edge; a maple stringing line frames it.
- Pieces laid in darkest first, then a lacquer gleam; every cut slides the next panel in from the right and pushes the
  old one off into shade (an overlay's opacity: a GSAP `filter` tween from none rendered black frames).

Checked on two Formats (tips list, problem → fix) × two unrelated brands (The Enchanted Loaf, North Spoke Cycles),
9:16 and 1:1. Tests: test/look-ascii-marquetry.test.js.
