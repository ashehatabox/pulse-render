# Looks 38 Cardboard diorama and 39 Editorial paper (Video styles run 34)

Two whole-video Looks from the Video styles plan section 6.3, both CSS/SVG (no WebGL), both deterministic.

## look.cardboard-diorama (`lib/cardboard-diorama.js`, world `carton`, `window.PulseCarton`)
The whole video plays in one open cardboard box seen from the front, a shoebox stage: corrugated kraft walls in
perspective, the cut front edge with its flutes, one warm lamp from the upper left. Each beat is a little scene in the
box: a painted backdrop flat (three seeded kinds), the photo on a white-bordered standee (thickness, folded foot,
shadows on floor and back wall, kicker on masking tape), a cut-out ground row in front of the foot, and the line
hand-lettered on a kraft sign hung on two strings. Stop-motion on twelve steps a second: the set boils, signs sway,
the standee pops up in four drawings, the sign drops in on its strings. Every cut is a plain cardboard flat slid
across the opening by hand. Words-only beats: a bigger sign in the middle of the box.

- Differs from pop-up-book (an open book in CSS 3D, hinged layers, a turning leaf, smooth motion), cut-paper,
  picture-book, shadow-theatre, mid-century-tv.
- Scores 8/8/8/9, hook 8 (two Formats: tips list, problem -> fix; two brands: The Enchanted Loaf, North Spoke Cycles;
  9:16 and 1:1). Cost 12.9 s per output second on 9:16, 11.7 on 1:1 (plain Director 9.6-10.2).
- Fixed after the first render: the sign dropping in showed above the box on the table during the cut (the scene
  layer is now clipped to the box opening); the lower floor was empty (a ground row in front of the standee).

## look.editorial-paper (`lib/editorial-paper.js`, world `folio`, `window.PulseFolio`)
One cream sheet for the whole video on one fixed editorial grid: dot grid, crop marks, a seeded barcode that encodes
nothing, a mono strip (brand, kicker on an accent pill, "02 / 05" counter) over a hairline rule, ONE big serif word
(the emphasis word, else the longest), the whole line in bold sans with the emphasis in italic serif in the accent,
and the photo in a rounded panel. Smooth expo motion: at every cut the old panel splits down the middle and its
halves slide apart while the new photo rises into the slot; the big word and the line's words slide through masks;
the pill grows, the counter rolls, the rule redraws.

- Differs from front-page (a new newspaper page per beat that spins in, halftone photo), poster-reel (a new poster
  genre per line, hard cuts), video-essay, museum-catalogue, bento-grid.
- Scores 8/8/8/8, hook 8 (same two Formats and brands, 9:16 and 1:1). Cost 11.3 s per output second on 9:16, 9.5 on
  1:1.
- Fixed after the first stills: a long kicker's pill ran into the counter (the strip now drops the brand name when
  the longest pill can't fit); the sans line was small on 9:16 and square (larger base size).

## Still open
- Voice captions: both Looks keep to videos without a voice until each has its own caption room (no `use.captions`).
- RTL: neither Look mirrors its layout for Arabic yet.
