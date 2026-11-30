// Story film (template.story-film): a short brand film in three scenes on one
// arc, each scene selling one item. The clips arrive already made (a camera
// move over a real-looking photo); this file does the two things the render
// has to do with them:
//
//   1. Plan → beats. `data.story` is the short form Pulse writes (intro,
//      scenes, callback); it becomes the Director's beats in a fixed shape:
//      intro on a detail, one beat per scene (item name as the kicker, the
//      selling line as the headline), a callback card naming the items, the
//      end card. A scene whose media is a photo (the plan's free fallback when
//      a clip failed or the cap was reached) becomes a Director photo shot.
//   2. Clip edits. A footage beat may ask for `crop` (reframe: raise the
//      camera, come closer to the product) and `reverse` (a push-in played
//      backwards is a pull-back reveal). ffmpeg cuts the beat's window out of
//      the clip, reframes and reverses it, and the beat then plays that file.
//
// All words come from the plan; nothing here writes text of its own.

import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import { run } from "./render.js";

export const STORY_PATTERN = "story-film";

/** Cuts between the beats, in order: never the same one twice in a row. */
export const STORY_CUTS = ["zoom", "whip", "blackout"];

/** Photo shots for scenes that have a photo instead of a clip, a different one each time. */
export const STILL_SHOTS = ["drift", "parallax", "snap", "macro"];

/** Extra footage kept after a beat's window, for when the voice stretches the beat. */
export const CLIP_PAD = 2;
/** Footage kept before a beat's window, so the cut has a picture under it. */
export const CLIP_LEAD = 0.25;

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (n) => Math.round(n * 100) / 100;

/**
 * Turns `data.story` into beats. Leaves the spec alone when it isn't a story
 * film, or when the plan already wrote its own beats.
 *
 * story = {
 *   intro:    { media, kicker, onScreen, voiceover, seconds?, focusX?, focusY? },
 *   scenes:   [{ media, name, line, voiceover, seconds?, from?, reverse?, crop?, move?, callout? }],   // 1 to 4
 *   callback: { onScreen, voiceover, kicker?, seconds? },
 *   endSeconds?: number,
 * }
 */
export function expandStoryFilm(spec) {
  const data = spec?.data ?? {};
  if (data.pattern !== STORY_PATTERN || !data.story || (Array.isArray(data.beats) && data.beats.length)) return spec;
  const story = data.story;
  const scenes = Array.isArray(story.scenes) ? story.scenes.filter((s) => s && typeof s === "object") : [];
  if (scenes.length < 1 || scenes.length > 4) throw new Error("A story film has 1 to 4 scenes.");
  const kinds = Object.fromEntries((spec.media ?? []).map((m) => [m.id, m.kind]));

  // One camera move per scene: two scenes with the same move look like the same shot twice.
  const moves = scenes.map((s) => (typeof s.move === "string" ? s.move.trim().toLowerCase() : "")).filter(Boolean);
  if (new Set(moves).size !== moves.length) throw new Error("Each scene of a story film needs its own camera move.");

  const beats = [];
  const intro = story.intro;
  if (intro && typeof intro === "object") {
    const hasPicture = intro.media && kinds[intro.media];
    beats.push({
      seconds: clamp(num(intro.seconds, 4.2), 2.5, 8),
      visual: hasPicture ? (kinds[intro.media] === "video" ? "footage" : "photo") : "statement",
      recipe: hasPicture ? (kinds[intro.media] === "video" ? "footage" : "macro") : "statement",
      ...(hasPicture ? { media: intro.media, focusX: clamp(num(intro.focusX, 0.5), 0, 1), focusY: clamp(num(intro.focusY, 0.5), 0, 1) } : {}),
      kicker: intro.kicker ?? "",
      onScreen: intro.onScreen ?? "",
      voiceover: intro.voiceover ?? "",
    });
  }

  let stills = 0;
  scenes.forEach((s, k) => {
    const kind = kinds[s.media];
    if (kind !== "video" && kind !== "image") throw new Error(`Scene ${k + 1} of the story film has no clip or photo.`);
    const beat = {
      seconds: clamp(num(s.seconds, k === scenes.length - 1 ? 6.4 : 5.6), 3, 12),
      media: s.media,
      kicker: s.name ?? "",
      onScreen: s.line ?? "",
      voiceover: s.voiceover ?? "",
    };
    if (kind === "video") {
      Object.assign(beat, { visual: "footage", recipe: "footage", from: Math.max(0, num(s.from, 0)) });
      if (s.reverse === true) beat.reverse = true;
      const crop = cleanCrop(s.crop);
      if (crop) beat.crop = crop;
    } else {
      // The free setup: the scene's still frame as a Director photo shot.
      Object.assign(beat, { visual: "photo", recipe: STILL_SHOTS[stills % STILL_SHOTS.length], focusX: clamp(num(s.focusX, 0.5), 0, 1), focusY: clamp(num(s.focusY, 0.45), 0, 1) });
      stills += 1;
    }
    if (s.callout && typeof s.callout === "object") beat.callout = s.callout;
    if (beats.length) beat.transition = STORY_CUTS[(beats.length - 1) % STORY_CUTS.length];
    beats.push(beat);
  });

  const cb = story.callback;
  if (cb && typeof cb === "object") {
    beats.push({
      seconds: clamp(num(cb.seconds, 4.4), 2.5, 8),
      visual: "statement",
      recipe: "statement",
      // The callback names the items again: their own names, from the plan.
      kicker: cb.kicker ?? scenes.map((s) => s.name).filter(Boolean).join(" · "),
      onScreen: cb.onScreen ?? "",
      voiceover: cb.voiceover ?? "",
      // Zoom back out to the brand card, unless the last scene already came in on a zoom.
      transition: beats.at(-1)?.transition === "zoom" ? "blackout" : "zoom",
    });
  }
  beats.push({ seconds: clamp(num(story.endSeconds, 3.6), 2.5, 6), visual: "end", recipe: "end" });

  let t = 0;
  for (const b of beats) {
    b.start = round(t);
    t += b.seconds;
  }
  return { ...spec, durationSeconds: round(t), data: { ...data, beats } };
}

/** A crop the render can use: the point to centre on (0–1 each way) and how far to come in (1–3×). Null when it changes nothing. */
export function cleanCrop(c) {
  if (!c || typeof c !== "object") return null;
  const scale = clamp(num(c.scale, 1), 1, 3);
  const x = clamp(num(c.x, 0.5), 0, 1);
  const y = clamp(num(c.y, 0.5), 0, 1);
  if (scale <= 1.001) return null;
  return { x: round(x), y: round(y), scale: round(scale) };
}

/** The footage beats that need an edited copy of their clip: reversed, reframed, or both. */
export function clipEdits(spec) {
  const kinds = Object.fromEntries((spec.media ?? []).map((m) => [m.id, m.kind]));
  return (spec.data?.beats ?? []).flatMap((b, i) => {
    if (!b || !b.media || kinds[b.media] !== "video") return [];
    const crop = cleanCrop(b.crop);
    const reverse = b.reverse === true;
    if (!crop && !reverse) return [];
    return [{ beat: i, media: b.media, id: `${b.media}-e${i}`, from: Math.max(0, num(b.from, 0)), seconds: Math.max(0.3, num(b.seconds, 0)), reverse, crop }];
  });
}

/**
 * The ffmpeg filter for one edit: come in on the crop point (kept inside the
 * frame), fill the video's size, 30 fps, then play backwards if asked.
 */
export function editFilter(width, height, { crop, reverse } = {}) {
  const parts = [];
  if (crop) {
    const s = crop.scale;
    parts.push(`crop=iw/${s}:ih/${s}:'min(max(iw*${crop.x}-ow/2,0),iw-ow)':'min(max(ih*${crop.y}-oh/2,0),ih-oh)'`);
  }
  parts.push(`scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos`, `crop=${width}:${height}`, "setsar=1", "fps=30");
  // Coming in more than a little softens the picture: a light sharpen brings the fabric and edges back.
  if (crop && crop.scale >= 1.3) parts.push("unsharp=5:5:0.5");
  if (reverse) parts.push("reverse");
  parts.push("format=yuv420p");
  return parts.join(",");
}

/**
 * Where an edit reads its clip and where the beat then starts in the new file.
 * Forward: a little before the beat's point, so the cut has a picture under
 * it. Reversed: the window's end plays first, so the new file starts on it.
 */
export function editWindow(e) {
  const want = e.seconds + CLIP_PAD;
  if (e.reverse) return { start: e.from, length: want, from: 0 };
  const start = Math.max(0, e.from - CLIP_LEAD);
  return { start: round(start), length: round(want + (e.from - start)), from: round(e.from - start) };
}

export function editArgs(input, output, e, width, height) {
  const w = editWindow(e);
  return ["-y", "-v", "error", "-ss", String(w.start), "-t", String(w.length), "-i", input, "-an", "-vf", editFilter(width, height, e), "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-g", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", output];
}

/** The spec after the edits: each edited beat plays its own new file from the right point; clips no beat uses any more are dropped. */
export function withEdits(spec, edits) {
  if (!edits.length) return spec;
  const byBeat = new Map(edits.map((e) => [e.beat, e]));
  const beats = (spec.data?.beats ?? []).map((b, i) => {
    const e = byBeat.get(i);
    if (!e) return b;
    const { reverse, crop, ...rest } = b;
    return { ...rest, media: e.id, from: editWindow(e).from };
  });
  const used = new Set(beats.flatMap((b) => [b?.media, b?.media2, b?.cutout]).filter(Boolean));
  const edited = new Set(edits.map((e) => e.media));
  const media = [...(spec.media ?? []).filter((m) => !edited.has(m.id) || used.has(m.id)), ...edits.map((e) => ({ id: e.id, kind: "video", name: "" }))];
  return { ...spec, media, data: { ...spec.data, beats } };
}

/**
 * Makes the edited clips before the project is built. Returns the spec, the
 * media links and the fetch to build with: the new files are served from disk
 * the same way the green-screen clip is.
 */
export async function applyClipEdits(spec, mediaUrls, fetchImpl, work, deps = {}) {
  const edits = clipEdits(spec);
  if (!edits.length) return { spec, mediaUrls, fetchImpl };
  const runImpl = deps.run ?? run;
  const read = deps.readFile ?? (await import("node:fs/promises")).readFile;
  const sources = {};
  const made = {};
  for (const e of edits) {
    if (!sources[e.media]) {
      const url = mediaUrls[e.media];
      if (!url) throw new Error(`Media "${e.media}" has no download link.`);
      const res = await fetchImpl(url);
      if (!res.ok) throw new Error(`Couldn't download "${e.media}" (HTTP ${res.status}).`);
      sources[e.media] = join(work, `${e.media}-src.mp4`);
      await writeFile(sources[e.media], Buffer.from(await res.arrayBuffer()));
    }
    const out = join(work, `${e.id}.mp4`);
    await runImpl("ffmpeg", editArgs(sources[e.media], out, e, spec.width, spec.height), { quiet: true });
    made[`file://${out}`] = out;
    mediaUrls = { ...mediaUrls, [e.id]: `file://${out}` };
  }
  const next = withEdits(spec, edits);
  for (const id of Object.keys(mediaUrls)) if (!next.media.some((m) => m.id === id)) delete mediaUrls[id];
  const outer = fetchImpl;
  const served = async (url, init) => (made[url] ? new Response(await read(made[url]), { headers: { "content-type": "video/mp4" } }) : outer(url, init));
  return { spec: next, mediaUrls, fetchImpl: served };
}
