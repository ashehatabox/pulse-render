# Look 15 — Liquid glass

`data.look = "liquid-glass"` (src/looks.js) → `data.lookWorld = "glass"` → `templates/director/lib/liquid-glass.js`
(`window.PulseGlass`). Video styles plan §3, Look 15: frosted panels over a ground, refraction, soft blur.

## What it does
- Every beat shows its photo **full frame** with a slow push (1.07 → 1 about the focus point). The Director's own
  pictures are hidden (root class `look-glass`) and the world draws its own layers in `#fx` (z 6).
- The line sits on **one pane of frosted glass**. The pane is real glass, not a tinted box: inside it is a second copy
  of the same photo, blurred, brightened and magnified 1.06× about the pane's centre, with the brand ground laid
  thinly over it, a bright rim from the top-left, a dark rim bottom-right and one sheen crossing once.
- A small **clear bead** (unblurred copy magnified 1.35× about its own centre) rides along the pane's lower edge, so
  the refraction reads at phone size.
- Every copy is driven by the same per-beat clock, so the glass always shows exactly what is behind it.
- **Liquid grammar:** the pane flows to its next place (left ↔ right) as one drop — it pinches into a pill on the way
  and settles with a 5% overshoot — while the next photo spreads out of the old pane's centre as a growing circle.
  Words clear like condensation (each from a 10 px blur, 0.06 s apart) and blur out before the pane moves.
- Line-only beats: the beat's photo blurred and dimmed as a frosted room, with a larger centred pane.
- Words: only the owner's (kicker + line, `*emphasis*` in the accent, italic). Headline cards are off (`LOOKTYPE`).

## Places
- 9:16: pane 80% wide, 20.5% tall, top at 16.5% (317 px of 1920 — inside the 288–1248 px band), left/right in turn.
- Square / wide: pane 66% wide, 28% tall, top at 7%. The bead hangs just under the pane so it never covers words.
- Statements: centred, 9:16 33–63%, square 27–69%.

## Cost
Blurred copies are full-frame layers clipped to the pane, so each photo beat paints three copies of its photo. See the
catalog entry's `renderCost`.

## Not yet
`beat.seam`, `data.motion`, `beat.frame` are not drawn by this world (its own drop transition replaces seams).
- The line is fit twice at build: measured, and estimated from its letters (≈ 0.6 em a letter), because the web font
  may not be loaded yet when the world builds (the first render's lines overflowed the pane).

## Audit 21 (run 90, same commit)
All eleven Looks rendered on the same five beats (1:1, Enchanted Loaf): all distinct, all kept. Fixed on the way:
pov-doodle's taped print sat into a three-line headline on square (print smaller and lower), pixel-world's square
dialogue box was too short for three rows (box 47% tall). Also fixed from the video engine's notes: the worried and
angry faces were swapped, the flip clock's middle digit sat on the gap (each half on its own card), scene Looks carry
`use.scenes: true`, and fast-cut's phrases move up when voice captions are on.
