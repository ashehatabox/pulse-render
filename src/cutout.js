// Product cut-outs for the Director's hero shots (rembg, free, on the runner).
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./render.js";

const SCRIPT = fileURLToPath(new URL("./py/product_cutout.py", import.meta.url));

/**
 * For a director video: every "hero" beat that shows a photo but has no
 * cut-out yet gets one made from that photo; data.endCutout "auto" takes the
 * first one made. A photo the tool can't cut out turns its beat into a plain
 * drifting photo, so a cut-out never stops a render. Returns the new spec.
 */
export async function directorCutouts(full, workDir, deps = {}) {
  if (full.template !== "director") return full;
  const runImpl = deps.run ?? run;
  const log = deps.log ?? console.log;
  const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
  const kinds = Object.fromEntries((full.media ?? []).map((m) => [m.id, m.kind]));
  const files = { ...full.files };
  const media = [...full.media];
  const made = {};
  const sizes = {};
  const failed = new Set();
  const bases = {};
  const boxes = {};
  const lifts = {};
  let first = null;
  const beats = [];
  for (const b of full.data?.beats ?? []) {
    // A 2.5D lift: the product cut out of its own photo, whole frame, edges allowed.
    if (b && (b.recipe === "parallax" || b.recipe === "rack" || b.recipe === "dolly" || b.recipe === "intro" || b.recipe === "backlight" || b.recipe === "popout" || b.recipe === "liftoff" || b.recipe === "motif" || b.recipe === "sundial" || b.recipe === "gridline" || b.recipe === "contour" || b.recipe === "select" || b.recipe === "layers" || b.recipe === "popup" || b.recipe === "teleport" || b.recipe === "sunrise" || b.recipe === "rosette" || b.recipe === "silhouette" || b.recipe === "comet" || b.recipe === "jiggle" || b.recipe === "drop" || b.recipe === "inside" || b.recipe === "steady" || b.recipe === "scale" || b.recipe === "tower" || b.recipe === "slice" || b.recipe === "conveyor" || b.transition === "subject" || b.transition === "portal" || ((full.data?.lookWorld === "stage" || full.data?.lookWorld === "shadow" || full.data?.lookWorld === "sky") && b.visual !== "end" && b.recipe !== "end" && b.recipe !== "statement")) && !b.cutout && b.media && kinds[b.media] === "image" && files[b.media]) {
      const cid = `lift_${b.media}`.slice(0, 80);
      const rel = `assets/media/${cid}.png`;
      try {
        if (!files[cid]) {
          const out = await runImpl(py, [SCRIPT, join(workDir, files[b.media]), join(workDir, rel), "1600", "full"], { quiet: true, full: true });
          const res = JSON.parse(String(out).trim().split("\n").pop() || "{}");
          if (!res.ok || res.cover > 0.75 || res.cover < 0.02) throw new Error(res.error || "no clear subject");
          files[cid] = rel;
          media.push({ id: cid, kind: "image", name: "lift" });
          if (Number.isFinite(Number(res.cx)) && Number.isFinite(Number(res.bottom))) bases[cid] = [Number(res.cx), Number(res.bottom)];
          // The cut-out's own size, so the Director can lay the whole cut-out at cover size before the image has loaded.
          if (Number(res.width) > 0 && Number(res.height) > 0) lifts[cid] = { liftW: Number(res.width), liftH: Number(res.height) };
          const bx = [res.left, res.top, res.right, res.bottom].map(Number);
          if (bx.every(Number.isFinite) && bx[2] > bx[0] && bx[3] > bx[1]) boxes[cid] = bx;
        }
        // shot.sundial pivots the product's shadow on the point it stands on (photo-relative).
        // shot.contour and shot.teleport use the product's box [left, top, right, bottom] (photo-relative).
        beats.push({ ...b, cutout: cid, lift: true, ...(bases[cid] ? { cutBase: bases[cid] } : {}), ...(boxes[cid] ? { cutBox: boxes[cid] } : {}), ...(lifts[cid] || {}) });
      } catch (e) {
        log(`No 2.5D lift for ${b.media} (${String(e.message || e).slice(0, 120)}); a drift instead.`);
        beats.push({ ...b, recipe: "drift" });
      }
      continue;
    }
    // shot.behind: the subject cut out of its own photo (whole frame), so a word can sit between the room and the
    // subject. Also where the subject's top edge lands in the video frame and how bright the room is above it.
    if (b && b.recipe === "behind" && !b.cutout && b.media && kinds[b.media] === "image" && files[b.media]) {
      const cid = `lift_${b.media}`.slice(0, 80);
      const rel = `assets/media/${cid}.png`;
      try {
        const out = await runImpl(py, [SCRIPT, join(workDir, files[b.media]), join(workDir, rel), "1600", "full"], { quiet: true, full: true });
        const res = JSON.parse(String(out).trim().split("\n").pop() || "{}");
        if (!res.ok || res.cover > 0.6 || res.cover < 0.03) throw new Error(res.error || "no clear subject");
        if (!files[cid]) {
          files[cid] = rel;
          media.push({ id: cid, kind: "image", name: "lift" });
        }
        // object-fit: cover, centred: map the photo's top edge into the frame.
        const FW = Number(full.width) || 1080;
        const FH = Number(full.height) || 1920;
        const W = Number(res.width) || 1;
        const H = Number(res.height) || 1;
        const k = Math.max(FW / W, FH / H);
        const top = ((FH - H * k) / 2 + Number(res.top) * H * k) / FH;
        if (!(top > 0.24 && top < 0.72)) throw new Error("the subject's top edge is too high or too low for a word behind it");
        beats.push({ ...b, cutout: cid, lift: true, behindTop: Math.round(top * 1000) / 1000, behindLum: Number(res.lum) || 0.5 });
      } catch (e) {
        log(`No word-behind shot for ${b.media} (${String(e.message || e).slice(0, 120)}); a drift instead.`);
        beats.push({ ...b, recipe: "drift" });
      }
      continue;
    }
    if (!b || b.recipe !== "hero" || b.cutout || !b.media || kinds[b.media] !== "image" || !files[b.media]) {
      beats.push(b);
      continue;
    }
    // The beat's own photo first; if the product runs off its edge, the other photos of the same product.
    const tries = [b.media, ...media.filter((m) => m.kind === "image" && m.id !== b.media && !m.id.startsWith("cut_") && files[m.id]).map((m) => m.id)].slice(0, 4);
    let id = null;
    for (const src of tries) {
      if (made[src]) {
        id = made[src];
        break;
      }
      if (failed.has(src)) continue;
      const cid = `cut_${src}`.slice(0, 80);
      const rel = `assets/media/${cid}.png`;
      try {
        const out = await runImpl(py, [SCRIPT, join(workDir, files[src]), join(workDir, rel), "1400"], { quiet: true, full: true });
        const res = JSON.parse(String(out).trim().split("\n").pop() || "{}");
        // A cut-out that is nearly the whole frame (or nothing) isn't a product on its own.
        if (!res.ok || res.cover > 0.7) throw new Error(res.error || "the product fills the whole photo");
        // A product cut off by the photo's edge would float with a sliced side.
        if (Number(res.edge) > 0.03) throw new Error("the product runs off the edge of the photo");
        files[cid] = rel;
        media.push({ id: cid, kind: "image", name: "cut-out" });
        made[src] = cid;
        sizes[cid] = { cutW: Number(res.width) || 0, cutH: Number(res.height) || 0 };
        id = cid;
        break;
      } catch (e) {
        failed.add(src);
        log(`No cut-out from ${src} (${String(e.message || e).slice(0, 160)}).`);
      }
    }
    if (!id) {
      log(`No photo of the product could be cut out cleanly for beat ${beats.length + 1}; showing the photo instead.`);
      beats.push({ ...b, recipe: "drift" });
      continue;
    }
    first = first ?? id;
    beats.push({ ...b, cutout: id, ...sizes[id] });
  }
  // transition.match: the product's box in the new photo and in the photo before it (photo-relative), so the cut can
  // carry one product onto the other. Only the boxes are used (no cut-out picture); a photo that can't be read keeps
  // the plain dissolve.
  const boxCache = {};
  const boxOf = async (mid) => {
    if (!mid || kinds[mid] !== "image" || !files[mid]) return null;
    if (mid in boxCache) return boxCache[mid];
    boxCache[mid] = null;
    try {
      const out = await runImpl(py, [SCRIPT, join(workDir, files[mid]), join(workDir, `assets/media/box_${mid}.png`.slice(0, 120)), "800", "full"], { quiet: true, full: true });
      const res = JSON.parse(String(out).trim().split("\n").pop() || "{}");
      const bx = [res.left, res.top, res.right, res.bottom].map(Number);
      if (res.ok && res.cover <= 0.75 && res.cover >= 0.02 && bx.every(Number.isFinite) && bx[2] > bx[0] && bx[3] > bx[1] && Number(res.width) > 0 && Number(res.height) > 0) {
        boxCache[mid] = { box: bx.map((v) => Math.round(v * 1000) / 1000), w: Number(res.width), h: Number(res.height) };
      }
    } catch (e) {
      log(`No match box for ${mid} (${String(e.message || e).slice(0, 120)}); a dissolve instead.`);
    }
    return boxCache[mid];
  };
  for (let k = 1; k < beats.length; k++) {
    const b = beats[k];
    const p = beats[k - 1];
    if (!b || b.transition !== "match" || !b.media || !p || !p.media) continue;
    const nb = await boxOf(b.media);
    const ob = nb ? await boxOf(p.media) : null;
    if (nb && ob) beats[k] = { ...b, matchBox: nb.box, matchSize: [nb.w, nb.h], matchFrom: ob.box, matchFromSize: [ob.w, ob.h] };
  }
  const data = { ...full.data, beats };
  if (data.endCutout === "auto") {
    if (first) {
      data.endCutout = first;
      Object.assign(data, sizes[first] ? { endCutW: sizes[first].cutW, endCutH: sizes[first].cutH } : {});
    }
    else delete data.endCutout;
  }
  return { ...full, files, media, data };
}
