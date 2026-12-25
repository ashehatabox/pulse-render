# Looks 56 Woodcut print and 57 Illuminated page (Video styles run 46)

Both from plan section 6.3 (woodcut beside engraved / dry-ink; the illuminated-manuscript framing device), each the whole
video's picture world (`data.look`), tested on two Formats (tips list, problem → fix) × two unrelated brands (The Enchanted
Loaf demo, North Spoke Cycles demo with free Pexels photos kept outside the repo), 9:16 + 1:1.

## look.woodcut-print (`lib/woodcut.js`, world `relief`, `window.PulseRelief`)
- One dark printer's bench. Each photo carved once: black masses where dark, bare paper where light, white gouge lines
  in the mid-tones along one direction bent by the photo's large shapes (they follow the forms) and wider where lighter;
  strong outlines stay ink; grain and speckle in the ink; a ragged block edge. One colour block (accent as printing ink)
  under the key round the subject's mid tones, a little off register.
- Each beat shows the carved block first (pale cut wood, inked relief, mirrored), then the print is pulled: the sheet
  appears along a diagonal peel line with a paper curl. Every cut the next block; no dissolve.
- Words set under the print in black ink (≥ 7:1 in every brand tested), emphasis reversed out of the colour block
  (≥ 4.5:1). Words-only beats: big type in a carved double border, with a slow push (the first render's no-freeze gate
  failed on the held statement without it).
- Fixes after the first render: block and curl set their visibility to `inherit`, not `visible` (a child's `visible`
  showed later beats' blocks over earlier ones); the sheet sits above the block (the peel showed the block, not the print).

## look.illuminated-page (`lib/illuminated.js`, world `vellum`, `window.PulseVellum`)
- One vellum page a beat. The photo a flat tempera miniature (colour levels, a little more colour, thin inked outlines)
  in a burnished gold frame with a blue band of gold dots; a vine border down the outer margin.
- The line is the page's text (iron-gall ink ≥ 7:1), its first letter a gilded initial (blue on gold ≥ 4.5:1) standing
  before the text, emphasis rubricated red (≥ 4.5:1), the kicker a red rubric.
- Each page illuminated in order: vine draws on, frame set and miniature laid in from the top in six steps, initial set
  with a sheen over all the gold, text written line by line. Every cut the old page goes pale and the next is illuminated.
- Fixes after the stills: words-only pages put the initial before the text (above it read as a separate letter), the
  vellum mottling is smooth noise (the first was blocky), the miniature is laid in over vellum (the blue band showed).

Neither declares `use.captions` (both set their own line); both `use.keeps: ["words"]`.
