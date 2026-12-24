# Looks 58 Spiral groove and 59 Gouache poster (Video styles run 47)

Both from plan section 6.3 photo treatments (engine scout 2026-12-24 run 44: the "spiral groove" variant of minimal line
art and the mid-century gouache travel poster), each the whole video's picture world (`data.look`), tested on two Formats
(tips list, problem → fix) × two unrelated brands (The Enchanted Loaf demo, North Spoke Cycles demo with free Pexels
photos kept outside the repo), 9:16 + 1:1 (full renders) and the other shape of each brand (stills).

## look.spiral-groove (`lib/spiral-groove.js`, world `groove`, `window.PulseGroove`)
- One sheet of paper. Each photo drawn by ONE continuous spiral r = s·φ/2π wound out from the focus point inside a round
  disc (s = disc / 100), painted once per pixel: the line's half-width follows the photo's darkness, so up close only
  rings, from further back the picture. Ink ≥ 9:1 on the paper.
- An accent pen dot winds it out (radius ∝ √time, an even pen speed); the next disc grows over the last, so every cut is
  the next spiral; a thin accent ring closes the disc; a slow push into the rings while it is read.
- Words-only beats: an even faint groove fills the frame behind a round paper label with the line inside (fades out
  under the next disc rather than popping off).
- Found: at disc / 140 the groove read as a plain grey photo at phone size; disc / 100 keeps the picture and shows the
  line. Files are big (26 MB for 24 s 9:16 at draft) because of the fine rings.

## look.gouache-poster (`lib/gouache.js`, world `gouache`, `window.PulseGouache`)
- A run of posters on one wall. Each photo painted once in five flat opaque coats (cut at the photo's own quantiles,
  specks merged by three 5×5 majority passes), dry-brush edges from streak noise along one brush direction, a fixed
  grain, no outlines or gradients. The palette turns warm → cool halfway (amber from the accent the only warmth).
- Five stacked coat canvases (coat k covers shapes k or darker): darker coats sway further, soft parallax with no gaps.
- Every cut the next poster is painted over the last coat by coat, light to dark, the palest last; the old title stays
  until the new band covers it (first render: 0.45 s of empty band).
- Title in upper case in a deep band (≥ 7:1), emphasis in the warm coat (≥ 4.5:1). Words-only: a sun-disc poster.

Neither declares `use.captions` (both set their own line; the 9:16 lower third stays free); both `use.keeps: ["words"]`.
