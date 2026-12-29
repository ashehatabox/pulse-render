# Looks 86 and 87: 70s scrapbook and Marionette stage (run 140, Video styles run 66)

Both are whole-video picture worlds (`data.lookWorld`), CSS/DOM only, deterministic (timeline-driven, seeded), with the
brand's colours and fonts and the owner's photos and words. Neither declares `use.captions`; both `use.keeps: ["words"]`.

## look.scrapbook-70s (`lib/scrapbook.js`, world `scrap`, `window.PulseScrap`)

One yellowed album page that fills up.

- The page is painted once (fibres, darker edges) and drifts a little; one daisy sticker (a generic shape) turns slowly.
- Each photo beat lays a new print on the pile: the photo painted once as a faded 1970s print (`fadePaint`: less
  saturation, lifted blacks, warm highlights, cyan-leaning shadows, grain, corner fall-off) in a white rounded border with
  four black paper photo corners, tilted 2–6° (`tilt(k)`, alternating sides). It slides onto the pile from below the page
  edge, turning (0.6 s, back.out); the oldest prints leave (two lie under the new one).
- The line is punched on embossed label tape (`rows()` / `fit()`: upper case, whole words per strip, punctuation kept on
  its word, no word dropped): raised white letters on the brand colour deepened to ≥ 4.8:1; the emphasis word on a second
  (mustard) tape with dark letters. Each strip is uncovered as its letters are struck (clip-path from the punch side, ≤ 0.035 s
  a letter, all in within ~0.9 s); the strips peel off before the cut.
- Kicker: a ballpoint note in the head font, italic, with a hand-drawn underline; it wraps to two lines rather than going
  under 3 u.
- A words-only beat lays a ruled index card on the pile with the tape across it.
- 9:16: kicker 15%, tape 19.5–40.5%, print 42.5–85.5%. 1:1 / 16:9: print left, tape right.

Differs from ransom-collage (cut-out word scraps on one crumpled sheet, swept off each cut), cut-paper, letterboard
(pegged instant prints over felt letters), front-page.

## look.marionette-stage (`lib/marionette.js`, world `strings`, `window.PulseStrings`)

One puppet stage.

- Dark velvet with soft folds (brand ground when dark, else the brand colour sunk toward black), one breathing spotlight,
  side drapes in the brand colour, on 9:16 a wooden floor with the rig's shadow swaying.
- Each beat one rig on strings: a wooden control bar, a painted sign (line in the head font, ink ≥ 9:1, emphasis in the
  brand colour ≥ 4.5:1, kicker above a painted rule) and the photo in a wooden frame with screw eyes, hanging from the sign
  (9:16) or from the bar beside it (1:1, 16:9).
- Let down from above (0.55 s, back.out: bounces on its strings), landing 0.27 s into its beat, then a damped pendulum about
  a pivot above the frame (`swing(s, k)`: 2.6°, ~0.72 s period, e^−2.6 s) that settles to a ±0.35° breath while read.
  Pulled up (0.38 s, power2.in) before the next is let down, so two rigs never cross.
- A words-only beat lowers the sign alone, larger.

Differs from cardboard-diorama (stop-motion cardboard box, panel slid across), paper-theatre (cut-outs pushed on wires from
the wings), shadow-theatre, letterboard.

## Checks

Tested on EL tips list (1:1 cream kit, 9:16 dark kit by stills) and NS problem → fix (9:16, Pexels photos outside the repo),
words-only beat without a kicker, a twelve-word card. `test/look-scrap-strings.test.js`.
