# Looks audit 30 (2026-12-24, Video styles run 53)

All 67 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo,
photo, text card, photo, then the end card) on two unrelated brands and two Formats, plus a third brand kit:
The Enchanted Loaf (1:1, tips list, Pulse Studio photos; cream ground, dark brown ink), North Spoke Cycles (9:16,
problem → fix, free Pexels photos kept outside the repo; navy ground, light ink) and The Enchanted Loaf's older dark
kit (9:16, dark brown ground, cream ink) as the brand-kit sweep. Then every Look changed here again in all three, and
full renders of the changed ones.

## Result
- **All 67 distinct, none retired.** Pairs checked side by side on both brands:
  - graphic-noir vs silent-film / engraved-documentary / neon-silhouette: a tilted b&w panel with only the subject in
    colour under blind shadows and a typed narration box vs a toned old reel with title cards vs a hatched plate on
    parchment with one red ink vs a drawn night room with a silhouette at the window.
  - botanical-orrery vs cloisonne / arched-ornament / iso-glow: the closest pair is orrery vs cloisonné (both a round
    photo over a dark ground with the line under it). They stay apart: the orrery keeps the real photo travelling on a
    dotted orbit round a rayed sun on a night-blue chart; cloisonné turns the photo into gold-wired enamel cells on the
    brand's dark ground and turns like a coin. Arched-ornament (a pointed arch and doors) and iso-glow (lit
    platforms in an isometric night) are far from both.
  - cloisonne vs stained-glass / marquetry / mosaic: enamel cells in a round medallion vs leaded glass lit from behind
    vs four wood veneers in a panel vs small square tiles set from the middle out.
  - ransom-collage vs cut-paper / front-page / neobrutalist-poster: one scrap per word in mixed type over a colour
    circle vs torn paper prints with a cut-paper strip vs a newspaper page vs candy cards with hard shadows and big
    numbers.
  - retro-tv-spot vs mid-century-tv / scifi-hud: a sunburst, grid floor and chrome screen with chasing bulbs and fat
    chrome words vs a cartoon TV set in a living room vs a dark console with a radar and a globe.
  - cubist-facets vs stained-glass / mosaic / bento-grid: angled shards each from its own viewpoint vs lead lines vs
    tiles vs a tidy grid of rounded tiles.
- **Two Looks dropped a text card between photos** (the words never showed; the last photo and its line stood
  through the card):
  - **liquid-glass**: only beats with their own photo got a scene. A words-only card now borrows the nearest photo
    before it (else after it) as a frosted room, statement-style, with the card's words on the pane. Its last pane also
    left 0.45 s before the end card (the render's no-gaps check failed at 20.0–20.23 s); it now stays until the end
    card is in front of it (gone by endAt + 0.7, as the other Look worlds do).
  - **showcase-3d**: the hall has a plinth per photo and nothing for a card. Building a words-only stop in the 3D hall
    is a larger job, so for now the guard keeps the Look off videos with a text card (`BLANK_CARDS` in
    src/look-guard.js). The guard also now counts a `visual: "text"` beat without a photo as a text card (before, only
    `recipe: "statement"`), so poster-reel's cream-on-cream guard holds for those too.
- **Brand-kit fault: shader-worlds on a light brand** (cream ground): the silk is made from the ground, so it is pale,
  and the Director's white headline was nearly invisible on it. On a light ground (luminance ≥ 0.35) the words now take
  the brand ink where it reads 4.5:1 on the silk's mid-tone (else the ground taken down to near black) and the
  emphasis a darkened accent (3.5:1) (`PulseFloat.paleWords`, root class `float-pale`, CSS vars `--float-ink` /
  `--float-em`). Dark kits are unchanged.
- **Small text: risograph's kicker** printed at 26–27 px (its floor was 2.4 units); now 2.7 units.
- Reader misses checked by eye and readable (by design or a reader limit): fast-cut (one word at a time), silent-film
  (each line on its own title card), cubist-facets and mosaic (slanted or framed paper labels), stained-glass,
  graphic-noir, mid-century, ink-cartoon, poster-reel, neobrutalist, cinemagraph, ascii-type, bold-minimal,
  cave-painting on the dark kit (dark words on the brown rock with the accent band: readable, kept).

## Scores after the fixes (hook / read / brand / orig / polish)
liquid-glass 8/8/8/8/8 (card beat now shown), shader-worlds 8/8/8/8/8 (words read on light brands), risograph
unchanged, showcase-3d unchanged (guarded off text-card videos). The other 63 keep their scores.

## Still open
- A words-only stop for showcase-3d's hall (a wall plaque between plinths), then lift the guard.
- The 9:16 headline below 288 px Director-wide; captions with their own room per Look; RTL mirroring of the devices
  and the newest Looks.
