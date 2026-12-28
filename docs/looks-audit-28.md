# Looks audit 28 (2026-12-24, Video styles run 45)

All 55 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo,
photo, text card, photo, then the end card) on two unrelated brands and two Formats: The Enchanted Loaf (1:1, tips
list, Pulse Studio photos) and North Spoke Cycles (9:16, problem → fix, free Pexels photos kept outside the repo).
Then the two fixed Looks again in all four shapes × brands (stills) and full renders.

## Result
- **All 55 distinct, none retired, none under 8.** Pairs checked side by side: sand-animation vs pinscreen /
  shadow-theatre / cave-painting (grains glowing on a lightbox vs steel pins under one lamp vs a lit paper screen with
  puppets vs charcoal and ochre on stone), dry-ink vs engraved-documentary / watercolour / crayon (black dry-brush
  strokes and a red seal on a hanging scroll vs line engraving plates vs soft washes with ragged edges vs hatched wax on
  a pad — dry-ink and crayon share a "picture above, line below on a light sheet" layout on square, but their marks,
  the scroll mount and the seal keep them apart), stained-glass vs mosaic / arched-ornament / marquetry (Voronoi panes
  in lead lit from behind vs small set tesserae vs a gold arch on a night wall vs wood veneers), neon-lines vs
  neon-silhouette / scifi-hud / blueprint-explainer (photos traced as glowing tubes on brick vs flat silhouettes in a
  night room vs a console vs white line work on a drafting sheet).
- **shader-worlds (fixed):** on square the floating card sits at 45% of the frame; a three-row headline ("Steam for the
  first twenty minutes", "Fresh every Saturday morning") printed its last row over the photo card. The card now moves
  down (and shrinks, keeping its shape, never under 0.28 H) until it starts two units under the headline's last row,
  measured at build from the card's own `.head` (`fitBelow`, `headBottom`). 9:16 and short headlines are unchanged.
- **hand-drawn (fixed):** the same fault on square (the marker frame on the right half under a full-width headline);
  same fix per beat, and the scribble wipe now covers both the current and the next drawing. Also on 9:16 the
  statement's accent stroke at 0.62 H crossed the last word of a four-row statement ("winter" read struck through);
  it now sits 2.2 units under the statement as drawn.
- Reader notes that are by design: fast-cut flashes one word at a time; silent-film shows each line on its own title
  card. Reader misses checked by eye and readable: analog-film / mid-century-tv / shader-worlds statements (stacked
  words), mosaic and stained-glass one-line plaques on 9:16, poster-reel's split poster (the outlined running number
  touches the last row by design).
- Noted, not changed: shadow-theatre's emphasis word in the accent on the lit screen relies on its dark outline;
  pov-doodle and pixel-world statements in bold capitals fill their box edge to edge with a ten-letter word.

## Render cost (s per output second, this container, 23 s videos)
shader-worlds 1:1 EL 10.6; hand-drawn 1:1 EL 6.7, 9:16 NS 8.3. All gates pass.

## Still open
- The 9:16 headline below 288 px Director-wide; captions with their own room per Look; RTL mirroring of the devices and
  the newest Looks; `keeps` for older Looks.
