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
// The multiclass selfie model (hair, skin, clothes; Apache 2.0) trims props the person holds or leans on (cutout.py).
export const MULTICLASS_URL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";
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

/** The parts of the owner's clip the video plays, in order: {from, seconds} in the clip, `start` in the video. */
export function clipParts(spec, person) {
  let start = 0;
  return (spec?.data?.beats ?? []).flatMap((b) => {
    if (b.visual !== "footage" || (b.media ?? person) !== person) return [];
    const part = { from: Number(b.from) || 0, seconds: Number(b.seconds) || 0, start };
    if (!(part.seconds > 0)) return [];
    start += part.seconds;
    return [part];
  });
}

/**
 * The picture is laid behind the clip before the video is cut, so its scroll ran on the clip's own clock: with parts from
 * later in a long clip a menu stood at its last line from the first second, and with an end card its last lines never came.
 * This is the video's clock as ffmpeg's `t` (the clip's time) sees it. A clean cut may move an edge by up to half a second.
 */
export function playedAt(parts) {
  const r = (n) => String(Math.round(n * 1000) / 1000);
  const said = (p, pad) => `between(t,${r(Math.max(0, p.from - pad))},${r(p.from + p.seconds + pad)})`;
  const clock = (p) => `t+${r(p.start)}-${r(p.from)}`;
  const at = [...parts.map((p) => [said(p, 0), clock(p)]), ...parts.map((p) => [said(p, 0.5), clock(p)])].reduceRight((rest, [when, then]) => `if(${when},${then},${rest})`, "0");
  return { at: `(${at})`, seconds: parts.reduce((s, p) => s + p.seconds, 0) };
}

/**
 * The ffmpeg filter. Tall and square videos: the headline area at the top
 * stays brand colour, the picture (fit to width; a tall one scrolls) fills the
 * band from 21.5% to 55% of the height, and the person stands at the bottom
 * (38% of the height). Wide videos: the picture fills the lower-left 62% and
 * the person stands on the right. The mask is eroded a pixel and feathered so the edge isn't hard.
 */
export function compositeFilter(w, h, side, ground = "#101820", seconds = 12, win = null, parts = []) {
  // A tall picture scrolls over the video, leaving a second at each end.
  const played = parts.length ? playedAt(parts) : { at: "t", seconds: Number(seconds) };
  const scroll = Math.max(1, played.seconds - 2).toFixed(2);
  const even = (n) => Math.round(n / 2) * 2;
  // Wide and square videos put the picture on the left and the person on the right; tall ones stack them.
  const wide = w >= h;
  const square = wide && w < h * 1.3;
  // The top stays clear for the beat headline; the captions sit between the picture and the person.
  const top = even(h * (wide ? (square ? 0.4 : 0.36) : 0.215));
  const bw = wide ? even(w * (square ? 0.6 : 0.62)) : w;
  const bh = even(wide ? h - top : h * 0.335);
  const ph = even(h * (wide ? (square ? 0.72 : 0.8) : 0.38));
  const crop = win
    ? `crop=iw*${win.fw}:ih*${win.fh}:iw*${win.fx}:ih*${win.fy}`
    : "crop='min(iw,ih*3/4)':ih";
  // The window is always 3:4, so the clip and its mask (made inside the window) get the same exact size.
  const pw = win ? even((ph * 3) / 4) : -2;
  const x = wide || side === "right" ? "W-overlay_w*0.95" : side === "left" ? "-overlay_w*0.1" : "(W-overlay_w)/2";
  return [
    `color=c=${ground.replace("#", "0x")}:s=${w}x${h}:r=30[g]`,
    // The picture fits the band's width; a tall one (a long screenshot or menu) scrolls slowly from top to bottom.
    `[1:v]scale=${bw}:-2,setsar=1,crop=${bw}:'min(ih,${bh})':0:'max(0,ih-${bh})*min(1,max(0,${played.at}-1)/${scroll})',pad=${bw}:${bh}:0:'(oh-ih)/2':color=${ground.replace("#", "0x")}[pic]`,
    `[g][pic]overlay=x=0:y=${top}:shortest=1,format=yuv420p[bg]`,
    // A landscape clip is cut to a 3:4 window around its middle, where the person usually is, so they stand beside the picture.
    // A person far from the camera gets a window around where they stand instead (personWindow), so they aren't tiny.
    // An enlarged far-away person gets a light sharpen, so they aren't soft.
    `[0:v]${crop},scale=${pw}:${ph},${win && win.fh < 0.99 ? "unsharp=5:5:0.6:5:5:0," : ""}format=rgba[p]`,
    // The window's straight left and right edges fade out over 6% of its width, so a shoulder or an arm the
    // window cuts through ends softly instead of on a hard vertical line (nothing changes where the mask is clear).
    `[2:v]${win ? "" : crop + ","}scale=${pw}:${ph},erosion,boxblur=2:1,format=gray,geq=lum='lum(X,Y)*min(1,min(X,W-1-X)/(W*0.06))'[m]`,
    `[p][m]alphamerge[cut]`,
    `[bg][cut]overlay=x=${x}:y=H-overlay_h:shortest=1,format=yuv420p[v]`,
  ].join(";");
}

/**
 * A 3:4 window around a person who stands far from the camera, from the
 * cut-out's box ([x0, y0, x1, y1], 0-1 of the clip) and the clip's aspect
 * (width / height). The window runs from a little above the head to a little
 * below the lowest point and is never more than about 2.2x closer than the
 * whole height (the mask is made at 512 px). Null when the person already
 * fills most of the height (the usual window then works) or there's no box.
 * Fractions of the clip's width and height, for ffmpeg's crop.
 */
export function personWindow(box, aspect) {
  if (!Array.isArray(box) || box.length !== 4 || !(aspect > 0)) return null;
  const [x0, y0, x1, y1] = box.map(Number);
  if (![x0, y0, x1, y1].every(Number.isFinite) || x1 <= x0 || y1 <= y0) return null;
  const bottom = Math.min(1, y1 + 0.04);
  let top = Math.max(0, y0 - 0.06);
  if (bottom - top > 0.82) return null;
  top = Math.max(0, Math.min(top, bottom - 0.45));
  let fh = bottom - top;
  // 3:4 of the clip's height, in clip widths; a narrow clip limits it.
  let fw = (fh * 3) / 4 / aspect;
  if (fw > 1) {
    fw = 1;
    fh = Math.min(1, (aspect * 4) / 3);
    top = Math.max(0, bottom - fh);
  }
  const cx = (x0 + x1) / 2;
  const fx = Math.min(1 - fw, Math.max(0, cx - fw / 2));
  const r = (n) => Math.round(n * 10000) / 10000;
  return { fx: r(fx), fy: r(top), fw: r(fw), fh: r(fh) };
}

/**
 * A full-height 3:4 window over a landscape clip, moved to where the person
 * stands, when they're off to one side (the usual middle window would cut off
 * a shoulder or an arm). Null for tall clips, no box, or a person near the middle.
 */
export function sideWindow(box, aspect) {
  if (!Array.isArray(box) || box.length !== 4 || !(aspect > 0.75)) return null;
  const [x0, , x1] = box.map(Number);
  if (![x0, x1].every(Number.isFinite) || x1 <= x0) return null;
  const fw = 0.75 / aspect;
  const middle = (1 - fw) / 2;
  const fx = Math.min(1 - fw, Math.max(0, (x0 + x1) / 2 - fw / 2));
  if (Math.abs(fx - middle) < 0.03) return null;
  const r = (n) => Math.round(n * 10000) / 10000;
  return { fx: r(fx), fy: 0, fw: r(fw), fh: 1 };
}

/**
 * Something in front of the body (a fruit bowl, a desk) ends the mask at `cut`
 * (0-1 of the clip's height, from cutout.py). The window then ends there too,
 * so the mask's soft edge sits on the bottom of the frame and the person
 * doesn't float: a 3:4 window down to the cut, centred on the person.
 */
export function frontWindow(box, aspect, cut) {
  if (!(cut > 0 && cut < 1) || !(aspect > 0)) return null;
  const [x0, , x1] = Array.isArray(box) && box.length === 4 ? box.map(Number) : [0, 0, 1, 1];
  let fh = cut;
  let fw = (fh * 3) / 4 / aspect;
  if (fw > 1) {
    fw = 1;
    fh = Math.min(cut, (aspect * 4) / 3);
  }
  const cx = Number.isFinite(x0) && Number.isFinite(x1) && x1 > x0 ? (x0 + x1) / 2 : 0.5;
  const r = (n) => Math.round(n * 10000) / 10000;
  return { fx: r(Math.min(1 - fw, Math.max(0, cx - fw / 2))), fy: r(cut - fh), fw: r(fw), fh: r(fh) };
}

/** A window that would show below the cut is moved up (or made shorter, keeping 3:4) so it ends there. */
export function endAt(win, cut, aspect) {
  if (!win || !(cut > 0 && cut < 1) || win.fy + win.fh <= cut + 0.0001) return win;
  const r = (n) => Math.round(n * 10000) / 10000;
  if (win.fh <= cut) return { ...win, fy: r(cut - win.fh) };
  const fw = Math.min(1, (cut * 3) / 4 / aspect);
  const fx = Math.min(1 - fw, Math.max(0, win.fx + (win.fw - fw) / 2));
  return { fx: r(fx), fy: 0, fw: r(fw), fh: r(cut) };
}

/** Reads the cut-out's JSON line from its output. */
export function cutoutResult(out) {
  const line = String(out || "").split("\n").reverse().find((l) => l.trim().startsWith("{"));
  try {
    return line ? JSON.parse(line) : null;
  } catch {
    return null;
  }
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
  // The second model is a help, not a must: without it the cut-out works as before.
  let multi = deps.multiModel ?? null;
  if (multi === null && !deps.model) {
    try {
      const res = await (deps.fetch ?? fetch)(MULTICLASS_URL);
      if (res.ok) {
        multi = join(work, "selfie_multiclass.tflite");
        await writeFile(multi, Buffer.from(await res.arrayBuffer()));
      }
    } catch {
      multi = null;
    }
  }
  const extra = (win) => (multi ? [win ? [win.fx, win.fy, win.fw, win.fh].join(",") : "-", multi] : win ? [[win.fx, win.fy, win.fw, win.fh].join(",")] : []);
  const mask = join(work, `${plan.person}-mask.mp4`);
  const out = join(work, `${plan.person}-green.mp4`);
  // -X faulthandler: if the segmenter crashes, the log shows where.
  const cut = cutoutResult(await runImpl(py, ["-X", "faulthandler", CUTOUT, files[plan.person], mask, model, "512", ...extra(null)], { quiet: true }));
  const front = cut?.cut ?? null;
  const picked = cut ? personWindow(cut.box, cut.aspect) ?? frontWindow(cut.box, cut.aspect, front) ?? sideWindow(cut.box, cut.aspect) : null;
  const win = front && picked ? endAt(picked, front, cut.aspect) : picked;
  // A far-away person, or one off to the side: read the clip again inside their window, so the mask
  // is made there (up close for a far-away person); the composite then uses it as is.
  if (win) await runImpl(py, ["-X", "faulthandler", CUTOUT, files[plan.person], mask, model, "512", ...extra(win)], { quiet: true });
  await runImpl(
    "ffmpeg",
    ["-v", "error", "-y", "-i", files[plan.person], "-loop", "1", "-i", files[plan.background], "-i", mask,
      "-t", String(deps.seconds ?? 180), "-filter_complex", compositeFilter(spec.width, spec.height, plan.side, spec.brand?.ground, spec.durationSeconds, win, clipParts(spec, plan.person)), "-map", "[v]", "-map", "0:a?",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-g", "15", "-r", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out],
    { quiet: true },
  );
  return out;
}
