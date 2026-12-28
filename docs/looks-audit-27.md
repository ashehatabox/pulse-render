# Looks audit 27 (2026-12-24, Video styles run 41)

All 49 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo,
photo, text card, photo, then the end card) on two unrelated brands and two Formats: The Enchanted Loaf (1:1, tips
list, Pulse Studio photos) and North Spoke Cycles (9:16, problem → fix, free Pexels photos kept outside the repo).
Then the two fixed Looks again in the other shapes (EL 9:16 / NS 1:1 stills) and a full 1:1 render of each.

## Result
- **All 49 distinct, none retired, none under 8.** Pairs checked side by side: watercolour vs picture-book / ink-cartoon
  (soft painted washes with ragged edges on paper vs a drawn page with framed photos vs flat comic panels), embroidery vs
  mosaic / pixel-world / cardboard-diorama (cross-stitch in a round hoop on linen vs set stone tiles vs a pixel
  side-scroller vs a box stage), cave-painting vs red-figure (charcoal and ochre on a firelit stone wall vs clay figures
  on a black vase with Greek key), duotone-opening vs risograph / bold-minimal (two flat colours swapping at the cut vs
  halftone in two inks on grid paper vs solid planes with full-colour photos), ascii-type vs pixel-world /
  receipt-flipbook / scifi-hud (photos printed out of mono letters on a dark page vs a pixel world vs a dithered till
  strip vs a console), marquetry vs mosaic / cut-paper / duotone-opening (four wood veneers in a lacquered panel vs
  tiles vs torn prints vs flat colour shapes).
- **pixel-world (fixed, open since audit 24):** on square a six-word headline in bold capitals ("STEAM FOR THE FIRST
  TWENTY MINUTES", four rows) printed its last row over the dialogue box's bottom border and the billboard. The box now
  grows by one row (~0.12 H) for each row past three (at most two rows) and the set moves down by half of that, so the
  billboard still shows its photo. The row count is the same estimate the 9:16 band uses (about 11 capitals a row); a
  wider brand font can get a little more room than it needs (North Spoke's Inter), never less.
- **receipt-flipbook (fixed):** the same four-row line on square ran onto the dashed rule under it. Measured once at
  build, the line steps down until it ends above the rule (never under 2.8 units).
- Reader notes that are by design: fast-cut flashes one word at a time; silent-film shows each line on its own title
  card before the photo. Reader misses checked by eye and readable: cinemagraph beat 1 (small serif over the cookie
  tray), cave-painting's text card (charcoal on stone), ligne-claire and mid-century beat 2 on 9:16. Kickers of 23–27 px
  on square in about a dozen Looks (spaced capitals, decorative) stay as they are.

## Render cost (s per output second, 1:1, this container)
See the catalog entries; pixel-world and receipt-flipbook were re-rendered after the fix (numbers in the status log).

## Still open
- The 9:16 headline below 288 px Director-wide; captions with their own room per Look; RTL mirroring of the devices and
  the newest Looks; `keeps` for older Looks.
- ascii-type on 9:16 leaves the lower third as plain page (room for captions later); a pale wall photo prints as a dense
  block of letters, so the bike reads mostly from its outline.
