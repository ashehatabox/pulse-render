// How close the camera may come to a photo before it turns soft.
//
// A long lens (beat.shot.lens) crops in on the photo. On a wide or a small one that is already enlarged to cover an
// upright frame, so an 85 mm opening showed about 2.7 frame pixels for each pixel of the photo, and the first frame, the
// one people judge, looked out of focus. Here the lens gives way to the next shorter one until the photo holds.
import { open } from "node:fs/promises";
import { join } from "node:path";

/** Frame pixels per photo pixel that still look sharp on a phone. */
export const MOST_ENLARGED = 2;
/** Crop of each lens, as in templates/director/lib/shot-layer.js (LENS[…].s). */
export const LENS_CROP = { 24: 1.03, 35: 1.1, 50: 1.2, 85: 1.38, 135: 1.66, 200: 1.98 };
const LENS_OF_SIZE = { wide: 24, medium: 50, close: 85, detail: 135, insert: 200 };
const LENSES = Object.keys(LENS_CROP).map(Number);

/** [width, height] from the first bytes of a JPEG, PNG or WebP as it is shown (a phone's turned JPEG included), or null. */
export function imageSize(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.length > 30 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
    const kind = b.toString("latin1", 12, 16);
    if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === "VP8L") return [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >>> 14) & 0x3fff) + 1];
    return null;
  }
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) return null;
  let turned = false;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const mark = b[i + 1];
    if (mark === 0xff) { i += 1; continue; }
    const len = b.readUInt16BE(i + 2);
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) {
      const [h, w] = [b.readUInt16BE(i + 5), b.readUInt16BE(i + 7)];
      return turned ? [h, w] : [w, h];
    }
    if (mark === 0xe1 && b.toString("latin1", i + 4, i + 8) === "Exif") turned = exifTurned(b.subarray(i + 10, i + 2 + len));
    i += 2 + len;
  }
  return null;
}

/** Whether a photo's EXIF says it was taken on its side (orientation 5 to 8). */
function exifTurned(t) {
  if (t.length < 14) return false;
  const le = t.toString("latin1", 0, 2) === "II";
  const u16 = (at) => (le ? t.readUInt16LE(at) : t.readUInt16BE(at));
  const at = le ? t.readUInt32LE(4) : t.readUInt32BE(4);
  if (at + 2 > t.length) return false;
  for (let k = 0, n = u16(at); k < n && at + 14 + k * 12 <= t.length; k++) if (u16(at + 2 + k * 12) === 0x0112) return u16(at + 10 + k * 12) >= 5;
  return false;
}

/** The longest lens, up to the planned one, a photo of this size can take in this frame. */
export function lensFor(planned, [w, h], width, height) {
  const cover = Math.max(width / w, height / h);
  return LENSES.filter((l) => l <= planned && LENS_CROP[l] * cover <= MOST_ENLARGED).at(-1) ?? LENSES[0];
}

/** For a Director video: every planned shot kept inside what its photo can show. Returns the new spec (or the same one). */
export async function sharpLenses(full, workDir) {
  if (full.template !== "director") return full;
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const sizes = {};
  const sizeOf = async (id) => {
    if (id in sizes) return sizes[id];
    let f;
    try {
      f = await open(join(workDir, full.files[id]));
      const b = Buffer.alloc(262144);
      const { bytesRead } = await f.read(b, 0, b.length, 0);
      sizes[id] = imageSize(b.subarray(0, bytesRead));
    } catch {
      sizes[id] = null;
    } finally {
      await f?.close();
    }
    return sizes[id];
  };
  let changed = false;
  const beats = [];
  for (const b of full.data?.beats ?? []) {
    const size = b?.shot && b.media && kinds[b.media] === "image" && full.files?.[b.media] ? await sizeOf(b.media) : null;
    const planned = LENSES.includes(b?.shot?.lens) ? b.shot.lens : LENS_OF_SIZE[b?.shot?.size] ?? 50;
    // A macro move goes to 135 mm by itself, a scale reveal opens at 1.8: both read `maxScale`.
    const wants = b?.shot?.move === "macro-detail" ? Math.max(135, planned) : planned;
    const lens = size && size[0] > 0 && size[1] > 0 ? lensFor(wants, size, full.width, full.height) : wants;
    const cover = size ? Math.max(full.width / size[0], full.height / size[1]) : 0;
    const tight = b?.shot?.move === "scale-reveal" && cover * 1.8 > MOST_ENLARGED;
    if (!size || (lens === wants && !tight)) {
      beats.push(b);
      continue;
    }
    changed = true;
    beats.push({ ...b, shot: { ...b.shot, lens: Math.min(lens, planned), maxScale: Math.max(1, Math.round((MOST_ENLARGED / cover) * 100) / 100) } });
  }
  return changed ? { ...full, data: { ...full.data, beats } } : full;
}
