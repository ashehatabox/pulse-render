# Looks 62 Cloisonné and 63 Ransom-note collage (Video styles run 50), and hand-drawn's cut gaps

Both from plan section 6.3 (cloisonné among the photo treatments [PPPP]; "ransom-note collage" among the explainer
collages; ideas only), each the whole video's picture world (`data.look`), tested on two Formats (tips list, problem → fix)
× two unrelated brands (The Enchanted Loaf demo on its cream kit; North Spoke Cycles demo with free Pexels photos kept
outside the repo), 9:16 + 1:1.

## look.cloisonne (`lib/cloisonne.js`, world `cloison`, `window.PulseCloison`)
- One dark velvet ground, one round medallion in a conic gold rim. Each photo is painted once into six enamels (fixed
  k-means, the brand accent seeded as one, chroma ×1.7 like glass), cells smoothed by two 5×5 majority passes.
- Wires: a soft mask of every cell border (two 3×3 box blurs at cell size, read back bilinearly) gives a rounded gold
  wire 5–7 px wide on 1080 px: dark at its foot, bright on its crest. The first try (a 1-cell edge test) gave thin dark
  lines that read as a posterised photo, not enamel.
- Each beat: copper and bare wires, then the enamels poured light → dark in four steps, then one polish sheen. Every cut a
  coin turn (out to 90°, in from −90°); the words leave 0.5 s before it.

## look.ransom-collage (`lib/ransom-note.js`, world `ransom`, `window.PulseRansom`)
- One crumpled sheet (26 soft creases + grain, painted once). Each beat: a flat accent circle, the photo cut out by hand
  with a paper margin, a halftone and a grid patch, the kicker on a label-maker strip, and the line as cut-out word labels
  (paper, type, case and turn change word by word; the emphasis always heavy capitals on the accent paper; every label
  ≥ 4.5:1). Pieces land on twos; every cut sweeps the paste-up off in four steps.
- Found: a trailing "." or "," after the emphasis came out as a label of its own; punctuation now stays on its word. 46
  thin creases read as scratches, 26 wide faint ones as crumpled paper.

## Hand-drawn's cut gaps (audit 29)
- The 1:1 tips render failed `no-gaps` (empty page 20.03–20.23 s) and noted `no-blinks` at 12.03 / 16 s. Now the last
  drawing stays until the end card covers it, a drawing before a words-only beat is rubbed out on threes while the
  statement comes in, and the drawing after one is drawn 0.45 s before the cut (its frame first, the photo in by the cut);
  the statement's accent stroke leaves as that photo arrives. Same render: all gates pass, no blinks.

Neither new Look declares `use.captions` (both set their own line; the 9:16 lower third stays free); both
`use.keeps: ["words"]`.
