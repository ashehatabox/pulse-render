# Looks 74 Letter board and 75 Art Nouveau poster (Video styles run 58)

Both from the Video styles plan section 6.3 (layout Looks: a physical sign as the whole picture world; framing devices:
"art nouveau frame"), ideas only, each the whole video's picture world (`data.look`), tested on two Formats (tips list,
problem → fix) × two unrelated brands (The Enchanted Loaf demo on its cream kit and its dark kit; North Spoke demo with free
Pexels photos kept outside the repo), 9:16 + 1:1. Full renders: all gates pass (timings in the catalog `renderCost`).

## look.letterboard (`lib/letterboard.js`, world `felt`, `window.PulseFelt`)
- One felt letter board in a thin wooden frame on the brand's wall (plaster in the brand ground, window light drifting
  across it, the camera breathing in 1.035× over the video).
- Every line is set in loose plastic letters on a monospaced cell grid (`setLine()`), rows snapped to the felt's ribs: white
  letters, the emphasis word's letters in the accent (lightened to ≥ 3.2:1 on the felt), the kicker a smaller accent row
  on top. Punctuation right after an emphasised word stays on that word (found: "LINEN ," split onto two cells).
- At each cut the old letters drop out of their grooves in a seeded order and the new ones pop in one by one.
- Each photo an instant print with a white border clipped by a wooden peg to a string above the board (9:16) or beside it
  (1:1, 16:9), swaying on its peg (`sway(t)`, timeline time only), dropped at the cut while the next swings in.
- A words-only beat pegs a kraft tag with the kicker in place of the print.
- 9:16 below the board (no words): a ledge of loose letters lying on their sides, a dado rail and panelling.
- Found: a condensed system font failed the HyperFrames lint (`font_family_without_font_face`) → Arial / DejaVu Sans.

## look.art-nouveau (`lib/art-nouveau.js`, world `nouveau`, `window.PulseNouveau`)
- One decorative poster on parchment in a double contour frame: a big halo disc (rings, 24 petal segments, a ring of dots)
  turning slowly, two whiplash vines with breathing leaves up both sides (`vine()`), and on 9:16 a frieze of tall lilies
  over a gold tile band (no words).
- Each photo in a round-topped window (`archPath()`), toned toward the poster (desaturated, warm, paper multiply), with a
  slow push toward the focus.
- The line on a rounded lettering panel with a gold inner rule, the kicker in spaced capitals between fleurons, the
  emphasis italic in the accent (≥ 4.5:1 on the panel).
- Every cut a petal wipe: the next picture opens as a pie sweeping round the halo's centre (`pie()`) while the halo
  steps a petal. A words-only beat fills the window with a flat panel and the line large; the panel holds the kicker.
- Found: the 1:1 window covered the halo (narrowed); a long kicker ran out of the 1:1 panel (wraps now); the words-only
  panel showed a lone dash (kicker only now).
