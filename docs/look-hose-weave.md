# Looks 76 Rubber hose bounce and 77 Woven tapestry (Video styles run 59)

Both from the Video styles plan section 6.3 ("Rubber hose / limited animation"; framing devices: "medieval tapestry
texture"), ideas only, each the whole video's picture world (`data.look`), tested on two Formats (tips list,
problem → fix) × two unrelated brands (The Enchanted Loaf demo on its cream kit and its dark kit; North Spoke demo with free
Pexels photos kept outside the repo), 9:16 + 1:1. Timings in the catalog `renderCost`.

## look.rubber-hose (`lib/rubber-hose.js`, world `hose`, `window.PulseHose`)
- One inked black-and-white cartoon meadow: cel paper with grain jumped 12×/s, a faint exposure flicker and dark print
  corners; puffy clouds, three rolling grey hills under thick ink outlines, flower tufts, two noodle-trunk trees
  (jointless S trunks re-drawn each step, `noodle()`).
- Everything bounces in ONE shared rhythm: a hop every 0.5 s stepped on twos (`hop(t)`, 12 drawings a second): trees
  swing and squash, clouds and tufts bob, the photo frame squashes on the down-beat over a breathing shadow.
- Each photo printed once in black and white in a thick round-cornered ink frame, slow push toward the focus.
- The line on a ribbon banner (`ribbon()`), its letters hopping one after another; the only colour is the accent on the
  emphasis word and the kicker (≥ 4.5:1 on the ribbon).
- Every cut a squash-pop: the old frame squashes flat into a dust puff, the new one springs out of the ground (stretch,
  overshoot, settle) under three smear lines, letters popping in one by one. A words-only beat: a signboard on a post.
- No faces, no character, no studio card or title design.
- Found: the trees stood behind the ribbon on 9:16 and 1:1 (cluttered) → lower and further out; the greys were too pale to
  read as an old print → darker greys and a print vignette.

## look.tapestry (`lib/tapestry.js`, world `weave`, `window.PulseWeave`)
- One long woven hanging on a dark wall, scenes side by side: rod with tabs, ribbed field, checked borders in the accent
  and gold above and below each scene, a column of woven diamonds between scenes, a fringe; 9:16 a lower register of
  small flowers woven on a dark field.
- The camera holds on a scene drifting 1.6 u, then pans along the hanging to the next at every cut (`panX()`, 0.9 s).
- Each photo woven once: its own eight wool colours (`wools()`, seeded k-means), weft picks on a fixed grid, odd rows
  half a pick over so colour edges interlock like hatching, each pick shaded (highlight, shadow, warp rib) with a seeded
  wool irregularity.
- Under each picture a linen band: the kicker between stars, the line in dark wool colour (≥ 9:1), the key word in the
  accent (≥ 4.5:1). A words-only beat: a millefleur scene with the line on a linen banderole.
- Found: on 9:16 the bottom 30% was bare wall → the lower register; its tile showed a seam where flowers were clipped →
  flowers drawn wrapped across the tile edge.
