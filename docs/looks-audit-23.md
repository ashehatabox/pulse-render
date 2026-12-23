# Looks audit 23 (Video styles run 25, 2026-12-23)

All 26 Looks were shown the same five beats (a photo with a kicker and an emphasis word, a five-word photo line, a
words-only statement, a photo with a kicker, a short closing line) on the Enchanted Loaf photos (1:1) and on the
North Spoke demo brand (9:16). Stills of every beat in every Look came from `scripts/look-stills.js` (PR #69's tool,
run from a local copy); the Looks whose stills looked wrong were then rendered in full.

**Spec note:** a test spec must not name `data.style` next to `data.look`: the spec's style wins over the Look's own
(src/looks.js), so cut-paper printed light words on its light paper. Pulse already drops the mood's style when it picks
a Look (`drawScenes` in pulse's motion-directory.server.ts), so live videos weren't affected.

## Result: all 26 kept, none retired
Every Look on the same beats is still clearly its own picture world. Closest pairs, checked side by side:
- **engraved-documentary vs museum-catalogue:** both parchment pages with a framed plate beside a serif line on
  square. They stay apart by what the photo becomes (a hatched line engraving with one red spot colour against a plain
  photo plate), and they still differ with the colour taken out. Kept; the Director should not put them in
  neighbouring videos of one brand.
- **ink-cartoon vs pov-doodle / neobrutalist-poster:** ink-cartoon turns the photo itself into a flat-tone cel;
  pov-doodle draws a doodle room around an untouched photo; neobrutalist keeps the photo and builds bordered cards.
  Kept.
- **blueprint-explainer vs designed-board / video-essay:** line work on a drafting sheet vs pinned prints on a board vs
  annotated photos on grid paper. Kept.

## Fixed
- **pixel-world, 9:16:** the dialogue box started at 8.5% of the height while the headline starts near 9%, so the
  kicker and the first row sat on the box's top border. The box now starts at 4.5% and runs 33% of the height.
- **pixel-world, square:** a long line without a kicker (24+ characters) took three rows and reached the box's bottom
  border; it now gets the tall box like a kicker line. A words-only beat's three-row statement reached the bottom
  border too: its box is taller (76%) and the set drops under it.
- **designed-board, square:** a four-line card from the row above hung into the next station (rows were 0.92 of a
  frame apart). Square/wide rows now sit 1.02 frames apart, so no cut-off card peeks in.

## Seen, not this lane's to fix
- liquid-glass (and 3D showcase) skip a words-only beat: the previous line stays up. PR #69 fixes this on the spec
  side (`lendPhotos`: a text card borrows a neighbour's photo).
- neobrutalist-poster on 9:16 fills the top 60%; the lower part is plain dotted paper (room for captions, a little
  empty).

## Render cost (local, 2 CPUs)
liquid-glass 1:1 21.4 s in 172 s (8.0 s per output second); pixel-world 1:1 314 s (14.7), 9:16 17.8 s in 481 s
(27.0, still over the 2× budget: agency-only as catalogued).
