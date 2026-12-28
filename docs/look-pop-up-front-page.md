# Looks 31 Pop-up book and 32 Front page (Video styles run 28)

## look.pop-up-book (`templates/director/lib/pop-up-book.js`, world `popup`, `window.PulsePopup`)
One open book on a dark brand-tinted table, built in real CSS 3D (one perspective camera, the book tilted
back 52 degrees on 9:16, 56 on square and wide). Accent cover, cream pages with a printed hairline frame,
a gutter shade, italic page numbers (the only figures) and an accent ribbon bookmark. Each beat is a
spread with three hinged paper layers: the photo printed on white card at the back (it swings up from
lying flat, fading in), a die-cut strip of scalloped hills in two accent tones, and a paper card at the front
with the line and an accent tab for the kicker. Standing, every card leans back exactly as far as the
book is tilted, so it faces the camera square: the photo is undistorted and the words are flat and
sharp. Cards are placed in screen terms (`layout()` solves the hinge line on the page by bisection,
`standing()` projects it back for the tests). Between beats the cards fold flat (front first), a blank
leaf turns over the spine and the next spread pops up. Statements: one big paper card with the line.

## look.front-page (`templates/director/lib/front-page.js`, world `press`, `window.PulsePress`)
Every beat is one front page of the brand's own paper on newsprint: masthead = the brand's name, a
dateline strip with only the issue number ("No. 01") and the web address, the line as the headline,
the photo as a black halftone with the kicker as its caption, and columns of grey type bars (never
words: no invented news, no dates, no prices). An accent pencil loop is drawn round the emphasis word.
The next page spins in over the last (two and a half turns from the middle, scale 0.04 to 1) and lands
a degree askew while the old one darkens. Statements: the headline takes the photo's place.

## Notes
- Both build every move as plain timeline tweens: no `tl.call` callbacks and no yoyo (a seek must
  stay pure). Harness tip: `page.evaluate("tl.seek(t)")` returns the timeline, which Playwright tries
  to serialise and hangs on; use `void tl.seek(t)`.
- Neither sets `use.captions`: voice captions would sit on the pop-up's line card and over the front
  page's caption and columns. Both carry `use.page: "light"` and `use.keeps: ["words"]`.

## Tested (local renders, two Formats x two unrelated brands)
| Showcase | Scores hook/read/brand/orig/polish | Render (s per output s) |
|---|---|---|
| pop-up-book 9:16 Enchanted Loaf tips list | 8/9/8/9/8 | 10.3 |
| pop-up-book 1:1 North Spoke problem -> fix | 8/8/8/9/8 | 8.7 |
| front-page 9:16 Enchanted Loaf tips list | 8/9/8/9/8 | 9.6 |
| front-page 1:1 North Spoke problem -> fix | 8/8/8/9/8 | 9.6 |
Plain Director on these containers: 9.6-10.2 s per output s (runs 98-101).
Fixes after the first renders are listed in each catalog entry's `TESTED` note.
