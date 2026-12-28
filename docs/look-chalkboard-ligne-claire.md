# Looks 33 Chalkboard sketchnote and 34 Ligne claire album (Video styles run 30)

Both from the Video styles plan section 6.3 ("Whiteboard, sketchnote, chalkboard, chalk pastel" and "Ligne claire").
CSS/SVG only, deterministic (seeded paths, the timeline only), brand colours through the palette functions.

## look.chalkboard — `data.lookWorld = "blackboard"` (`templates/director/lib/blackboard.js`, `window.PulseBlackboard`)
- One classroom board for the whole video: board tinted from the brand's deepest tone toward slate, a seeded dust
  texture painted once into a canvas, a wooden frame (accent toward brown) with a chalk ledge.
- Every beat the board is written anew: the photo pinned in colour with two accent magnets, the kicker in a chalk box,
  the line written word by word in the brand's head font through one SVG chalk filter (`#bbChalk`), the emphasis in
  coloured chalk (the accent lifted until it reads on the board) with an underline, then an arrow to the photo, a
  star and a wave.
- Between beats a felt eraser sweeps the board in three passes; the old writing fades a third per pass and each pass
  leaves a faint smear that stays.
- Statements: big chalk words in a rough box with two coloured stars.
- Layout: 9:16 line 0.178–0.298 H, photo 0.32–0.63 H; square/wide photo left (40 / 38 % of the width), words right.
- No `use.captions` (voice captions would cross the photo).

## look.ligne-claire — `data.lookWorld = "clair"` (`templates/director/lib/ligne-claire.js`, `window.PulseClair`)
- The video is a comic album page: cream page on a dark table, panels pencilled in from the start, 3 wide panels a
  page on 9:16, 2 on square/wide.
- Each beat inks the next panel in reading order: border ruled, the photo first as clean line art (`#lcLine`), then the
  flat colours laid in under the line (`#lcFill`: blur, erode+dilate opening, eight even steps per channel, lines from
  a five-step grey; one even line, never boiling).
- The line in a pale yellow caption box top left (upper case, body font), the kicker in a small accent box bottom right.
- The camera glides down the page to each panel (`cameraY`), a full page is covered by the next sliding in.
- Render cost: the photo copies are composited layers (`will-change: transform`), the line-only copy is hidden once
  the colour is in, and panels two beats old are hidden, so only the panels on screen are filtered.
- No `use.captions`; `use.page: "light"`.

## Tests
`test/look-chalk-clair.test.js`: layouts in the frame and inside the 9:16 band, reading order, seeded rough paths,
palette contrast, wiring, determinism, catalogue entries.
