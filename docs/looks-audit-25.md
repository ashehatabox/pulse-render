# Looks audit 25 (2026-12-23, Video styles run 33)

All 37 Looks photographed with `scripts/look-stills.js` on the same five beats (photo, photo, text card, photo, photo)
on two unrelated brands: The Enchanted Loaf (1:1, Pulse Studio photos) and North Spoke Cycles (9:16, free Pexels photos,
kept outside the repo). A third spec put the three Format devices (time ladder, lab dashboard) inside eight Looks
(9:16). Full renders of the two Looks that were fixed.

## Result
- **All 37 distinct, none retired.** Pairs checked side by side: mid-century-tv vs mid-century (one TV set in a room vs a
  trucked painted landscape with cards on stakes), shadow-theatre vs neon-silhouette (lamp-lit paper screen and coloured
  puppets vs a night room with black figures), chalkboard vs hand-drawn, ligne-claire vs ink-cartoon, pop-up-book vs
  picture-book, front-page vs poster-reel.
- **cinemagraph (fixed):** on a 3.6 s beat the line was fully on screen for only ~0.3 s (it came in at +0.6 s over 0.9 s
  and left 1.8 s before the next beat); the text card likewise ~0.7 s. The line now arrives as the cross-fade settles
  (+0.25 s, 0.7 s fade) and leaves as the next cross-fade starts: ~2 s on a 3.6 s beat. Its shade went 0.52 → 0.6.
  Full render 1:1: 8/8/8/9/8, 9.2 s per output s.
- **ligne-claire (fixed):** on square the previous page slid only to −0.25 W at 0.4 opacity, so its cut-off caption peeked
  in at the left edge of the next page. It now slides to −0.45 W and fades out.
- **Time ladder × type Looks (guarded):** kinetic-type, fast-cut, bold-minimal and poster-reel set their own big words in
  the band where the ladder draws its rail and rolling label; the label printed over the line. `src/look-guard.js` now
  names a `ladder` need (any beat with `beat.rung`) and leaves those four Looks off such videos (`keeps: ["ladder"]` lifts
  it). The lab dashboard and the repeat tag were clear in every Look tried. Pulse's look picker should make the same
  check (note for the video engine).

## Still open
- neobrutalist-poster's statement numeral half hidden under the plane (minor, seen in audits 22–25).
- The 9:16 headline below 288 px Director-wide; captions with their own room per Look; RTL mirroring of the devices.
