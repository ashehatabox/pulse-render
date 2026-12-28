// Owners' photo files as they really come, made plain before anything reads them.
//
// A photo from a phone, a Drive folder or an email can be stored on its side with a note saying which way is up. The
// browser follows that note; the readers here (cut-outs, 3D moves) don't, so a cut-out lay turned round on its own
// photo. A picture with a see-through ground showed the bare page and was measured as black. And a small or very low,
// wide photo filled the frame as a blur. One pass over the files, right after the download, settles all three
// (src/py/plain_photos.py); a photo that is fine isn't touched, and any failure leaves the files as they were.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./render.js";

const SCRIPT = fileURLToPath(new URL("./py/plain_photos.py", import.meta.url));

/** Drawn as they are: a logo or a frame needs its see-through ground, a cut-out its edges. */
const AS_IS = /^(logo|frame|cut_|lift_)/;
/** Two pictures of one thing that have to keep the same shape. */
const PAIR = new Set(["before", "after"]);

/** Photos that fill the frame in this video: a small one of these may get a ground round it. */
export function fillsFrame(spec) {
  if (spec.template !== "director") return new Set();
  const beats = spec.data?.beats ?? [];
  const whole = new Set(beats.filter((b) => b?.fit === "contain" || b?.visual === "slide").map((b) => b.media));
  return new Set(beats.map((b) => b?.media).filter((id) => id && !whole.has(id) && !PAIR.has(id)));
}

/** Returns { files, small }: the files to use, and the photos that had too few pixels, with their size. */
export async function plainPhotos(spec, files, workDir, deps = {}) {
  const log = deps.log ?? console.log;
  const cutouts = new Set((spec.data?.beats ?? []).map((b) => b?.cutout).filter(Boolean).concat(spec.data?.endCutout ?? []));
  const grow = fillsFrame(spec);
  const jobs = (spec.media ?? [])
    .filter((m) => m.kind === "image" && files[m.id] && !AS_IS.test(m.id) && !cutouts.has(m.id))
    .map((m) => ({ id: m.id, file: join(workDir, files[m.id]), out: join(workDir, `assets/media/${m.id}-plain.jpg`), grow: grow.has(m.id) }));
  if (!jobs.length) return { files, small: {} };
  try {
    const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
    const out = await (deps.run ?? run)(py, [SCRIPT, String(spec.width), String(spec.height), JSON.stringify(jobs)], { quiet: true, full: true });
    const found = JSON.parse(String(out).trim().split("\n").pop() || "{}");
    const next = { ...files };
    const small = {};
    for (const { id } of jobs) {
      const f = found[id];
      if (!f || !Array.isArray(f.did)) continue;
      next[id] = `assets/media/${id}-plain.jpg`;
      if (f.did.includes("framed")) small[id] = f.was;
      log(`Photo ${id}: ${f.did.join(", ")}.`);
    }
    return { files: next, small };
  } catch (e) {
    log(`The photo files stay as they came (${String(e.message || e).slice(0, 160)}).`);
    return { files, small: {} };
  }
}
