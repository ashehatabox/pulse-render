// Type 12, green-screen: the owner, cut out of their own clip, standing in
// front of a picture (a screenshot, a review they were sent, an article).
// The person mask comes from MediaPipe's selfie segmenter (Apache 2.0, CPU,
// no key); ffmpeg puts the person over the picture at the video's size. The
// result replaces the clip, so the template treats it as ordinary footage.

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { run } from "./render.js";

export const SEGMENTER_URL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
const CUTOUT = fileURLToPath(new URL("./py/cutout.py", import.meta.url));

/**
 * Reads `data.greenScreen` {person, background, side}: the clip's media id,
 * the picture's media id and where the person stands ("left", "right" or
 * "centre"). Null when the spec doesn't ask for it.
 */
export function greenScreenPlan(spec) {
  const g = spec?.data?.greenScreen;
  if (!g || typeof g !== "object") return null;
  const byId = new Map((spec.media ?? []).map((m) => [m.id, m]));
  const person = byId.get(String(g.person ?? ""));
  const background = byId.get(String(g.background ?? ""));
  if (!person || person.kind !== "video") throw new Error("Green-screen needs the owner's clip as a video media file.");
  if (!background || background.kind !== "image") throw new Error("Green-screen needs a picture to stand in front of.");
  const side = ["left", "right", "centre"].includes(g.side) ? g.side : spec.width >= spec.height ? "right" : "centre";
  return { person: person.id, background: background.id, side };
}

/**
 * The ffmpeg filter. Tall and square videos: the headline area at the top
 * stays brand colour, the picture (fit to width; a tall one scrolls) fills the
 * band from 21.5% to 55% of the height, and the person stands at the bottom
 * (38% of the height). Wide videos: the picture fills the lower-left 62% and
 * the person stands on the right. The mask is eroded a pixel and feathered so the edge isn't hard.
 */
export function compositeFilter(w, h, side, ground = "#101820", seconds = 12) {
  // A tall picture scrolls over the clip, leaving a second at each end.
  const scroll = Math.max(2, Number(seconds) - 2).toFixed(2);
  const even = (n) => Math.round(n / 2) * 2;
  // Wide and square videos put the picture on the left and the person on the right; tall ones stack them.
  const wide = w >= h;
  const square = wide && w < h * 1.3;
  // The top stays clear for the beat headline; the captions sit between the picture and the person.
  const top = even(h * (wide ? (square ? 0.4 : 0.36) : 0.215));
  const bw = wide ? even(w * (square ? 0.6 : 0.62)) : w;
  const bh = even(wide ? h - top : h * 0.335);
  const ph = even(h * (wide ? (square ? 0.72 : 0.8) : 0.38));
  const x = wide || side === "right" ? "W-overlay_w*0.95" : side === "left" ? "-overlay_w*0.1" : "(W-overlay_w)/2";
  return [
    `color=c=${ground.replace("#", "0x")}:s=${w}x${h}:r=30[g]`,
    // The picture fits the band's width; a tall one (a long screenshot or menu) scrolls slowly from top to bottom.
    `[1:v]scale=${bw}:-2,setsar=1,crop=${bw}:'min(ih,${bh})':0:'max(0,ih-${bh})*min(1,max(0,t-1)/${scroll})',pad=${bw}:${bh}:0:'(oh-ih)/2':color=${ground.replace("#", "0x")}[pic]`,
    `[g][pic]overlay=x=0:y=${top}:shortest=1,format=yuv420p[bg]`,
    // A landscape clip is cut to a 3:4 window around its middle, where the person usually is, so they stand beside the picture.
    `[0:v]crop='min(iw,ih*3/4)':ih,scale=-2:${ph},format=rgba[p]`,
    `[2:v]crop='min(iw,ih*3/4)':ih,scale=-2:${ph},erosion,boxblur=2:1,format=gray[m]`,
    `[p][m]alphamerge[cut]`,
    `[bg][cut]overlay=x=${x}:y=H-overlay_h:shortest=1,format=yuv420p[v]`,
  ].join(";");
}

/** Makes the cut-out clip; returns its path. `files` maps media ids to local files. */
export async function makeGreenScreen(plan, files, spec, work, deps = {}) {
  const runImpl = deps.run ?? run;
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  let model = deps.model;
  if (!model) {
    model = join(work, "selfie_segmenter.tflite");
    const res = await (deps.fetch ?? fetch)(SEGMENTER_URL);
    if (!res.ok) throw new Error(`Couldn't download the cut-out model (HTTP ${res.status}).`);
    await writeFile(model, Buffer.from(await res.arrayBuffer()));
  }
  const mask = join(work, `${plan.person}-mask.mp4`);
  const out = join(work, `${plan.person}-green.mp4`);
  // -X faulthandler: if the segmenter crashes, the log shows where.
  await runImpl(py, ["-X", "faulthandler", CUTOUT, files[plan.person], mask, model, "512"], { quiet: true });
  await runImpl(
    "ffmpeg",
    ["-v", "error", "-y", "-i", files[plan.person], "-loop", "1", "-i", files[plan.background], "-i", mask,
      "-t", String(deps.seconds ?? 180), "-filter_complex", compositeFilter(spec.width, spec.height, plan.side, spec.brand?.ground, spec.durationSeconds), "-map", "[v]", "-map", "0:a?",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-g", "15", "-r", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out],
    { quiet: true },
  );
  return out;
}
