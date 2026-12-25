# Looks 50 Pinscreen and 51 Crayon drawing (Video styles run 42)

Both from plan section 6.3 (photo treatments), each the whole video's picture world (`data.look`), tested on two
Formats (tips list, problem → fix) × two unrelated brands (The Enchanted Loaf demo, North Spoke Cycles demo with free
Pexels photos kept outside the repo), 9:16 + 1:1.

## look.pinscreen (`lib/pinscreen.js`, world `pins`, `window.PulsePins`)
- One field of steel pins in a bevelled bezel on a gunmetal board; each photo becomes the pins' heights (light out,
  dark in), lit by one low lamp from the upper left (heads tinted towards the accent, cast shadows).
- Every cut is a press: a ring wave from the next photo's focus through the same pins (from 0.5 s before the beat),
  each pin bumping out as it passes, so one picture turns into the next without a dissolve.
- The pins are drawn from the timeline's time in one proxy tween's `onUpdate` (24 sprite levels, one shadow path),
  so seeking is exact; height maps are computed once at build. Words-only beats: pins flat, field dimmed.
- Scores 8/8/8/9 hook 8 (9:16 North Spoke, 1:1 Enchanted Loaf). Render 3.9 / 3.1 s per output second.

## look.crayon (`lib/crayon.js`, world `crayon`, `window.PulseCrayon`)
- A sketch pad of light paper on the brand's dark desk; each photo drawn once in wax crayon: five crayons of its own
  (k-means), hatched strokes at a different angle per crayon, the paper's tooth showing, a dark outline from its
  edges. Outline first (12 steps a second), then crayons dark to light; the drawing jitters a pixel on twos.
- Every cut the sheet flips up off the pad (2-D squash) onto the next sheet. Line in the darkest crayon with the wax
  tooth, emphasis in the accent crayon with a scribbled underline; kicker on masking tape. Square: drawing on top,
  words under it.
- First render of the problem → fix spec failed the `no-freeze` gate on its words-only beat; the words now drift
  closer while read (1 → 1.06), all gates pass. Scores 8/9/8/8 hook 8. Render 3.4–3.6 / 2.5 s per output second.

Neither declares `use.captions` (both set their own line), both `use.keeps: ["words"]`; crayon `use.page: "light"`.
