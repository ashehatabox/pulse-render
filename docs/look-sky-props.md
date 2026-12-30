# Looks 90 and 91: Sky collage and Word props (run 142, Video styles run 68)

Both are whole-video picture worlds (`data.lookWorld`), CSS/DOM only, deterministic (timeline-driven, seeded), with the
brand's colours and fonts and the owner's photos and words. Neither declares `use.captions`; both `use.keeps: ["words"]`.

## look.sky-collage (`lib/sky-collage.js`, world `sky`, `window.PulseSky`)

One flat printed sky that the camera rises through.

- A teal sky (deep at the top, pale haze at the horizon, nudged 8–10% toward the brand colour), one big paper sun in the
  brand colour (lightened if it would vanish into the sky), cut-paper clouds at two depths (painted once: round lobes, a
  shaded dotted underside, a soft shadow), a halftone print screen and grain over everything. The clouds stay behind the
  cut-outs and the words.
- Each photo beat: the product cut out by the worker (`src/cutout.js` now cuts out every photo beat in this world) floats
  huge in the sky with a thick white scissor margin (stacked white drop-shadows) and a soft shadow, bobbing and swaying
  slowly. A tray, a flat lay or a photo without a clean cut-out is cut by "scissors" instead: an irregular polygon
  (`scissor()`, seeded) round its focus with a white margin.
- The line on a scissor-cut cream paper panel (head font, ink ≥ 9:1), the emphasis word on a brand-colour band (ink or
  paper on it, ≥ 4.6:1); the kicker on a small ink strip. 9:16: panel 17.5–36% of the height, the cut-out 40–86%;
  1:1 and 16:9: panel on the left, the cut-out on the right.
- Every cut the camera RISES (0.8 s power2.inOut from 0.75 s before the beat): the old scene sinks out below, the far and
  near clouds pass at 0.45× and 1.35× (`rise(k, H, depth)`), the sun sinks, the sky deepens a little, and the next scene
  comes into view from above; the panel then slaps on.
- A words-only beat: a larger paper panel among the clouds.

## look.word-props (`lib/word-props.js`, world `props`, `window.PulseProps`)

The words are solid objects on a table.

- One tabletop set: a dark wall in the brand colour, one window light from the upper left (a glow on the wall, two slanted
  panes of light on the table), a varnished table with grain across the lower part. The light is why every side and
  shadow falls down-right.
- Each photo hangs on the wall as a framed, matted print (sharp, with the same light across its glass).
- The line is made of solid words: each word a block in the head font, a cream face (≥ 9:1 on the wall), its side
  extruded down-right in the brand colour (`extrude()`, a 12-step text-shadow stack, depth 13% of the type), a cast
  shadow; the emphasis word's face in the brand colour lifted to ≥ 4.6:1. Rows stand on each other like blocks, the bottom
  row on the table, reflected in its varnish. The type shrinks to fit; no word is dropped; punctuation stays on its word.
- Each word is DROPPED in, one after another (0.085 s apart, closer for long lines: all in within about 1.5 s), and lands with weight (`squash(p)`: 0.84 at the landing,
  settling back to 1).
- Every cut the words TOPPLE backwards off the table one by one (rotationX 92°, 0.36 s, 0.045 s apart), and the camera
  pans along the wall: the old print slides out left, the next slides in from the right. The camera leans in 3.5% per beat.
- A words-only beat: bigger words alone on the table. 9:16: print 5.5–34.5% of the height, words standing from the table
  edge at 62.5% (inside 288–1248 px); 1:1 and 16:9: print on the left, words on the right.

## Tests

`test/look-sky-props.test.js`: contrast of every text colour on 10 brand colours (pale yellow and mint included), the
layouts inside the frame and 9:16 words inside 288–1248 px, the seeded scissor cut, the parallax speeds, the landing
squash, the extrusion steps, the cut-out hook in `src/cutout.js`, and the wiring (looks.js, the template's script tags
and build calls, the catalog entries).
