# Looks audit 29 (2026-12-24, Video styles run 49)

All 61 Looks photographed with `scripts/look-stills.js --read --small` on the same five beats (photo hook, photo,
photo, text card, photo, then the end card) on two unrelated brands and two Formats: The Enchanted Loaf (1:1, tips
list, Pulse Studio photos; a cream ground with a dark brown ink) and North Spoke Cycles (9:16, problem → fix, free
Pexels photos kept outside the repo; a navy ground with a light ink). Then every Look changed here again in all four
shapes × brands (stills, read back clean) and full renders of the doubtful ones.

## Result
- **All 61 distinct, none retired.** Pairs checked side by side: woodcut-print vs engraved-documentary / dry-ink /
  risograph (carved black masses over one colour block vs fine hatching plates on parchment vs dry-brush streaks on a
  scroll vs halftone dots off register), illuminated-page vs museum-catalogue (gilded initial, vine and gold frame on
  vellum vs a ruled catalogue plate with Roman numerals), spiral-groove vs pinscreen / ascii-type / op-art (one spiral
  in a disc vs steel pins under one lamp vs typed letters vs a full-frame field of bent lines), gouache-poster vs
  duotone-opening / mid-century (five brushed coats under a title band vs two hard levels with a swapping ground vs a
  painted landscape with picture cards), industrial-poster vs neobrutalist-poster / duotone-opening / front-page (a
  black-and-white plate, reversed title and hazard bands vs candy cards with shadows vs flat shapes vs a newspaper).
- **Three Looks printed their words in a colour that can't be read on a light brand** (a cream ground with a dark ink,
  which is what most saved brand kits look like). All fixed; North Spoke (dark ground, light ink) is unchanged.
  - **hand-drawn:** every headline and kicker was written in the brand ground on the pale page — cream on cream, nearly
    invisible on every beat. The words now take the ground only where it reads (4.5:1); otherwise the brand ink, else
    the ground taken down to a dark brown-black; the emphasis darkens the accent until it reads (3.5:1)
    (`PulseDrawn.wordsInk` / `emInk`, CSS vars `--drawn-ink` / `--drawn-em`).
  - **showcase-3d:** a light ground is pulled toward black for the hall, but the words stayed in the dark brand ink —
    brown on near-black. A dark ink in that hall now gives way to the light ground (or a warm white), and the hall's
    lights follow it, so the hall is no longer lit brown.
  - **neon-silhouette, pixel-world and pov-doodle (drawn scenes):** the words-only beat stands on a dark set (night
    room, dark sky box, dark set) and was written in the dark brand ink. With a dark ink, scenes now write it in the
    light photo ink (`.scene-light-words`).
- **Small text (under 28 px on a 1080 frame) in ten Looks, raised to 2.7 units (29 px) or more:** blueprint-explainer
  (title block: a long brand name now goes on two tighter lines instead of shrinking to 19 px; kicker), pop-up-book
  (kicker tab 4 → 5 units: it stands in the scaled book, so it printed at 24 px), front-page (dateline and photo caption
  on square), receipt-flipbook (kicker and web address), museum-catalogue (top rail on square), cinemagraph,
  documentary, video-essay, liquid-glass and showcase-3d (kickers on square). All four shapes × brands read back with no
  small text left.
- **blueprint-explainer:** the full render's no-freeze check failed on the held words-only sheet (12.7–15.9 s); the note
  box now has a slow push.
- Reader notes that are by design: fast-cut flashes one word at a time; silent-film shows each line on its own title
  card; illuminated-page's gilded initial splits the first word. Misses checked by eye and readable: neobrutalist,
  ink-cartoon, poster-reel, ligne-claire, mid-century, cave-painting, stained-glass (one beat each, words on their own
  panels).
- Noted, not changed: gouache-poster's words-only beat paints a plain sun-and-sky poster above the line on every brand;
  duotone-opening stacks a short line one word per row on square.

## Scores after the fixes (hook / read / brand / orig / polish)
hand-drawn 8/8/8/8/8, showcase-3d 8/8/8/9/8, neon-silhouette 8/8/8/8/8, pixel-world 8/8/8/9/8, pov-doodle 8/8/8/8/8,
blueprint-explainer 8/8/8/9/8, pop-up-book 8/8/8/9/8; the other small-text Looks keep their scores.

## Render cost (s per output second, this container, 23 s videos)
pop-up-book 9:16 NS 13.6 (all gates pass); blueprint-explainer 1:1 EL 9.2 (all gates pass after the push; 10.6 and a
no-freeze fail before it); hand-drawn 1:1 EL 8.4 — words now read, but the render's checks flag the cuts of this beat
plan: an empty page for 0.2 s before the end card (20.0 s), a bare page for a moment at the two cuts round the
words-only beat (12.0, 16.0 s) and still holds of about 2 s. Those come from the Look's erase-then-redraw cut, not
from the colour change (the faint words couldn't fill the page either); **first job of the next run**.

## Still open
- The 9:16 headline below 288 px Director-wide; captions with their own room per Look; RTL mirroring of the devices and
  the newest Looks; `keeps` for older Looks.
- A brand-kit sweep (cream/dark-ink, white/black, dark/pale, mid-tone) over every Look's words should become part of
  each audit: this one found three Looks that only the light-ground brand exposes.
