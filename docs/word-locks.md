# Word-locked reveals (Video styles E13, render side)

The worker (pulse-render PR #66, `src/word-locks.js`) ties the narration's word times to what each beat shows and
puts these fields on every narrated beat:

| field | shape | meaning |
|---|---|---|
| `beat.locks` | `[{ text, w, at, end, kind, from }]` | on-screen words that are also heard (`at`/`end` in video seconds; `kind` number \| accent \| word; `from` onScreen \| kicker) |
| `beat.stress` | `{ w, at, end }` or null | the one word a punch-in may land on |
| `beat.said` | `{ start, end }` or null | first and last spoken word of the beat |
| `beat.job` | string (from the brain, pulse #249) | what the viewer should take in within ~3 s |

`templates/director/lib/word-locks.js` (pure functions, `test/word-locks.test.js`) turns them into times:

- **Headline words land on their word.** Each heard on-screen word starts its entrance 0.18 s before it is said; the
  words between locks keep the style's own stagger but never land after the next locked word, and nothing runs
  backwards. Words said after the reading window (the picture leaving minus the line's reading time) are squeezed in
  so the line can still be read. Works with every `wordIn` entrance that uses a stagger (rise, punch, pop, settle,
  unveil, slap, float, flash, groove, slide, unfold, glaze, bloom, toss, deco…) and the kinetic type card
  (`look.kinetic-type`). Not with typed, split, block, bleed, beat-text or first-frame lines (they keep their own timing).
- **Number and accent pulse.** A heard number or `*accent*` word pulses once (its mask scales 1 → 1.16 for numbers,
  1.11 for accents, 0.12 s up, back.out down) as it is said, or as soon as its entrance has settled.
- **Stress punch-in.** `beat.stress` on a still photo shot (drift, macro, snap, iris, spotlight) pushes the picture's
  own wrapper 1 → 1.07 about the focus point in 0.3 s (power3.out) as the word is said, and holds to the cut. Only
  0.35 s or more into the beat and 0.6 s or more before the picture leaves. One per beat (the worker gives one).
- **Job window.** With `beat.job` the whole line is in by 3 s after the beat starts, however late the voice is; the
  card carries `data-job` for the review gates.

Without locks (no narration, or a spec from before #66) every time falls back to today's stagger, so old videos
render the same. `data.wordLocks = false` turns the whole layer off.

Test: the same five beats rendered with and without locks (Enchanted Loaf, 9:16) and the kinetic-type Look on a
second, unrelated demo brand (1:1); words arrive with their fake narration times, the number/accent pulses and
the punch-ins show in a 15 fps strip.
