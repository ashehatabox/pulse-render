# pulse-render

The render worker for Pulse videos (decision 0076 in ashehatabox/pulse).
Private: customer renders never go through `ashehatabox/video-studio`.

## How a render runs

1. Pulse creates a `video_renders` row and starts `.github/workflows/render.yml`
   with `workflow_dispatch` (inputs: `render_id`, `manifest_url`, `callback_url`).
2. The run asks Pulse for a **manifest** (`POST /api/video/render-manifest`,
   signed): the spec, download links for the media, and short-lived upload links.
3. It copies the spec's template from `templates/<name>/`, downloads the media,
   writes `spec.js` (`window.__SPEC`), lints and renders with HyperFrames.
4. ffmpeg makes a poster frame and a contact sheet, and measures loudness.
5. It uploads the MP4, poster and sheet with the upload links, then calls
   `POST /api/video/render-callback` (signed) with the result or the error.
   The result carries `timing` {durationSeconds, beats[] {start, seconds, visual},
   captions}: the beats as rendered, after retiming to the voice, the owner's
   recording or their footage.

The worker holds no database keys. Both calls are signed with one shared
secret, `RENDER_WEBHOOK_SECRET` (HMAC-SHA256 over `<timestamp>.<body>`,
headers `x-pulse-timestamp` and `x-pulse-signature`, 10-minute window).

## Setup (once)

- Repository secret `RENDER_WEBHOOK_SECRET`: the same value as in Pulse's
  GoDaddy settings.
- In Pulse: `RENDER_GITHUB_TOKEN` (a fine-grained token limited to this repo,
  "Actions: read and write"), `RENDER_REPO=ashehatabox/pulse-render`,
  `RENDER_WEBHOOK_SECRET`.
- The workflow must be on `main` for Pulse to start it.

## Templates

One folder per template under `templates/`. A template is a HyperFrames
composition that:

- loads `spec.js` and reads everything from `window.__SPEC`;
- writes `__WIDTH__`, `__HEIGHT__` and `__DURATION__` where HyperFrames needs
  numbers (the worker fills them in);
- keeps all timing in one place and follows the motion rules in the
  motion-style-scout skill (strong ease-out entries, one thing moving at a
  time, reading holds, frame 0 never black, no layout-property tweens).

`templates/_fonts/` holds shared open-licence fonts (DM Sans, SIL OFL 1.1),
copied into every project as `assets/fonts/`.

| Template | Video type | Phase |
|---|---|---|
| `smoke-test` | 0 (test) | V0 |
| `faceless-narrated` | 8 Narrated with stock footage | V1 |
| `kinetic-text` | 6 Moving text (`data.variant`: tip, offer, faq, quote) | V1 |
| `slideshow` | 5 Slideshow (the owner's photos as `p0…` image media; worker writes `<img id="bi<beat>">` at `<!--__BEAT_IMAGES__-->`) | V1 |
| `carousel-video` | 9 Carousel as a video (the post's slides as `s0…` image media, shown whole and swiped in like the carousel) | V1 |
| `before-after` | 11 Before and after (media `before` and `after`, written as full-length `<img id="m-<id>">` at `<!--__MEDIA_IMAGES__-->`; wipe reveal, then a split to compare) | V1 |
| `audiogram` | 13 Audio clip (the owner's recording as audio media `audio`, optional photo `photo`; the recording sets the length, the end beat follows it; the worker adds `audio.levels` (30 a second, 0..1) for the moving wave; key line per beat and word captions) | V1 |
| `personalised` | 18 Personal video (photo beats `bi<beat>` and text beats; Pulse fills {{name}}/{{offer}}/{{city}} and sends `data.person`, whose words light up in the accent colour; a "For <name>" tag over the first beats; voice and captions like type 8) | V1 |
| `prepare-footage` | 7 and other V3 types, step 1 (no video made): each of the owner's clips (media `f0…`, kind video) is cleaned (H.264, 30 fps, short GOP, ≤1920 px, ≤180 s, or `data.maxSeconds` up to 900 s for a long video cut into shorts) and uploaded to `uploads.<id>`, a contact sheet to `uploads.<id>-sheet` (6 frames across, one row when they fit; frames 560 px wide for type 10 so the words on a recorded screen can be read, 240 px otherwise); the callback carries `prepared: true` and `footage[]` {id, seconds, width, height, hasAudio, words[], scenes[]} | V3 |
| `faceless-narrated` + footage beats | 7 Owner footage edit: beats with visual `footage`, media `f<n>`, `from` (seconds into the clip; written as `data-media-start`); with `data.footageAudio` each beat plays its own part of the clip's sound, captioned | V3 |
| `faceless-narrated` + `data.punchIn` | 3 Talking to camera: footage beats of the owner talking, hard jump cuts that switch between a wide and a close frame on the face (scale 1.0 / 1.22, centred at 32% height), their own sound and captions | V3 |
| any footage beat with its own sound | Clean cuts (`src/clean-cuts.js`): just before the sound is cut, an edge that clips a word, or puts a blink on the last or first frame, moves up to 0.5 s to a clean place (words from the padded whisper window, with the end of a line taken from the sound itself, since whisper often ends its last word 0.2-0.4 s early; eyes and movement around each edge from MediaPipe's Face Landmarker, Apache 2.0, CPU, model downloaded at run time). A clean edge and a join inside one take never move. A moved beat carries `nudged` {head, tail} in seconds; `data.cleanCuts: false` turns it off; without the model the cuts follow the words alone, as they do in a `screen-demo`, where nobody is in the picture | V3 |
| `screen-demo` | 10 Screen demo: footage beats from the owner's screen recording, shown whole inside a panel; a step with `focus` {x, y} (a point in the recording, 0–1) zooms in until the button can be read (about 2.4× for a desktop recording in 9:16) and moves it toward the middle without passing the picture's edge (the worker passes each clip's size as `sizes`); a step without one zooms to where the pointer or the typing came to rest (`hands`), else gets a small zoom toward a different part; a step that ends before the screen has answered stays up to 1.3 s longer, never into the next sentence (`src/screen-steps.js`), and the picture turns to the part of the screen that changed (`answer` {at (seconds into the step), box [x0, x1, y0, y1]}, measured by the worker); their own sound (`footageAudio`), captions, a headline per step above the screen, end card | V3 |
| any footage template + `data.greenScreen` | 12 Green-screen: {person: clip media id, background: picture media id, side}. Before the build, MediaPipe's selfie segmenter (Apache 2.0, CPU, no key; model downloaded at run time; needs libegl1/libgles2) makes a person mask (biggest shape only, bottom edge faded) and ffmpeg stands the person in front of the picture at the video's size; the result replaces the clip. Tall videos stack headline, picture (fit to width, a tall one scrolls), captions and the person; wide and square put the picture on the left and the person on the right (a landscape clip is cut to 3:4 around its middle) | V3 |
| (any template) + `data.language` | 14 Translated video and any non-English video: captions are read with the multilingual whisper model in that language; Arabic, Hebrew, Persian and Urdu captions and headlines read right to left. Chinese, Japanese and Thai script lines are cut into words with `Intl.Segmenter`, shown without spaces and grouped by characters (14 per line, breaking after a comma or full stop). The worker installs `fonts-noto-cjk` or `fonts-noto-core` on the runner only when the video's language needs them and fontconfig has none (`src/lang.js`). Type 14 uses `faceless-narrated` with footage beats under Gemini voice lines (`vo<beat>`) made by Pulse | V3 |
| `prepare-footage` + `data.sourceLanguage` | The language the owner speaks in their clips, for the word timings: a code (`fr`, `ar`, `hi`, …) uses the multilingual whisper model in that language, `"auto"` lets it detect the language, and none means English (`base.en`). Each prepared clip in `footage[]` reports `language`: the code it was read in (the one detected for `"auto"`), for Pulse to send as `data.language` on the edit render | V3 |
| `measure-reference` | Match a video the owner likes (no video made, nothing uploaded, so the manifest needs no upload links): up to 3 videos (`f0…`) of at most 180 s are measured by `src/measure.js`; the callback carries `prepared: true` and `measured[]` {id, seconds, width, height, shots {count, median, shortest, longest, first}, motion {perSecond, still, gentle, busy}, colours[] {hex, share}, brightness, text {share, words, band} or null, sound {lufs, wordsPerSecond, bpm, cutsOnBeat} or null}. Numbers only: the words, picture, music and graphics are never sent back. `text` needs `tesseract`: a CI runner installs it for this job only, and it is null when that fails | V3 |

Media videos for beats are written into the HTML by the worker where a
template puts `<!--__BEAT_VIDEOS__-->` (one muted `<video id="bv<beat>">` per
beat that shows a video file), because HyperFrames reads media elements before
any script runs.

## Audio layer (V1)

`src/audio.js` runs before the render for every template except the smoke test:

- **Voice:** one line per beat with `voiceover`. Kokoro (`af_heart`, `af_bella`,
  `bf_emma`, `am_michael`, `bm_george`, speed 0.85–1.1) through `hyperframes tts`.
  When `data.voice.engine` is `gemini`, Pulse sends the lines as audio media
  `vo<beat>` made on the workspace's own key; the worker holds no AI key.
  Kokoro reads "$12" as "dollar twelve", "5:00" as "five zero zero" and short
  forms by their letters ("Dec." as "deck", "48 hrs"), so an English line is
  spelled out for it first (`src/sayable.js`: money, clock times, years, phone
  numbers, days, months, measures, ranges, fractions, addresses). Check a new
  rule on the voice's own phonemes (`kokoro_onnx.tokenizer.Tokenizer().phonemize`):
  a word reader writes figures back and hides the fault. The caption keeps
  what was written.
- **Timing:** a beat stretches when its line is longer (plus 0.35 s), and the
  video gets longer; nothing is cut off. Lines start 0.15 s into their beat.
- **Music:** `src/music.json`, four free-for-commercial Mixkit tracks per mood
  (calm, warm, upbeat, hopeful), picked from the render id.
- **Where the music opens** (`src/music-lift.js`, plan 6.8): the cut of the video's peak (`beat.energy`, not in calm
  videos, on footage or the owner's own audio). A track with a lift of its own (`lifts` in `music.json`) starts as far
  in as it takes for that lift to land there (not with `music.snap`, whose cuts move onto the beat); music that left for
  the key line comes back in one step on that cut; any other track plays 3 dB lower until it. The line on that cut waits
  up to 0.45 s when its beat has room. Reported as `audio.lift` {at, by: track | return | step}.
- **Tracks:** `data.music.pick` (a number, taken modulo the mood's list) says which one, so every version of a video
  keeps its music; without it the render id decides, as before. `level`, `from`, `until` and `lifts` in `music.json` are
  measured with `node scripts/measure-music.js --files <dir of <id>.mp3> --write`: **run it when a track is added.** A
  track mastered far under the others is brought up, and a soft intro of 4 s or more is skipped.
- **Mix:** music at `data.music.volume`, ducked `duckDb` (9) while lines play,
  dipped a further 3.5 dB around 1.8 kHz while a line is spoken so words stay
  clear (`VOICE_DIP`; pauses keep the full sound), made voices evened out
  (`VOICE_EVEN`, never on an owner's recording),
  silent for the key line when `data.music.hush` names its beat (E21: out just
  before the line, back after it; `audio.hush` {start, end}),
  fades, two-pass loudnorm to `data.loudness` (-14 LUFS, -1.5 dB TP), then a
  peak limiter 1 dB under the true-peak target (music-only mixes stay under it
  after the AAC encode). The render
  is silent; the mix is added after with ffmpeg (picture not re-encoded).
- **Sound effects (optional):** `data.sfx` turns on [earshot](https://github.com/Leonxlnx/earshot)
  (MIT, v1.0.0, CPU only, no model or key; rendered sounds are free for
  commercial use without credit). `"auto"` or `{ kit: "soft" | "crisp" | "bold" }`
  puts a cut sound on each beat change (none on frame 0, at least 1.2 s apart)
  and a sting on the last beat; `{ cues: [{ beat, sound } | { at, sound }] }`
  picks sounds by id from `earshot sounds`. Each sound's peak lands on its
  cut; effects sit at 0.35 and drop 6 dB under the voice. Missing earshot or a
  failed sound means no effects, never a failed render (`spec.audio.sfx.warning`).
  Locally: `pip install "earshot @ git+https://github.com/Leonxlnx/earshot@v1.0.0"`
  and `EARSHOT_BIN=earshot`.
- **Words:** faster-whisper (`base.en`) word times laid onto the script's own
  words (`src/heard-line.js`: the two are lined up word by word, so "24-hour"
  heard as "24" and "hour" keeps its time and the rest of the line too; only a
  word that wasn't recognised is guessed, between its neighbours, and carries
  `guess`); `window.__SPEC.audio.groups` holds caption groups (sentence ends or 6
  words) for the templates; a video in another spaced language gets one-line
  captions (`LINE_LETTERS`, 27 letters in 9:16, long groups split evenly). Type 13 uses the owner's own audio as the voice.
- **Word model:** `words.py` uses a model already on disk without asking its host
  again (it runs once per spoken line), and the first download waits and retries
  when the host answers that it is busy.
- **Word locks (Video styles E13, `src/word-locks.js`):** every beat gets
  `locks` (its on-screen and kicker words matched to when they are heard:
  `{ text, w, at, end, kind: number|accent|word, from }`, video seconds),
  `stress` (the one word a punch-in may land on: a number, else the `*accent*`
  word, else the longest) and `said` (first and last spoken word).
  `audio.pauses` lists speech gaps of 0.35 s or more (natural cut points).
  Only words both shown and heard become locks.
- **Beat times (Video styles E3, `src/music-beats.js`):** the chosen track is
  measured with `hyperframes audio --only beats,downbeats,bpm,sections,envelope
  --quality fast` (signal only: no Chrome, nothing uploaded, ~4 s) into
  `audio.music` = `{ bpm, beats, downbeats, meter, sections, bars: [{ start,
  end, energy 0–1 }] }`, cut to the video; null for a track with no steady beat
  or when the tool fails. `data.music.snap: true` moves a scene cut later onto
  a downbeat (else a beat) within 0.3 s, never earlier and never on footage or
  the owner's own sound; off by default, so timing is unchanged.
  With nothing said, every cut goes to its nearest beat instead (0.3 s either
  way, held against the plan's own clock, so the length stays). A cut put on the
  music (`beat.onBeat`) changes its picture there: the photo's dissolve starts
  0.07 s before the beat (`ON_BEAT_LEAD`), not 0.6 s. `data.cut` `{ mode:
  "metric", from, to, hold }` (scout S86, silent lists): the beats from..to last
  whole counts of the track, never more than the one before (`beat.counts`), and
  `hold` lands on a downbeat when it can and stands longer than the last of
  them. The soft gate `on-beat` reads from the finished frames whether the
  pictures really change on those beats.
- **Split cuts (Video styles S22, `src/split-cuts.js`):** a beat whose
  `seam.av` is `{ kind: "j" | "l", offset 0.3–0.8 }` has its picture cut moved:
  L = the picture arrives while the line before it finishes, J = its own line
  starts over the picture before it. Only the picture moves; the voice, captions,
  mix and length stay. The cut lands between two spoken words (a small pause near
  the offset wins), never takes the picture from an on-screen word being said,
  and leaves both beats at least 1.2 s. With no clean place, guessed word times,
  a named transition, a cut on the music (`onBeat`), the end card, footage, the owner's own sound or a
  language without spaces, it stays straight. A moved beat carries `split`
  { kind, from, to }, and its photo dissolves in at the cut instead of 0.6 s before.

## Photos of people (Director videos, `src/photo-faces.js`)

Each photo is read once for faces (MediaPipe's Face Landmarker, CPU). When the plan
chose no focus, a person is cropped into the frame and the camera aims at them:
`crop` {x, y} (the picture's object-position, 0–1) and `focusX/Y`. A face under a
fifth of the photo's height only moves the crop, because what the person does is
usually below their face. The beat also carries `face` {x, y, w, h, yaw} (shares of
the photo; yaw in degrees, negative toward the left). Inside a Look's own picture
world and for 3D moves there is one focus and no crop. Before-and-after photos,
slides and cut-outs are left alone. Only numbers are kept and nobody is recognised;
without the model the framing stays as it was.

## The emphasis word (`src/emphasis.js`)

A plan marks the word that matters with asterisks. Every drawing goes through a line word by word and reads `*word*` with
`. , ! ? ; :` after it, nothing else, so `*walk in*?` or `*loaf*'s` printed its asterisks in kinetic type, bold-minimal,
designed-board and the video essay. Before anything is drawn each mark is put on one whole word: the one with a number, else the
longest. Only the marks change, never the words. Where no word can be marked (Japanese, Chinese or Thai inside a line) the
mark goes.

## Where the owner's clips meet (`src/join-sound.js`)

Beats that play a clip's own sound used to fade in and out one by one: a punch-in
in the middle of a sentence dug a hole in the voice, and a card between two clips
was dead silence. Now two parts of one take crossfade with themselves (0.04 s, not
heard), a real cut is a short equal-power crossfade, clips are brought to one
speech level (at most 8 dB up or 10 dB down; a clip where nobody speaks only comes
down, to 6 dB under the voices), and the room's own sound, taken from the quietest
steady half second between the words, runs on under a card and fades after the
last clip. No tone is made when there is music behind the voice or no sound at
all. The picture of a punch-in inside one take is a plain cut too: no brand wipe and
no dissolve in the middle of a sentence. Cuts, captions and lengths don't change. The spec reports it as
`audio.joins` {gains: {clip: dB}, tone: [{after, seconds}]}.

## Time to read a line (`src/read-time.js`)

A photo starts to dissolve in 0.6 s before its beat, and the line before it is
gone by then. When that line still needs reading (one second whole, plus a
quarter for each word after the third, counted from when its last word lands or
is said), the photo waits: `beat.picLead`, 0.15 to 0.6 s. The photo before it
stays underneath. Nothing gets longer. Named transitions, split cuts, clips and
whole-video patterns keep their timing, and so do most Looks with their own
picture world. Cut-paper, hand-drawn and shader worlds change their picture on
the beat over the Director's headline, so there the line always stays until then
(`picLead` 0.15).
Pulse gives wordy beats more seconds in the plan (`read-time.ts` there).

`beat.turnCut: true` (a told story's turn, one per video) is the video's one hard
cut: between two different photos in a plain shot it starts on its beat
(`picLead` 0), and the brand-colour wipes stay out of that video. A Look with its
own picture world keeps its own cut and may read the same mark.

`beat.again` (a running gag: the same photo again, right after itself) cuts hard
on its beat: `picLead` 0, no dissolve, no colour wipe, no handheld drift, so only
the label and the line change.

A named transition starts later than a dissolve: a whip or a zoom leaves the old
photo alone until 0.2 s before the cut. The line before it now stays until then
(`LATE_CUTS` in the Director template: when each transition first changes the
picture, measured on stills every 0.05 s). A new transition that isn't in the
table counts as a dissolve.

Headline words come in as they are said, but none waits long: the first at most
0.7 s, each next at most 0.9 s after the one before
(`templates/director/lib/word-locks.js`). A word said later than that comes in
with the line and pulses when it is said.

## Colours on a light brand

Most saved brand kits have a cream page and dark ink. In the Director template,
`DARK` and `LIGHT` are the brand's own dark and light colours: use them for
anything that needs one or the other (a dark card, words straight on a photo, ink
on paper), never `S.brand.ground` or `S.brand.ink`, which swap from brand to
brand. Before a new item goes in, look at it with a cream kit
(`ground: "#fbf6ec", ink: "#111111"`) as well as a dark one.

A shot that shrinks its photo to an object (a coin, a record sleeve, a stamp)
leaves the brand's own ground under the line, and every saved kit's ground is
cream. Add it to `ON_GROUND` in the Director template (`PAGE_FX` for an opener
drawn in `#fx`), so the line gets its shade whatever the photo looked like;
`test/ground-shots.test.js` names one that was forgotten.

## Captions on text cards (`src/card-captions.js`)

A text card used to have no captions, because it carries the words. When its voice line says more than it shows (two or
more words that matter), the captions now play under it, so the line isn't lost with the sound off. Only where the card
ends above the caption row: no Look, caption skin or whole-video pattern; up to 48 letters in 9:16, 30 in 1:1 and 4:5;
the bold style up to five words in 9:16. The worker marks the caption groups with `overCard`. To see it in stills:
`node scripts/look-stills.js … --looks none --captions`.

## A lineup (`chart.scale`)
A "bars" chart that is one part of a range (Pulse's Lineup chart Format) carries `chapter` (also the beat's kicker), `n`,
`of` and `scale`, the largest value of the whole lineup. The video essay then draws a row per thing instead of upright
bars, every part to that one scale and with a track of the same length, so bars can be compared across parts. An item with
`from` starts there ("$24–$36"). The short marks at the lower right say which part it is.

## Captions and drawn charts (`src/chart-captions.js`)

The video essay draws `beat.chart` and `beat.map` where the voice captions go, and they covered the labels and the source.
A chart beat carries its own words, so no captions play over it there. In the other Looks the chart isn't drawn and the
captions stay.

## Shots and patterns that leave the line no room

- `src/pattern-guard.js`: pov-montage, process-reveal, pingpong and peek draw only the opening line, or the opening and the
  last one. On a plan with a line on every photo the others were never drawn, so there the pattern is left off
  (`data.patternLeftOff` {pattern, beats}). A plan with silent pictures in between keeps it.
- The same goes for recap and catalog when a beat has a line and no label (`chip`) to stand in its place.
- `src/plain-photos.js`: right after the download every owner photo is made upright (phones store some on their side), a see-through picture gets a plain ground and stands whole on it, and a photo that would be enlarged more than four times stands on a blurred copy of itself. A reader added later can trust `files[id]`: never open an owner's photo before this step. Such a small photo is told to Pulse as the soft check `photo-size`.
- `src/sharp-lens.js`: a planned lens gives way to a shorter one when the photo has too few pixels for it (at most 2 frame
  pixels for each pixel of the photo), so an opening close-up of a wide or small photo isn't soft. `beat.shot.maxScale` tells
  the template how far a macro or a scale reveal may go.
- `src/line-room.js`: about twenty shots turn the photo into an object (a coin, a record sleeve, a served slice) that
  reaches up to the line in 1:1 and 16:9. The catalog says so in each one's limits ("on square/wide (keep onScreen
  empty)"); a beat with a line gets a plain drift there. **A new shot with that limit only has to say it in those words.**

Pulse keeps both off the Director's shelf for the same plans (`motion-directory.ts`).

## Which videos a Look may join (`src/look-guard.js`)

A Look with its own picture world draws copies of the photos over the normal picture,
so a clip came out as an empty card; and every Look swaps the shots it doesn't know for
a drift. Before a Look is applied, what the video is made of (`clips`, `footage` = the
owner in their own clip, `depth` in type 1, `compare` = a before/after reveal, `slides`
shown whole, `story`, `rtl` = words read right to left) is held against what the Look keeps. A Look that would lose any
of it is left off and `data.lookLeftOff` says why. `cards` = a plain text card between
photos, which only poster reel loses. Today only analog film keeps clips
and footage, and kinetic type keeps stock clips; the Looks that
set their own words (kinetic type, fast-cut, bold-minimal, designed-board) don't keep `rtl`. A Look that learns to show a clip says
so with `keeps: ["clips", "footage"]` in `LOOKS`, and `use.keeps` in the catalog so Pulse
picks it. Pulse makes the same check when it chooses.

`words` = a video with no photo or clip on any beat. Liquid glass, 3D showcase and documentary came out blank, or with a blank
first card, on one, so they stay off it; every other Look may have it. In a video that does have photos, liquid glass and 3D
showcase skipped plain text cards (the line was spoken and never shown), so `src/text-cards.js` lends each card the photo
beside it.

To look at a plan in every Look without rendering it: `node scripts/look-stills.js --spec spec.json --media <dir> --out <dir>` (`--read` also names the beats whose line can't be read back; `--small` names text that is never larger than 28 px on a 1080-wide frame, too small for a phone)

Before a new shot, text effect or overlay goes in: `node scripts/layout-sweep.js --what shot --only shot.<name> --media <dir with p0.jpg … p6.jpg>` puts it through the finished video's own layout check without rendering (also `--size`, `--style`, `--kit`). An error there costs a real video readability points and makes it render twice.
(a few seconds a Look; try one plan with a text card between photos and one with words only before a new Look goes in).

## The sound of the finished file, and how lines are read

- A music track that opens on near-silence starts where it is first heard (`musicLeadIn` in `src/sound-file.js`); five of our sixteen do.
- `checks.gates`: `sound` fails when nothing can be heard; `sound-whole` (a note) names sound that stops early, runs over, or drops out.
- `src/line-pace.js`: with the free voice, a beat whose `energy.intent` is turn, linger or payoff is read slower (up to 12 words), a list item a little quicker. Not in a calm video.

## Graphics from the owner's spoken words (Video styles S32, `src/heard.js`)

`beat.graphic` {kind count | list | name | callout, text, label?, value?, n?, items?,
clipAt, clipEnd} comes with times in seconds into the owner's clip. Once the cuts are
final it gets `at` (video seconds it opens), `said` (its words have been heard) and
`hold` (seconds until just before the cut). One whose words were cut away, or with under
a second to read (0.6 s for a list item, since a list stays up), is taken off; a list goes as a whole. No template draws it yet. The
catalog item that does says `use.graphics: ["count", "list", …]`, and Pulse sends none
before that.

## The key beat as a GIF (Video styles E22, `src/loop.js`)

When the manifest carries an upload link `loop`, up to 3 s of the beat the best
cover came from go up as a GIF of at most 2 MB (smaller and slower versions are
tried in turn). It plays forward and its end dissolves into its start. Nothing is
sent when the beat is too short or no version fits; it never fails a render.
Locally it is `loop.gif` in the output folder.

## Checks on the finished video (Video styles E7, `src/gates.js`)

After the stills, the worker measures the MP4 and the built project and sends
`checks` with the result (`result.json` locally, the callback for Pulse). They
never fail a render; Pulse's review reads them.

- **Gates** (`checks.gates[]` {id, pass, note, soft?}; `checks.pass` = every
  hard gate): `decodes`; `first-frame` (frame 0 isn't one flat colour: the hook
  shows something); `not-blank`; `length` (within 10% or 1 s of the retimed
  plan); `sound` (when a voice or music was mixed); `no-freeze` (ffmpeg
  `freezedetect`: nothing still for 2.5 s or more, or across a cut);
  `no-gaps` (every frame read: the screen is never one flat colour for 0.2 s
  or more between beats); `seeded` (no `Math.random`, `Date.now`, `performance.now` or `new Date()` in
  the project's scripts). Notes only (`soft`): `still-holds` (1.5–2.5 s still
  inside a beat), `no-blinks` (a flat frame shorter than 0.2 s), `final-frame`
  (the video ends settled and not empty), `end-hold` (over 1.4 s), `last-beat` (over 25% of the video).
- **Layout** (`checks.layout`): `hyperframes check --json` on the project at
  the contact-sheet times: text outside the TikTok/Reels/Shorts safe areas on
  9:16 (title-safe margins otherwise), overlaps, WCAG contrast, unread closing
  lines, faces under text (`faces`). Counts by code and the first 8 findings
  with their times; the template lint and info findings are left out. About
  35 s on a 12 s video. `PULSE_NO_LAYOUT_CHECK=1` skips it, `PULSE_NO_CHECKS=1`
  skips all checks.
- **No strobe** (gate `no-strobe`, hard): the whole picture may not flash more
  than three times in a second (WCAG 2.3.1), read from each frame's average, and
  neither may a quarter of it or more, nor a saturated red (`src/flashes.js`,
  S39; the picture in small cells at 30 fps). A screen, not a certified test: a
  film for broadcast needs a proper one.
- **Lines shown** (gate `lines-shown`, a note, never a failure, `src/read-back.js`):
  each beat's line is looked for in the finished picture with `tesseract`, at up
  to four moments of its beat, and in a long beat once more 0.9 s in (a silent
  film shows its card first). A line with under 60% of its words found is
  named with its time: missing, covered (often by the captions) or hard to see.
  The voice caption on screen at that moment doesn't count as the line. Not
  read: the end card, one word on its own, scripts other than Latin, and the
  fast-cut Look (its lines come in pieces). A
  runner installs `tesseract` when it's missing; without it there is no note.
- **Voice said** (gate `voice-said`, a note, never a failure): a made voice that
  says another line, stops early, adds words, or whose figure isn't heard as
  written is named with its time (`audio.misreads`). Names and single words are
  left alone, since the reader mishears them as often as a voice misreads them.
- **Stimulation** (`checks.stimulation`, S26, `src/stimulation.js`): picture
  changes a minute (hard cuts plus beats that dissolve or wipe in), flashes,
  the share of the time the picture moves fast (optical flow over 10% of the
  width a second), colour changes, lightness, saturation, loudness jumps, jumps
  on a cut, and the share of quiet. A record only; Pulse holds videos planned
  as calm (`data.calm: true`, for young children or winding down) to limits,
  and here a calm video may hold still for 6 s before `no-freeze` fails. About
  8 s on a 30 s video. The method comes from arXiv 2611.21637 (ideas only).

## Heavy videos (`capBitrate` in `src/render.js`)

Film grain redrawn on every frame made a 32 s video 61 MB, and Pulse stops at
100 MB when it posts one. A render over 14 Mbps is encoded once more at up to
12 Mbps before the sound goes on (about 80 s for that sample on two cores);
other videos aren't touched.

## Cover frames (Video styles E22, `src/cover.js`)

The poster is the best settled frame, not whatever is on screen at 1.5 s. Two
moments per beat, clear of the cuts, are measured (sharpness, tonal range,
movement) and scored with what the plan knows (a picture, a short line, the
hook; the end card last). Flat, black and moving frames never win. The best is
`poster.jpg`; `poster-2.jpg` and `poster-3.jpg` come from other beats and are
uploaded when the manifest has `cover2` / `cover3` links. The result carries
`covers` [{t, beat, score}], best first. If nothing can be measured, the 1.5 s
frame stays.

Locally: `pip install kokoro-onnx soundfile faster-whisper`, then
`HYPERFRAMES_PYTHON=python3 node src/cli.js --spec test/fixtures/narrated-spec.json --media <folder with v0.mp4…> --out out/narrated`
(without `--media`, stock beats show their words on brand colours).

## Try it locally

Needs Node 22, ffmpeg and Chrome.

```bash
npm test               # unit tests
RUN_E2E=1 npm test     # plus a real render against a stand-in Pulse
npm run smoke          # renders test/fixtures/smoke-spec.json to out/smoke/
```

`out/smoke/` gets `video.mp4`, `poster.jpg`, `sheet.jpg` and `result.json`.

## Moving to a server later (option B)

`Dockerfile` packages the same command with ffmpeg, Chromium, Kokoro and
faster-whisper. On a server, Pulse would start the container instead of a
GitHub run; the manifest and callback stay the same.

## Cost

GitHub Actions minutes on a private repo count against the account's monthly
free minutes (2,000 on GitHub Free). A short draft render takes about 1 to 3
minutes including setup.
