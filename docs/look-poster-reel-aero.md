# Looks 27 Poster reel and 28 Frutiger Aero (Video styles run 26)

## look.poster-reel (`templates/director/lib/poster-reel.js`, world `reel`, `window.PulseReel`)
A new full-frame editorial poster for every line (scout S12). The genre turns every beat:
swiss (hairline grid, crosshairs, ruler, hard photo rectangle), circle (huge accent disc, photo in a
smaller circle, the first word huge and outlined behind), cover (full-bleed photo, brand name as the
masthead), monolith (tall photo slab on a horizon line, small spaced capitals) and split (accent block
over paper, running number outlined across the seam). Statements: the words are the poster.
One type system (head font 800, upper case, *emphasis* in the accent). Meta = brand name, "No. 0k",
the brand's web address only. Hard cuts: old poster pushes 1 -> 1.05, new one smashes 1.14 -> 1,
words slam in 0.05 s apart.

## look.frutiger-aero (`templates/director/lib/frutiger-aero.js`, world `aero`, `window.PulseAero`)
One continuous sky-to-grass world (Aero blue and green with the brand accent mixed in), slow light
rays, a glossy rolling hill, seeded soap bubbles rising all video. Each photo in a glossy aqua panel
with a mirror reflection; the line on a white glass pill, the kicker on an accent gel button. Panels
float up and away in a burst of bubbles; the next rises with a soft overshoot. 9:16 and square stack
pill + panel; 16:9 puts them side by side.

## Tested (local renders, two Formats x two unrelated brands)
| Showcase | Scores hook/read/brand/orig/polish | Render |
|---|---|---|
| poster-reel 9:16 Enchanted Loaf tips list | 8/8/8/9/8 | 8.7 s per output s |
| poster-reel 1:1 North Spoke day story | 8/8/8/9/8 | 7.7 |
| frutiger-aero 9:16 North Spoke problem -> fix | 8/8/8/9/8 | 11.6 |
| frutiger-aero 1:1 Enchanted Loaf week recap | 8/8/8/9/8 | 9.7 |
Plain Director 9:16 on the same machine: 10.2 s per output s.

Fixes after the first renders: poster kicker on the brand meta, cut masthead, accent word on the
accent disc, empty lower third, square circle/split layouts; aero's empty pill before its words,
square side layout one word a line.
