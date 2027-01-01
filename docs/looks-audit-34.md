# Looks audit 34 (2026-12-31, Video styles run 69)

All 91 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo, photo,
a words-only text card without a kicker, photo, then the end card), as in audit 33:
- The Enchanted Loaf (1:1, tips list, Pulse Studio photos; cream ground #f6efe4, ink #33241b, rust accent #b5562b), all 91;
- a long-line sweep (9:16, Enchanted Loaf): photo lines of 16–17 words and a words-only statement of 19 words, all 91;
- North Spoke Cycles (9:16, problem → fix, free Pexels photos kept outside the repo; navy ground, light ink, #e4572e):
  the six newest Looks (runs 140–142) and their 16 nearest neighbours.

Specs keep `data.style` unset, as Pulse sends them.

## Result
- **All 91 distinct, none retired.** Pairs checked side by side:
  - scrapbook-70s vs ransom-collage / cut-paper / letterboard / front-page: tilted faded prints with black corners and
    punched label tape on a yellowed album page vs one paste-up of cut-out words over a brand circle vs torn paper strips
    with italic emphasis vs plastic letters in a felt board under a pegged print vs a newspaper page with a masthead.
  - marionette-stage vs cardboard-diorama / paper-theatre / shadow-theatre: rigs let down on strings that swing and settle
    in front of velvet drapes vs stand-up cards in a cardboard box moving in stop-motion vs a printed toy theatre with wire
    slides and footlights vs coloured shadow puppets on a lamp-lit screen.
  - torn-window vs cut-paper / engraved-documentary / silent-film: full sepia plates with a ragged hole torn through to the
    next vs pasted strips and torn photos vs black line engravings on foxed parchment vs title cards and toned film.
  - darkroom-print vs analog-film / letterboard / vhs-tape: a print developing in a rocked tray under a red safelight, then
    pegged on the drying line vs a film grade with a shade band vs a felt board vs a camcorder playback with a counter.
  - sky-collage vs cut-paper / frutiger-aero / golden-hour / ransom-collage: products cut out with a thick white scissor
    margin floating huge in a flat printed teal sky, the camera rising past paper clouds vs paper strips vs glossy grass and
    bubbles vs one evening sun vs pasted cut-out words.
  - word-props vs kinetic-type / letterboard / bold-minimal / showcase-3d: solid block letters standing on a table under one
    window light, toppled at the cut, the photo a framed print on the wall vs huge flat moving type vs felt-board letters vs
    flat planes and one hard window vs a real-3D gallery hall.
- **POV doodle and Pixel-art world, upright: a long words-only card ran out of its band** (the fault found when #70 and
  #71 were merged). A 16–19-word card stood eleven rows of capitals at the bold style's 14 units; the band grew to 90% of the
  height and the last row ("…INSIDE THE LOAF") still crossed the box's bottom border, below the 9:16 caption zone. Now the
  band stops at 70% (`lib/drawn-scene.js` titleBand), and `lib/sheet-fit.js` gives these cards a room of their own: inside
  the band, never below 65% of the height (1248 px), centred in the band instead of on the frame's middle (short cards hung
  in the band's lower half). The line only ever gets smaller. Checked on the Enchanted Loaf (19 and 13 words) and North
  Spoke (14 words).
- **sky-collage: the scissor-cut paper panel cut through the words.** Its corners came from even angles, so on a wide, low
  panel the long diagonals cut whole corners away: "ride" and "A dry chain wears" / "cassette" stood on the cut edge (North
  Spoke, 9:16). The words' panel now keeps its four corners (each nicked in by at most 4% of the short side) with one or two
  uneven straight cuts per edge (`panelCut`), and the words keep clear of the deepest nick. The photos' own scissor cut is
  unchanged.
- **mid-century: a long words-only card was never finished.** Its words pop in one per held drawing (2/12 s), so a 19-word
  card was still being set when the camera moved on ("inside the loaf" never showed). Past eight words, several words now
  pop in on the same drawing, so every line is set within eight drawings (1.3 s).
- Reader misses checked by eye and readable (by design or a reader limit): fast-cut (phrases), silent-film (title cards
  before the photo), scrapbook-70s (punched tape), ink-cartoon, neon-silhouette, chalkboard (an 17-word photo line still
  being written at 60%, as in audit 33), risograph (a words-only card's first and last rows offset past the colour block,
  dark on cream, readable), spiral-groove (a 19-word card in small type, audit 33's open item).
- Small text (< 28 px) only in the long-line sweep: gouache-poster, deco-poster and pop-halftone set a 17-word photo line at
  25–27 px. Pulse's planned lines are much shorter; kept as an open item with the other 16+-word fixed boxes.

## Checked in full renders
All render gates pass in all three (20 s videos, 9:16; times measured with other renders running alongside):
- pov-doodle, Enchanted Loaf, 19-word card: every row inside the band, 12.5 s per output second;
- sky-collage, North Spoke: every panel keeps its words, 19.1 s per output second (includes rembg cut-outs and its first
  model download);
- mid-century, Enchanted Loaf, 19-word card: every word set by 60% of the beat, 9.8 s per output second.

## Still open
- Lines of 16 words or more shrink to small type in fixed boxes (spiral-groove, mid-century's cartouche, iso-glow, woodcut,
  stained-glass, mid-century-tv, and now gouache-poster, deco-poster, pop-halftone at 25–27 px for 17-word photo lines).
- mid-century: a four-row words-only card in the cartouche touches the starburst on the left.
- neon-silhouette 9:16: a 17-word photo line of seven rows reaches the silhouette.
- analog-film's 16+-word photo lines past its shade band; chalkboard writes an 18-word card more slowly than the beat.
- A words-only stop for showcase-3d's hall; RTL mirroring of the newest Looks.
