# Looks 92 and 93: Marbled paper and LED board (run 144, Video styles run 70)

Both are whole-video picture worlds (`data.lookWorld`), CSS/DOM/canvas only, deterministic (timeline-driven, seeded),
with the brand's colours and fonts and the owner's photos and words. Neither declares `use.captions`; both
`use.keeps: ["words"]`. Both read whether voice captions play and keep their words above 71% in square and wide.

## look.marbled-paper (`lib/marbled-paper.js`, world `marbling`, `window.PulseMarbling`)

One marbling bath seen from above.

- The bath: six inks from the brand (accent, a deepened accent, the kit's light colour, a pale accent, the kit's dark
  colour, a rust accent) dropped as three rings round each of 16 seeded centres (`drops()`), then combed. A comb stroke
  (`comb(k)`) is the classic tine-line deformation: every point moves along the stroke by `z·e^(−d/λ)`, d the distance to
  the nearest pin. `sample(x, y)` runs the strokes and drops backwards for each pixel; each pattern is painted once at
  half size with a fine grain. Stroke k alternates down and across and gets finer, so the bath goes from combed stone to
  feathered stripes over the video.
- Each photo beat: the photo printed on a cream sheet floating on the bath (9:16 at 37.5–87.5%; square and wide on the
  left), a soft shadow, a slow push inside. The line on a bookbinder's label (double ruled border, head font, dark ink
  ≥ 9:1, the emphasis word italic in the brand colour deepened to ≥ 4.6:1), 9:16 at 17–34.5% (inside 288–1248 px); the
  kicker on a brand-colour tab over the label's top edge.
- Every cut: the label fades, the sheet is lifted off, a comb (a wooden bar with brass pins at the stroke's spacing) is
  drawn right across the bath and the next pattern shows behind its pins (a clip that follows the bar), then the next
  print is laid down.
- A words-only beat: a larger label alone on the bath.

## look.led-board (`lib/led-board.js`, world `led`, `window.PulseLed`)

One LED message board.

- A black panel of round lamps with module seams every 16 lamps; unlit lamps stay visible.
- The picture field (9:16 at 37–95%, pitch W/64; square and wide on the left, pitch short side/76): the photo is
  resampled into lamps every frame from one clock (cover-fit, a 12% push toward the focus), each lamp one colour through
  `lamp()` (an LED curve: dark stays dark), with a small highlight and a soft bloom.
- The message field (9:16 at 15.5–35%, inside 288–1248 px; square and wide on the right): the line is real text in the
  brand's head font seen through a lamp mask at half the picture pitch, with a drop-shadow glow, pale (≥ 12:1 on the
  panel), the emphasis word in the brand colour lifted to ≥ 5.5:1; lit column by column in 14 steps, held, switched off.
  The kicker in brand-colour lamps above it.
- Every cut the next picture is written over the last row by row from the top (`scanRows()`: three rows a step, a bright
  scan row). A words-only beat writes the line large across the picture field.

## Tests

`test/look-marbling-led.test.js`: contrast of every text colour on 11 brand kits (pale yellow, mint, navy, cream and dark
kits), the layouts inside the frame, 9:16 words inside 288–1248 px, square and wide words above the captions, the seeded
drops, alternating and finer comb strokes that change the bath and cover it, the stepped scan, the lamp curve, and the
wiring (looks.js, the template's script tags and build calls, the catalog entries).

## Checked

Stills (`scripts/look-stills.js --read --small`) on Enchanted Loaf tips (cream and dark kits, 9:16 and 1:1), North Spoke
problem → fix (9:16, 1:1) and the long-line sweep (16–17-word photo lines, a 19-word card); full renders of both Looks on
both brands, 9:16 and 1:1 (render cost in the catalog `renderCost`).
