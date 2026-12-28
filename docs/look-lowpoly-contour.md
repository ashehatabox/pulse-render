# Looks 82 Low-poly world and 83 Contour map (Video styles run 63)

Both new picture worlds (`data.look`), each tested on two Formats (tips list, problem → fix) × two unrelated brands (The
Enchanted Loaf demo on its cream kit and its dark kit; North Spoke demo with free Pexels photos kept outside the repo),
9:16 + 1:1, with a words-only beat WITHOUT a kicker in every test. Timings in the catalog `renderCost`.

## look.lowpoly-world (`lib/lowpoly.js`, world `ps1`, `window.PulsePs1`)
- From the plan's §6.3 "PS1-era low-poly". A small software 3D renderer written for this Look: a frame buffer W/4.5
  wide scaled up with hard pixels; every vertex snapped to whole pixels; flat-shaded polygons sorted by depth (painter's
  order), near-plane clipping, distance fog in a pale brand tint, 15-bit colour with a 4×4 ordered dither every frame.
- The world: seeded rolling hills (4-unit cells), five-sided cone trees and rocks kept off every camera line, a path
  strip, one sun from the upper left. Each photo on a framed billboard, painted once as a 128 px low-colour texture and
  mapped affinely across two triangles (it bends at the diagonal as the camera turns — the era's warp).
- Camera with reasons: each beat orbits its board 28° with a slight dolly-in (a real place to walk round; trees move in
  parallax), every cut flies along the path to the next board (0.75 s, rising arc); a words-only beat rises and looks
  out over the hills. The lens centre is shifted down (63% on 9:16) so the board stands under the words.
- Words at full resolution on a bevelled menu panel; the kicker on a tab with a blinking cursor; panels open/close on
  four steps like a menu window.
- Found: the 9:16 kicker tab sat at 284 px (above the safe band) → 292 px.

## look.contour-map (`lib/contour-map.js`, world `topo`, `window.PulseTopo`)
- The queue's "terrain map". One long survey sheet; each photo read once as a relief (blurred brightness, stretched
  between its 2nd and 98th percentiles) and printed as a contour map of itself: seven layer tints, 35 marching-squares
  contours with every fifth an index contour, a reference grid, neat line with letters A–F / numerals 1–6, north arrow,
  scale bar without figures (no coordinates or numbers anywhere).
- Each beat the contours survey themselves in level by level (lowest ground first); the face drifts toward the focus
  point. The line is the legend's title. Every cut the sheet pans one panel along. Words-only: the legend alone, larger,
  a survey ring turning under it (no frozen hold).
- Found: the first beat's contours never drew when its photo was already loaded at build (survey level set after the
  paint) → set before.
