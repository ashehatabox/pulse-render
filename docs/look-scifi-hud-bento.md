# Looks 29 Sci-fi HUD and 30 Bento grid (Video styles run 27)

## look.scifi-hud (`templates/director/lib/scifi-hud.js`, world `hud`, `window.PulseHud`)
One near-black console for the whole video, every line in ONE colour (the brand accent, lifted toward
white when it is dark): a faint grid, a wireframe globe turning (meridian widths follow the spin, a
dashed orbit with a satellite dot), a radar with a conic sweep, segmented level bars refilling each
beat, a meta strip (brand name, the beat counter "01 / 05", the brand's web address). Each photo sits
in a targeting frame: corner brackets lock on from wide, a reticle settles on the focus point, one
scan pass, scanlines and an accent wash over a slightly desaturated grade. The line is typed on word
by word in spaced upper case with a blinking block caret; the kicker is a bracketed tag. Cuts: a scan
band sweeps down while the old frame flickers off in steps and the new one flickers on.
Readouts never invent figures, coordinates or codes: the counter is the only figure.

## look.bento-grid (`templates/director/lib/bento-grid.js`, world `bento`, `window.PulseBento`)
The whole video is ONE grid of rounded tiles (equal gutters, one radius, no borders or shadows) on a
light brand paper tone that never cuts but reflows at every beat. Every photo keeps its own tile; per
beat one of four arrangements (9:16 6 x 10 cells, square/wide 8 x 6) gives the beat's photo the hero
tile, the one before a side tile and the next a small one, plus a dark text tile and an accent tile
with the running number. Each tile is driven by one rect proxy whose onUpdate sets its clip-path inset
and its photo's cover pose together (GSAP's own clip-path string interpolation opened holes mid-reflow
in the first renders). Tiles an arrangement doesn't use fold into their centre and unfold where they
come back. Statements: the text tile takes the hero place. Line sizes pick the best line count for the
tile and are shrunk at build until they fit.

## Tested (local renders, two Formats x two unrelated brands)
| Showcase | Scores hook/read/brand/orig/polish | Render (s per output s) |
|---|---|---|
| scifi-hud 9:16 Enchanted Loaf tips list | 8/8/8/9/8 | 7.1 |
| scifi-hud 1:1 North Spoke problem -> fix | 8/8/8/9/8 | 6.3 |
| bento-grid 9:16 Enchanted Loaf tips list | 8/8/8/9/8 | 6.1 |
| bento-grid 1:1 North Spoke problem -> fix | 8/8/8/9/8 | 5.6 |
Plain Director on these containers: 9.6-10.2 s per output s (runs 98-100).
Fixes after the first renders are listed in each catalog entry's `TESTED` note.
