# Look 17: designed board

Video styles run 12 (2026-12-22). A Look "world" (`data.lookWorld = "board"`, templates/director/lib/designed-board.js)
drawn in `#fx` over the usual pictures. It sets its own words, so the Director's headline cards are off (`LOOKTYPE`).

## What it does
- One continuous camera over one board: `data.board` = cork (default) | slate | blueprint | paper, tinted by the brand
  ground (CSS gradients only, static).
- Every photo beat is a station: the photo pinned as a print (light border, accent pin, tilt, hard offset shadow), the
  line on an index card (head font, dark on cream, accent margin), the kicker (only when the owner gives one) as an ink
  stamp that slams onto the print with a small camera shake. Statement beats are one big index card.
- Stations sit in a snake (2 columns on 9:16, the next row's prints peeking in under the station; 3 on square), so the
  camera travels a short way (0.95 s, power2.inOut, from 0.6 s before the beat) while a string in the accent draws on
  pin to pin. On a station the camera drifts 1.6 units toward the next one.
- A spotlight fixed to the frame darkens the edges; visited prints and cards dim to 0.45.
- When the last beat is ≥ 2.8 s the video ends on a pull-back to the whole board (1.0–1.4 s).
- Word locks (E13): card words arrive as they are said; the stamp lands on its heard kicker word (lock `from: "kicker"`),
  else the beat's first number/accent lock, else 0.35 s after the camera arrives.
- 9:16 places: print 15.5–46% down, card 48.5–64.5% (safe band). Square: print top-left 8–62%, card 60–90%.

## Source
Look 17 of the Video styles plan. Method and rules read from cinematic-skill (github.com/Moh4696/cinematic-skill, MIT):
one hero per line, hits on the spoken word, the camera following a string, visited items dim, a composed final pull-back,
labels ≥ 3% of the frame height. No code copied (theirs is Skia/Python); everything here is our own.

## Tested (local, media outside the repo)
- 9:16 process / how-it's-made on Enchanted Loaf photos, cork board, with hand-written locks (23.4 s in 139 s, 5.9 s per
  output second).
- 1:1 problem → fix on the North Spoke demo brand (Pexels 276517, 1149601, 1595483), slate board (20.2 s in 82 s, 4.1).

## Audit 20 (run 86)
Looks 1–5, 13 and 17 rendered on the same five beats (1:1, Enchanted Loaf): all seven clearly different. Found and
fixed a bug: since run 80 the Look grade / treatment wrappers carry the pictures' track index as a z-index, which put
them over `#shade` / `#shade2` (z auto), so analog-film's deep band never showed; `.graded #shade, .graded #shade2`
now sit at z 6 (cards are 7). The deep band also reaches further on square.
