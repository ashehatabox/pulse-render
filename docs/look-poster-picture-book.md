# Looks 10 and 11: Neobrutalist poster and Picture book

Video styles plan §3, run 19 of the motion library (2026-12-23). Both are Look worlds: `data.look` sets
`data.lookWorld`, the world draws every beat in `#fx` (z 6) and the Director's own pictures and headline cards are hidden.
Visual rules were read from HyperFrames' frame presets (blockframe / broadside / coral and daisy-days, Apache-2.0) as
ideas only; no preset file or wording is copied and every colour comes from the brand.

## look.neobrutalist-poster (`lib/poster-block.js`, world `poster`, `window.PulsePoster`)
- One poster per beat on an off-white dotted sheet. Every atom: a thick border in the brand's darkest tone (pushed
  toward black) and a hard offset shadow of the same tone; square corners, no blur, no gradient.
- Atoms: a tilted candy plane (accent tints in turn), the photo card, the line UPPER CASE in a white card (`*emphasis*`
  on an accent block), the kicker in a tilted label pill, a ten-point star sticker, a giant numeral (the beat's number,
  or the owner's `beat.count`, two digits) as a front sticker on photo beats and outlined behind statement cards.
- Motion: atoms stamp in from their own shadow, 0.065 s apart; a diagonal-stripe block slams across every cut.
- Pure helpers: `palette`, `star`, `layout`, `rows`.

## look.picture-book (`lib/picture-book.js`, world `book`, `window.PulseBook`)
- One continuous storybook page: pastel sky, sun, drifting clouds, two hills, little flowers; flat fills, soft charcoal
  outlines that boil (three seeded versions, 8 swaps a second from the timeline time).
- Photo beats: a rounded card with a pastel header cap; the line in a rounded caption card in the head font, the kicker
  in a badge pill. Statements: a big caption card on the sky.
- Beats turn like pages: a 2-D squash closing to the left edge and opening from the right.
- Calm (fits S26 calm mode, bedtime and children's Formats). Pure helpers: `palette`, `wob`, `layout`.

Neither Look declares `keeps` yet, so the picker keeps them off clip, compare, slides, story and right-to-left videos.
Tests: `test/look-poster-book.test.js`.
