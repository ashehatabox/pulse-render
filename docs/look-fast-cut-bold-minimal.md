# Looks 13 and 5: fast-cut stack and bold minimal

Video styles run 11 (2026-12-22). Both are Look "worlds" (`data.lookWorld`), drawn in `#fx` over the usual pictures
like the collage and drawn worlds, and both set their own words, so the Director's headline cards are off for them
(`LOOKTYPE` in `cardShown`).

## look.fast-cut (`world: "stack"`, templates/director/lib/fast-stack.js)
- Every photo beat is chopped into hard cuts: a 0.7 / 0.6 / 0.8 s pattern, or the music's beats when the spec has
  `data.music.beats` (seconds; from the worker's E3 measure) at least 0.55 s apart. The last cut is at least 0.5 s
  before the beat ends.
- Each cut re-frames the beat's own photo (wide, 1.7× detail, offset medium, 2.1× tight) with a 1.07 → 1 punch.
- Every other cut stacks a framed inset layer (another photo of the video, else a tight crop) at a ±3° tilt.
- The line is cut into phrases (`phrases()`: one or two words, ≤ 16 characters, emphasis alone, a small word never ends
  a phrase), one per cut, in three brand colours: light ink with a dark outline, ground on an accent block, ground on
  an ink block.
- Statement beats cut phrases on a ground that swaps with a deeper tone.
- Captions: the slam skin.

## look.bold-minimal (`world: "planes"`, templates/director/lib/bold-planes.js)
- One scene per beat on a solid plane (ground, alternating with a 7% lifted tone).
- The photo in one hard-edged window (9:16 48.5–84.5% down; square 49–93%; wide the right 42%), pushing 1.06 → 1.
- The line oversized and left-aligned (fit at build, up to 18 units on 9:16 photo beats, 15 square, 21 statements),
  rows rising out of masks; the kicker after a small accent square. One accent: the emphasis word and the square.
- Shared axis X between scenes: out 14 units left in 0.24 s ending on the cut, in from 14 units right in 0.46 s.
- Captions: the karaoke skin.

## Tested
Enchanted Loaf photos (Pulse connector) and the North Spoke demo brand (Pexels 276517, 1149601, 1595483), local only:
fast-cut 9:16 ranked list (EL) and 1:1 problem → fix with a 92 bpm beat grid (NS); bold-minimal 9:16 problem → fix
(NS) and 1:1 process steps (EL). Render 4.4–7.0 s per output second locally.

Not yet: word locks (`beat.locks`) for the stack phrases and the planes rows; `beat.seam` / `data.motion` (S17, S14).
