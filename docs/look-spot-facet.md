# Looks 64 Retro TV spot and 65 Cubist facets (Video styles run 51)

Both from plan section 6.3 (retro VHS / CRT, "era TV-ad parody variant, played straight"; "cubist fractured" among the photo
treatments; ideas only), each the whole video's picture world (`data.look`), tested on two Formats (tips list, problem →
fix) × two unrelated brands (The Enchanted Loaf demo on its cream kit; North Spoke Cycles demo with free Pexels photos kept
outside the repo), 9:16 + 1:1.

## look.retro-tv-spot (`lib/tv-spot.js`, world `spot`, `window.PulseSpot`)
- One studio set for the whole video: a two-tone accent sunburst turning slowly (one conic sheet, one rotation tween), a
  falloff to the studio dark, a perspective grid floor whose rows run toward the viewer (SVG line positions from one clock),
  scanlines + vignette over everything.
- Each photo beat: the photo zooms in from infinity in a 4:3 chrome-bezel screen ringed by chasing bulbs (two sets switched
  every 0.16 s by the same clock); the kicker pops on a 16-point star badge; the line slams in word by word in chrome
  upper case (silver gradient clipped to the letters, extruded edge in the dark accent, faint red bleed), the emphasis in
  gold chrome; three glints pop in turn. Every cut: the old screen zooms back to infinity while the next beat opens out
  of a five-point star.
- Found: punctuation after the emphasis stood as a word of its own ("DEEP ,"); a words-only beat after a photo showed the
  old screen under its line until the old layer hid (now the screen leaves with the wipe); tiny glints read as stray "×"
  marks (bigger now, hidden between pops).
- Only the owner's words: no prices, numbers, dates, jingles or slogans of its own.

## look.cubist-facets (`lib/cubist.js`, world `facet`, `window.PulseFacet`)
- One earth canvas of faint angular planes (painted once). Each photo cut into about eleven convex shards by seeded cuts
  across the largest shard; each shard its own viewpoint (offset, scale, turn) in one of four earth grades painted once
  into JPEG data URLs (no live CSS filters), a plane shade and a thin dark contour. Shards assemble, drift, and fly apart
  at the cut while the next picture assembles over them.
- The line on an angular paper plane (head font, emphasis italic accent ≥ 4.5:1), kicker on a tilted dark slab.
- Found: the paper plane stood empty ~0.3 s before its words (words now start with it); the words-only beat held still
  1.5 s (it now leans and grows a little).

Neither declares `use.captions` (both set their own line; the 9:16 lower third stays free); both `use.keeps: ["words"]`.
