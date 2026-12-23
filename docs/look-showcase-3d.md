# Look 7 — 3D showcase

`data.look = "showcase-3d"` (src/looks.js) → `data.lookWorld = "stage"` → `templates/director/lib/showcase-3d.js`
(`window.PulseStage`). Video styles plan §3, Look 7: the product on a plinth (the photo's cut-out as a lit plane with
depth), turntable, light sweep, gallery tunnel. Engine `three`: Three.js r149 (MIT), vendored unchanged in
`templates/director/vendor/three/` with its licence and a NOTICE line. `src/build.js` (`threeScript`) adds the script
tag only to videos in this world, so every other video stays as light as before.

## What it does
- One long **gallery hall** in real 3D, in the brand's colours (a light brand ground is pulled toward black so the
  hall stays deep): a floor, two side walls with the video's own photos hung as **framed prints**, two ceiling light
  strips running into the fog, an accent skirting line, and **one plinth per photo beat** down the hall (10 m apart, alternately left and right).
- **The product**: `src/cutout.js` makes a cut-out for every photo beat in this world. The cut-out, cropped to its box,
  stands on the plinth as a lit plane with **thickness** (darkened copies 2, 4, 6 cm behind it) and a soft contact
  shadow. A photo without a clean cut-out stands there as a framed print instead.
- **Turntable + counter motion**: the product turns ±20° one way while the camera arcs ±11° the other way, with a
  slow push-in (r 7.7 → 7.0 m on 9:16, 7.2 → 6.5 on square).
- **Light sweep**: one key light (warm white from the brand's ink) crosses the product once per beat from the
  camera's side; an accent rim light sits behind it.
- **Gallery tunnel**: between beats the camera dollies down the hall to the next plinth in 1.0 s (cubic in-out, a
  22 cm rise on the way), past the framed prints. It starts 0.55 s before the next beat. Plinths stand 1.5 m left and
  right of the middle in turn, and the camera swings 1.2 m wider on the way (1.8 m away from the last plinth before a
  statement), looking ahead early, so it always passes beside the plinth it leaves (the first render flew through it).
- Trays and flat lays (a cut box covering more than 42% of its photo) stand as framed prints, not as upright sheets.
- **Statements** (line-only beats) hold a view straight down the hall with the line large in the middle.
- **Words**: only the owner's (kicker + line, `*emphasis*` italic in the accent lifted toward the ink), as a museum
  wall label: kicker, a short accent rule, the line. 9:16 top at 15.5% (298 px of 1920, inside the 288–1248 band),
  square at 6.5%; statements 36% (9:16) / 30% (square). A soft top shade from the hall colour. Words rise from their
  masks 0.07 s apart after the camera lands; the label fades 0.3 s before the camera moves. Headline cards are off.
- Caption skin `accent`, recipes fall back to drift, no transitions of its own (the dolly is the transition).

## Determinism and cost
Every frame is drawn from the timeline time through a property setter on a GSAP proxy (like `gpu-ground.js`): no
clock, no random numbers. Textures are made once per picture, from a canvas of the crop (≤ 1024 px for products,
≤ 384 px for wall prints), so each texture is allocated once at its final size (updating a texture made from a
not-yet-loaded `<img>` overflowed its storage in r149). Materials are Lambert/Phong only and real shadow maps are off
by default (soft radial contact shadows instead): the runner draws WebGL in software (llvmpipe), where cost grows with
pixels and lights. The 3D canvas draws at 0.67 of the frame and is scaled up; the words are HTML at full resolution.
Test knobs: `data.stageScale` (0.4–1), `data.stageAA`, `data.stageShadows`, `data.stageForce = "css"`.

## CSS fallback
With no WebGL (or `data.stageForce = "css"`), the same stations are flat layers: a spotlight on the hall colour, an
elliptic plinth with an accent lip, the cut-out standing on it (a slow sway and a light sweep), and a cross-dissolve
with a small dolly between beats. Same words, same timing.

## Not yet
`beat.seam`, `data.motion` and `beat.frame` are not drawn by this world (the dolly replaces seams). No GLB models yet
(the plan's "or a GLB when one exists"); exploded views and orbit-only Looks are separate grammars.
