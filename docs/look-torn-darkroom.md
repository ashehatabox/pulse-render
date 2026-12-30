# Looks 88 and 89: Torn window and Darkroom print (run 141, Video styles run 67)

Both are whole-video picture worlds (`data.lookWorld`), CSS/DOM only, deterministic (timeline-driven, seeded), with the
brand's colours and fonts and the owner's photos and words. Neither declares `use.captions`; both `use.keeps: ["words"]`.

## look.torn-window (`lib/torn-window.js`, world `torn`, `window.PulseTorn`)

A stack of sepia plates; the tear is the cut.

- Each photo beat is a full-frame plate: the photo painted once (`sepiaPaint`) in one brown ramp (deep brown shadows,
  cream lights, grain, soft foxing, a darker edge), pushed slowly toward its focus.
- The line sits on a torn paper slip (ragged left and right ends, a soft shadow) pasted across the plate: head font, brown
  ink, the emphasis word italic in the brand colour deepened to ≥ 4.6:1 on the slip. 9:16 slip at 19–36% of the height;
  1:1 and 16:9 low (62–89%). The kicker sits on a small brand-colour tab (deepened to ≥ 4.6:1 under cream letters).
- Every cut a ragged hole (`rag(cx, cy, R, seed)`, 56 points, a seeded torn edge) opens in the old plate at the next
  photo's focus (kept off the words' band) and widens (0.8 s power2.in from 0.72 s before the beat) with a white torn-fibre
  edge and a soft shadow round it, until the next plate fills the frame. The old plate gives a small tug as it starts.
- A words-only beat is a bare old paper plate with a ruled double border, the line large in the middle, a brand-colour rule.
- The type shrinks to fit its box; no word is ever dropped.

## look.darkroom-print (`lib/darkroom.js`, world `darkroom`, `window.PulseDarkroom`)

One darkroom under a red safelight.

- A dark wall, one red safelight glow from the upper left, a drying line across the top, a developing tray in the brand
  colour sunk toward the red dark, rocked all video long by `rock(t)` (a pure function of timeline time), its liquid
  catching a sliding sheen.
- Each photo beat a white sheet slides into the tray and the photo develops on it out of the white, darks first
  (contrast 0.25 → 1, brightness 2.6 → 1: white paper first over 1.05 s from 0.2 s into the beat; the first print is already half up at
  frame 0). The photo is painted once (`printPaint`) as a black-and-white print seen under the safelight.
- The line is on the wall above the tray (9:16 at 21.5–41.5%; 1:1 and 16:9 right of the tray), pale, the emphasis word in
  the brand colour lifted to ≥ 4.6:1 on the wall; the kicker on a strip of white tape.
- Every cut the print is lifted out and pegged on the drying line (9:16: line at 7.5%, prints 8.5% high, clear of the
  words); the last four hang there.
- A words-only beat develops a type print: the line comes up dark on the sheet, the emphasis word in the brand colour
  deepened to ≥ 4.6:1 on the paper.

## Tests

`test/look-torn-darkroom.test.js`: contrast of every text colour on 9 brand colours (pale yellow and mint included),
layouts inside the frame and the 9:16 words inside 288–1248 px, the seeded rag, the develop curve, the rocking's size, and
the wiring (looks.js, the world whitelist, the template's script tags and build calls, the catalog entries).
