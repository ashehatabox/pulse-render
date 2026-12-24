# Looks 60 Op art and 61 Industrial poster (Video styles run 48)

Both from plan section 6.3 ("op art (concentric lines that vibrate round the subject) and industrial poster (yellow and
black, heavy grotesque title)", framelab_aistudio; ideas only), each the whole video's picture world (`data.look`), tested
on two Formats (tips list, problem → fix) × two unrelated brands (The Enchanted Loaf demo; North Spoke Cycles demo with free
Pexels photos kept outside the repo), 9:16 + 1:1, all four full renders pass every gate.

## look.op-art (`lib/op-art.js`, world `opart`, `window.PulseOpart`)
- One field of parallel horizontal lines edge to edge (spacing = short side / 70). The photo is never shown as a picture:
  it bends the lines — dark pushes a line down and swells it, light leaves a hairline — inside a soft window that fades to
  straight lines at the edges.
- The field is repainted each frame at 3/4 size from one clock tween; the lines creep 0.25 spacing a second (the field
  vibrates while the picture holds). Every cut morphs one photo's bend field into the next over 0.9 s; lines never break.
- Words on one flat paper label (ink rule, accent bar). Words-only: the lines swell over one round bulge.
- Found: with spacing /40 and only displacement the photo read as noise; spacing /70, width as the main carrier
  (0.05–0.93 of a spacing), less displacement (0.7) and an unsharp pass made the loaf, muffin and bikes read.
- Flash: 0 in the render's stimulation pass. Contact sheets downscaled below ~250 px wide turn the lines grey (aliasing
  of the sheet, not the video).

## look.industrial-poster (`lib/hazard-poster.js`, world `hazard`, `window.PulseHazard`)
- Two colours only: the brand accent as the signal ground (lightened until ink on it reads ≥ 7:1) and the darkest tone as
  ink. The photo printed once as a hard black-and-white plate (steep S curve, fixed grain); title weight 900, upper case,
  reversed out of an ink block, emphasis in the signal colour; kicker on an ink tag.
- Hazard bands creep along the top and bottom edges the whole video. Every cut is a ribbed roller shutter with a hazard
  edge (down 0.34 s, up 0.5 s), then the title stamps down. Words-only: the title big on an ink panel in a hazard frame.
- The stimulation pass counts the shutter as one flash per cut (8.6 a minute at 3.6 s beats; under the gate) — keep beats
  ≥ 2.4 s (the Look's pacing min).

Neither declares `use.captions` (both set their own line; the 9:16 lower third stays free); both `use.keeps: ["words"]`.
