# Looks 35 and 36: Coloured shadow theatre and Mid-century limited animation

Video styles plan, section 6.3 (run 106 = Video styles run 32). Both are Look worlds: the template's pictures and headline
cards are hidden and the world draws every beat itself.

## look.shadow-theatre (`data.lookWorld = "shadow"`, `templates/director/lib/shadow-theatre.js`)

- One small theatre: dark proscenium (brand's deepest tone, scalloped valance, accent trim) round a paper screen lit by
  one lamp from behind (radial hot spot, paper weave painted once, faint seeded flicker).
- Photo beats: the worker's cut-out of the photo (`src/cutout.js` makes one for every photo beat of this world) becomes a
  coloured shadow puppet: one SVG filter maps it to the shadow tone and two accent gels, draws a dark outline and punches
  seeded holes that let the lamp through; a thin rod runs from its foot to the screen's edge.
- Camera and move, each with its reason: the puppet comes from near the lamp (big, soft, pale) to the screen (true size,
  sharp) — the theatre's depth; it sways on its rod while read — the puppeteer's hand; it pulls back blurred before the
  cut while the lamp dips — a hand passing the lamp.
- No clean cut-out (or a tray covering more than half its photo): the photo is projected whole as a round lantern slide.
- Lines: cut-out shadow lettering, the emphasis word in accent gel. Statements stand on two rods.
- Cost note: an SVG filter on the puppet was re-run on every frame (24-29 s per output second on 9:16). The puppet is
  now painted ONCE into a canvas from the cut-out (`paintLeather`: four tones, outline by stamping the silhouette round a
  circle, punched holes on a seeded jittered grid where the leather is thick); the filtered layer is only the fallback
  when the image can't be read. The wrapper carries no CSS filter while it holds. 13.0 s per output second on 9:16,
  9.1 on 1:1 (plain Director 9.6-10.2).
- Known limit: a product touching its photo's edge is cut flat there (it is the photo's edge).

## look.mid-century (`data.lookWorld = "upa"`, `templates/director/lib/mid-century.js`)

- One long painted background, seeded from the brand name: flat fields in brand-derived tones, angular hills, one-line
  trees with flat crowns, boomerangs and starbursts, the ink line printed off the fills.
- The camera trucks from beat to beat in held drawings (11 steps in 0.92 s, far layer at half speed) and holds while the
  line is read; only one starburst twinkles (limited animation).
- Each photo is a slanted picture card on a stake with an accent block printed off behind it; it pops in three held
  drawings. Lines on a cream kidney cartouche, words popping in two frames apart.

## Tests

`test/look-shadow-upa.test.js`. Showcases (two Formats x two unrelated brands, 9:16 + 1:1): shadow — Enchanted Loaf tip reel 9:16, North Spoke
problem -> fix 1:1; mid-century — North Spoke steps 9:16 (11.1 s per output s), Enchanted Loaf story 1:1 (8.8).
All 8/8/8/9, hook 8 (polish/readability/brand/originality).
