// shot.depth: a real 3D camera move through the owner's own photo, made on the runner as a short silent clip
// (Depth Anything V2 small for the depth, OpenCV for the frames, both free). The beat then plays the clip like
// footage, so every transition and text effect works on it as usual. Never stops a render: a photo that is too
// flat, or any failure, turns its beat into a plain drift.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./render.js";

const SCRIPT = fileURLToPath(new URL("./py/depth_move.py", import.meta.url));
export const DEPTH_MODEL_URL = "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx";

/** The camera moves a depth shot can make; any other value gets the first one. */
export const DEPTH_MOVES = ["push", "orbit", "rise", "arc"];

/** Clip length for a beat: its seconds plus the dissolve lead, and a little to spare. */
export const depthClipSeconds = (b, i) => Math.round((Number(b.seconds) + (i === 0 ? 0 : 0.2) + 0.3) * 100) / 100;

/** The depth model on disk: PULSE_DEPTH_MODEL, or downloaded once (27 MB) into the temp folder. */
export async function depthModel(deps = {}) {
  const given = process.env.PULSE_DEPTH_MODEL;
  if (given && existsSync(given)) return given;
  const dir = join(process.env.RUNNER_TEMP ?? tmpdir(), "pulse-models");
  const file = join(dir, "depth-anything-v2-small-q.onnx");
  if (existsSync(file)) return file;
  const res = await (deps.fetch ?? fetch)(DEPTH_MODEL_URL);
  if (!res.ok) throw new Error(`couldn't download the depth model (HTTP ${res.status})`);
  await mkdir(dir, { recursive: true });
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

/**
 * For a director video: every "depth" beat with a photo gets its clip (a new video media, the beat's media from
 * then on, recipe "footage"; the photo stays in `still`). Returns the new spec.
 */
export async function directorDepth(full, workDir, deps = {}) {
  if (full.template !== "director") return full;
  const beats = full.data?.beats ?? [];
  if (!beats.some((b) => b && b.recipe === "depth")) return full;
  const runImpl = deps.run ?? run;
  const log = deps.log ?? console.log;
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const files = { ...full.files };
  const media = [...full.media];
  const W = Number(full.width) || 1080;
  const H = Number(full.height) || 1920;
  let model = null;
  let noModel = null;
  const out = [];
  for (const [i, b] of beats.entries()) {
    if (!b || b.recipe !== "depth") {
      out.push(b);
      continue;
    }
    if (!b.media || kinds[b.media] !== "image" || !files[b.media]) {
      out.push({ ...b, recipe: b.media ? "drift" : "statement" });
      continue;
    }
    const move = DEPTH_MOVES.includes(b.move) ? b.move : DEPTH_MOVES[0];
    const fx = Number.isFinite(b.focusX) ? b.focusX : 0.5;
    const fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
    const id = `depth${i}_${b.media}`.slice(0, 80);
    const rel = `assets/media/${id}.mp4`;
    try {
      if (noModel) throw noModel;
      if (!model) {
        try {
          model = await (deps.model ?? depthModel)(deps);
        } catch (e) {
          noModel = e;
          throw e;
        }
      }
      const args = [SCRIPT, join(workDir, files[b.media]), join(workDir, rel), model, String(W), String(H), String(depthClipSeconds(b, i)), move, String(fx), String(fy)];
      const raw = await runImpl(py, args, { quiet: true, full: true });
      const res = JSON.parse(String(raw).trim().split("\n").pop() || "{}");
      if (!res.ok) throw new Error(res.error || "no clip");
      files[id] = rel;
      media.push({ id, kind: "video", name: "depth" });
      out.push({ ...b, recipe: "footage", media: id, still: b.media, move });
    } catch (e) {
      log(`No 3D move for ${b.media} (${String(e.message || e).slice(0, 120)}); a drift instead.`);
      out.push({ ...b, recipe: "drift" });
    }
  }
  return { ...full, files, media, data: { ...full.data, beats: out } };
}
