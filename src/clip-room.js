// The words stay off a face in the owner's own clips too (Video styles 4b E11 "no text over a face", run 65).
//
// Photos have had this since run 57 (face-room.js). A clip kept its fixed framing: a selfie filmed upright and cut square
// put the headline straight across the speaker's eyes, and in a closer shot the captions stood on the mouth, the one place
// a viewer looks at while somebody talks. Here the finished cuts are looked at once more:
//
//   - a few frames of every clip beat are read for faces (the same reader as the photos'), so a head that moves counts
//     with all the places it is in;
//   - one crop for all beats of a clip: the face stays where it is when the framing switches between near and far;
//   - in a square frame, which has no app buttons over its top, the line may stand higher (`beat.high`);
//   - the near framing of a jump cut comes in less far when that is what keeps the words off the face;
//   - what is left is face-room.js: the line under the chin (`beat.under`) or down in size to end at the brow (`beat.above`).
//
// What the template reads: `beat.crop`, `beat.focusX/Y`, `beat.under`, `beat.above`, `beat.high`, and `beat.framing`
// {from, to}: how large the clip stands at the start and the end of the beat. Without a face nothing changes.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { FACE_URL } from "./clean-cuts.js";
import { CARD_LOOKS, PLATES, UNDER_FOOT, cardLook, clearOf, plainLine, rowsIn } from "./face-room.js";
import { SKIN_FOOT, skinCaptions } from "./look-faces.js";
import { FACE, FACE_SCRIPT, facesTogether, modelFile } from "./photo-faces.js";
import { run } from "./render.js";

/** One look every so many seconds, at most this many a beat, and none this close to a cut. */
const LOOK = { every: 1.2, most: 5, edge: 0.12 };
/** Near framings to choose from: the template's own first. Under a tenth closer, a cut inside one clip looks like a mistake. */
const NEAR = { punch: [1.22, 1.16, 1.12], part: [1.12] };
const GROW = { punch: 0.03, part: 0.05, first: 0.06 };

const fix = (n) => Math.round(n * 1000) / 1000;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** The moments of the clip to look at for one beat. */
export function looksAt(from, seconds) {
  const n = clamp(Math.ceil(seconds / LOOK.every), 2, LOOK.most);
  const [a, z] = [from + LOOK.edge, from + Math.max(LOOK.edge, seconds - LOOK.edge)];
  return Array.from({ length: n }, (_, k) => fix(a + ((z - a) * k) / (n - 1)));
}

/** Where the voice captions stand over the owner's speech (index.html `.talk .cap`), two rows of them, in shares of the frame's height. */
export function talkBand(W, H, style) {
  const u = Math.min(W, H) / 100 / H;
  const two = 19.2 * u;
  if (W > H) return style === "cinematic" ? [0.91 - 2.5 * u - two, 0.91 - 2.5 * u] : [1 - 6 * u - two, 1 - 6 * u];
  if (style === "cinematic") return W === H ? [0.91 - 1.5 * u - two, 0.91 - 1.5 * u] : [0.77, 0.77 + two];
  return [0.8, Math.min(1, 0.8 + two)];
}

/** Every place a face was in, as one box; null when it was found in fewer than half of the looks. */
export function facePath(looks, roomX = 1, cropX = 0.5) {
  const found = looks.map((faces) => facesTogether(faces, roomX, cropX)).filter(Boolean);
  if (!looks.length || found.length * 2 < looks.length) return null;
  const low = (k) => Math.min(...found.map(k));
  const high = (k) => Math.max(...found.map(k));
  const [x, y] = [low((f) => f.x), low((f) => f.y)];
  return { x, y, w: high((f) => f.x + f.w) - x, h: high((f) => f.y + f.h) - y, ey: low((f) => f.ey), eyes: found.reduce((n, f) => n + f.ey, 0) / found.length, tallest: high((f) => f.tallest), mid: found.reduce((n, f) => n + f.x + f.w / 2, 0) / found.length };
}

/** How far across a wide frame a line reaches from its left margin, by its letters (the rows are balanced); a face beyond it is clear of the words. */
export function lineReach(text, bold, W, H) {
  const words = String(text ?? "").replace(/\*/g, "").trim();
  const rows = rowsIn(words, bold, true);
  const longest = Math.max(0, ...words.split(/\s+/).map((w) => w.length), rows ? Math.ceil(words.length / rows) + 1 : 0);
  return clamp(((8 + longest * (bold ? 7 : 5)) * Math.min(W, H)) / 100 / W, 0, 1);
}

/** The beats that play a part of an owner's clip on the whole frame. */
const plays = (b, kinds, files) => !!(b && b.visual === "footage" && b.media && kinds[b.media] === "video" && files[b.media] && (b.recipe ?? "footage") === "footage" && !b.still && Number.isFinite(Number(b.from)));

/** How near the template frames each beat: a talking clip switches at every beat, another one only where two parts of one clip meet. */
export function framings(beats, on, punchIn) {
  let run = 0;
  return beats.map((b, i) => {
    if (!on[i]) return null;
    if (punchIn) return i % 2 ? "punch" : "far";
    if (i > 0 && beats[i - 1]?.media === b.media && on[i - 1]) return ++run % 2 ? "part" : "mid";
    run = 0;
    return "first";
  });
}

/**
 * The beats with their words clear of the faces. `seen[i]` = what the reader found in the looks at beat i (a list of faces a
 * look), `sizes[media]` = [width, height] of the clip as it is shown. Pure.
 */
export function clipRoom(full, seen, sizes) {
  const { data } = full;
  const [W, H] = [Number(full.width) || 1080, Number(full.height) || 1920];
  const aspect = W / H;
  const bars = data.style === "cinematic";
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const on = data.beats.map((b, i) => plays(b, kinds, full.files ?? {}) && !!seen[i]?.length && !!sizes[b.media]);
  const near = framings(data.beats, data.beats.map((b) => plays(b, kinds, full.files ?? {})), !!data.punchIn);
  const u = Math.min(W, H) / 100 / H;
  const high = W === H && !bars && !data.look;
  // A Look that writes the Director's own card has captions of its own, higher up in an upright frame: there the line stays on top.
  const band = data.captionSkin ? skinCaptions(W, H) : talkBand(W, H, data.style);
  const onTop = !!data.look && aspect < 0.83;
  const words = (b) => ((data.look ? cardLook : plainLine)({ ...b, recipe: undefined }, data) ? b.onScreen : "");
  const shape = (b, extra) => ({ width: W, height: H, bold: data.style === "bold", bars, spoken: data.captions !== false && !!data.footageAudio, tall: true, kicker: !!b.kicker, plate: PLATES.has(data.style), captionBand: band, foot: data.captionSkin ? SKIN_FOOT : UNDER_FOOT, topOnly: onTop, ...(W >= H * 1.2 ? { reachAt: lineReach(words(b), data.style === "bold", W, H) } : {}), ...(high ? { startAt: 7 * u } : {}), ...extra });
  const out = [...data.beats];
  for (const id of new Set(data.beats.filter((_, i) => on[i]).map((b) => b.media))) {
    const mine = data.beats.map((b, i) => (on[i] && b.media === id ? i : -1)).filter((i) => i >= 0);
    const [w, h] = sizes[id];
    const roomX = Math.max(1, w / h / aspect);
    const roomY = Math.max(1, (h / w) * aspect);
    const whole = facePath(mine.flatMap((i) => seen[i]), roomX, data.beats[mine[0]].focusX ?? 0.5);
    // A small face is somebody in a scene: the framing is about the work, as Pulse aimed it.
    if (!whole || whole.tallest * roomY < FACE.portrait) continue;
    // Across: the crop keeps the whole head in, at the side it was aimed at if it can.
    const aimed = data.beats[mine[0]].focusX;
    const x = roomX > 1.02 ? clamp((whole.mid * roomX - 0.5) / (roomX - 1), 0, 1) : 0.5;
    const holds = (c) => whole.x * roomX - c * (roomX - 1) > 0.04 && (whole.x + whole.w) * roomX - c * (roomX - 1) < 0.96;
    const cropX = roomX > 1.02 ? (Number.isFinite(aimed) && holds(aimed) ? aimed : x) : 0.5;
    // Down: one crop for the clip, chosen for the line that takes most room.
    const longest = mine.map((i) => data.beats[i]).sort((p, q) => words(q).length - words(p).length)[0];
    const from = clamp(((whole.eyes * roomY - 0.42) / Math.max(0.001, roomY - 1)), 0, 1);
    const to = clearOf(whole, words(longest), roomY > 1.02 ? from : undefined, shape(longest, { roomX, roomY, cropX, zoom: 1.1, topOnly: onTop || (mine.length > 1 && W === H) }));
    const cropY = roomY > 1.02 ? (to?.crop ?? from) : 0.5;
    const inFrame = (f) => ({ x: f.x * roomX - cropX * (roomX - 1), w: f.w * roomX, y: f.y * roomY - cropY * (roomY - 1), h: f.h * roomY, ey: f.ey * roomY - cropY * (roomY - 1) });
    const eye = clamp(whole.eyes * roomY - cropY * (roomY - 1), 0.15, 0.7);
    const chins = {};
    for (const i of mine) {
      const b = data.beats[i];
      const face = inFrame(facePath(seen[i], roomX, cropX) ?? whole);
      const line = words(b);
      const how = near[i];
      const starts = how === "far" ? [1] : how === "mid" || how === "first" ? [1.02] : NEAR[how];
      const grow = GROW[how === "far" ? "punch" : how === "mid" ? "part" : how];
      const tries = starts.map((s) => {
        const at = clearOf(face, line, undefined, shape(b, { roomX: 1, roomY: 1, cropX: 0.5, zoom: s + grow }));
        const y = (p) => eye + (s + grow) * (p - eye);
        // The mouth and chin behind the captions, and a line that has to move or come down in size, count against a near framing.
        const chin = Math.max(0, y(face.y + face.h) - band[0]);
        return { s, at, chin: y(face.y + face.h), bad: (data.captions !== false && data.footageAudio ? chin : 0) + (line && at?.above ? 0.06 : 0) + (line && at?.under ? 0.04 : 0) };
      });
      const pick = tries.reduce((best, t) => (t.bad < best.bad - 0.02 ? t : best));
      if (line) chins[i] = pick.chin;
      out[i] = {
        ...b,
        focusX: fix(clamp(face.x + face.w / 2, 0.1, 0.9)),
        focusY: fix(eye),
        ...(roomX > 1.02 || roomY > 1.02 ? { crop: { x: fix(cropX), y: fix(cropY) } } : {}),
        framing: { from: fix(pick.s), to: fix(pick.s + grow) },
        ...(line && high ? { high: true } : {}),
        ...(line && Number.isFinite(pick.at?.under) ? { under: pick.at.under } : {}),
        ...(line && Number.isFinite(pick.at?.above) ? { above: pick.at.above } : {}),
      };
    }
    // One place for the lines of a clip: when one goes under the chin and the others can, they all do.
    const lined = Object.keys(chins);
    if (lined.some((i) => out[i].under !== undefined) && lined.every((i) => chins[i] < UNDER_FOOT - 0.09)) {
      for (const i of lined) {
        const { above, high: up, ...b } = out[i];
        out[i] = { ...b, under: b.under ?? fix(clamp(chins[i], 0.3, UNDER_FOOT - 0.12)) };
      }
    }
  }
  return { ...full, data: { ...data, beats: out } };
}

/** Looks at the owner's clips, cut as they will play, and frames them so the words stay off the faces. Anything that fails leaves the framing as it was. */
export async function directorClips(full, workDir, deps = {}) {
  const { data } = full;
  if (full.template !== "director" || !data?.beats || (data.look && !CARD_LOOKS.has(data.look)) || data.lookWorld || data.sceneStyle || data.pattern) return full;
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const files = full.files ?? {};
  const mine = data.beats.map((b, i) => (plays(b, kinds, files) ? i : -1)).filter((i) => i >= 0);
  if (!mine.length) return full;
  try {
    const runImpl = deps.run ?? run;
    const dir = join(workDir, "looks");
    await mkdir(dir, { recursive: true });
    const looks = {};
    for (const i of mine) {
      const b = data.beats[i];
      looks[i] = [];
      for (const [k, t] of looksAt(Number(b.from), Number(b.seconds)).entries()) {
        const still = join(dir, `b${i}-${k}.jpg`);
        // A look past the clip's end writes no file, and the reader passes over it.
        await runImpl("ffmpeg", ["-nostdin", "-y", "-v", "error", "-ss", String(t), "-i", join(workDir, files[b.media]), "-frames:v", "1", "-vf", "scale=960:960:force_original_aspect_ratio=decrease", still], { quiet: true });
        looks[i].push(still);
      }
    }
    const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
    const said = await runImpl(py, [FACE_SCRIPT, await (deps.model ?? (() => modelFile(deps, FACE_URL, "face_landmarker.task")))(), ...Object.values(looks).flat()], { quiet: true, full: true });
    const read = JSON.parse(String(said).trim().split("\n").filter((l) => l.startsWith("{")).at(-1));
    const sizes = {};
    const seen = data.beats.map((b, i) => (looks[i] ?? []).filter((p) => read[p]).map((p) => {
      sizes[b.media] = [read[p].w, read[p].h];
      return read[p].turned ? [] : read[p].faces;
    }));
    return clipRoom(full, seen, sizes);
  } catch (e) {
    (deps.log ?? console.log)(`Couldn't look for faces in the clips (${String(e?.message ?? e).slice(0, 120)}); the framing stays.`);
    return full;
  }
}
