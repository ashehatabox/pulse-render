# Looks 70 VHS home tape and 71 Art Deco poster (Video styles run 55)

Both from the Video styles plan section 6.3 photo treatments ("retro VHS"; "Bauhaus, Constructivism, Art Deco, Swiss"),
ideas only, each the whole video's picture world (`data.look`), tested on two Formats (tips list, problem → fix) × two
unrelated brands (The Enchanted Loaf demo on its cream kit; North Spoke demo with free Pexels photos kept outside the
repo), 9:16 + 1:1. Full renders: all gates pass (timings in the catalog `renderCost`).

## look.vhs-tape (`lib/vhs-tape.js`, world `vhs`, `window.PulseVhs`)
- Every photo full frame, painted once as a tape picture: 360-line soft luma, colour (Cb/Cr) box-blurred along each row
  and shifted right of the luma (the bleed), lifted blacks, a faint accent cast in the shadows, row noise. A slow
  handheld push toward the focus (`data-why`).
- Fixed scanlines, a head-switching tear along the bottom 2.8% (stepped 6×/s), a tracking band drifting up over the
  whole video, and the picture plane slipping on seeded steps 12×/s (`jitter(n)`, hash only).
- OSD in a blocky mono face: PLAY ▶ / ◀◀ REW, the real elapsed counter H:MM:SS (never a date), the kicker in the accent;
  each row on a dark chip (the first render failed contrast 1.5:1 over a white wall). Changing OSD words are separate
  spans switched by visibility sets, no text tweens.
- The line in a camcorder title generator: upper case on a black box, emphasis in the accent (≥ 5:1), typed on in steps
  from the second shot (frame 0 shows the whole line: the first render opened on "GE").
- Every cut a rewind (0.55 s): REW, six noise bands sliding up, the picture skewing and slipping; no full-frame flash.
- A words-only beat is the VCR's blue screen (VCR blue leaned toward the brand's darkest tone) with a blinking cursor.
- Found: `ui-monospace` isn't in the render's Chromium (the title fell back to a sans) → DejaVu Sans Mono / Liberation
  Mono first.

## look.deco-poster (`lib/deco-poster.js`, world `deco`, `window.PulseDeco`)
- One symmetrical wall in the brand's deepest tone, ONE metal (accent leaned toward brass, ≥ 5.2:1): a 34-ray sunburst
  with three rings from the bottom centre turning ±2.5° over the video, a stepped-corner double border, and on 9:16 a fixed
  stepped fountain motif at 70–90% (no words there).
- Each photo a two-tone plate (wall → accent → cream) in a stepped window with two metal hairlines, a level push and one
  metal gleam; the kicker in spaced capitals between « »; the line in tall spaced capitals on a stepped plaque.
- Every cut a fan wipe from the bottom centre (clip polygon from one proxy, `fanClip(p)`), its leading edge a bright metal
  rib; the new poster carries its own wall, fan and fountain only during the wipe, then the shared turning fan shows again.
- Found: the 9:16 plaque reached 1272 px (test) → centred at 58.3%; the first fan edge was a 3 px line, hard to see → a
  glowing rib; 1:1 kicker raised to 4 u.
