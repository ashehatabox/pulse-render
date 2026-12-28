# Looks audit 26 (2026-12-24, Video styles run 37)

All 43 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo, photo,
text card, photo, then the end card) on two unrelated brands and two Formats: The Enchanted Loaf (1:1, tips list, Pulse
Studio photos) and North Spoke Cycles (9:16, problem → fix, free Pexels photos kept outside the repo). Stills at
other moments (`--at`) for the doubtful beats, then full renders of the five Looks that were fixed.

## Result
- **All 43 distinct, none retired.** Pairs checked side by side: cardboard-diorama vs pop-up-book / cut-paper (a box
  stage with stand-up cards vs an open book vs flat taped prints), editorial-paper vs front-page / poster-reel /
  bento-grid (one calm cream page with one big serif word vs a newspaper, colour posters, a tile grid), red-figure vs
  engraved-documentary (black vase with clay figures vs black line engraving on parchment), iso-glow vs showcase-3d /
  scifi-hud, mosaic vs pixel-world / risograph, arched-ornament vs memphis-80s / museum-catalogue.
- **cut-paper (fixed):** a four-line text card on square ran past the torn sheet behind it, so the last word ("taste.")
  printed over the photos below. The sheet now grows to cover the tallest centred words card (its layout box) with a
  margin, on every size.
- **kinetic-type (fixed):** `lines()` merged every word past the fourth row into the last row, so on 9:16 "IS THE USUAL
  CAUSE" at the 12-unit floor ran off the frame ("CAU…"). The card now tries 4, 5 and 6 rows and keeps the one with the
  biggest type that fits both the safe width and the band; it goes below the floor only when nothing fits, never off
  the frame.
- **neobrutalist-poster (fixed, open since audit 22):** the outlined statement numeral stood behind a tall word card and
  showed only as a sliver. It now gets its own room on the plane under the card (the card moves up, never under the
  kicker pill), smaller if it must, and is left out rather than half hidden.
- **ink-cartoon (fixed):** on square the line's column beside the panel was ~0.38 W and a 10-letter word ("Saturday's")
  set the whole line at the 41 px floor. The panel is a little narrower on square (0.42 W, was 0.46 W) and the line now
  grows to the widest word the box can hold (measured, up to 1.45×).
- **poster-reel cover (fixed):** the cover poster's shade was only ~0.3 dark where the 9:16 line sits (47–64 %), so cream
  words over a pale wall crossed by a bike frame were hard to read. The deep part of the shade now starts just above the
  line wherever the layout puts it (≥ 0.65 under every line, every size).
- Reader notes that are by design: fast-cut flashes one word at a time; silent-film shows each line on its own title
  card before the photo. Kickers of 24–27 px on square in about ten Looks (spaced capitals, decorative) stay as they are.

## Still open
- The 9:16 headline below 288 px Director-wide; captions with their own room per Look; RTL mirroring of the devices and
  the newest Looks; `keeps` for older Looks.
- pixel-world on square: a four-row headline fills most of the frame (keep lines ≤ 6 words there).
