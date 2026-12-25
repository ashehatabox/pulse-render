# Looks 40 Red-figure vase and 41 Isometric glow world (Video styles run 35)

Two whole-video Looks from the Video styles plan section 6.3, both CSS/SVG/canvas (no WebGL), both deterministic.

## look.red-figure (`lib/red-figure.js`, world `amphora`, `window.PulseAmphora`)
The whole video is the body of one black-glazed vase seen straight on: glaze from the brand's darkest tone, one fixed
sheen on the left, a running key (meander) border above and below the frieze, neck lines, a band of rays near the
foot, a few faint seeded cracks. Each beat is one panel of the frieze: the owner's photo painted once into a canvas as
a red-figure picture (light shapes in three clay tones from the brand accent pulled toward terracotta, dark shapes and
the ground left as see-through glaze, edges as fine black relief lines, the field fading out from the middle so the
outline is the subject's own). The kicker is a spaced name label above; the line is clay-light serif with the emphasis
word black on a clay chip. Every cut is the vase turning: the panel rounds the curve to the left, the next comes round
from the right, and the borders and rays run the same way.

- Differs from engraved-documentary (black line engraving on parchment, one red spot colour), shadow-theatre,
  neon-silhouette, silent-film, ink-cartoon.
- Scores 8/8/8/9, hook 8 (two Formats: tips list, problem -> fix; two brands: The Enchanted Loaf, North Spoke Cycles;
  9:16 and 1:1). Cost 11.0 s per output second on 9:16, 8.9 on 1:1 (plain Director 9.6-10.2 on these containers).
- Fixed after the first stills and render: the painted panel showed as a darker rectangle over the sheen (glaze pixels
  are now transparent) and its field was a hard oval (the field now fades from the middle, so the outline follows the
  subject); the outgoing and incoming panels overlapped mid-turn (the old panel is gone before the new one comes round).

## look.iso-glow (`lib/iso-glow.js`, world `iso`, `window.PulseIso`)
One night world in isometric projection: a faint grid floor in the brand's glow colour, one raised platform per beat on
a seeded zigzag route to the right, a path along the grid joining them, small glowing cubes. Each cut the camera glides
along the path to the next platform and the stretch walked lights up behind it. On arrival the platform's top lights
and the photo rises out of it as an upright card with a glowing rim; it sinks before the camera leaves. The line sits
in the sky above (bold sans, emphasis in the glow colour) with the kicker on a glowing chip. Words-only beats: a beacon.

- Differs from showcase-3d (a perspective Three.js gallery hall), scifi-hud, designed-board, pixel-world,
  cardboard-diorama.
- Scores 8/8/8/9, hook 8 (same two Formats and brands, 9:16 and 1:1). Cost see the catalog entry (9:16 and 1:1).
- Fixed after the first render: neighbouring platforms were cut in half at the frame edge and read as big triangles
  (6 grid units a step now, so only a tip shows); the empty travel between cards was shortened (0.8 s glide); the line
  on 9:16 and square was small and on square touched the card (bigger base size, narrower column).

## Still open
- Voice captions: both Looks keep to videos without a voice until each has its own caption room (no `use.captions`).
- RTL: neither Look mirrors its layout for Arabic yet.
- Owner clips: both hide the Director's pictures (`keeps: ["words"]` only).
