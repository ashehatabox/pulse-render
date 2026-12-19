# template.list-panel and template.layer-buildup

Two whole-video patterns the new Formats need (Video styles plan, motion library run 5). Both live in their own files
(`templates/director/lib/list-panel.js`, `templates/director/lib/layer-buildup.js`), are called from the Director after
the other whole-video patterns, and cover the pictures with their own layer in `#fx` (z 6). The end card (track 90)
still lands over them; before it they hold until its ground covers the frame (no flash of the beat's photo).

## template.list-panel — `data.pattern = "list-panel"`

For the "Style sweep", "Stack list" and "Ranked list" Formats: a growing numbered list beside a media panel.

```json
{ "pattern": "list-panel", "listPanel": { "mode": "list", "numbers": true, "grid": true },
  "beats": [ { "media": "a", "item": "Wheat stalk batard", "seconds": 2.8 },
             { "media": "b", "item": "Seeded sourdough", "seconds": 2.4 },
             { "media": "c", "onScreen": "Which one's *yours*?", "seconds": 3.2 } ] }
```

- 2–6 photo beats with `item` (≤ 24 characters) in a row from the first beat, each ≥ 1.8 s.
- `mode: "card"` — the info-card panel: the order number, the item and `itemNote` (≤ 70 characters; the beat needs ≥ 2.4 s)
  and a segmented bar, instead of the list.
- The beat right after the last item (≥ 2 s, not the end card) is the end grid of every item.
- Layout: 9:16 content at 26.5–69% of the height, words in the left 44% (clear of the right UI column); square at 38–93%
  (headlines up to two short lines).
- Numbers are only the order of the beats. Words: only the owner's items and notes.

## template.layer-buildup — `data.pattern = "layer-buildup"`

For the "Layer build-up" and "How it's made" Formats: one photo built from raw to finished, one layer per beat.

```json
{ "pattern": "layer-buildup", "buildup": { "labels": ["Raw", "Finished"], "light": "right" },
  "beats": [ { "media": "a", "onScreen": "From flat photo to *finished*", "seconds": 2.6 },
             { "media": "a", "layer": "crop", "why": "Closer, so the frame is about the bike", "seconds": 2.7 },
             { "media": "a", "layer": "grade", "seconds": 2.2 },
             { "media": "a", "onScreen": "Which step changed it *most*?", "seconds": 3 } ] }
```

- Optional hook (first beat without `layer`, ≥ 2 s): raw | finished across a divider that slides away.
- 2–7 steps: `layer` = crop | grade | light | haze | vignette | grain | glow, each once, ≥ 1.8 s (≥ 2.6 s with `why`,
  ≤ 60 characters); `layerLabel` (≤ 16 characters) renames a step.
- The beat after the last step (≥ 2.4 s, not the end card) is the recap list; its headline carries the owner's question.
- The light side comes from `buildup.light`, else `data.shotBible.light.side`, else left — so a build-up of a video's
  own Look shows the same light as the video.
- All layers are static CSS (gradients in screen / multiply blend, one filter tween for the grade, a blurred copy for the
  glow, a static grain tile that jumps 12 times a second from a seeded LCG): deterministic, no WebGL.

## Tests and renders (run 5, 2026-12-18)

`test/list-panel.test.js` (planning, layout inside the safe band, grid cells never overlap, determinism). Local renders
on the Enchanted Loaf photos and the North Spoke demo brand (Pexels, outside the repo), 9:16 and 1:1, lint 0 errors.
Render cost locally: list-panel 6.1–6.9 s per output second, layer-buildup 7.2–10.
