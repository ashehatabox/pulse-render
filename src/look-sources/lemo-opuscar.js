// E17 part 1: the Lemo-Opuscar style library mapped onto Pulse Looks (Video styles plan §6.1, E17).
// Source: https://github.com/lemomo-ai/lemo-opuscar at commit 439b98a, styleboard/catalog.json and styles/*/style.json
// (slug, name, category: MIT, Lemo-Opuscar by Lemomo (LemoLab)). Each line's grammar note is Pulse's own wording;
// nothing here is copied from a STYLE.md (those are CC BY-NC 4.0: ideas only), and no demo media, footage,
// voices or Clawd is used.
//
// Rules (plan §3): a Look is named and classified only by its visual and editing grammar, never by an industry or a
// subject. Several Lemo styles share one grammar, so they map onto one Look (dedupe: one Look per visual grammar).
//   verdict  "maps"  the style's grammar is an existing or planned Look (look = its id); its rules feed that Look
//            "new"   a grammar we don't have yet: a new Look candidate (joins Looks 18+, look = proposed id)
//            "part"  not a whole-video grammar but a part a Look can use (a treatment, transition, overlay, layout)
//            "skip"  not usable (why says it)
//   batch    1 = ported in this run (templates/director/lib/treatment.js)
// Look ids: the plan's Look backlog (§3 table, 1–17) and §6.3, written as grammar ids.

export const LEMO_COMMIT = "439b98af08b04400f8fd8a8dd19cd773c0c96532";
export const LEMO_URL = "https://github.com/lemomo-ai/lemo-opuscar";

/** Looks from the plan's backlog (§3 table) and §6.3 that Lemo styles map onto. */
export const LOOK_IDS = {
  "kinetic-type": "Look 1", "analog-film": "Look 2", "cut-paper": "Look 3", "hand-drawn": "Look 4", "bold-minimal": "Look 5",
  "shader-world": "Look 6", "showcase-3d": "Look 7", "video-essay": "Look 8", documentary: "Look 9", "neobrutalist-poster": "Look 10",
  "picture-book": "Look 11", risograph: "Look 12", "fast-cut-stack": "Look 13", "cinemagraph-calm": "Look 14", "liquid-glass": "Look 15",
  "museum-catalogue": "Look 16", "designed-board": "Look 17",
  "blueprint-line": "§6.3 Blueprint explainer", "isometric-diorama": "§6.3 Glow world / isometric", "terrain-map": "§6.3 Terrain map",
  "pixel-world": "§6.3 Pixel-art world", "rubber-hose": "§6.3 Rubber hose", "chalkboard": "§6.3 Whiteboard, chalkboard",
  "stick-figure": "§6.3 Stick figure", "silent-film": "§6.3 Silent film", "watercolour": "§6.3 Watercolour storybook",
  "shadow-puppet": "§6.3 Coloured shadow puppetry", "low-poly": "§6.3 Low-poly 3D", "woodblock": "§6.3 woodcut/ukiyo-e",
  "stained-glass": "§6.3 stained glass", "pop-up-book": "§6.3 Pop-up book", "swiss-grid": "§6.3 Swiss", "art-deco": "§6.3 Art Deco",
  "ascii": "§6.3 ASCII art", "exploded-view": "§6.3 exploded view", "halftone-comic": "§6.3 halftone, pop comic",
  "retro-crt": "§6.3 retro VHS / CRT", "ink-wash": "§6.3 ink wash", "80s-anime": "§6.3 80s anime treatment",
  "neon-line": "§6.3 neon lines", "ligne-claire": "§6.3 Ligne claire",
};

// [slug, name, verdict, look, note (our wording), batch?]
const ROWS = [
  ["caption-news", "Caption News", "maps", "video-essay", "sound-off news short: big burned-in phrase captions, one figure card per claim, source line on screen"],
  ["newsreel", "Newsreel", "maps", "silent-film", "archival newsreel cadence: intertitles, flicker, iris; folds into Silent film"],
  ["countdown", "Countdown", "new", "split-cell-count", "the frame splits into a grid of cells that run in sync, then merge into one at the payoff (1 → 9 → 1)"],
  ["city-symphony", "City Symphony", "maps", "fast-cut-stack", "cuts locked to a sixteenth-note grid, time-lapse streaks, then-and-now side by side"],
  ["visual-investigation", "Visual Investigation", "maps", "video-essay", "several sources pinned to one clock, pointers converge on one spot; the evidence-board half of Look 8"],
  ["kino-montage", "Kino Montage", "new", "montage-collision", "Soviet-style collision cuts: graphic clashes, big diagonal type, a claim answered by the next image"],
  ["telestrator", "Telestrator", "new", "freeze-annotate", "freeze frame, hand-drawn arrows and circles over the picture, split screen, a shot map (§6.1 E17 already lists it as likely new)"],
  ["news-package", "Broadcast News Package", "part", "video-essay", "lower-third strap, rundown list, price/spec board: parts (title devices, §6.10)"],
  ["crayon-book", "Crayon Book", "maps", "picture-book", "waxy crayon fills and outlines on paper, bedtime pacing"],
  ["watercolor", "Watercolor", "maps", "watercolour", "wet washes bleeding into paper, one continuous painted walk"],
  ["impasto", "Impasto", "new", "impasto", "thick oil strokes that light catches; grey world turning to colour stroke by stroke (paint-in reveal)"],
  ["urban-sketch", "Urban Sketch", "maps", "hand-drawn", "pen sketch with colour washes following one moving object: a Look 4 variant (colour follows the subject)"],
  ["colored-pencil", "Colored Pencil", "maps", "hand-drawn", "hatched pencil texture, cutaway below the surface; Look 4 with a pencil texture"],
  ["one-line", "One Line", "new", "continuous-line", "one unbroken line draws every scene and the next scene grows out of the last stroke"],
  ["whiteboard", "Whiteboard", "maps", "chalkboard", "marker on whiteboard, hand writing the key terms"],
  ["chalkboard", "Chalkboard", "maps", "chalkboard", "chalk writes, wipes, rewrites"],
  ["sketchnote", "Sketchnote", "maps", "chalkboard", "notebook doodles, one colour drop followed through a page"],
  ["stick-explainer", "Stick Explainer", "maps", "stick-figure", "the most minimal figure tier; rings that scale outward for big numbers"],
  ["ipad-sketch", "iPad Sketch", "maps", "hand-drawn", "digital brush on a tablet, morphs between drawings"],
  ["marker-paper", "Marker on Paper", "maps", "hand-drawn", "felt-tip working-out on paper (sums, arrows)"],
  ["ink-wash", "Ink Wash", "maps", "ink-wash", "brush ink on rice paper, one decisive stroke as the cut"],
  ["shadow-puppet", "Shadow Puppet", "maps", "shadow-puppet", "jointed leather silhouettes behind a lit screen"],
  ["ukiyoe", "Ukiyo-e", "maps", "woodblock", "flat woodblock colour, keyline, great-wave climax"],
  ["papercut-red", "Red Papercut", "maps", "cut-paper", "one-colour cut-paper silhouettes, backlit; Look 3 single-colour variant"],
  ["paper-lantern", "Paper Lantern", "new", "lantern-glow", "translucent paper shapes lit from inside, warm glow through thin paper, night palette"],
  ["stained-glass", "Stained Glass", "maps", "stained-glass", "lead lines and coloured panes waking as light crosses"],
  ["gilded-illumination", "Gilded Illumination", "maps", "museum-catalogue", "only gold shines on flat painted pages; framing device + gold leaf for Look 16"],
  ["risograph", "Risograph Print", "maps", "risograph", "spot inks multiplied over paper, plates out of register, ink grain; ported as treatment riso-2ink", 1],
  ["halftone-dossier", "Halftone Dossier", "maps", "halftone-comic", "halftone photo prints in a dossier, stamps and file tabs"],
  ["woodcut", "Woodcut", "maps", "woodblock", "carved black lines, gouge texture"],
  ["engraving", "Engraving", "new", "engraving", "fine burin line-shading builds the image line by line (Victorian plate); §6.3 lists engraving only as a treatment"],
  ["silkscreen-poster", "Silkscreen Poster", "maps", "neobrutalist-poster", "full-bleed flat screen-print poster per scene, a ticket stub counter"],
  ["printed-long-take", "Scratchboard Long Take", "new", "scratchboard", "white lines scratched out of black, one continuous camera; a counter runs"],
  ["pop-art", "Pop Art", "maps", "halftone-comic", "repeated identical prints in a wall, Ben-Day dots"],
  ["vintage-collage", "Vintage Collage", "maps", "cut-paper", "old printed ephemera cut and scattered; Look 3 with found-paper textures (our own, not scans)"],
  ["swiss-motion", "Swiss Motion", "maps", "swiss-grid", "a poster lays itself out by grid rules, one rule broken at the end"],
  ["spy-titles", "Spy Titles", "new", "title-sequence", "1960s opening-title grammar: flat shapes chase across the frame and lock into the title card"],
  ["art-deco", "Art Deco", "maps", "art-deco", "gold geometry, stepped frames, symmetric type"],
  ["pictogram-motion", "Pictogram Motion", "new", "pictogram", "transit-sign pictograms as characters, one accent object among hundreds of identical icons"],
  ["bauhaus-shapes", "Bauhaus Shapes", "maps", "bold-minimal", "primary shapes doing the maths; Look 5 with geometric shapes"],
  ["flat-space-explainer", "Flat Space Explainer", "maps", "bold-minimal", "flat vector guide object, dotted sight line to each next stop"],
  ["text-flash-cuts", "Text Flash Cuts", "maps", "kinetic-type", "words flash between images on the beat; Look 1's fast variant"],
  ["silhouette-rhythm", "Silhouette Rhythm", "new", "silhouette-rhythm", "flat silhouettes move on every beat, one figure always half a beat late"],
  ["blueprint", "Blueprint", "maps", "blueprint-line", "white lines on blue grid, revision clouds, explode and assemble"],
  ["iso-infographic", "Isometric Infographic", "maps", "isometric-diorama", "one isometric world, a path through stations"],
  ["teardown", "Teardown", "maps", "exploded-view", "one orbit while parts come apart, dimensions at the end"],
  ["hardcore-info", "Hardcore Info", "maps", "exploded-view", "taken-apart object with callouts and dyed systems"],
  ["precise-mechanism", "Precise Mechanism", "maps", "exploded-view", "cutaway with systems dyed one by one"],
  ["instruction-manual", "Instruction Manual", "new", "instruction-manual", "flat-pack manual drawings: numbered steps on one 45° page, wordless figures, arrows"],
  ["pen-plotter", "Pen Plotter", "new", "pen-plotter", "a plotter draws the picture from data with a few pens, line by line under a desk lamp"],
  ["assembly-line-diagram", "Assembly Line Diagram", "maps", "isometric-diorama", "a cutaway run as a factory of stations"],
  ["rubber-hose", "Rubber Hose", "maps", "rubber-hose", "1930s bouncy limbs, black and white"],
  ["cel-anime-80s", "80s Cel Anime", "maps", "80s-anime", "cel shading, neon rain, film grain"],
  ["scifi-toon", "Sci-fi Toon", "new", "flat-toon", "thick-outline flat cartoon, portal swirls; joins the drawn-scene tier (E16)"],
  ["midcentury-toon", "Midcentury Toon", "maps", "rubber-hose", "1950s classroom-film limited animation (UPA flats on twos)"],
  ["comic-history", "Comic History", "maps", "halftone-comic", "comic panels with paper torn and pasted over"],
  ["manga-panels", "Manga Panels", "new", "manga-panels", "black-and-white screentone panels; one moment split across panels"],
  ["pixel-rpg", "Pixel RPG", "maps", "pixel-world", "8-bit quest HUD, save screen replays the journey"],
  ["hd-2d", "HD-2D", "maps", "pixel-world", "pixel sprites in a lit depth-of-field diorama (HD pixel sprite)"],
  ["microgame", "Microgame", "skip", "", "rapid-fire game rounds: a game-show device, not a Look; reuses existing toy recipes"],
  ["game-show", "Rhythm Game Show", "skip", "", "names real AI products on stage (third-party marks)"],
  ["ascii-crt", "ASCII CRT", "maps", "ascii", "characters drawn on a green CRT"],
  ["silent-film", "Silent Film", "maps", "silent-film", "sepia, flicker, iris, intertitles, 18 fps feel"],
  ["backrooms", "Backrooms", "skip", "", "found-footage liminal horror: brand fit too narrow for now"],
  ["scratch-film", "Scratch Film", "new", "scratch-film", "marks scratched straight onto black film leader, light through the scratches, jitter"],
  ["double-exposure", "Double Exposure", "part", "analog-film", "one silhouette filled with a second picture: already transition.double / shot.inside; a part for Looks 2 and 9"],
  ["dark-keynote", "Dark Keynote", "maps", "liquid-glass", "dark stage, one glowing object, launch pacing (fictional app UI only)"],
  ["living-screencast", "Mascot Screencast", "skip", "", "draws Clawd and a real app's interface: not licensed (Clawd, third-party marks)"],
  ["hologram-hud", "Hologram HUD", "new", "hologram-hud", "object scanned into a wireframe hologram, target boxes lock onto parts (likely new in E17 part 2 too)"],
  ["desktop-flythrough", "Tabletop App Flythrough", "maps", "showcase-3d", "camera flies over cards on a sunlit desk (device-in-scene framing); never a real app's UI"],
  ["spreadsheet", "Spreadsheet", "new", "spreadsheet", "the story told inside a grid: columns hidden and revealed, cells recolour to flip the conclusion"],
  ["one-bit-dither", "One-bit Dither", "new", "one-bit", "one-bit ordered dither in two colours, the pattern riding on the surface; ported as treatment dither-1bit", 1],
  ["circuit-board", "Circuit Board", "new", "circuit-trace", "copper traces on a dark board, current running as light along the paths"],
  ["firefly-pointillism", "Firefly Pointillism", "new", "pointillism", "the picture built from glowing dots in the dark, dots blink as the voice speaks"],
  ["flow-field", "Flow-field Wind Lines", "new", "flow-lines", "thousands of thin ink lines follow a field round the subject (computed, seeded)"],
  ["oscilloscope-math", "Oscilloscope Math", "new", "oscilloscope", "green phosphor trace on a graticule, curves stacking into a shape"],
  ["neon-tubes", "Neon Tubes", "maps", "neon-line", "bent neon tube drawings flickering on a dark wall"],
  ["brick-toy", "Brick Toy", "skip", "", "toy-brick look is a paid restyle in §6.3 (and close to a real toy brand)"],
  ["paper-popup", "Paper Pop-up", "maps", "pop-up-book", "hinged paper layers rising from a book on a desk"],
  ["tilt-shift", "Tilt-shift", "new", "tilt-shift", "real scenes made to look like a model: a band of focus, blurred top and bottom, raised saturation, sped-up motion"],
  ["lowpoly-island", "Low-poly Island", "maps", "low-poly", "a world growing tile by tile, each tile a note"],
  ["glass-product", "Glass Product", "maps", "showcase-3d", "strip-light sweeps and caustics on a product (fictional)"],
  ["memphis-diorama", "Memphis Diorama", "new", "memphis-diorama", "Memphis-pattern toy diorama, one take, seasons turn on a squash-and-spring beat (Memphis Diorama by EianLu)"],
  ["isometric-picture-book", "Isometric People Scene", "maps", "isometric-diorama", "tiny people in an isometric scene explain an order or a process"],
  ["crayon-world", "Crayon World 3D", "new", "crayon-3d", "a 3D world wrapped in crayon textures, first-person flight (Crayon World 3D by 2nd1st)"],
  ["satellite-briefing", "Satellite Briefing", "maps", "terrain-map", "follow a map from orbit down to one place, before/after imagery"],
  ["briefing-board", "Engineering Briefing Board", "maps", "designed-board", "cards and test results pinned to one wall, the camera moves between them"],
  ["lidar-survey", "LiDAR Survey", "new", "point-cloud", "the scene as a scanned point cloud, layers stripped away to reveal what's under"],
  ["microscope", "Microscope", "new", "magnify-dive", "one continuous zoom through magnification levels, with a measuring reticle"],
  ["archive-lighttable", "Archive Lighttable", "maps", "museum-catalogue", "negatives on a light table under a loupe, archive labels"],
  ["security-xray", "Security X-ray", "part", "heat-map", "false-colour scan of objects in a bag: the same false-colour family as thermal (gradient-map)"],
  ["dark-documentary", "Dark Documentary", "maps", "documentary", "night, one practical light, slow push-ins, archival inserts"],
  ["thermal-camera", "Thermal Camera", "new", "heat-map", "the picture as a heat camera sees it (iron false colour), a temperature scale bar; ported as treatment gradient-map (palette iron)", 1],
  ["dataviz", "Data Visualization", "maps", "video-essay", "the chart itself tells the story (E8 charts)"],
  ["white-model", "White Model", "new", "white-model", "an all-white architectural model, projected colour paints it layer by layer"],
  ["data-physical", "Physical Data", "new", "physical-data", "data built as real stacked objects (plates, blocks) on a table, spiralling as values grow"],
  ["transit-map", "Transit Map", "maps", "video-essay", "a metro map growing line by line (§6.4 system map flythrough / metro map)"],
  ["map-explainer", "Map Explainer", "maps", "video-essay", "from the globe down into one place with routes and labels (E8 maps)"],
  ["pip-simulation", "Pip Simulation", "skip", "", "an agent simulation: needs a simulation engine, not a Look (later, with E16 characters)"],
];

export const LEMO_MAP = ROWS.map(([slug, name, verdict, look, note, batch]) => ({
  slug,
  name,
  verdict,
  look: look || null,
  note,
  batch: batch ?? null,
  source: `${LEMO_URL}/tree/${LEMO_COMMIT}/styles/${slug}`,
}));

/** Grammar ids with the Lemo styles that map onto them (dedupe view: one Look per visual grammar). */
export function looksFromLemo(map = LEMO_MAP) {
  const out = {};
  for (const r of map) {
    if (!r.look || r.verdict === "skip") continue;
    (out[r.look] ??= { look: r.look, known: Boolean(LOOK_IDS[r.look]), styles: [] }).styles.push(r.slug);
  }
  return out;
}
