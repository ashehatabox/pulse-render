# E16: drawn scenes

Video styles run 13 (2026-12-22). `beat.scene` on any Director beat replaces that beat's picture with a drawn set:
templates/director/lib/drawn-scene.js (`window.PulseScene`). Catalog: `shot.drawn-scene`.

## Spec
```json
"scene": {
  "layout": "desk | window | street | stage",
  "time": "day | night",
  "props": [{ "kind": "calendar", "x": 0.5, "y": 0.37, "size": 0.15, "depth": "far", "number": 100 }],
  "character": { "pose": "think", "action": "idle", "expr": "sleepy", "x": 0.3, "look": 0, "turnExpr": "happy" },
  "camera": { "move": "push-in", "why": "push in on the realisation line" },
  "boil": true
}
```
- `x`, `y` are the prop's base point (centre of its bottom edge) as fractions of the frame; `size` its width as a
  fraction of the short side; `depth` one of sky, far, mid, near, fg. `only: true` drops the layout's own props.
- The beat still carries a media id (hidden under the scene) so the Director's beat logic is unchanged.
- Headline cards, captions and word locks are the Director's own. When the beat has a line, the top of the set falls
  to the brand's dark colour so the white headline reads.

## Parts
- **Depth layers:** sky 0.12, far 0.35, mid 0.65, near 1.0, fg 1.5. A camera move (hold, push-in, pull-back,
  truck-left, truck-right, rise, settle) is applied per layer × its factor, so the foreground moves most. Fog sits
  between far and mid; floor lines on the near layer. `camera.why` is written to `data-why`.
- **Prop kit (20):** desk, laptop, calendar, cup (steam), clock, window, lamp (night cone), plant (sway), chart, phone,
  box, arrow, bubble, shelf, door, tree (sway), hill, building, cloud, grass. Lines in the brand's dark colour, fills in
  its light colour, the accent once or twice. Words and numbers only from the owner (`number` 1–4 digits, `text`).
- **Doodle character:** a parts sheet on a 100 × 200 sheet (head, torso, arms with elbow pivots, legs with knee pivots,
  hands, feet, scarf). Poses: stand, wave, point, cheer, think, shrug, hips. Loops (`action`, pure functions of the
  beat's local time): idle (breath that lifts the scarf), walk, wave, talk (mouth), turn (looks into the lens, then
  `turnExpr`). Expressions (16): happy, smile, laugh, surprised, think, wink, sad, worried, determined, sleepy, love,
  star, angry, calm, shocked, proud.
- **Boil:** one seeded `feTurbulence` per scene, its seed switched 12× a second (`boil: false` turns it off).

## Not yet
- A Look world on top of it (POV doodle, Neon silhouette, Pixel-art world are the next Looks).
- Characters from the owner's cast file, mouth shapes from the voice (E9), more layouts, prop layout by the script.

## Tested (local, media outside the repo)
- 9:16 Enchanted Loaf "day 100" story: four scenes + one photo beat, 20.4 s in 155 s (7.6 s per output second).
- 1:1 North Spoke problem → fix: three scenes + one photo beat, 16.2 s in 84 s (5.2).
