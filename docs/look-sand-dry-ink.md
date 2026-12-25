# Looks 52 Sand animation and 53 Dry ink scroll (Video styles run 43)

Both from plan section 6.3, each the whole video's picture world (`data.look`), tested on two Formats (tips list,
problem → fix) × two unrelated brands (The Enchanted Loaf demo, North Spoke Cycles demo with free Pexels photos kept
outside the repo), 9:16 + 1:1.

## look.sand-animation (`lib/sand.js`, world `sand`, `window.PulseSand`)
- One lightbox: frosted glass lit from below in a warm light (a little of the accent, brighter in the middle), dark sand
  on it. Each photo turned once into the sand's thickness in a full-frame canvas: dark = thick sand, light = thin sand
  glowing; every pixel a grain decision from a fixed hash plus clumps; thick sand with a ragged edge round the picture.
- Every cut a hand sweep: the new layer's polygon clip follows a wavy front across the glass (alternating sides) with a
  ridge of piled grains riding on it. No dissolve. The covered layer is hidden once the sweep is over.
- Line and kicker carved into the thick sand in the lightbox's own light (≥ 7:1), emphasis in the accent light, written
  left to right on 12-a-second steps. 9:16: the picture runs from 7% to 53.5% (no words above the band), kicker and line
  under it inside 288–1248 px.

## look.dry-ink (`lib/sumi-scroll.js`, world `sumi`, `window.PulseSumi`)
- One hanging scroll on the brand's dark wall: silk mount in the darkest tone, rice paper with fibres, wooden rollers.
- Each photo painted once in black ink only: solid ink, grey wash, bare paper; where the ink thins the brush runs dry and
  the edges break into long streaks along one brush direction (anisotropic noise, the angle changes each beat). Four
  broad brush strokes, one after another (rotated strip clips, 12 steps a second): two before the sheet unrolls, two
  after it lands.
- The one red (vermilion with a quarter of the accent, ≥ 4.5:1): a square seal with the brand's initial, stamped beside
  the painting, and the emphasis word. Every cut a new sheet unrolls from the top roller over the last.
- Words-only beats: the line in ink inside one open grey brush circle.
- First render showed ~1 s of blank paper after each unroll (all four strokes came after it): two strokes moved before
  the unroll, so the sheet unrolls half painted.

Neither declares `use.captions` (both set their own line); both `use.keeps: ["words"]`; dry-ink `use.page: "light"`.
Both leave the older layers hidden once covered (the layout check named their words as occluded before).
