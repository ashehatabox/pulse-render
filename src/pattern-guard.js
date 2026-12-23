// Whole-video patterns that leave lines off the screen (Video styles run 32).
//
// Four patterns are built for a video with one hook and silent pictures: pov-montage pins the first line over everything,
// and process-reveal, pingpong and peek show the first line and the last one. On a plan that has a line on every photo, and
// ours do, the lines in between were simply never drawn: four of six in stills of a story plan, 2026-12-23. So a pattern
// that would lose a planned line is left off and the video keeps its plain shots. Patterns with labels of their own in the
// line's place (recap, catalog, quote) are not touched. Pulse keeps them off the Director's shelf for the same plans
// (motion-directory.ts).
const FIRST_ONLY = new Set(["pov-montage"]);
const FIRST_AND_LAST = new Set(["process-reveal", "pingpong", "peek"]);

/** The beats whose line the pattern would never show. */
export function linesLost(pattern, beats) {
  if (!FIRST_ONLY.has(pattern) && !FIRST_AND_LAST.has(pattern)) return [];
  const pictures = beats.map((b, i) => (b?.media && b.recipe !== "statement" && b.recipe !== "end" && b.visual !== "end" ? i : -1)).filter((i) => i >= 0);
  const withLine = pictures.filter((i) => String(beats[i].onScreen ?? "").trim());
  if (FIRST_ONLY.has(pattern)) return withLine.slice(1);
  return withLine.filter((i) => i !== 0 && i !== pictures.at(-1));
}

/** The spec without a pattern that would lose a line; what was left off is kept for the record. Pure. */
export function guardPattern(spec, log = console.log) {
  const { pattern, beats } = spec?.data ?? {};
  if (spec?.template !== "director" || typeof pattern !== "string" || !Array.isArray(beats)) return spec;
  const lost = linesLost(pattern, beats);
  if (!lost.length) return spec;
  log(`The ${pattern} pattern would leave ${lost.length} planned line${lost.length === 1 ? "" : "s"} off the screen; plain shots instead.`);
  const { pattern: _, ...data } = spec.data;
  return { ...spec, data: { ...data, patternLeftOff: { pattern, beats: lost } } };
}
