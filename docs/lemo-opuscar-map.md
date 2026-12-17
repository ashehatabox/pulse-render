# Lemo-Opuscar map (Video styles plan E17, part 1)

Source: [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab), commit 439b98a. Only MIT material is used: slugs, names and categories from `styleboard/catalog.json` / `styles/*/style.json`, and three constants from demo code (see `templates/director/vendor/NOTICE`). The grammar notes are Pulse wording; the library's STYLE.md docs are CC BY-NC 4.0 and were not copied. No films, stills, voices, fonts, demo media or Clawd.

The data lives in `src/look-sources/lemo-opuscar.js` (`LEMO_MAP`, `looksFromLemo()`); this page is generated from it.

## Rules
- Looks are named only by visual and editing grammar, never by an industry or subject.
- One Look per visual grammar: styles that share a grammar map onto one Look (`maps`); its rules feed that Look when it is built.
- `new` = a grammar we don't have yet (joins Looks 18+); `part` = a piece a Look can use; `skip` = not usable (reason given).
- Batch 1 (this run): three picture treatments in `templates/director/lib/treatment.js` — `gradient-map` (brand ramp, or the iron heat palette), `dither-1bit`, `riso-2ink`. Set by a Look (`treatment`) or `data.treatment`.

Totals: 99 styles → maps 59, new 31, part 3, skip 6; 68 grammar ids (37 already in the plan, 31 new candidates).

## By Look (dedupe view)

| Look | In plan | Lemo styles |
|---|---|---|
| video-essay | Look 8 | caption-news, visual-investigation, news-package, dataviz, transit-map, map-explainer |
| hand-drawn | Look 4 | urban-sketch, colored-pencil, ipad-sketch, marker-paper |
| chalkboard | §6.3 Whiteboard, chalkboard | whiteboard, chalkboard, sketchnote |
| halftone-comic | §6.3 halftone, pop comic | halftone-dossier, pop-art, comic-history |
| isometric-diorama | §6.3 Glow world / isometric | iso-infographic, assembly-line-diagram, isometric-picture-book |
| exploded-view | §6.3 exploded view | teardown, hardcore-info, precise-mechanism |
| silent-film | §6.3 Silent film | newsreel, silent-film |
| woodblock | §6.3 woodcut/ukiyo-e | ukiyoe, woodcut |
| cut-paper | Look 3 | papercut-red, vintage-collage |
| museum-catalogue | Look 16 | gilded-illumination, archive-lighttable |
| bold-minimal | Look 5 | bauhaus-shapes, flat-space-explainer |
| rubber-hose | §6.3 Rubber hose | rubber-hose, midcentury-toon |
| pixel-world | §6.3 Pixel-art world | pixel-rpg, hd-2d |
| showcase-3d | Look 7 | desktop-flythrough, glass-product |
| heat-map | new | security-xray, thermal-camera |
| split-cell-count | new | countdown |
| fast-cut-stack | Look 13 | city-symphony |
| montage-collision | new | kino-montage |
| freeze-annotate | new | telestrator |
| picture-book | Look 11 | crayon-book |
| watercolour | §6.3 Watercolour storybook | watercolor |
| impasto | new | impasto |
| continuous-line | new | one-line |
| stick-figure | §6.3 Stick figure | stick-explainer |
| ink-wash | §6.3 ink wash | ink-wash |
| shadow-puppet | §6.3 Coloured shadow puppetry | shadow-puppet |
| lantern-glow | new | paper-lantern |
| stained-glass | §6.3 stained glass | stained-glass |
| risograph | Look 12 | risograph |
| engraving | new | engraving |
| neobrutalist-poster | Look 10 | silkscreen-poster |
| scratchboard | new | printed-long-take |
| swiss-grid | §6.3 Swiss | swiss-motion |
| title-sequence | new | spy-titles |
| art-deco | §6.3 Art Deco | art-deco |
| pictogram | new | pictogram-motion |
| kinetic-type | Look 1 | text-flash-cuts |
| silhouette-rhythm | new | silhouette-rhythm |
| blueprint-line | §6.3 Blueprint explainer | blueprint |
| instruction-manual | new | instruction-manual |
| pen-plotter | new | pen-plotter |
| 80s-anime | §6.3 80s anime treatment | cel-anime-80s |
| flat-toon | new | scifi-toon |
| manga-panels | new | manga-panels |
| ascii | §6.3 ASCII art | ascii-crt |
| scratch-film | new | scratch-film |
| analog-film | Look 2 | double-exposure |
| liquid-glass | Look 15 | dark-keynote |
| hologram-hud | new | hologram-hud |
| spreadsheet | new | spreadsheet |
| one-bit | new | one-bit-dither |
| circuit-trace | new | circuit-board |
| pointillism | new | firefly-pointillism |
| flow-lines | new | flow-field |
| oscilloscope | new | oscilloscope-math |
| neon-line | §6.3 neon lines | neon-tubes |
| pop-up-book | §6.3 Pop-up book | paper-popup |
| tilt-shift | new | tilt-shift |
| low-poly | §6.3 Low-poly 3D | lowpoly-island |
| memphis-diorama | new | memphis-diorama |
| crayon-3d | new | crayon-world |
| terrain-map | §6.3 Terrain map | satellite-briefing |
| designed-board | Look 17 | briefing-board |
| point-cloud | new | lidar-survey |
| magnify-dive | new | microscope |
| documentary | Look 9 | dark-documentary |
| white-model | new | white-model |
| physical-data | new | data-physical |

## Every style

| Style | Verdict | Look | Grammar (our words) |
|---|---|---|---|
| Caption News (`caption-news`) | maps | video-essay | sound-off news short: big burned-in phrase captions, one figure card per claim, source line on screen |
| Newsreel (`newsreel`) | maps | silent-film | archival newsreel cadence: intertitles, flicker, iris; folds into Silent film |
| Countdown (`countdown`) | new | split-cell-count | the frame splits into a grid of cells that run in sync, then merge into one at the payoff (1 → 9 → 1) |
| City Symphony (`city-symphony`) | maps | fast-cut-stack | cuts locked to a sixteenth-note grid, time-lapse streaks, then-and-now side by side |
| Visual Investigation (`visual-investigation`) | maps | video-essay | several sources pinned to one clock, pointers converge on one spot; the evidence-board half of Look 8 |
| Kino Montage (`kino-montage`) | new | montage-collision | Soviet-style collision cuts: graphic clashes, big diagonal type, a claim answered by the next image |
| Telestrator (`telestrator`) | new | freeze-annotate | freeze frame, hand-drawn arrows and circles over the picture, split screen, a shot map (§6.1 E17 already lists it as likely new) |
| Broadcast News Package (`news-package`) | part | video-essay | lower-third strap, rundown list, price/spec board: parts (title devices, §6.10) |
| Crayon Book (`crayon-book`) | maps | picture-book | waxy crayon fills and outlines on paper, bedtime pacing |
| Watercolor (`watercolor`) | maps | watercolour | wet washes bleeding into paper, one continuous painted walk |
| Impasto (`impasto`) | new | impasto | thick oil strokes that light catches; grey world turning to colour stroke by stroke (paint-in reveal) |
| Urban Sketch (`urban-sketch`) | maps | hand-drawn | pen sketch with colour washes following one moving object: a Look 4 variant (colour follows the subject) |
| Colored Pencil (`colored-pencil`) | maps | hand-drawn | hatched pencil texture, cutaway below the surface; Look 4 with a pencil texture |
| One Line (`one-line`) | new | continuous-line | one unbroken line draws every scene and the next scene grows out of the last stroke |
| Whiteboard (`whiteboard`) | maps | chalkboard | marker on whiteboard, hand writing the key terms |
| Chalkboard (`chalkboard`) | maps | chalkboard | chalk writes, wipes, rewrites |
| Sketchnote (`sketchnote`) | maps | chalkboard | notebook doodles, one colour drop followed through a page |
| Stick Explainer (`stick-explainer`) | maps | stick-figure | the most minimal figure tier; rings that scale outward for big numbers |
| iPad Sketch (`ipad-sketch`) | maps | hand-drawn | digital brush on a tablet, morphs between drawings |
| Marker on Paper (`marker-paper`) | maps | hand-drawn | felt-tip working-out on paper (sums, arrows) |
| Ink Wash (`ink-wash`) | maps | ink-wash | brush ink on rice paper, one decisive stroke as the cut |
| Shadow Puppet (`shadow-puppet`) | maps | shadow-puppet | jointed leather silhouettes behind a lit screen |
| Ukiyo-e (`ukiyoe`) | maps | woodblock | flat woodblock colour, keyline, great-wave climax |
| Red Papercut (`papercut-red`) | maps | cut-paper | one-colour cut-paper silhouettes, backlit; Look 3 single-colour variant |
| Paper Lantern (`paper-lantern`) | new | lantern-glow | translucent paper shapes lit from inside, warm glow through thin paper, night palette |
| Stained Glass (`stained-glass`) | maps | stained-glass | lead lines and coloured panes waking as light crosses |
| Gilded Illumination (`gilded-illumination`) | maps | museum-catalogue | only gold shines on flat painted pages; framing device + gold leaf for Look 16 |
| Risograph Print (`risograph`) **batch 1** | maps | risograph | spot inks multiplied over paper, plates out of register, ink grain; ported as treatment riso-2ink |
| Halftone Dossier (`halftone-dossier`) | maps | halftone-comic | halftone photo prints in a dossier, stamps and file tabs |
| Woodcut (`woodcut`) | maps | woodblock | carved black lines, gouge texture |
| Engraving (`engraving`) | new | engraving | fine burin line-shading builds the image line by line (Victorian plate); §6.3 lists engraving only as a treatment |
| Silkscreen Poster (`silkscreen-poster`) | maps | neobrutalist-poster | full-bleed flat screen-print poster per scene, a ticket stub counter |
| Scratchboard Long Take (`printed-long-take`) | new | scratchboard | white lines scratched out of black, one continuous camera; a counter runs |
| Pop Art (`pop-art`) | maps | halftone-comic | repeated identical prints in a wall, Ben-Day dots |
| Vintage Collage (`vintage-collage`) | maps | cut-paper | old printed ephemera cut and scattered; Look 3 with found-paper textures (our own, not scans) |
| Swiss Motion (`swiss-motion`) | maps | swiss-grid | a poster lays itself out by grid rules, one rule broken at the end |
| Spy Titles (`spy-titles`) | new | title-sequence | 1960s opening-title grammar: flat shapes chase across the frame and lock into the title card |
| Art Deco (`art-deco`) | maps | art-deco | gold geometry, stepped frames, symmetric type |
| Pictogram Motion (`pictogram-motion`) | new | pictogram | transit-sign pictograms as characters, one accent object among hundreds of identical icons |
| Bauhaus Shapes (`bauhaus-shapes`) | maps | bold-minimal | primary shapes doing the maths; Look 5 with geometric shapes |
| Flat Space Explainer (`flat-space-explainer`) | maps | bold-minimal | flat vector guide object, dotted sight line to each next stop |
| Text Flash Cuts (`text-flash-cuts`) | maps | kinetic-type | words flash between images on the beat; Look 1's fast variant |
| Silhouette Rhythm (`silhouette-rhythm`) | new | silhouette-rhythm | flat silhouettes move on every beat, one figure always half a beat late |
| Blueprint (`blueprint`) | maps | blueprint-line | white lines on blue grid, revision clouds, explode and assemble |
| Isometric Infographic (`iso-infographic`) | maps | isometric-diorama | one isometric world, a path through stations |
| Teardown (`teardown`) | maps | exploded-view | one orbit while parts come apart, dimensions at the end |
| Hardcore Info (`hardcore-info`) | maps | exploded-view | taken-apart object with callouts and dyed systems |
| Precise Mechanism (`precise-mechanism`) | maps | exploded-view | cutaway with systems dyed one by one |
| Instruction Manual (`instruction-manual`) | new | instruction-manual | flat-pack manual drawings: numbered steps on one 45° page, wordless figures, arrows |
| Pen Plotter (`pen-plotter`) | new | pen-plotter | a plotter draws the picture from data with a few pens, line by line under a desk lamp |
| Assembly Line Diagram (`assembly-line-diagram`) | maps | isometric-diorama | a cutaway run as a factory of stations |
| Rubber Hose (`rubber-hose`) | maps | rubber-hose | 1930s bouncy limbs, black and white |
| 80s Cel Anime (`cel-anime-80s`) | maps | 80s-anime | cel shading, neon rain, film grain |
| Sci-fi Toon (`scifi-toon`) | new | flat-toon | thick-outline flat cartoon, portal swirls; joins the drawn-scene tier (E16) |
| Midcentury Toon (`midcentury-toon`) | maps | rubber-hose | 1950s classroom-film limited animation (UPA flats on twos) |
| Comic History (`comic-history`) | maps | halftone-comic | comic panels with paper torn and pasted over |
| Manga Panels (`manga-panels`) | new | manga-panels | black-and-white screentone panels; one moment split across panels |
| Pixel RPG (`pixel-rpg`) | maps | pixel-world | 8-bit quest HUD, save screen replays the journey |
| HD-2D (`hd-2d`) | maps | pixel-world | pixel sprites in a lit depth-of-field diorama (HD pixel sprite) |
| Microgame (`microgame`) | skip | – | rapid-fire game rounds: a game-show device, not a Look; reuses existing toy recipes |
| Rhythm Game Show (`game-show`) | skip | – | names real AI products on stage (third-party marks) |
| ASCII CRT (`ascii-crt`) | maps | ascii | characters drawn on a green CRT |
| Silent Film (`silent-film`) | maps | silent-film | sepia, flicker, iris, intertitles, 18 fps feel |
| Backrooms (`backrooms`) | skip | – | found-footage liminal horror: brand fit too narrow for now |
| Scratch Film (`scratch-film`) | new | scratch-film | marks scratched straight onto black film leader, light through the scratches, jitter |
| Double Exposure (`double-exposure`) | part | analog-film | one silhouette filled with a second picture: already transition.double / shot.inside; a part for Looks 2 and 9 |
| Dark Keynote (`dark-keynote`) | maps | liquid-glass | dark stage, one glowing object, launch pacing (fictional app UI only) |
| Mascot Screencast (`living-screencast`) | skip | – | draws Clawd and a real app's interface: not licensed (Clawd, third-party marks) |
| Hologram HUD (`hologram-hud`) | new | hologram-hud | object scanned into a wireframe hologram, target boxes lock onto parts (likely new in E17 part 2 too) |
| Tabletop App Flythrough (`desktop-flythrough`) | maps | showcase-3d | camera flies over cards on a sunlit desk (device-in-scene framing); never a real app's UI |
| Spreadsheet (`spreadsheet`) | new | spreadsheet | the story told inside a grid: columns hidden and revealed, cells recolour to flip the conclusion |
| One-bit Dither (`one-bit-dither`) **batch 1** | new | one-bit | one-bit ordered dither in two colours, the pattern riding on the surface; ported as treatment dither-1bit |
| Circuit Board (`circuit-board`) | new | circuit-trace | copper traces on a dark board, current running as light along the paths |
| Firefly Pointillism (`firefly-pointillism`) | new | pointillism | the picture built from glowing dots in the dark, dots blink as the voice speaks |
| Flow-field Wind Lines (`flow-field`) | new | flow-lines | thousands of thin ink lines follow a field round the subject (computed, seeded) |
| Oscilloscope Math (`oscilloscope-math`) | new | oscilloscope | green phosphor trace on a graticule, curves stacking into a shape |
| Neon Tubes (`neon-tubes`) | maps | neon-line | bent neon tube drawings flickering on a dark wall |
| Brick Toy (`brick-toy`) | skip | – | toy-brick look is a paid restyle in §6.3 (and close to a real toy brand) |
| Paper Pop-up (`paper-popup`) | maps | pop-up-book | hinged paper layers rising from a book on a desk |
| Tilt-shift (`tilt-shift`) | new | tilt-shift | real scenes made to look like a model: a band of focus, blurred top and bottom, raised saturation, sped-up motion |
| Low-poly Island (`lowpoly-island`) | maps | low-poly | a world growing tile by tile, each tile a note |
| Glass Product (`glass-product`) | maps | showcase-3d | strip-light sweeps and caustics on a product (fictional) |
| Memphis Diorama (`memphis-diorama`) | new | memphis-diorama | Memphis-pattern toy diorama, one take, seasons turn on a squash-and-spring beat (Memphis Diorama by EianLu) |
| Isometric People Scene (`isometric-picture-book`) | maps | isometric-diorama | tiny people in an isometric scene explain an order or a process |
| Crayon World 3D (`crayon-world`) | new | crayon-3d | a 3D world wrapped in crayon textures, first-person flight (Crayon World 3D by 2nd1st) |
| Satellite Briefing (`satellite-briefing`) | maps | terrain-map | follow a map from orbit down to one place, before/after imagery |
| Engineering Briefing Board (`briefing-board`) | maps | designed-board | cards and test results pinned to one wall, the camera moves between them |
| LiDAR Survey (`lidar-survey`) | new | point-cloud | the scene as a scanned point cloud, layers stripped away to reveal what's under |
| Microscope (`microscope`) | new | magnify-dive | one continuous zoom through magnification levels, with a measuring reticle |
| Archive Lighttable (`archive-lighttable`) | maps | museum-catalogue | negatives on a light table under a loupe, archive labels |
| Security X-ray (`security-xray`) | part | heat-map | false-colour scan of objects in a bag: the same false-colour family as thermal (gradient-map) |
| Dark Documentary (`dark-documentary`) | maps | documentary | night, one practical light, slow push-ins, archival inserts |
| Thermal Camera (`thermal-camera`) **batch 1** | new | heat-map | the picture as a heat camera sees it (iron false colour), a temperature scale bar; ported as treatment gradient-map (palette iron) |
| Data Visualization (`dataviz`) | maps | video-essay | the chart itself tells the story (E8 charts) |
| White Model (`white-model`) | new | white-model | an all-white architectural model, projected colour paints it layer by layer |
| Physical Data (`data-physical`) | new | physical-data | data built as real stacked objects (plates, blocks) on a table, spiralling as values grow |
| Transit Map (`transit-map`) | maps | video-essay | a metro map growing line by line (§6.4 system map flythrough / metro map) |
| Map Explainer (`map-explainer`) | maps | video-essay | from the globe down into one place with routes and labels (E8 maps) |
| Pip Simulation (`pip-simulation`) | skip | – | an agent simulation: needs a simulation engine, not a Look (later, with E16 characters) |
