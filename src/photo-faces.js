// The people in the owner's photos (the shot bible's "eyes" rule, Video styles 4b, and scout find S27).
//
// A photo that nobody pointed out a focus for is framed on its middle. When it
// shows a person off to one side, a 9:16 crop of a wide photo can cut them out,
// and a push goes in on the wall beside them. Before a Director render each
// photo is read once for faces (MediaPipe's Face Landmarker, Apache 2.0, CPU):
//
//   - a person who fills the photo (a portrait): the crop (`crop`, an
//     object-position) and the camera (`focusX/Y`) aim at their eyes;
//   - a smaller person doing something: only the crop moves to keep them in, and
//     the height stays, because what they do is usually below their face;
//   - no clear face, but somebody is there (turned away, bent over, in a mask): the crop keeps their head in
//     (`personAt`; src/py/photo_people.py);
//   - nobody: the photo is framed on its product instead (photo-subject.js).
//
// A focus the plan chose always stays. The face itself goes on the beat as
// `face` {x, y, w, h, yaw} (shares of the photo; yaw negative toward the left)
// for captions and labels that sit beside a person. Nothing but those numbers
// is kept, and nobody is recognised. It never fails a render.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { FACE_URL } from "./clean-cuts.js";
import { FULL_PHOTO, PLATES, cardLook, clearOf, drawnLine, drawnRoom, patternLine, plainLine } from "./face-room.js";
import { SKIN_FOOT, paneRoom, skinCaptions } from "./look-faces.js";
import { RINGED, SUBJECT_SCRIPT, eyeAt, ringFocus, subjectCrop } from "./photo-subject.js";
import { run } from "./render.js";

export const FACE_SCRIPT = fileURLToPath(new URL("./py/photo_faces.py", import.meta.url));
const PEOPLE_SCRIPT = fileURLToPath(new URL("./py/photo_people.py", import.meta.url));
const PEOPLE_URL = "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/latest/efficientdet_lite0.tflite";

/** Shares of the photo's height: a face this tall is the subject; a smaller one is somebody in a scene; under the least it's a passer-by. */
export const FACE = { portrait: 0.2, least: 0.08, pair: 0.6, near: 0.3 };
/** The recipes' own starting points, which mean "nobody looked": [recipe, x, y]. */
const DEFAULTS = [["macro", 0.5, 0.5], ["iris", 0.5, 0.45], ["snap", 0.5, 0.45]];
/** Recipes that place the photo themselves: a cut-out, or two photos that must stay lined up. */
const OWN_FRAME = new Set(["hero", "split", "sweep", "footage", "end", "statement"]);

const fix = (n) => Math.round(n * 1000) / 1000;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Whether a beat's framing is still open: no focus given, or only the recipe's default. */
export function unaimed(b) {
  if (!Number.isFinite(b.focusX) && !Number.isFinite(b.focusY)) return true;
  return DEFAULTS.some(([r, x, y]) => b.recipe === r && b.focusX === x && b.focusY === y);
}

/** How far a beat's camera is in at its closest: the macro's own zoom, a long lens, or a plain drift. */
const zoomOf = (b) => (b?.recipe === "macro" ? Number(b.zoom) || 1.5 : Number(b?.shot?.lens) >= 85 ? 1.3 : 1.1);

/**
 * Where a face at `c` (share of the photo) lands in the frame, and the crop that puts it at `want`. `room` is how much
 * larger the photo is than the frame along this side once it covers it; with none there is nothing to move.
 * `crop` is an object-position (0..1).
 */
export function cropTo(c, room, want) {
  if (!(room > 1.02)) return { crop: null, at: c };
  const crop = clamp((c * room - want) / (room - 1), 0, 1);
  return { crop, at: c * room - crop * (room - 1) };
}

/**
 * One number for places that use it as the photo's own position (a Look's prints and panes, a 3D move's clip): the
 * crop goes there and the zoom grows from there, so a face two thirds across would be cut in half by a close zoom.
 */
export function sideFocus(x, width, room, zoom) {
  const to = sideWant(x, width, room, zoom);
  const spare = zoom * room - 1;
  if (to === x || !(spare > 0.05)) return clamp(x, 0.1, 0.9);
  return clamp((zoom * x * room - to) / spare, 0, 1);
}

/** Where a face should sit across the frame: a big one in the middle, a small one near where it is, whole either way. */
function sideWant(x, width, room, zoom) {
  const half = (width * room * zoom) / 2;
  return half > 0.3 ? 0.5 : clamp(x, Math.max(0.35, half + 0.08), Math.min(0.65, 0.92 - half));
}

/**
 * Where to aim for a photo's faces, or null. `frame` = {roomX, roomY, zoom, placed}: `placed` when something other than
 * the plain full-frame picture shows the photo, which then gets one focus and no crop.
 */
export function aimAt(faces = [], { roomX = 1, roomY = 1, zoom = 1, placed = false } = {}) {
  const area = (f) => f.w * f.h;
  const seen = faces.filter((f) => f && [f.x, f.y, f.w, f.h, f.ex, f.ey].every(Number.isFinite) && f.h >= FACE.least).sort((a, b) => area(b) - area(a));
  if (!seen.length) return null;
  const main = seen[0];
  // Two people of about the same size: aim between them, not at one of them.
  const group = seen.filter((f) => area(f) >= area(main) * FACE.pair);
  const mean = (k) => group.reduce((n, f) => n + f[k], 0) / group.length;
  const [x, y] = [mean("ex"), mean("ey")];
  const portrait = main.h >= FACE.portrait;
  const width = group.length === 1 ? main.w : 0.35;
  const face = group.length === 1 ? { face: { x: fix(main.x), y: fix(main.y), w: fix(main.w), h: fix(main.h), ...(Number.isFinite(main.yaw) ? { yaw: main.yaw } : {}) } } : {};
  if (placed) return { focusX: fix(sideFocus(x, width, roomX, zoom)), ...(portrait ? { focusY: fix(clamp(y, 0.15, 0.7)) } : {}), ...face };
  const across = cropTo(x, roomX, sideWant(x, width, roomX, zoom));
  // Down the frame: a portrait's eyes a little above the middle, under the line; anyone else only as far as keeps their head in.
  const down = cropTo(y, roomY, portrait ? 0.42 : clamp(y * roomY - 0.5 * (roomY - 1), 0.2, 0.8));
  const crop = across.crop === null && down.crop === null ? {} : { crop: { x: fix(across.crop ?? 0.5), y: fix(down.crop ?? 0.5) } };
  return { focusX: fix(clamp(across.at, 0.1, 0.9)), ...(portrait ? { focusY: fix(clamp(down.at, 0.15, 0.7)) } : {}), ...crop, ...face };
}

/**
 * A person is somebody when the reader is sure (hands in a food photo reach 0.65), they are tall enough to be the subject
 * and their head is in the photo: a box that starts at the photo's own top edge is a body without one.
 */
export const PERSON = { score: 0.7, tall: 0.3, top: 0.02, air: 0.08 };

/**
 * Where to aim for people whose faces nobody could find, or null when there are none. The head is the top of the box: the
 * photo moves down only as far as keeps it in the frame, and sideways only when they would stand at its edge or outside it.
 */
export function personAt(people = [], { roomX = 1, roomY = 1, zoom = 1, placed = false } = {}) {
  const seen = people.filter((p) => p && [p.x, p.y, p.w, p.h, p.score].every(Number.isFinite) && p.score >= PERSON.score && p.h >= PERSON.tall && p.y > PERSON.top).sort((a, b) => b.w * b.h - a.w * a.h);
  if (!seen.length) return null;
  const group = seen.filter((p) => p.w * p.h >= seen[0].w * seen[0].h * FACE.pair);
  const x = group.reduce((n, p) => n + p.x + p.w / 2, 0) / group.length;
  // An arm stretched out makes the box wide; the head and chest are what has to be whole.
  const width = Math.min(0.35, group[0].w * 0.6);
  if (placed) return { focusX: fix(sideFocus(x, width, roomX, zoom)) };
  const across = cropTo(x, roomX, sideWant(x, width, roomX, zoom));
  const seenTall = 1 / roomY;
  const head = Math.min(...group.map((p) => p.y)) - PERSON.air * seenTall;
  const top = Math.max(0, Math.min(head, (1 - seenTall) / 2));
  const down = roomY > 1.02 ? top / (1 - seenTall) : null;
  const crop = across.crop === null && down === null ? {} : { crop: { x: fix(across.crop ?? 0.5), y: fix(down ?? 0.5) } };
  return { focusX: fix(clamp(across.at, 0.1, 0.9)), ...crop };
}

/**
 * Where the heads of people are whose faces nobody could find, as rough faces for the line to stay clear of: the chin a third
 * down the box and the eyes a fifth, as on nine people of whom both were read (chin 0.29 to 0.40 of the box's height, 0.48 to
 * 0.69 of its width). Never the beat's `face`: a guess is good enough to move a line, not to pin something to.
 */
export function headsOf(people = [], shape = 1) {
  return people.filter((p) => p && [p.x, p.y, p.w, p.h, p.score].every(Number.isFinite) && p.score >= PERSON.score && p.h >= PERSON.tall && p.y > PERSON.top).map((p) => {
    // Somebody seen from head to foot has a small head in a tall box: then the width tells more. `shape` = the photo's width ÷ height.
    const chin = Math.min(0.34 * p.h, 0.6 * p.w * shape);
    return { x: p.x + p.w * 0.25, y: p.y + chin * 0.38, w: p.w * 0.5, h: chin * 0.62, ey: p.y + chin * 0.6 };
  });
}

export async function modelFile(deps, url, name) {
  const dir = join(process.env.RUNNER_TEMP ?? tmpdir(), "pulse-models");
  const file = join(dir, name);
  if (existsSync(file)) return file;
  const res = await (deps.fetch ?? fetch)(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${name}`);
  await mkdir(dir, { recursive: true });
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

/**
 * Everybody a line has to stay clear of, as one face: the largest one in the frame once the
 * photo is cropped at `cropX`, and each other there that is at least FACE.near of it; null when nobody is. From the top of the highest head to the lowest chin; the eyes are the highest pair.
 */
export function facesTogether(faces = [], roomX = 1, cropX = 0.5) {
  const area = (f) => f.w * f.h;
  const left = cropX * (1 - 1 / roomX);
  const inFrame = (f) => f.x + f.w / 2 > left && f.x + f.w / 2 < left + 1 / roomX;
  const all = faces.filter((f) => f && [f.x, f.y, f.w, f.h, f.ey].every(Number.isFinite) && inFrame(f)).sort((p, q) => area(q) - area(p));
  if (!all.length) return null;
  const group = all.filter((f, i) => i === 0 || (area(f) >= area(all[0]) * FACE.near && f.h >= FACE.least));
  const [x, y] = [Math.min(...group.map((f) => f.x)), Math.min(...group.map((f) => f.y))];
  return { x, y, w: Math.max(...group.map((f) => f.x + f.w)) - x, h: Math.max(...group.map((f) => f.y + f.h)) - y, ey: Math.min(...group.map((f) => f.ey)), tallest: all[0].h };
}

/**
 * The beat with its words clear of the people's faces (face-room.js): the photo's crop moves, or the line goes under them.
 * `how` "top": in a pattern the line keeps its place at the top. `how` "drawn": a small drawing shares the frame, so the face
 * goes as high as the line allows, and `faceBox` tells the template where it ends up.
 */
function offFace(b, seen, { roomX, zoom, free, how }, full) {
  const main = facesTogether(seen.faces, roomX, b.crop?.x ?? 0.5);
  if (!main) return b;
  const tall = main.tallest >= FACE.portrait;
  const { width: W, height: H, data } = full;
  const to = (how === "drawn" ? drawnRoom : clearOf)(main, b.onScreen, free ? b.crop?.y : undefined, {
    width: Number(W) || 1080, height: Number(H) || 1920, bold: data.style === "bold", bars: data.style === "cinematic",
    spoken: data.captions !== false && !!(b.voiceover || data.footageAudio), tall, kicker: !!b.kicker, plate: PLATES.has(data.style), topOnly: how === "top", ...(data.captionSkin ? { captionBand: skinCaptions(Number(W) || 1080, Number(H) || 1920), foot: SKIN_FOOT } : {}),
    roomX, roomY: Math.max(1, (seen.h / seen.w) * ((Number(W) || 1080) / (Number(H) || 1920))), zoom, cropX: b.crop?.x ?? 0.5, focusX: b.focusX ?? 0.5,
  });
  if (!to) return b;
  return { ...b, ...(to.crop === null ? {} : { crop: { x: b.crop?.x ?? 0.5, y: to.crop }, ...(tall ? { focusY: fix(clamp(to.eye, 0.15, 0.7)) } : {}) }), ...(Number.isFinite(to.under) ? { under: to.under } : {}), ...(to.above === null ? {} : { above: to.above }), ...(to.box ? { faceBox: to.box } : {}) };
}

/** Liquid glass: the pane off the people's faces (look-faces.js). `side`: 0 when this beat's pane stands on the left. */
function offPane(b, seen, { roomX, roomY, free, side }, full) {
  const at = { x: b.focusX ?? 0.5, y: b.focusY ?? 0.5 };
  const main = facesTogether(seen.faces, roomX, at.x);
  if (!main || !String(b.onScreen ?? "").trim() || b.recipe === "statement") return b;
  const { width, height, data } = full;
  return { ...b, ...paneRoom(main, at, { width: Number(width) || 1080, height: Number(height) || 1920, roomX, roomY, spoken: data.captions !== false && !!(b.voiceover || data.footageAudio), free, side }) };
}

/** For a Director video: the beats whose photo shows a person, aimed at them. Returns the new spec (or the same one). */
export async function directorFaces(full, workDir, deps = {}) {
  if (full.template !== "director") return full;
  const beats = full.data?.beats ?? [];
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const files = full.files ?? {};
  const open = (b) => b && b.media && kinds[b.media] === "image" && files[b.media] && b.visual !== "slide" && b.fit !== "contain" && !["before", "after"].includes(b.media) && !OWN_FRAME.has(b.recipe);
  const ids = [...new Set(beats.filter(open).map((b) => b.media))];
  if (!ids.length) return full;
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  const ask = async (...args) => JSON.parse(String(await (deps.run ?? run)(py, args, { quiet: true, full: true })).trim().split("\n").filter((l) => l.startsWith("{")).at(-1));
  const path = (id) => join(workDir, files[id]);
  let read = {};
  try {
    read = await ask(FACE_SCRIPT, await (deps.model ?? ((d) => modelFile(d, FACE_URL, "face_landmarker.task")))(deps), ...ids.map(path));
  } catch (e) {
    // Without this reading a photo of a person could be cropped to their clothes, so the products wait too.
    (deps.log ?? console.log)(`Couldn't look for people in the photos (${String(e?.message ?? e).slice(0, 120)}); the framing stays.`);
    return full;
  }
  const noFace = ids.filter((id) => read[path(id)] && !read[path(id)].faces?.length && !read[path(id)].turned);
  let bodies = {};
  if (noFace.length) {
    try {
      bodies = await ask(PEOPLE_SCRIPT, await (deps.model ?? ((d) => modelFile(d, PEOPLE_URL, "efficientdet_lite0.tflite")))(deps), ...noFace.map(path));
    } catch (e) {
      (deps.log ?? console.log)(`Couldn't look for people turned away (${String(e?.message ?? e).slice(0, 120)}); those photos are framed on their product.`);
    }
  }
  const nobody = noFace.filter((id) => !personAt(bodies[path(id)]?.people));
  let things = {};
  if (nobody.length) {
    try {
      things = await ask(SUBJECT_SCRIPT, ...nobody.map(path));
    } catch (e) {
      (deps.log ?? console.log)(`Couldn't find the product in the photos (${String(e?.message ?? e).slice(0, 120)}); they keep their middle.`);
    }
  }
  const aspect = (Number(full.width) || 1080) / (Number(full.height) || 1920);
  const placedAll = !!full.data.lookWorld || !!full.data.sceneStyle;
  let moved = false;
  /** Where the eye was at the end of the shot before; one crop a photo, so a photo that comes back stands where it stood. */
  let eye = null;
  const crops = {};
  let cards = -1;
  const out = beats.map((b) => {
    // The glass pane changes sides at every beat it stands on.
    if (b?.visual !== "end" && (b?.media || String(b?.onScreen ?? "").trim())) cards += 1;
    const seen = open(b) ? read[path(b.media)] : null;
    if (!seen) {
      eye = null;
      return b;
    }
    const roomX = Math.max(1, seen.w / seen.h / aspect);
    const placed = b.recipe === "depth" || placedAll;
    const aim = aimAt(seen.faces, { roomX, roomY: Math.max(1, (seen.h / seen.w) * aspect), zoom: zoomOf(b), placed });
    if (aim) {
      eye = unaimed(b) ? (aim.crop || placed ? 0.5 : aim.focusX) : null;
      moved = true;
      const { face, ...focus } = aim;
      const next = { ...b, ...(unaimed(b) ? focus : {}), ...(face ? { face } : {}) };
      if (full.data.lookWorld === "glass") return offPane(next, seen, { roomX, roomY: Math.max(1, (seen.h / seen.w) * aspect), free: unaimed(b), side: cards % 2 }, full);
      const how = plainLine(b, full.data) ? "line" : patternLine(b, full.data) ? (FULL_PHOTO[full.data.pattern] ? "line" : "top") : drawnLine(b, full.data) ? "drawn" : cardLook(b, full.data) ? (aspect < 0.83 ? "top" : "line") : null;
      return placed || !how ? next : offFace(next, seen, { roomX, zoom: zoomOf(b), free: unaimed(b), how }, full);
    }
    const person = personAt(bodies[path(b.media)]?.people, { roomX, roomY: Math.max(1, (seen.h / seen.w) * aspect), zoom: zoomOf(b), placed });
    if (person) {
      eye = unaimed(b) ? (person.crop || placed ? 0.5 : person.focusX) : null;
      if (!unaimed(b)) return b;
      moved = true;
      const next = { ...b, ...person };
      const heads = { ...seen, faces: headsOf(bodies[path(b.media)].people, seen.w / seen.h) };
      if (full.data.lookWorld === "glass") return offPane(next, heads, { roomX, roomY: Math.max(1, (seen.h / seen.w) * aspect), free: true, side: cards % 2 }, full);
      const how = plainLine(b, full.data) ? "line" : patternLine(b, full.data) ? (FULL_PHOTO[full.data.pattern] ? "line" : "top") : drawnLine(b, full.data) ? "drawn" : cardLook(b, full.data) ? (aspect < 0.83 ? "top" : "line") : null;
      return placed || !how ? next : offFace(next, heads, { roomX, zoom: zoomOf(b), free: true, how }, full);
    }
    const cols = things[path(b.media)]?.cols;
    if (!cols || !unaimed(b)) {
      eye = null;
      return b;
    }
    const to = (crops[b.media] ??= { crop: subjectCrop(cols, roomX, eye) }).crop;
    eye = to ? to.at : eyeAt(cols, roomX);
    if (RINGED.has(full.data.lookWorld)) {
      const ring = ringFocus(things[path(b.media)].spot, to?.crop ?? null);
      if (ring) moved = true;
      return ring ? { ...b, ...ring } : b;
    }
    if (!to) return b;
    moved = true;
    // A Look's print or a 3D move takes one number for the crop and the zoom.
    return placed ? { ...b, focusX: to.crop } : { ...b, focusX: fix(clamp(to.at, 0.3, 0.7)), crop: { x: to.crop, y: 0.5 } };
  });
  return moved ? { ...full, data: { ...full.data, beats: out } } : full;
}
