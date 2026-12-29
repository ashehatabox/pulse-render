# Caption skins (Video styles E4)

`data.captionSkin` picks how the spoken captions look (a Look sets it with its `captionSkin` field). Without it the Director keeps its dark pill with the spoken word lit (`overlay.captions`). Code: `templates/director/lib/caption-skins.js` (wired in the Director where the captions are built), CSS in the Director under "E4 caption skins". Catalog kind `caption` (7 items).

| id | chunk | entry | look |
|---|---|---|---|
| `karaoke` | ≤ 6 words / 34 chars | 0.3 s rise, cubic-bezier(0.22, 1, 0.36, 1) | cream pill, grey words fill dark as said |
| `slam` | 1 word | 0.2 s from 1.6×, cubic-bezier(0.12, 0.9, 0.25, 1.06) | huge uppercase word, dark stroke, one accent word a group |
| `accent` | ≤ 4 words / 24 chars | 0.4 s mask rise, cubic-bezier(0.16, 1, 0.3, 1) | heavy white sans on a soft shade, one italic serif accent word |
| `mono` | ≤ 2 words / 16 chars | 0.2 s pop, cubic-bezier(0.3, 1.25, 0.6, 1) | monospaced uppercase boxes, the said word's box in the accent |
| `outline` | ≤ 4 words / 22 chars | 0.3 s word-grow, cubic-bezier(0.2, 1.3, 0.4, 1) | heavy uppercase, light accent fill, thick black outline |
| `glow` | ≤ 4 words / 24 chars | 0.36 s focus-in from blur, cubic-bezier(0.25, 0.8, 0.25, 1) | italic head font on a dark shade, words light with an accent glow |
| `chips` | ≤ 5 words / 30 chars | 0.2 s pop per word, cubic-bezier(0.3, 1.3, 0.6, 1) | a rounded chip per word, the said chip in the accent |

Rules
- Inside the 9:16 safe band: the caption's bottom edge sits at 1248 px of 1920 (35% from the bottom); 10% on square and wide.
- Chunks are re-split from the voice's caption groups with the words shared out evenly (no lone word), never across a group.
- While the voice runs on, a chunk leaves on the very frame the next one comes (`takeTurns`), and the new one is there at once with only its movement playing. A fade there printed two captions over each other. After a real pause (over 0.3 s between two lines) a chunk fades as each skin says. A new skin leaves through `leave()`.
- The marked word (accent, slam) is `beat.stress` from the worker's word locks (E13) when it falls in the chunk, else the longest word of 5+ letters.
- Colours from the brand (ground, ink, accent); the outline fill falls back to #f4c543 only when the accent is too dark under a black outline; the accent word on a dark shade is lifted toward white until it reads 4.5:1.
- Colour changes are cross-fades of stacked copies (no colour tweens). Deterministic.
- Looks: kinetic-type → mono, analog-film → accent, cut-paper → chips, hand-drawn → outline.

Tested run 83: all seven on 9:16 (Enchanted Loaf) and 1:1 (North Spoke demo brand); render cost unchanged (≈ 5.7–7.5 s per output second locally).
