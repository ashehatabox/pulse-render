# Looks 22 Silent film and 23 Memphis 80s

Video styles run 22 (motion library run 96). Both are Look worlds: the Look sets `data.lookWorld`, the world hides
the Director's pictures and headline cards and plays the whole video in `#fx` (z 6). Words are only the owner's.

## Silent film (`look.silent-film`, world `silent`, `lib/silent-film.js`)

- One projection gate with soft rounded corners on black: 3:4 upright on 9:16, 4:3 on square and wide.
- Each line is an **intertitle first**: dark card, double hairline border, four corner diamonds, the line centred in
  the head font (`*emphasis*` italic in the accent), the kicker (or, on the first card, the brand name) in spaced
  capitals. The card holds 1.2 s + 0.25 s per word past three, at most half the beat (`cardSeconds`).
- Then the **picture**: hard cut to black, an iris opening on the focus point, toned monochrome (grey + a colour wash
  of the brand accent toward sepia), pushed in steps 18 times a second; the iris closes before the next card.
- The film (flicker, weave, dust, scratch, vignette) is drawn from the timeline time stepped 18 times a second
  (`step(t)`, seeded hashes; one proxy tween, no clock).
- Pacing 3.2–7 s: a beat must hold its card and its picture. Statements are cards only.

## Memphis 80s (`look.memphis-80s`, world `memphis`, `lib/memphis-80s.js`)

- Pastel ground; candy colours turned round the wheel from the brand accent (+150°, +210°); ink = the brand's darkest.
- The photo in a flat geometric window that changes every beat (arch, circle, slab, pill) with a different candy
  shape behind it. No borders, no shadows (that is the neobrutalist poster's grammar).
- 5–8 seeded Memphis parts (squiggle, zigzag, triangle, ring, dot grid, half disc, plus, confetti) kept off the line
  and the photo's middle, each swaying on its own sine ease (`sway(cycles, phase)`: one tween per part, no repeat).
- Terrazzo floor strip; big tilting words; `*emphasis*` on a candy pill with a squiggle drawn on; kicker pill.
- Cuts: a candy disc rolls in from a corner, covers the cut, rolls off with a triangle chasing it.

## Tested

Two Formats × two unrelated demo brands (The Enchanted Loaf photos from Pulse; North Spoke Cycles from free Pexels
photos kept outside the repo), 9:16 and 1:1. Scores and render costs are in the catalog entries.

Neither declares `keeps` yet (they hide clips like the other picture worlds), so the picker keeps them off clip,
compare and Arabic videos. Silent film puts every line on a card before its picture: voice captions would print over
the card, so treat it like the other type-led Looks for voiced videos until captions get their own room.
