# Looks audit 33 (2026-12-25, Video styles run 65)

All 85 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo,
photo, a words-only text card without a kicker, photo, then the end card) on two unrelated brands and two Formats,
plus a third brand kit, then a fourth sweep of long lines:
- The Enchanted Loaf (1:1, tips list, Pulse Studio photos; cream ground #f6efe4, ink #33241b, rust accent #b5562b);
- North Spoke Cycles (9:16, problem → fix, free Pexels photos kept outside the repo; navy ground, light ink, #e4572e);
- The Enchanted Loaf's older dark kit (9:16, #33241b ground, cream ink, pale amber #d99a4e);
- **new this audit:** a long-line sweep (1:1, Enchanted Loaf): photo lines of 16–17 words and a words-only statement of
  18 words, to find Looks that drop or spill words. Pulse's own lines are mostly much shorter (its attention check calls
  six words on a photo "wordy"), but text cards between photos can run to a dozen words.

Specs keep `data.style` unset, as Pulse sends them, so each Look's own card style applies (a spec with
`style: "editorial"` overrides the Look's style and showed cut-paper's words white on cream — a test mistake, not a fault).

## Result
- **All 85 distinct, none retired.** Pairs checked side by side:
  - swiss-grid vs bauhaus-grid / editorial-paper / poster-reel / bold-minimal: full-colour photos cropped to grid fields
    with hairlines always on vs b&w prints in circles and squares with triangles and a rolling circle vs one cream sheet
    with a big serif word and a rounded panel that splits vs a new poster genre per line vs solid brand planes with one
    hard-edged window.
  - split-flap vs letterboard / receipt-flipbook / ascii-type: hinged flaps riffling on a dark board, the photo on
    falling strips vs plastic letters in a felt board under a pegged print vs 1-bit thermal strips on a counter vs a
    photo printed in characters under a cursor.
  - lowpoly-world vs pixel-world / showcase-3d / iso-glow: a 240 px software-3D world with fog and billboards the camera
    orbits vs a flat side-scroller with a dialogue box vs a real-3D gallery hall vs a lit isometric night world.
  - contour-map vs op-art / spiral-groove / blueprint-explainer / oscilloscope: layer tints and contours with a lettered
    grid vs bending parallel hairlines vs one wound spiral vs white line work on a blue sheet vs a phosphor beam.
- **Words dropped from long lines (four Looks).** A Look that sets its own words cut the line at a fixed word count:
  - **kinetic-type** kept 9 words ("LET IT COOL BEFORE YOU CUT IT — THE"), **bold-minimal** 10, **neobrutalist-poster**
    12 words and 5 rows of nine letters ("…CUT IT — THE"), so a twelve-word statement lost "the crumb is still setting".
    The caps are gone (24 words); the rows widen before the rest is merged into the last one, and the type shrinks to fit.
  - risograph, liquid-glass and showcase-3d had caps of 14 words; raised to 24 (their fit already shrinks the type).
  - kinetic-type also merged everything past its row limit into one long last row ("RUNNING FOR MONTHS") and held the type
    at an 8-unit floor, so a long statement ran off the frame. It now tries up to eight rows and is never set larger than
    its fit. bold-minimal's rows widen (more words a row) until five hold the line, with a 4.5-unit floor at five rows.
- **pov-doodle, square:** a four-row headline ("STEAM FOR THE FIRST TWENTY MINUTES") stood its last row on the comic
  panel, white on the cream print. The band now grows one row (~0.12 H) as pixel-world's dialogue box did in audit 27.
- **iso-glow, square:** a words-only statement kept the photo line's narrow column and came out at photo-line size over an
  empty world; it now takes the upper left above the platform (0.56 W × 0.3 H).
- **illuminated-page:** a words-only page held its text to three lines, so on 9:16 a ten-word statement sat small in the
  top third of its ruled block; it may now take five lines.
- **receipt-flipbook:** its kicker shrank to 26 px with a stepped-down photo line (under 28 px); its floor is now 2.7 u.
- Reader misses checked by eye and readable (by design or a reader limit): fast-cut (phrases), silent-film (title cards
  before the photo), shader-worlds and constructivist-montage (a short line mid-cut), mid-century, stained-glass,
  ransom-collage, cave-painting. showcase-3d still sits out videos with a text card.

## Checked in full renders
kinetic-type (1:1, Enchanted Loaf, cream kit): every line whole, all render gates pass, 7.7 s per output second (measured
with stills running alongside). pov-doodle (1:1): the four-row headline inside its band, all gates pass, 8.5 s per output second.

## Still open
- Lines of 16 words or more shrink to small type in several Looks with a fixed text box (mid-century's cartouche, iso-glow,
  woodcut, spiral-groove, stained-glass, mid-century-tv's screen). Pulse's lines are short; if longer cards appear, give
  those Looks a statement layout of their own.
- analog-film's photo lines of 16+ words run past its shade band; chalkboard writes an 18-word card more slowly than the
  beat at 60%.
- A words-only stop for showcase-3d's hall; the 9:16 headline below 288 px Director-wide; RTL mirroring of the newest Looks.
