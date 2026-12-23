# Looks 12 Risograph and 14 Cinemagraph calm (Video styles run 20)

## look.risograph (`data.lookWorld = "riso"`, `templates/director/lib/riso-print.js`)
One printed sheet per beat: brand-tinted grid paper, four registration marks, exactly two inks (ink A = the brand
accent, ink B = the brand's darkest tone toward black). Photos are printed as two plates (a grey copy screened with
each ink, multiplied onto the paper) under a static halftone dot screen; plate B sits 4–7 px out of register (seeded
per sheet) and wobbles up to 1.5 px six times a second (seeded step, never the clock). Lines are heavy upper-case in
ink B with an ink A overprint copy; `*emphasis*` sits on a flat ink A block. Statements are the line huge over a flat
ink A plane. Cuts hide behind a flat ink A plane sweeping across the frame. 9:16 keeps the line and the print inside
the 288–1248 px band; a halftone foot block fills the lower area (decor only).

Lessons: tinting a grey copy with `mix-blend-mode: lighten` gives pink midtones (max per channel); `screen` maps
black → ink and white → paper. CSS only.

## look.cinemagraph (`data.lookWorld = "still"`, `templates/director/lib/cinemagraph.js`)
Every photo full frame and locked. One soft round region round the focus point lives: 12 horizontal bands of the
photo slide on a travelling sine (flow), the region breathes, a warm glint crosses it and light motes drift up. Every
motion runs a whole number of cycles per beat (`cycles(seconds)`), so each beat loops (last frame = first, tested).
One quiet line in the head font, 1.2 s cross-fades, statements on the brand ground. The calmest Look (S26 calm mode).

Lesson: breathing alone (scale ≤ 1.02) cannot be seen at phone size; the band ripple is what reads as "alive".

Neither Look declares `keeps` yet (both hide clips), so the picker keeps them off clip, compare and Arabic videos.
