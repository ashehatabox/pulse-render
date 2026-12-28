# Looks 78 Tarot card and 79 Psychedelic poster (Video styles run 60)

Both from the Video styles plan section 6.3 (framing devices: "tarot card"; photo treatments: "60s psychedelic"), ideas
only, each the whole video's picture world (`data.look`), tested on two Formats (tips list, problem → fix) × two
unrelated brands (The Enchanted Loaf demo on its cream kit and its dark kit; North Spoke demo with free Pexels photos kept
outside the repo), 9:16 + 1:1. Timings in the catalog `renderCost`; all render gates pass on the four full renders.

## look.tarot-card (`lib/tarot.js`, world `tarot`, `window.PulseTarot`)
- One dark cloth table under a lamp (woven texture, a warm pool flickering on seeded steps 8×/s, `flicker(t)`), the deck
  fanned face down under the card on 9:16, stacked beside it on square and wide.
- Each beat one tall card: stock, ink edge, gilt inner border, corner stars, the brand's initial in the top cartouche
  (never a number), the photo printed once in four flat block tones with ink contours and an accent hatch inside an
  arched window, the kicker in spaced capitals, the line on the lettered title panel (emphasis italic in the accent).
- While read: the card breathes, the print pushes in, one glint runs over it.
- Every cut a deal and turn: the next card slides in face down from the deck (gold lattice back with the initial), lands
  on the last one and is turned face up by a 2-D squash. A words-only beat: a drawn sun emblem in the window.
- Found: square title text was small → base 5.4 u.

## look.psychedelic-poster (`lib/psychedelic.js`, world `psych`, `window.PulsePsych`)
- One field of wavy concentric bands in four saturated colours turned round the accent's hue, painted once round the
  picture and turning slowly; two palettes swapped at every cut.
- Each photo posterised once into four flat colours with ink contours inside a melting blob that ripples on 12 steps a
  second (`ripple()`, `blobPath()`), outlined in ink and a light pop ring.
- The line in swollen lettering: cream with a heavy ink outline, each word bulging in the middle (`bulge()`), letters
  swaying on 12 steps a second, on a dark puddle (words ≥ 12:1); the kicker on an ink pill.
- Every cut a melt-swirl: the blob spins down, a ring opens from its centre, the next blob spins up, letters pop in.
- Found: on 9:16 the blob's ring touched the line box and on square the box overlapped the blob → layouts moved and
  tested with the ripple's peak (×1.18); the kicker was small → 3.3 u.
