# Looks 6 and 20: Shader worlds and Pixel-art world (Video styles run 15)

Both are whole-video Looks picked once per video (`data.look`). They are named by their visual grammar only, and
each was tested on two Formats and two unrelated demo brands.

## Look 6 — `shader-worlds`

`src/looks.js` → `data.lookWorld = "float"` + `data.ground = { shader: "silk", amount: 0.85, speed: 0.09 }`,
style `editorial`, caption skin `glow`.

- **Ground `silk`** (`templates/director/lib/gpu-ground.js`, our own GLSL): slow folds of brand-tinted light like
  satin; twice domain-warped value noise bends soft diagonal bands, crests in the accent, a thin ink sheen on the
  brightest edges. Half resolution, drawn from the timeline time (deterministic), CSS fallback without WebGL.
  `speed 0.04` looked frozen over 16 s; 0.09 reads as moving.
- **World `float`** (`templates/director/lib/float-world.js`): the full-frame pictures are hidden (root class
  `look-float`); each photo beat is one rounded, shadowed card under the headline that rises out of depth
  (0.35 s before its beat), floats (1.2-unit bob, ±0.6°), and recedes into the ground 0.35 s before the next beat.
  Line-only beats and the end card start clean (fixed after the first render left the last card under a statement).
- Render: local 2-CPU ≈ 7.0 s per output second on 1:1, ≈ 8.9 on 9:16.

## Look 20 — `pixel-world`

`src/looks.js` → `data.sceneStyle = "pixel"` (E16 drawn scenes, `templates/director/lib/drawn-scene.js`), style
`bold`, caption skin `chips`.

- A daylight side-scroller per beat (`autoScene("pixel", …)`): sky, clouds, a hill, the owner's photo on a framed
  billboard, a tree, grass; the doodle character walks toward the billboard while the camera trucks with it, each
  move with its reason. Line-only beats: the character cheering, the camera holding.
- **One fixed pixel grid** per scene: an SVG filter on the scene host — posterize (6 levels a channel), one sample
  per 0.75-unit block (8 px at 1080), grown with `feMorphology dilate`. The camera and the poses step at 8 fps.
- The line sits in a quest dialogue box (stepped corners, two-block border, blinking caret).
- **Cost:** ≈ 3–4× a plain Director render on 9:16 locally (20.6 s per output second), ≈ 2× on 1:1 (the morphology pass over the whole frame each frame) — over the
  plan's 2× budget, so the catalog entry marks it agency-only. Next: replace morphology with one displacement map
  (a pattern image that sends every pixel to its block's sample point), then re-measure.
