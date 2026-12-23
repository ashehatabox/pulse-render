# Looks 16 Museum catalogue and 21 Receipt flipbook (Video styles run 21)

## look.museum-catalogue (`data.lookWorld = "museum"`, `templates/director/lib/museum-plate.js`)
One catalogue page per beat: parchment (the brand's light colour toward warm stone), one ink (the brand's darkest
tone), one soft accent bloom behind the plate, and 1 px hairlines as the only border. A top rail with the kicker (or
the brand name) in spaced capitals and the plate's Roman numeral; the photo as a numbered plate in a hairline frame
with a stone mat, unveiled from the bottom and pushed in very slowly; the line in the head font at 400 with
`*emphasis*` in italic, rising in word by word; a large faint Roman numeral low on the page; a page number
"03 / 05" at the foot. Statements sit centred between two hairlines. Pages slide in from the right over a hairline
edge like a catalogue being leafed through. On 9:16 the rail, plate, line and page number sit inside the 288–1248 px
band; the numeral fills the lower page. Visual rules from the HyperFrames biennale-yellow and cartesian frame presets
(Apache-2.0), ideas only.

Lessons: a plain text node between `display: inline-block` word spans can vanish around italic emphasis words — word
spacing is now a right margin on each span. A two-stop radial bloom bands into visible rings after H.264 — seven
eased stops plus a small blur render smooth.

## look.receipt-flipbook (`data.lookWorld = "receipt"`, `templates/director/lib/receipt-flip.js`)
Scout find S20. Each beat is a strip of off-white thermal paper on the brand's dark counter (torn edges, curl shade,
print-head lines): the brand name, the photo printed 1-bit (grey copy + dot screen thresholded by one hard contrast,
multiplied onto the paper), the owner's line in mono upper case (`*emphasis*` reversed out of a black bar), stars and
the brand's own web address. Never prices, totals, dates or codes. The whole strip is animated on threes (10 steps a
second): seeded shifts of a few pixels, a small turn, one of three torn-edge cuts and a 1.5 px print shift each step,
while the printed photo pushes in one step at a time — a stack of slightly different receipts flipped by hand. The old
strip tears off upward; the next feeds out of the printer slot in six steps while its print appears from the top in
eight steps.

Lesson: very light photos blow out in a 1-bit print — keep the grey copy at brightness ≤ 1 before the threshold.

Neither Look declares `keeps` yet (both hide clips), so the picker keeps them off clip, compare and Arabic videos.
