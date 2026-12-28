# Looks 66 Graphic noir and 67 Botanical orrery (Video styles run 52)

Both from the Video styles plan section 6.3 candidates (graphic noir "b&w + one red" from the motion library's Next steps;
"botanical gold (sun disc, map circle, leaves, gold dot stars, dotted orbit lines)" among the explainer collages; ideas
only), each the whole video's picture world (`data.look`), tested on two Formats (tips list, problem → fix) × two
unrelated brands (The Enchanted Loaf demo on its cream kit; North Spoke Cycles demo with free Pexels photos kept outside
the repo), 9:16 + 1:1. Full renders: all gates pass (noir 9:16 once noted a soft read-back miss at 6.5 s; the frame reads clearly). Render 10.3 / 8.4 (noir) and 7.4 / 6.7 (orrery) s per output second, 9:16 / 1:1.

## look.graphic-noir (`lib/noir.js`, world `noir`, `window.PulseNoir`)
- One night for the whole video: near-black set, a faint lamp glow on the window side, rain in front (two streak tiles
  moved by one clock), grain stepping 12×/s.
- Each photo painted once (canvas → JPEG data URL) as hard black and white with ONE region in colour: a soft ellipse round
  the focus point, weighted by each pixel's own saturation (a white wall stays grey) and pushed 30% toward the accent.
  A colourless product stays fully black and white (honest, nothing painted on).
- Light and camera decisions, each with `data-why`: one window → a slatted blind gobo from that side, drifting as if a
  car passed; a Dutch angle that flips side every beat; a slow push toward the coloured subject.
- The line typed word by word in a black narration box (upper-case head font, emphasis in the accent ≥ 4.5:1), the
  kicker on a pale Courier tag. Every cut a blind wipe: nine slats close (power2.in) and open on the next (power3.out).
- Found: the next panel showed over the old one before the slats closed (the layer was visible 0.2 s early) → the slats
  now close from 0.38 s before the cut and the next layer shows on the beat; the colour ellipse tinted white walls
  orange → saturation weighting; the 9:16 box sat outside TikTok's left safe edge → x 9–91%.

## look.botanical-orrery (`lib/orrery.js`, world `orrery`, `window.PulseOrrery`)
- One celestial chart: night-blue ground, seeded gold dot stars, five dotted orbits round a rayed gold sun; orbits and
  sun turn slowly for the whole video.
- Each photo a map circle (gold ring, tick ring without figures, dotted halo) travelling on its orbit: from the back
  (small, dim, behind the sun) to the front (large, lit) as its beat starts, breathing while read, on round to the back
  at the cut while the next comes round the other way. A gold leaf sprig draws itself beside each arrival.
- Line in pale cream head font (emphasis italic gold), kicker in spaced gold capitals between dotted rules. Words-only
  beats: the line large under the sun.
- Found: the square kicker touched the tick ring → moved down; long 9:16 lines narrowed to x 11–89% (the check still warns on TikTok's right edge, as for earlier Looks).

Neither declares `use.captions` (both set their own line; the 9:16 lower third stays free); both `use.keeps: ["words"]`.
