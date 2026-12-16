import { execFile } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

/**
 * Readable lines on bright photos. Before a Director render, the top of each photo a line sits on is measured (where the
 * Director puts its text); a bright one marks its beats `bright`, and the template lays a deeper shade under the words
 * there. The Enchanted Loaf test videos lost most of their readability score to white text on pale bread.
 */

const SCRIPT = fileURLToPath(new URL("./py/brightness.py", import.meta.url));

/** Bright enough that white text needs more than the usual top shade. */
export const isBright = (m) => !!m && (m.mean >= 0.5 || m.bright >= 0.3);

export async function directorContrast(full, workDir, deps = {}) {
  if (full.template !== "director") return full;
  const beats = full.data?.beats ?? [];
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const files = full.files ?? {};
  // A 3D-move beat plays a clip made from its photo; the photo (in `still`) is what's measured.
  const photoOf = (b) => {
    const id = b?.still ?? b?.media;
    return id && kinds[id] === "image" && files[id] ? id : null;
  };
  const ids = [...new Set(beats.filter((b) => b && b.onScreen).map(photoOf).filter(Boolean))];
  if (!ids.length) return full;
  const run = deps.run ?? ((cmd, args) => promisify(execFile)(cmd, args, { maxBuffer: 4 * 1024 * 1024 }).then((r) => r.stdout));
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  const aspect = (Number(full.width) || 1080) / (Number(full.height) || 1920);
  let read = {};
  try {
    read = JSON.parse(await run(py, [SCRIPT, String(aspect), ...ids.map((id) => join(workDir, files[id]))]));
  } catch (e) {
    (deps.log ?? console.log)(`Couldn't measure photo brightness (${String(e.message || e).slice(0, 120)}); the usual shade stays.`);
    return full;
  }
  const bright = new Set(ids.filter((id) => isBright(read[join(workDir, files[id])])));
  if (!bright.size) return full;
  const out = beats.map((b) => (b && b.onScreen && bright.has(photoOf(b)) ? { ...b, bright: true } : b));
  return { ...full, data: { ...full.data, beats: out } };
}
