# Looks 72 Paper theatre and 73 Pop-art halftone (Video styles run 56)

Both from the Video styles plan section 6.3 ("paper theatre" under explainer collage; the halftone pop comic from the
motion library's list), ideas only, each the whole video's picture world (`data.look`), tested on two Formats (tips
list, problem → fix) × two unrelated brands (The Enchanted Loaf demo on its cream kit; North Spoke demo with free Pexels
photos kept outside the repo), 9:16 + 1:1. Full renders: all gates pass (timings in the catalog `renderCost`).

## look.paper-theatre (`lib/paper-theatre.js`, world `toy`, `window.PulseToy`)
- One little printed toy theatre seen square on: a cream card proscenium with ink hairlines and hatched pilasters, a
  painted swag and tied curtains in the accent, a pill cartouche on the crown with the kicker, footlights flickering on
  seeded steps.
- Inside the opening: a backdrop wash with painted paper hills and a sun, a second wash dropped from the fly at the
  video's half, a raked floor in grooves, three pairs of cut-paper wing flats at three depths that scale by depth as the
  stage creeps in (parallax).
- Each photo a cut-out print with a pale deckled paper edge (`deckle()`), a stand and a slider wire, pushed on from a
  wing and pulled off to the other at the next cut while the next one slides in from the opposite side; a small hand
  bob while held (`bob(t)`, sines of the timeline time only).
- The line on the apron's title strip, emphasis italic in the darkened accent; a words-only beat is a playbill lowered
  from the fly (the strip shows three dots).
- 9:16 below the theatre (no words, under the apps' buttons): its printed base with three hatched niches and a row of
  cut-paper audience heads in silhouette, breathing.
- Found: the playbill was placed in frame coordinates inside the opening (it hung low and cut off) → opening coordinates;
  long kickers ran out of the cartouche on 1:1 → fitted.

## look.pop-halftone (`lib/pop-halftone.js`, world `benday`, `window.PulseBenday`)
- Each photo one big pop-art panel with a thick black border, painted once from the photo blurred to flat shapes: a black
  key plate in the shadows, solid accent in the dark middle tones, big regular accent dots sized by tone (`dotR()`), a
  finer 45° screen of a light pop colour in the light tones, bare paper in the highlights; a slow push into the dots.
- The line in comic capitals in a pale caption box with a hard offset shadow; the kicker in a jagged 12-point burst that
  pops once and breathes (scaled as a div wrapper: GSAP's origin on an SVG `<g>` in a hidden layer landed off).
- Every cut a dot swell: one pattern's circles grow until the frame is solid accent and shrink off the next panel
  (one proxy sets the radius).
- 9:16 under the panel (no words): a pop-colour strip with a dot screen and paper speed lines.
