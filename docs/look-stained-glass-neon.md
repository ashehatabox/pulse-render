# Looks 54 Stained glass and 55 Neon lines (Video styles run 44)

Both from plan section 6.3 (photo treatments), each the whole video's picture world (`data.look`), tested on two Formats
(tips list, problem → fix) × two unrelated brands (The Enchanted Loaf demo, North Spoke Cycles demo with free Pexels
photos kept outside the repo), 9:16 + 1:1.

## look.stained-glass (`lib/stained-glass.js`, world `leaded`, `window.PulseLeaded`)
- One stone wall (ashlar painted once) with one window in a stone reveal. Each photo cut once into panes of coloured
  glass: a jittered Voronoi with small panes round the middle and big ones away from it, each pane its own saturated
  colour (nearly grey panes take one of four window tints from the brand's accent), mixed with the photo's light,
  streaked, held in dark lead. Grisaille: the photo's own outlines traced in dark paint on the panes, so a thin subject
  (a bike frame) still reads through the lead — without it the first test lost the bikes.
- Lit from behind: the light comes on from the focus outwards, a sunbeam drifts across, the glass's light glows on the
  stone. Every cut a cloud: the light goes, the next window is set in dark and lights again.
- Words painted in dark grisaille on a pale glass label under the window (≥ 7:1), emphasis in ruby glass paint
  (≥ 4.5:1). Words-only beats: the window in plain diamond quarries with the inscription set into it.
- Fixes after the first renders: the previous beat's label showed under a words-only beat (layers now hide at the cut);
  the next label's words were visible over the old ones for 0.14 s (they now start hidden); the last window is hidden
  under the end card; the coloured spill is blurred once in its canvas instead of a CSS blur every frame.

## look.neon-lines (`lib/neon-lines.js`, world `tube`, `window.PulseTube`)
- One brick wall at night. Each photo traced once into neon tubes (blurred Sobel edges, a hysteresis band, lone specks
  dropped): the subject round the focus in the accent tube (pushed vivid), the rest in dimmer white neon; whitened cores
  with near and wide halos.
- The sign powers on in three sections chosen by a fixed hash, the last one stuttering; one section buzzes once while it
  is looked at. Every cut a power cut (stepped off, the wall dims, the next sign powers on). Sets only, no dissolve.
- The line a neon word sign (white core ≥ 7:1, emphasis in the accent tube ≥ 4.5:1); words-only beats inside one
  rounded neon tube frame.
- After the first renders the white background tubes outshone the loaves on the bakery photos; they now burn at 55%.

Neither declares `use.captions` (both set their own line); both `use.keeps: ["words"]`.
