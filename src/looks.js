// E5 Look layer (Video styles plan §3): a Look is a whole-video style the Director picks once per video.
// Every video = Look (visual and editing grammar) × Format (story structure) × Content (the brand's own material).
// Looks are named and classified only by their visual grammar, never by an industry or subject.
//
// `data.look` is a Look id from LOOKS (catalog kind "look") or an inline object with the same fields:
//   style        the Director's style pack for cards and words (editorial, bold, cinematic, …)
//   ground       the picture world behind the photos: a WebGL shader ("glowfield") or an E1 vendor layer
//                ("grain-field"), or { shader | vendor, amount?, speed?, vars? }
//   layers       more E1 vendor layers for the whole video (vignette, grain-overlay, …): [{ vendor, place?, opacity?, vars? }]
//   stock        the grade family (tungsten-500 | daylight-250 | clean-digital | faded-print | high-contrast-bw)
//   cadence      24 | 30 | 12;  air 0–3;  realism 0–2  (how the camera behaves in this Look)
//   captionSkin  the caption skin id (read by E4)
//   transitions  allowed transitions (2–3); "dissolve" = the plain blur dissolve
//   recipes      allowed shot recipes besides drift/statement/footage/end (the Look's motion whitelist)
//   pacing       { min, max } seconds a picture beat may hold, and hook: one line about frame 0
//   typePair     { head, body } only used when the brand has no fonts of its own (the brand's fonts always win)
//   film         { grain 0–1, flicker 0–1, weave 0–1 }: live film grain (12 new frames a second), exposure flicker and gate
//                weave over the whole frame (the Director's "film" layer)
//   type         "slam": the kinetic type card — every line as a big centred word stack, words slammed in one by one,
//                photos as inserts behind a brand plane (templates/director/lib/type-card.js; data.typeCard)
//   shade        "deep": a deeper top band under every line over a photo and a heavier head weight (data.lookShade)
//   world        "collage" | "drawn" | "stack" | "planes" | "board" (board: lib/designed-board.js one camera over one
//                designed board, data.board = cork | slate | blueprint | paper) (stack: lib/fast-stack.js hard 0.6–0.8 s cuts + three-colour
//                phrases; planes: lib/bold-planes.js solid planes, oversized type, shared-axis pushes):
//                "collage" | "drawn": the whole video on one brand-tinted sheet of paper with torn photo prints that pile
//                up in stop-motion (lib/paper-collage.js), or on one sketchbook page with boiling marker frames, an accent
//                loop and scribble wipes (lib/hand-drawn.js); data.lookWorld
//                "float": lib/float-world.js — the Look's WebGL ground is the only backdrop and each photo floats over it as
//                one rounded card that rises out of depth and recedes into the ground when the next arrives (Look 6)
//   scene        "doodle" | "silhouette" | "pixel" (pixel: a side-scroller drawn through one fixed pixel grid, Look 20): the whole video in the E16 drawn world (lib/drawn-scene.js; data.sceneStyle):
//                every beat without its own beat.scene gets one, with the owner's photo INSIDE the set (a taped print
//                on the wall, or the glass of a lit window). doodle = POV doodle (flat paper set in a comic panel, caption
//                box, boil, poses on twos, the camera snapping between held framings, a counter tag from beat.count);
//                silhouette = Neon silhouette lo-fi (night, black silhouettes with a neon rim, the photo the only light)
//   treatment    one picture treatment for every photo and clip (E17): "gradient-map" | "dither-1bit" | "riso-2ink",
//                or { kind, palette?, cell?, grain?, amount? } (templates/director/lib/treatment.js)
// The worker expands it into plain spec fields before the template sees it, so the template reads one place:
// data.style, data.ground, data.layers, data.treatment, data.shotBible (stock, cadence, air, realism from the Look; light, weather and
// weight stay the Director brain's own decisions), data.captionSkin, beat transitions and recipes.
// Anything the Look doesn't set falls back to today's behaviour.

/** Registered Looks (catalog kind "look"). Looks 1–4 land here as they pass their showcase checks. */
export const LOOKS = {
  // Look 1 — Kinetic type: the words are the hero. Brand planes and one-word-a-line stacks, photos as short crisp
  // inserts, cuts that snap (whip / zoom) rather than melt, a clean 30 fps camera with no handheld and no haze.
  "kinetic-type": {
    style: "bold",
    type: "slam",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["whip", "zoom"],
    recipes: ["wordmask", "snap", "behind", "punch"],
    captionSkin: "mono",
    pacing: { min: 1.2, max: 3, hook: "frame 0 is a full-frame word or a statement card, never a plain photo" },
  },
  // Look 2 — Analog film: one warm tungsten stock across every picture, a 24 fps stepped camera with a little handheld,
  // light haze, a vignette and live film grain over everything; cuts dissolve or flash through a light leak / film burn.
  "analog-film": {
    style: "cinematic",
    shade: "deep",
    stock: "tungsten-500",
    cadence: 24,
    air: 1,
    realism: 2,
    layers: [{ vendor: "vignette", place: "over" }],
    film: { grain: 0.5, flicker: 0.04, weave: 1 },
    transitions: ["dissolve", "leak", "burn"],
    recipes: ["rack", "dolly", "filmstrip"],
    captionSkin: "accent",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the warmest, most human picture with the headline already up" },
  },
  // Look 3 — Cut-paper collage: one sheet of brand-tinted paper; every photo torn out as a taped print slapped onto a
  // growing pile in stop-motion (held steps on twelves), a torn accent block hopping at each cut, words on cream strips.
  "cut-paper": {
    style: "scrapbook",
    world: "collage",
    stock: "faded-print",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 1.6, max: 4, hook: "frame 0 is the first print already taped on the paper with its line up" },
  },
  // Look 4 — Hand-drawn: one sketchbook page; marker frames drawn on and boiling twelve times a second, an accent loop
  // round each photo's focus, scribble wipes between photos, words in the brand's ground colour on the page.
  "hand-drawn": {
    style: "editorial",
    world: "drawn",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 2.2, max: 4.5, hook: "frame 0 is the first drawing already framed and circled with its line up" },
  },
  // Look 13 — Fast-cut stack: every photo beat chopped into hard 0.6–0.8 s cuts of its own photo (wide, detail, offset,
  // tight), snapped to the music's beats when the worker has them; every other cut stacks a framed inset layer of a
  // contrasting crop; the line cut into one- or two-word phrases, one per cut, in three brand colours.
  "fast-cut": {
    style: "bold",
    world: "stack",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 1.8, max: 4, hook: "frame 0 is the first cut with its first phrase already up" },
  },
  // Look 5 — Bold minimal: one solid brand plane per beat, the photo in one hard-edged window, the line oversized and
  // left-aligned, one accent (the emphasis word and a small square), scenes moving on one shared sideways axis.
  "bold-minimal": {
    style: "minimal",
    world: "planes",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "karaoke",
    pacing: { min: 2.2, max: 5, hook: "frame 0 is the first plane finished: oversized line and its photo window" },
  },
  // Look 17 — Designed board: one continuous camera over one designed board (cork, slate, blueprint or paper, tinted
  // by the brand); each photo pinned as a print with its line on an index card, kickers slammed on as ink stamps on the
  // narrator's word, a string drawn pin to pin as the camera travels, a pull-back to the whole board at the end.
  "designed-board": {
    style: "editorial",
    world: "board",
    board: "cork",
    stock: "daylight-250",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first print pinned with its card; its stamp slams at ~0.5 s" },
  },
  // Look 18 — POV doodle: the whole video inside a drawn comic panel. Flat two-tone paper sets, the owner's photo taped
  // on the wall as a print, a doodle character pointing at it, lines boiling, poses on twos, the camera snapping between
  // three held framings, a solid caption box for the line and a hand-lettered counter tag ("Day 100") from the owner.
  "pov-doodle": {
    style: "bold",
    scene: "doodle",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "karaoke",
    pacing: { min: 2.2, max: 4.5, hook: "frame 0 is the first panel drawn: the print on the wall, the character pointing, the line up" },
  },
  // Look 19 — Neon silhouette lo-fi: night only. A black figure and black furniture against a dark room whose one light is
  // the owner's photo glowing in the window; a neon rim line in the brand accent, a light pool on the floor, a slow
  // camera, no boil, no faces, quiet captions.
  "neon-silhouette": {
    style: "cinematic",
    scene: "silhouette",
    stock: "clean-digital",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "glow",
    pacing: { min: 2.8, max: 5.5, hook: "frame 0 is the lit window with the photo in it and the figure already standing" },
  },
  // Look 6 — Shader worlds: no full-frame photo at all. A slow brand-tinted WebGL ground (silk folds) is the world, and each
  // photo floats over it as one rounded card that rises out of depth, bobs, and recedes into the ground as the next
  // arrives. Calm, clean 30 fps, dissolve-free (the cards carry the change).
  "shader-worlds": {
    style: "editorial",
    world: "float",
    ground: { shader: "silk", amount: 0.85, speed: 0.09 },
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "glow",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first card floating over the moving ground with its line up" },
  },
  // Look 15 — Liquid glass: every photo full frame under ONE frosted glass pane that carries the line (a blurred,
  // magnified copy of the photo inside it, bright rims, one sheen) and a clear bead riding its edge; the pane flows to
  // its next place as one drop while the next photo spreads out of it. Calm, clean 30 fps.
  "liquid-glass": {
    style: "editorial",
    world: "glass",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "karaoke",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first photo full frame with its glass pane formed and the line on it" },
  },
  // Look 7 — 3D showcase: one long gallery hall in real 3D (Three.js; CSS fallback). Each photo's product (its cut-out)
  // stands on a plinth as a lit plane with thickness and a real shadow, turning slowly against the camera's arc while
  // one key light sweeps across it; between beats the camera dollies down the hall past the video's photos hung as
  // framed prints (the gallery tunnel). Clean 30 fps, calm, a museum wall label for the words.
  "showcase-3d": {
    style: "editorial",
    world: "stage",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.6, max: 5, hook: "frame 0 is the first product on its lit plinth in the hall with its wall label up" },
  },
  // Look 8 — Video-essay collage: one sans-serif on a sheet of brand-tinted grid paper; each beat a composed frame cut
  // in hard (a short push), then annotated in reading order: a hand-drawn loop round the photo's detail, a magnifier
  // insert on every second photo, marker bands behind the emphasis word; chart beats (beat.chart) and map beats
  // (beat.map, schematic only) from the owner's own numbers and places, each with its one annotation and source line.
  "video-essay": {
    style: "minimal",
    world: "essay",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first composed frame: the line set, the print down, its loop drawing by 0.6 s" },
  },
  // Look 9 — Documentary: every photo full frame under one grade, moving very slowly (push in, drift, hold in turn, each
  // with its reason), quiet 0.9 s cross-fades, a minimal lower third (accent rule, spaced kicker, the line), statements
  // as quiet intertitles. No grain, no letterbox, no headline cards.
  documentary: {
    style: "editorial",
    world: "doc",
    stock: "daylight-250",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 3.2, max: 6, hook: "frame 0 is the first photo full frame with its lower third already up" },
  },
  // Look 10 — Neobrutalist poster: one poster per beat on an off-white dotted sheet; thick borders in the brand's darkest
  // tone, hard offset shadows, tilted candy planes (tints of the brand's colours), upper-case words in white cards, a
  // tilted label pill, a star sticker and a giant outlined numeral; atoms stamp in one after another, and a stripe block
  // slams across the frame on each cut.
  "neobrutalist-poster": {
    style: "bold",
    world: "poster",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 1.8, max: 4, hook: "frame 0 is the first poster finished: numeral, plane, photo card, word card, pill and star" },
  },
  // Look 11 — Picture book: one storybook page (pastel sky, drawn sun and clouds, rolling hills) that never cuts; every
  // shape outlined in soft charcoal and boiling 8 times a second; each photo the page's picture in a rounded capped card,
  // the line in a rounded caption card in the head font; beats turn like pages (a 2-D squash).
  "picture-book": {
    style: "playful",
    world: "book",
    stock: "daylight-250",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first page finished: the picture card on the hill with its caption" },
  },
  // Look 12 — Risograph: one printed sheet per beat on brand-tinted grid paper, exactly two inks (the brand's accent and
  // its darkest tone); every photo printed as two plates through a halftone screen, the dark plate out of register and
  // wobbling six times a second; heavy upper-case type in the dark ink with an accent overprint; cuts behind a flat
  // accent plane sweeping across the frame.
  risograph: {
    style: "bold",
    world: "riso",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2, max: 4.5, hook: "frame 0 is the first sheet printed: line in two inks, photo in two plates" },
  },
  // Look 14 — Cinemagraph calm: every photo full frame and locked; only one soft round region round the focus point
  // lives (breathing, a slow glint, drifting light motes) in whole loops; one quiet line in the head font; 1.2 s
  // cross-fades. The calmest Look (S26 calm mode).
  cinemagraph: {
    style: "minimal",
    world: "still",
    stock: "daylight-250",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 3.6, max: 8, hook: "frame 0 is the first still with its one region already moving and the quiet line up" },
  },
  // Look 16 — Museum catalogue: one catalogue page per beat on parchment, one ink, 1 px hairlines as the only border,
  // one soft accent bloom; each photo a numbered plate in a hairline frame, unveiled from the bottom; the line in the
  // head font at 400; a faint Roman numeral; pages slide in from the right like a catalogue being leafed through.
  "museum-catalogue": {
    style: "minimal",
    world: "museum",
    stock: "daylight-250",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 3, max: 6.5, hook: "frame 0 is the first catalogue page finished: rail, plate I and its line" },
  },
  // Look 21 — Receipt flipbook (scout S20): each beat a strip of thermal paper on the brand's dark counter, the photo
  // printed 1-bit, the line in mono upper case; animated on threes (10 steps a second) like a stack of slightly
  // different receipts flipped by hand; strips tear off and the next feeds out of the slot, printing line by line.
  "receipt-flipbook": {
    style: "bold",
    world: "receipt",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first strip printed: brand, photo in 1-bit, the line" },
  },
  // Look 22 — Silent film: one old projection gate on black, toned monochrome, flicker, dust and weave stepped 18 times
  // a second; every line is an intertitle card first (double hairline border, corner diamonds, the head font centred),
  // then the photo through an iris that opens on the detail and closes before the next card.
  "silent-film": {
    style: "minimal",
    world: "silent",
    stock: "clean-digital",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 3.2, max: 7, hook: "frame 0 is the first intertitle: the brand name over the opening line" },
  },
  // Look 23 — Memphis 80s: flat pastel ground, candy colours turned round the wheel from the brand accent, the photo in
  // a geometric window that changes every beat, squiggles, zigzags, dots and triangles dancing round it, a terrazzo
  // floor, big tilting words; a candy disc swoops across each cut.
  "memphis-80s": {
    style: "bold",
    world: "memphis",
    stock: "clean-digital",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 5.5, hook: "frame 0 is the first composition finished: line, window and parts dancing" },
  },
  // Look 24 — Engraved documentary: a book of plates on old parchment; every photo printed as a line engraving in the
  // brand's darkest ink, the hero printed again in one spot colour (the only colour), serif captions, title cards;
  // each page printed piece by piece (page, plate, caption, then the spot colour).
  "engraved-documentary": {
    style: "editorial",
    world: "engrave",
    stock: "clean-digital",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 2.8, max: 6.5, hook: "frame 0 is the first plate fully printed, its spot colour on the hero, the caption under it" },
  },
  // Look 25 — Blueprint explainer: a drafting sheet in the brand's deepest tone with a grid; every photo plotted as white
  // line work, dimension lines and a detail circle drawn on, the owner's line as a lettered callout; the next sheet
  // opens out of the last detail circle (a detail view).
  "blueprint-explainer": {
    style: "minimal",
    world: "blueprint",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first sheet finished: line drawing, dimensions, the callout lettered" },
  },
  // Look 26 — Ink cartoon: the owner's photo as a flat-tone cartoon cel (five brand tones) with thick, uneven, boiling
  // ink outlines, in a comic panel with a long flat shadow; caption boxes; everything on 12 fps steps.
  "ink-cartoon": {
    style: "bold",
    world: "ink",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 5.5, hook: "frame 0 is the first panel finished: cel, outline and caption box" },
  },
  // Look 27 — Poster reel (scout S12): a new full-frame editorial poster for every line, the genre turning through
  // Swiss grid, big circle, magazine cover, monolith and split blocks; one accent and one upper-case type system hold
  // them together; print meta only from the brand (name, address, the poster's running number); hard cuts with a smash
  // push-in.
  "poster-reel": {
    style: "bold",
    world: "reel",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 1.8, max: 4.5, hook: "frame 0 is the first poster finished: layout, photo and line" },
    // audit 24: a text card between photos now prints its words dark on a light page (it took the photo layouts' cream)
    keeps: ["cards"],
  },
  // Look 28 — Frutiger Aero: one continuous bright sky-to-grass world (2000s gloss) with slow light rays and soap
  // bubbles rising through it; each photo in a glossy aqua panel with its reflection; the line on a white glass pill,
  // the kicker on an accent gel button; panels float up and away in a burst of bubbles.
  "frutiger-aero": {
    style: "minimal",
    world: "aero",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "karaoke",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first panel in place in the sky, bubbles already rising" },
  },
  // Look 29 — Sci-fi HUD: one near-black console in a single line colour (the brand accent): a wireframe globe turning,
  // a radar sweep, segmented level bars and a beat counter; each photo in a targeting frame whose brackets lock on, a
  // reticle on the product, one scan pass; the line typed on in spaced capitals with a caret; scan-band cuts.
  "scifi-hud": {
    style: "minimal",
    world: "hud",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.2, max: 5.5, hook: "frame 0 is the first target locked: frame, reticle, typed line" },
  },
  // Look 30 — Bento grid: the whole video is one grid of rounded tiles that reflows at every beat: the beat's photo
  // grows into the hero tile, the last one shrinks aside, the next waits small; a dark text tile and an accent tile
  // with the running number move with them. Equal gutters, one radius, no borders or shadows.
  "bento-grid": {
    style: "minimal",
    world: "bento",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 5.5, hook: "frame 0 is the first arrangement complete: hero photo, two side photos, the line" },
  },
  // Look 31 — Pop-up book: one open book on a table in real 3D; each beat's spread pops up three hinged paper layers
  // (the photo on card, a die-cut accent strip, the line on a front card) that face the camera square; between beats
  // they fold flat and a leaf turns over the spine.
  "pop-up-book": {
    style: "minimal",
    world: "popup",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first spread standing: photo card, accent strip, the line's card" },
  },
  // Look 32 — Front page: every beat a front page of the brand's own paper (masthead = the brand's name, the line as
  // the headline, the photo as a black halftone, columns of grey type bars, never words); the next page spins in over
  // the last; an accent pencil loop marks the emphasis word.
  "front-page": {
    style: "editorial",
    world: "press",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first front page complete, the emphasis word already marked" },
  },
  // Look 33 — Chalkboard sketchnote: one classroom board in a wooden frame; every beat written anew in chalk (the
  // photo pinned in colour with magnets, the line hand-written word by word, coloured-chalk underline, arrow and stars),
  // then wiped by a felt eraser in three passes that leave a faint smear.
  "chalkboard": {
    style: "minimal",
    world: "blackboard",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first board written: photo pinned, the line in chalk, arrow and underline drawn" },
  },
  // Look 34 — Ligne claire: the video read as a comic album page; each beat the next wide panel in reading order, the
  // photo inked in one even clean line with flat daylight colours laid in under it, the line in a pale caption box; the
  // camera glides down the page, a full page is covered by the next sliding in.
  "ligne-claire": {
    style: "minimal",
    world: "clair",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 6, hook: "frame 0 is the first panel finished: line art, flat colours and the caption box" },
  },
  // Look 35 — Coloured shadow theatre: one small theatre with a paper screen lit by a lamp from behind; each product
  // is a coloured painted-leather shadow puppet (its cut-out) on a rod that comes from near the lamp, sharpens against
  // the screen, sways while read and pulls back blurred; the line is cut-out shadow lettering; the lamp dips between.
  "shadow-theatre": {
    style: "minimal",
    world: "shadow",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "outline",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the lit screen with the first puppet sharp against it and its line" },
  },
  // Look 36 — Mid-century limited animation: one long flat painted background (angular hills, one-line trees,
  // starbursts, ink printed off the fills) trucked along in held drawings at 12 a second, then held while read; each
  // photo a slanted picture card on a stake that pops in three drawings; the line on a kidney-shaped cartouche.
  "mid-century": {
    style: "bold",
    world: "upa",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 5.5, hook: "frame 0 is the first stop of the painted background: the picture card standing, the cartouche set" },
  },
  // Look 37 — Mid-century TV: one living-room wall with an atomic print and one cartoon TV set; the photo plays on it in
  // black and white, the line on a boomerang banner; everything on twos, the set breathing rubber-hose style; the
  // channel changes between beats (knob, CRT collapse, static, roll).
  "mid-century-tv": {
    style: "bold",
    world: "tele",
    stock: "clean-digital",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.4, max: 5.5, hook: "frame 0 is the picture already on the set with its banner" },
  },
  // Look 38 — Cardboard diorama: one open cardboard box as a little stage; each beat a painted backdrop flat, the photo
  // on a standee and the line on a sign hung on strings; stop-motion (twelve steps a second, the set boils); a plain
  // cardboard flat slid across the opening by hand at every cut.
  "cardboard-diorama": {
    style: "minimal",
    world: "carton",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first scene standing in the box: standee up, sign hung" },
  },
  // Look 39 — Editorial paper: one cream sheet on one fixed editorial grid (dot grid, crop marks, a barcode); one big
  // serif word, the line in bold sans with an italic serif accent, an accent pill, the photo in a rounded panel that
  // splits apart at every cut; smooth expo motion.
  "editorial-paper": {
    style: "minimal",
    world: "folio",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.4, max: 5.5, hook: "frame 0 is the first page set: big word, line, pill and photo panel in place" },
  },
  // Look 40 — Red-figure vase: the whole video is the body of one black-glazed vase; each beat a panel of its frieze,
  // the photo painted as a red-figure picture (clay shapes, black relief lines), a spaced name label, key borders; every
  // cut the vase turns.
  "red-figure": {
    style: "minimal",
    world: "amphora",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first frieze panel painted on the vase, label and line in place" },
  },
  // Look 41 — Isometric glow world: one night grid seen in isometric projection with lit platforms joined by a glowing
  // path; each beat the camera glides along the path to the next platform, where the photo stands as an upright card.
  "iso-glow": {
    style: "minimal",
    world: "iso",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "glow",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first platform lit, its card standing, the path running on" },
  },
  // Look 42 — Mosaic: one tiled wall; each beat the owner's photo set into it as irregular stone and glass tesserae,
  // tile by tile outward from the focus, lifted again at the cut; the line cut into a marble plaque.
  mosaic: {
    style: "minimal",
    world: "mosaic",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first picture already set into the wall, plaque and kicker in place" },
  },
  // Look 43 — Arched ornament: one symmetrical night wall with a gold star lattice and domes; every photo in the same
  // pointed arch; each cut a pair of ornamented doors closing and opening.
  "arched-ornament": {
    style: "minimal",
    world: "arcade",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the arch open on the first photo, kicker above and cartouche below" },
  },
  // Look 44 — Watercolour storybook: one sheet of watercolour paper; each beat the owner's photo painted on it, pencil
  // first, then three transparent washes light to dark with a ragged, bleeding edge; a wet cut into the next painting.
  watercolour: {
    style: "minimal",
    world: "wash",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first painting already washed in, its last dark pass landing, the line lettered below" },
  },
  // Look 45 — Embroidery hoop: one piece of linen; each beat the owner's photo worked in cross-stitch in a wooden hoop,
  // sewn row by row by a needle; the hoop slides off and the next slides in; the line sewn on a cotton tape.
  embroidery: {
    style: "minimal",
    world: "hoop",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first hoop half sewn with the needle running along the row, the tape below" },
  },
  // Look 46 — Cave painting: one firelit limestone wall the camera trucks along; each beat the owner's photo painted on
  // the rock in charcoal and ochre (outline first, pigment blown on from the focus point); the fire flickers on steps.
  "cave-painting": {
    style: "minimal",
    world: "cave",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first painting on the firelit wall, its outline half drawn and the pigment blowing on, the line below" },
  },
  // Look 47 — Duotone opening: exactly two brand colours; each beat a flat two-level poster of the photo in a shape that
  // changes every beat; every hard cut swaps the ground colour; everything on 24 fps steps.
  "duotone-opening": {
    style: "bold",
    world: "duo",
    stock: "clean-digital",
    cadence: 24,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 1.8, max: 4.5, hook: "frame 0 is the first flat two-colour poster, its disc slamming in, the line in heavy capitals" },
  },
  // Look 48 — ASCII type picture: one dark page of monospaced type; each photo printed row by row in characters picked
  // by shape (six zones a cell); the line typed after a prompt; hard cuts with a three-frame glyph scramble.
  "ascii-type": {
    style: "minimal",
    world: "ascii",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.2, max: 5, hook: "frame 0 is the first picture half printed in characters under the cursor, the line already typed" },
  },
  // Look 49 — Marquetry: lacquered wooden panels; each photo cut into four veneers by its light and laid in piece by
  // piece; every cut slides the next panel in from the right.
  "marquetry": {
    style: "minimal",
    world: "inlay",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first inlaid picture with its last veneers settling in, the line in maple below" },
  },
  // Look 50 — Pinscreen: one field of steel pins; each photo pressed in as the pins' heights (light out, dark in), lit by
  // one low lamp; every cut a press wave from the next focus through the same pins.
  "pinscreen": {
    style: "minimal",
    world: "pins",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first picture rising out of the pins from its focus, the line already on the board" },
  },
  // Look 51 — Crayon drawing: a sketch pad of coloured paper; each photo drawn in wax crayon (an outline, then hatched
  // fills in the photo's own colours with the paper's tooth showing); every cut the sheet flips up off the pad.
  "crayon": {
    style: "minimal",
    world: "crayon",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first crayon drawing with its last colours going on, the line written in crayon below" },
  },
  // Look 52 — Sand animation: one lightbox; each photo laid in sand by thickness (dark = thick, light glowing through);
  // every cut a hand sweeping the sand across the glass into the next picture; the line carved into the sand.
  "sand-animation": {
    style: "minimal",
    world: "sand",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first picture glowing through the sand, the line already carved below it" },
  },
  // Look 53 — Dry ink scroll: one hanging scroll; each photo painted in black ink with a dry brush (thick ink, grey wash,
  // bare paper, the edges breaking into streaks) in four strokes, one red seal; every cut a new sheet unrolling from the top.
  "dry-ink": {
    style: "minimal",
    world: "sumi",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first ink painting with its last stroke going on, the red seal beside it and the line below" },
  },
  // Look 54 — Stained glass: one stone wall with one window; each photo cut into big panes of coloured glass in lead,
  // lit from behind (the light comes on from the focus); every cut a cloud passing; the line painted on a glass label.
  "stained-glass": {
    style: "minimal",
    world: "leaded",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first window already mostly lit, its line painted on the glass label below" },
  },
  // Look 55 — Neon lines: one brick wall at night; each photo traced into neon tubes in the brand's lights that power on
  // in three sections; every cut a power cut; the line a neon word sign.
  "neon-lines": {
    style: "minimal",
    world: "tube",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first neon sign on, its last section stuttering, the word sign lit below" },
  },
  // Look 56 — Woodcut print: one printer's bench; each photo carved into a woodcut (black masses, white gouges that follow
  // the forms, one colour block off register); each beat the carved block first, then the print pulled off it.
  "woodcut-print": {
    style: "minimal",
    world: "relief",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first print nearly pulled off its carved block, the line set under it on the sheet" },
  },
  // Look 57 — Illuminated page: one vellum page a beat; the photo a tempera miniature in gold, the line the page's text with
  // a gilded initial and red rubrics, a vine border; each page illuminated in order as a scribe works.
  "illuminated-page": {
    style: "minimal",
    world: "vellum",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first page fully illuminated: the miniature in gold, the gilded initial and the text written" },
  },
  // Look 58 — Spiral groove: one sheet of paper; each photo drawn by ONE continuous spiral wound out from its focus point,
  // the line's width the photo's darkness (a record groove up close, the picture from further back); every cut the next spiral.
  "spiral-groove": {
    style: "minimal",
    world: "groove",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first spiral almost wound out, the pen on its last turn, the line set under the disc" },
  },
  // Look 59 — Gouache poster: a run of painted travel-style posters; each photo in five flat gouache coats with dry-brush
  // edges and fixed grain, darker coats swaying further (soft parallax), the palette turning warm to cool halfway.
  "gouache-poster": {
    style: "minimal",
    world: "gouache",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first poster finished: five flat coats and the title in its deep band" },
  },
  // Look 60 — Op art: one field of parallel lines edge to edge; each photo bends the lines (dark pushes them down and
  // swells them), the lines creep slowly so the field vibrates, and every cut morphs one photo's bends into the next.
  "op-art": {
    style: "minimal",
    world: "opart",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first photo already standing in the bent lines, the label set beneath" },
  },
  // Look 61 — Industrial poster: two-colour work posters (signal accent and ink); the photo a hard black-and-white plate,
  // the title heavy and upper case reversed out of an ink block, hazard bands creeping along the edges, every cut a roller shutter.
  "industrial-poster": {
    style: "minimal",
    world: "hazard",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first poster finished: the plate, the ink title block and the hazard bands moving" },
  },
  // Look 62 — Cloisonné: one round enamel medallion on velvet; each photo fired into six enamels between raised gold wires,
  // built as it is made (wires on copper, enamels poured colour by colour, one polish sheen); every cut a coin turn.
  cloisonne: {
    style: "minimal",
    world: "cloison",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first medallion finished: enamel cells, gold wires and rim on the velvet" },
  },
  // Look 63 — Ransom-note collage: one crumpled sheet; each line pasted up as cut-out word labels of mismatched paper and
  // type over a flat accent circle, the photo cut out by hand with halftone and grid patches; every cut a sweep off the sheet.
  "ransom-collage": {
    style: "minimal",
    world: "ransom",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.6, max: 5, hook: "frame 0 is the first paste-up finished: circle, cut-out photo, patches and the ransom-note line" },
  },
  // Look 66 — Graphic noir: hard black and white with the product the only colour, a tilted panel under window-blind
  // light, rain in front, a narration box; every cut a blind wipe.
  "graphic-noir": {
    style: "minimal",
    world: "noir",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first panel finished: black and white with the product in colour, slats across it, rain, the narration box" },
  },
  // Look 67 — Botanical orrery: one celestial chart in gold on night blue; each photo a map circle travelling on its orbit
  // round a gold sun, swung to the front to be read; leaf sprigs draw themselves.
  "botanical-orrery": {
    style: "minimal",
    world: "orrery",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the chart finished: the first map circle at the front of its orbit, the sun, the stars and the line" },
  },
  // Look 64 — Retro TV spot: an era TV advert played straight: sunburst, grid floor, the photo zooming in from infinity in a
  // chrome frame with chasing bulbs, fat chrome lettering, a star badge for the kicker; every cut a star wipe.
  "retro-tv-spot": {
    style: "minimal",
    world: "spot",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first beat finished: sunburst turning, bulbs chasing, the photo in its chrome frame and the chrome line" },
  },
  // Look 65 — Cubist facets: each photo broken into angled shards, each shard its own viewpoint in an earth grade, on one
  // earth canvas; shards assemble, drift between viewpoints and fly apart at the cut.
  "cubist-facets": {
    style: "minimal",
    world: "facet",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first picture already assembled from its shards, the line on its paper plane" },
  },
  // Look 68 — Constructivist montage: posters on one diagonal axis: a circle, a piercing wedge, the photo as a hard print in
  // a tilted frame, the line in heavy capitals on a slanted ink bar; every cut a diagonal push along the axis.
  "constructivist-montage": {
    style: "bold",
    world: "constr",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first poster finished: circle, wedge, the tilted photo print and the slanted ink bar with the line" },
  },
  // Look 69 — Oscilloscope trace: one dark instrument; each photo read as its edges and drawn by one phosphor beam on a CRT
  // screen with a graticule, kept alive by a refresh pass; the line typed on a readout; every cut a sine sweep.
  oscilloscope: {
    style: "minimal",
    world: "scope",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first trace already drawn on the graticule, the beam refreshing it, the line on the readout" },
  },
  // Look 70 — VHS home tape: every photo full frame as a soft, colour-smeared tape picture under scanlines, a tracking band
  // and a head-switching tear; an on-screen display (PLAY, the real tape counter, the kicker); the line in a camcorder
  // title generator; every cut a rewind; a words-only beat the VCR's blue screen.
  "vhs-tape": {
    style: "minimal",
    world: "vhs",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first shot already playing off the tape: PLAY and the counter on screen, the line typing on its black box" },
  },
  // Look 71 — Art Deco poster: one symmetrical wall with a slowly turning sunburst fan and a stepped double border; each photo a
  // two-tone plate in a stepped window, the kicker between chevrons, the line in tall spaced capitals on a stepped plaque;
  // every cut a fan wipe from the bottom centre.
  "deco-poster": {
    style: "luxe",
    world: "deco",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first poster finished: the fan, the stepped window with the photo and the plaque with the line" },
  },
  // Look 72 — Paper theatre: one little printed toy theatre; flats at three depths in grooves, a backdrop dropped from the
  // fly at the half; each photo a cut-out print with a pale paper edge pushed on from a wing on a wire slider and pulled off
  // to the other at the cut; the line on the apron's title strip; a words-only beat a playbill lowered from the fly.
  "paper-theatre": {
    style: "editorial",
    world: "toy",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the whole little theatre lit, the first print already standing centre stage, the line on the title strip" },
  },
  // Look 73 — Pop-art halftone: each photo one blown-up pop-art panel (black key, solid accent, big regular accent dots,
  // a finer light pop-colour screen, bare paper), the line in a pale caption box, the kicker in a jagged burst; every cut a
  // dot swell into solid colour and back.
  "pop-halftone": {
    style: "bold",
    world: "benday",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "slam",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first panel printed in dots, the caption box and the burst already up" },
  },
  // Look 84 — Swiss grid: one page on one visible modular grid; each photo cropped hard into whole grid fields, the line
  // flush left, large and tight; every cut the picture field re-flows along the grid to the next asymmetric layout.
  "swiss-grid": {
    style: "editorial",
    world: "swiss",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.4, max: 6, hook: "frame 0 is the first layout whole: grid, photo field, signal bar and the line set" },
  },
  // Look 92 — Marbled paper: one marbling bath in the brand's inks; each photo a print laid on it, the line on a
  // bookbinder's label; every cut the print is lifted and a comb drags the inks into the next pattern.
  "marbled-paper": {
    style: "editorial",
    world: "marbling",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the combed bath with the first print laid on it and its label already set" },
  },
  // Look 93 — LED board: one black panel of round lamps; the photo resampled into coarse glowing dots, the line in finer
  // lamps; every cut the next picture is written over the last row by row.
  "led-board": {
    style: "editorial",
    world: "led",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.4, max: 6, hook: "frame 0 is the board lit: the first picture in lamps and its line already written" },
  },
  // Look 90 — Sky collage: one flat printed teal sky; each product cut out with a white scissor margin and floating huge in
  // it; every cut the camera rises past paper clouds to the next one; the line on a cut paper panel.
  "sky-collage": {
    style: "editorial",
    world: "sky",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first cut-out already floating in the sky with its paper panel pasted on" },
  },
  // Look 91 — Word props: the words are solid block letters standing on a table under one window light, dropped in with
  // weight and toppled at the cut; each photo a framed print on the wall the camera pans along.
  "word-props": {
    style: "editorial",
    world: "props",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the set lit, the first print on the wall and its words already standing on the table" },
  },
  // Look 88 — Torn window: every scene a sepia plate; every cut a ragged hole torn through it at the next photo's focus,
  // widening onto the next plate; the line on a torn paper slip.
  "torn-window": {
    style: "editorial",
    world: "torn",
    stock: "faded-print",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first sepia plate whole with its slip pasted on" },
  },
  // Look 89 — Darkroom print: one darkroom under a red safelight; each photo develops out of a white sheet in a rocked tray,
  // then goes up to the drying line; the line on the wall.
  "darkroom-print": {
    style: "editorial",
    world: "darkroom",
    stock: "tungsten-500",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first print already coming up in the tray with its line on the wall" },
  },
  // Look 86 — 70s scrapbook: one album page that fills up with faded prints in black photo corners; the line punched on
  // embossed label tape letter by letter, the emphasis word on a second tape colour.
  "scrapbook-70s": {
    style: "editorial",
    world: "scrap",
    stock: "faded-print",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first print already on the page with its label tape punched" },
  },
  // Look 87 — Marionette stage: one dark puppet stage; each line on a painted sign and each photo in a wooden frame, let
  // down on strings from a control bar, bouncing and swinging to rest; pulled up at every cut.
  "marionette-stage": {
    style: "editorial",
    world: "strings",
    stock: "tungsten-500",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first rig hanging in the spotlight, sign and framed photo both whole" },
  },
  // Look 85 — Split-flap board: one dark board of hinged flaps; the line riffles in character by character, the photo on a
  // panel of hinged strips that fall one after another at every cut.
  "split-flap": {
    style: "editorial",
    world: "flap",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "mono",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the board with the first line's flaps still settling over the first picture" },
  },
  // Look 82 — Low-poly world: one small late-90s console world rendered low-res (snapping vertices, affine textures,
  // fog, dither); each photo on a billboard the camera orbits; every cut a flight along the path to the next.
  "lowpoly-world": {
    style: "editorial",
    world: "ps1",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first billboard in the low-poly world with its menu panel already open" },
  },
  // Look 83 — Contour map: one long survey sheet; each photo printed as a contour map of itself (layer tints, index
  // contours, lettered grid), surveyed in ring by ring; the line the legend's title; every cut a pan along the sheet.
  "contour-map": {
    style: "editorial",
    world: "topo",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first map face whole: tints, contours, grid letters and the legend's title" },
  },
  // Look 80 — Bauhaus grid: one off-white sheet on a modular grid; each line a composition of the three primitive shapes,
  // the photo a hard black-and-white print in a circle or a square; every cut a grid shift with a sweeping colour band.
  "bauhaus-grid": {
    style: "editorial",
    world: "bauhaus",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the first composition whole: the print in its circle, triangle, bar and line" },
  },
  // Look 81 — Golden hour: one evening; a low sun behind every photo, graded backlit, the line in the dark upper sky,
  // grass in silhouette at the foot; the sun sinks as the story goes on; every cut a dip into the grass.
  "golden-hour": {
    style: "editorial",
    world: "dusk",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first backlit photo under the low sun, its line already in the sky" },
  },
  // Look 78 — Tarot card: one cloth table under a lamp; each line a tall card (the photo block-printed in an arched window,
  // the line on its title panel) dealt face down from the deck and turned face up at every cut.
  "tarot-card": {
    style: "editorial",
    world: "tarot",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the first card face up on the cloth, its print and title panel whole" },
  },
  // Look 79 — Psychedelic poster: wavy concentric colour bands turning round the photo, posterised in a melting blob,
  // the line in swollen outlined letters; every cut a melt-swirl.
  "psychedelic-poster": {
    style: "editorial",
    world: "psych",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the whole poster: bands, the first blob and its swollen line" },
  },
  // Look 76 — Rubber hose bounce: one inked black-and-white cartoon meadow where everything bounces in one shared rhythm
  // on twos; the photo in a thick ink frame, the line on a ribbon with hopping letters; every cut a squash-pop.
  "rubber-hose": {
    style: "editorial",
    world: "hose",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.4, max: 5, hook: "frame 0 is the whole meadow mid-hop: the first photo in its ink frame and its line on the ribbon" },
  },
  // Look 77 — Woven tapestry: one long wall hanging the camera pans along; each photo woven in wool picks inside woven
  // borders, the line on a stitched banderole; every cut a pan to the next woven scene.
  "tapestry": {
    style: "editorial",
    world: "weave",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the first woven scene whole, its banderole already lettered" },
  },
  // Look 74 — Letter board: one felt letter board on the brand's wall; every line set in plastic letters that pop into the
  // grooves (the key word in the accent), pulled at the cut; each photo an instant print pegged above it.
  "letterboard": {
    style: "editorial",
    world: "felt",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.6, max: 6, hook: "frame 0 is the board with the first line already set and the first print pegged above it" },
  },
  // Look 75 — Art Nouveau poster: a round-topped window before a turning ornamented halo, whiplash vines up both sides,
  // flat muted colours with one dark contour; the line on a lettering panel; every cut a petal (pie) wipe round the halo.
  "art-nouveau": {
    style: "editorial",
    world: "nouveau",
    stock: "clean-digital",
    cadence: 30,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "accent",
    pacing: { min: 2.8, max: 6, hook: "frame 0 is the whole poster: halo, vines, the first photo in the window and its line on the panel" },
  },
  // Look 20 — Pixel-art world: a daylight side-scroller. The set, the owner's photo on a framed billboard, the walking
  // character and the dialogue box are all drawn through one fixed pixel grid with a limited palette; camera and
  // character step at 8 frames a second; the camera trucks with the walker.
  "pixel-world": {
    style: "bold",
    scene: "pixel",
    stock: "clean-digital",
    cadence: 12,
    air: 0,
    realism: 0,
    transitions: ["dissolve"],
    recipes: ["drift"],
    captionSkin: "chips",
    pacing: { min: 2.2, max: 4.5, hook: "frame 0 is the first screen of the world: billboard, walker, dialogue box with the line" },
  },
};

const STOCKS = ["tungsten-500", "daylight-250", "clean-digital", "faded-print", "high-contrast-bw"];
const SHADERS = ["glowfield", "silk"];
const TREATMENTS = ["gradient-map", "dither-1bit", "riso-2ink"];
const clamp01 = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
const ALWAYS = new Set(["drift", "statement", "footage", "end", "hero"]);

/** The Look a spec asks for, normalised (null when it names none or an unknown id). */
export function resolveLook(look, looks = LOOKS) {
  if (!look) return null;
  const raw = typeof look === "string" ? looks[look] : look;
  if (!raw || typeof raw !== "object") return null;
  const id = typeof look === "string" ? look : typeof raw.id === "string" ? raw.id : "inline";
  const list = (v, n = 8) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x).slice(0, n) : []);
  const intIn = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
  let ground = null;
  if (typeof raw.ground === "string") ground = SHADERS.includes(raw.ground) ? { shader: raw.ground } : { vendor: raw.ground };
  else if (raw.ground && typeof raw.ground === "object") ground = { ...raw.ground };
  return {
    id,
    style: typeof raw.style === "string" ? raw.style : undefined,
    ground,
    layers: Array.isArray(raw.layers) ? raw.layers.filter((l) => l && typeof l === "object" && typeof l.vendor === "string") : [],
    stock: STOCKS.includes(raw.stock) ? raw.stock : undefined,
    cadence: [24, 30, 12].includes(raw.cadence) ? raw.cadence : undefined,
    air: intIn(raw.air, 0, 3),
    realism: intIn(raw.realism, 0, 2),
    captionSkin: typeof raw.captionSkin === "string" ? raw.captionSkin : undefined,
    transitions: list(raw.transitions, 3),
    recipes: list(raw.recipes, 24),
    pacing: raw.pacing && typeof raw.pacing === "object" ? { min: Number(raw.pacing.min) || undefined, max: Number(raw.pacing.max) || undefined, hook: typeof raw.pacing.hook === "string" ? raw.pacing.hook : undefined } : null,
    typePair: raw.typePair && typeof raw.typePair === "object" ? raw.typePair : null,
    film: raw.film && typeof raw.film === "object" ? { grain: clamp01(raw.film.grain), flicker: clamp01(raw.film.flicker), weave: clamp01(raw.film.weave) } : null,
    type: raw.type === "slam" ? "slam" : undefined,
    shade: raw.shade === "deep" ? "deep" : undefined,
    world: ["marbling", "led", "sky", "props", "torn", "darkroom", "scrap", "strings", "swiss", "flap", "ps1", "topo", "bauhaus", "dusk", "tarot", "psych", "hose", "weave", "felt", "nouveau", "toy", "benday", "vhs", "deco", "constr", "scope", "collage", "noir", "orrery", "spot", "facet", "cloison", "ransom", "sand", "sumi", "leaded", "tube", "relief", "vellum", "groove", "gouache", "opart", "hazard", "drawn", "stack", "planes", "board", "float", "glass", "stage", "essay", "doc", "poster", "book", "riso", "still", "museum", "receipt", "silent", "memphis", "engrave", "blueprint", "ink", "reel", "aero", "hud", "bento", "popup", "press", "blackboard", "clair", "shadow", "upa", "tele", "carton", "folio", "amphora", "iso", "mosaic", "arcade", "wash", "hoop", "cave", "duo", "ascii", "inlay", "pins", "crayon"].includes(raw.world) ? raw.world : undefined,
    board: ["cork", "slate", "blueprint", "paper"].includes(raw.board) ? raw.board : undefined,
    scene: ["doodle", "silhouette", "pixel"].includes(raw.scene) ? raw.scene : undefined,
    treatment: typeof raw.treatment === "string" && TREATMENTS.includes(raw.treatment) ? { kind: raw.treatment } : raw.treatment && typeof raw.treatment === "object" && TREATMENTS.includes(raw.treatment.kind) ? { ...raw.treatment } : null,
  };
}

/**
 * Expands data.look into the plain fields the Director reads. Pure: returns a new spec (the old one is untouched).
 * Picture beats keep their own transitions only when the Look allows them; the rest take the Look's transitions in turn.
 */
export function applyLook(spec, looks = LOOKS) {
  if (!spec || spec.template !== "director") return spec;
  const data = spec.data ?? {};
  const L = resolveLook(data.look, looks);
  if (!L) return spec;
  const out = { ...data, lookId: L.id };
  if (L.style && !data.style) out.style = L.style;
  const layers = Array.isArray(data.layers) ? [...data.layers] : [];
  if (L.ground?.shader && SHADERS.includes(L.ground.shader)) out.ground = { shader: L.ground.shader, ...(Number.isFinite(L.ground.amount) ? { amount: L.ground.amount } : {}), ...(Number.isFinite(L.ground.speed) ? { speed: L.ground.speed } : {}) };
  else if (L.ground?.vendor) layers.unshift({ vendor: L.ground.vendor, place: "under", ...(L.ground.vars ? { vars: L.ground.vars } : {}) });
  layers.push(...L.layers);
  if (layers.length) out.layers = layers;
  const bible = { ...(data.shotBible ?? {}) };
  if (L.stock) bible.stock = L.stock;
  if (L.cadence) bible.cadence = L.cadence;
  if (L.air !== undefined) bible.air = L.air;
  if (L.realism !== undefined) bible.realism = L.realism;
  if (Object.keys(bible).length) out.shotBible = bible;
  if (L.captionSkin) out.captionSkin = L.captionSkin;
  if (L.treatment && !data.treatment) out.treatment = L.treatment;
  if (L.pacing) out.lookPacing = L.pacing;
  if (L.type && !data.typeCard) out.typeCard = L.type;
  if (L.shade && !data.lookShade) out.lookShade = L.shade;
  if (L.world && !data.lookWorld) out.lookWorld = L.world;
  if (L.board && !data.board) out.board = L.board;
  if (L.scene && !data.sceneStyle) out.sceneStyle = L.scene;
  if (L.film && !data.film) out.film = L.film;
  const beats = Array.isArray(data.beats) ? data.beats : [];
  let k = 0;
  out.beats = beats.map((b, i) => {
    if (!b || typeof b !== "object") return b;
    const nb = { ...b };
    if (L.recipes.length && typeof nb.recipe === "string" && !ALWAYS.has(nb.recipe) && !L.recipes.includes(nb.recipe)) nb.recipe = "drift";
    const picture = nb.media && nb.visual !== "end" && nb.recipe !== "end";
    if (L.transitions.length && picture && i > 0) {
      if (!nb.transition || !L.transitions.includes(nb.transition)) {
        const t = L.transitions[k % L.transitions.length];
        k += 1;
        if (t === "dissolve") delete nb.transition;
        else nb.transition = t;
      }
    }
    return nb;
  });
  const brand = { ...(spec.brand ?? {}) };
  if (L.typePair && !brand.font && typeof L.typePair.body === "string") brand.font = L.typePair.body;
  if (L.typePair && !brand.headFont && typeof L.typePair.head === "string") brand.headFont = L.typePair.head;
  return { ...spec, brand, data: out };
}

/** Picture beats that hold shorter or longer than the Look's pacing allows (for the critic; never changes timing). */
export function lookProblems(spec) {
  const p = spec?.data?.lookPacing;
  if (!p) return [];
  const out = [];
  (spec.data.beats ?? []).forEach((b, i) => {
    if (!b?.media || b.visual === "end") return;
    if (p.min && b.seconds < p.min) out.push(`beat ${i}: ${b.seconds}s is shorter than the Look's ${p.min}s`);
    if (p.max && b.seconds > p.max) out.push(`beat ${i}: ${b.seconds}s is longer than the Look's ${p.max}s`);
  });
  return out;
}
