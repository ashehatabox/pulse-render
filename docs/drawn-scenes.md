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

## Scene Looks (run 88): Look 18 POV doodle, Look 19 Neon silhouette
A Look's `scene` field (`"doodle"` | `"silhouette"`) becomes `data.sceneStyle`. Every beat without its own `beat.scene`
gets one from `PulseScene.autoScene(style, beat, i)` (a fixed cycle by beat index), so the Look works with any Format
and any brand: the owner's photo sits INSIDE the drawn world as a new prop kind `photo`.
- **pov-doodle:** flat two-tone paper set inside a comic panel (ruled border), a solid caption box for the line, the photo
  taped on the wall as a print with the character pointing / thinking / cheering at it, stronger boil, poses on twos
  (12 a second), the camera snapping between three held framings (`snapP`). Line-only beats are title panels (the
  caption box fills the wall). `beat.count` (only the owner's 1–4 digit number) adds a hand-lettered tag
  (`beat.countLabel`, default "Day").
- **neon-silhouette:** always night; black flat silhouettes (no lines, no face) with a neon rim on the window side; the
  photo is the glass of the one lit window (glow on the wall, pool on the floor); no boil; slow camera (0.6× amplitude);
  line-only beats keep the dark wall and one prop.
- Tested: pov-doodle 9:16 Enchanted Loaf "Day N" story + 1:1 North Spoke problem → fix; neon-silhouette 1:1 Enchanted
  Loaf quiet story + 9:16 North Spoke process steps (media outside the repo).
