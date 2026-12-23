// Voice captions and drawn charts (Video styles E8).
//
// The video-essay Look draws a beat's chart or map where the voice captions go, and in a full render (2026-12-23) the
// caption chips covered the months under the bars and the line that says where the numbers come from. A chart beat
// already carries its words: the line above it, the figures, the labels, the source. So, as on a plain text card, no
// captions run over it. In every other Look the chart isn't drawn and the captions stay.
// When a Look gives its charts and captions their own room, take its world out of here.
const DRAWS = new Set(["essay"]);

/** The spec without the caption groups that would play over a drawn chart or map. Pure. */
export function clearCharts(full) {
  const groups = full?.audio?.groups;
  if (full?.template !== "director" || !DRAWS.has(full.data?.lookWorld) || !Array.isArray(groups) || !groups.length) return full;
  const spans = (full.data.beats ?? []).filter((b) => b && (b.chart || b.map)).map((b) => [Number(b.start) || 0, (Number(b.start) || 0) + (Number(b.seconds) || 0)]);
  if (!spans.length) return full;
  // A group belongs to the beat its middle is in: one that starts a breath early still belongs to the chart.
  const over = (g) => spans.some(([a, z]) => (g.start + g.end) / 2 >= a && (g.start + g.end) / 2 < z);
  const kept = groups.filter((g) => !over(g));
  return kept.length === groups.length ? full : { ...full, audio: { ...full.audio, groups: kept } };
}
