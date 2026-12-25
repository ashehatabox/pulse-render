import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { directorCutouts } from "./cutout.js";
import { directorContrast } from "./contrast.js";
import { holdLines, readableShots } from "./read-time.js";
import { sharpLenses } from "./sharp-lens.js";
import { directorDepth } from "./depth.js";
import { directorFaces } from "./photo-faces.js";
import { directorClips } from "./clip-room.js";
import { applyLook } from "./looks.js";
import { guardLook } from "./look-guard.js";
import { captionCards } from "./card-captions.js";
import { clearCharts } from "./chart-captions.js";
import { tidyLines } from "./emphasis.js";
import { fontLanguages } from "./lang.js";
import { giveCaptionRoom, giveLineRoom } from "./line-room.js";
import { accentCss, endCss } from "./end-card.js";
import { plainCards } from "./plain-cards.js";
import { guardPattern } from "./pattern-guard.js";
import { plainPhotos } from "./plain-photos.js";
import { lendPhotos } from "./text-cards.js";
import { placeGraphics } from "./heard.js";
import { checkCustomBeats } from "./custom-motion.js";
import { probe } from "./render.js";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TEMPLATES_DIR = join(ROOT, "templates");

const EXT = { image: ".img", video: ".mp4", audio: ".audio", font: ".woff2" };
const TYPE_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/mpeg": ".mp3",
  "audio/mp4": ".m4a",
  "font/woff2": ".woff2",
};

/**
 * Fills a template's placeholders. Templates write __WIDTH__, __HEIGHT__ and
 * __DURATION__ where HyperFrames needs plain numbers (data-* attributes and
 * the viewport), and read everything else from window.__SPEC (spec.js).
 */
export function fillTemplate(html, spec) {
  if (!html.includes("spec.js")) throw new Error("The template doesn't load spec.js.");
  return html
    .replace("<!--__BEAT_VIDEOS__-->", beatVideos(spec))
    .replace("<!--__BEAT_IMAGES__-->", beatImages(spec))
    .replace("<!--__MEDIA_IMAGES__-->", mediaImages(spec))
    .replace("<!--__CUTOUTS__-->", cutouts(spec))
    .replace("<!--__VENDOR_LAYERS__-->", vendorLayers(spec))
    .replace("<!--__THREE__-->", threeScript(spec))
    .replaceAll("__WIDTH__", String(spec.width))
    .replaceAll("__HEIGHT__", String(spec.height))
    .replaceAll("__DURATION__", String(spec.durationSeconds));
}

/**
 * HyperFrames needs media elements in the HTML itself (lint and the renderer
 * read them before any script runs), so the worker writes one muted <video>
 * per beat that shows a video file, where the template puts
 * <!--__BEAT_VIDEOS__-->. Ids are "bv<beat>"; each starts 0.2 s early (except
 * the first) so a dissolve has a picture under it.
 */
export function beatVideos(spec, lead = 0.2) {
  const beats = spec.data?.beats ?? [];
  const files = spec.files ?? {};
  const kinds = Object.fromEntries((spec.media ?? []).map((m) => [m.id, m.kind]));
  return beats
    .map((b, i) => {
      const file = b && b.media ? files[b.media] : null;
      if (!file || kinds[b.media] !== "video") return "";
      const start = Math.max(0, Number(b.start) - (i === 0 ? 0 : lead));
      const len = Number(b.seconds) + (Number(b.start) - start);
      // The owner's footage plays a part of its clip: `from` seconds in (less the lead, so the cut lands on it).
      const from = Number(b.from);
      const trim = Number.isFinite(from) && from > 0 ? ` data-media-start="${Number(Math.max(0, from - (Number(b.start) - start)).toFixed(3))}"` : "";
      return `<video id="bv${i}" class="vid clip" src="${file}" muted playsinline data-start="${Number(start.toFixed(3))}" data-duration="${Number(len.toFixed(3))}"${trim} data-track-index="${1 + i}"></video>`;
    })
    .filter(Boolean)
    .join("\n      ");
}

/**
 * Same idea for photos and slides: one <img> per beat that shows an image
 * file, where the template puts <!--__BEAT_IMAGES__-->. Ids are "bi<beat>".
 * Each starts `lead` seconds early (except the first) so a dissolve has a
 * picture under it. The last photo before the end beat stays on until the end
 * of the video, so the end card can sit over it.
 *
 * A split cut (src/split-cuts.js) was placed between two spoken words, so its
 * picture changes there and not `lead` earlier: the photo starts `splitLead`
 * before the cut, and the one before it stays `under` it while it dissolves in.
 * A photo that waits for the line before it to be read (`picLead`, read-time.js)
 * works the same way.
 */
export function beatImages(spec, lead = 0.6, splitLead = 0.1, under = 0.5) {
  const beats = spec.data?.beats ?? [];
  const files = spec.files ?? {};
  const kinds = Object.fromEntries((spec.media ?? []).map((m) => [m.id, m.kind]));
  const D = Number(spec.durationSeconds);
  const isImage = (b) => b && b.media && files[b.media] && kinds[b.media] === "image";
  const lastImage = beats.reduce((last, b, i) => (isImage(b) ? i : last), -1);
  const holdToEnd = lastImage >= 0 && beats.slice(lastImage + 1).every((b) => !b || !b.media);
  return beats
    .map((b, i) => {
      if (!isImage(b)) return "";
      // shot.unwrap hard-cuts to its wrapping paper on the beat, so its photo must not start early (it would show before the paper).
      const start = Math.max(0, Number(b.start) - (i === 0 || b.recipe === "unwrap" ? 0 : b.split ? splitLead : (b.picLead ?? lead)));
      const until = i === lastImage && holdToEnd ? D : Math.min(D || Infinity, Number(b.start) + Number(b.seconds) + (beats[i + 1]?.split ? under : lead - (beats[i + 1]?.picLead ?? lead)));
      const len = Math.max(0.1, until - start);
      // A photo of a person is cropped around them (photo-faces.js); the template reads the picture's own object-position.
      const at = b.crop && [b.crop.x, b.crop.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) ? ` style="object-position: ${Number((b.crop.x * 100).toFixed(1))}% ${Number((b.crop.y * 100).toFixed(1))}%"` : "";
      const one = `<img id="bi${i}" class="pic clip"${at} src="${files[b.media]}" alt="" data-start="${Number(start.toFixed(3))}" data-duration="${Number(len.toFixed(3))}" data-track-index="${1 + i}" />`;
      // A split screen's second photo (the Director's "split" recipe).
      const two = b.media2 && files[b.media2] && kinds[b.media2] === "image" ? `\n      <img id="bi${i}b" class="pic pic2 clip" src="${files[b.media2]}" alt="" data-start="${Number(start.toFixed(3))}" data-duration="${Number(len.toFixed(3))}" data-track-index="${61 + i}" />` : "";
      // shot.triptych's third photo.
      const three = b.media3 && files[b.media3] && kinds[b.media3] === "image" ? `\n      <img id="bi${i}c" class="pic pic3 clip" src="${files[b.media3]}" alt="" data-start="${Number(start.toFixed(3))}" data-duration="${Number(len.toFixed(3))}" data-track-index="${101 + i}" />` : "";
      return one + two + three;
    })
    .filter(Boolean)
    .join("\n      ");
}

/**
 * One full-length <img> per image media file (ids "m-<media id>"), for
 * templates that show the same picture across several beats, such as a
 * before/after wipe. Written where the template puts <!--__MEDIA_IMAGES__-->.
 */
export function mediaImages(spec) {
  const files = spec.files ?? {};
  const D = Number(spec.durationSeconds);
  return (spec.media ?? [])
    .filter((m) => m.kind === "image" && files[m.id] && /^[A-Za-z0-9_-]+$/.test(m.id))
    .map((m, k) => `<img id="m-${m.id}" class="full clip" src="${files[m.id]}" alt="" data-start="0" data-duration="${D}" data-track-index="${1 + k}" />`)
    .join("\n      ");
}

/**
 * Three.js (vendor/three, MIT) is loaded only by videos whose Look draws a 3D world (Look 7 "3D showcase",
 * data.lookWorld = "stage"); every other video keeps its page light.
 */
export function threeScript(spec) {
  return spec?.data?.lookWorld === "stage" ? '<script src="vendor/three/three.min.js"></script>' : "";
}

/**
 * The Director's product cut-outs: one <img> per beat with a `cutout` image
 * (ids "co<beat>"), plus the end card's cut-out ("coend", from data.endCutout)
 * and the logo ("logo", from brand.logo). Written where the template puts
 * <!--__CUTOUTS__-->. A cut-out is on screen for its beat only, with a small
 * lead so its entrance has room.
 */
export function cutouts(spec, lead = 0.2) {
  const beats = spec.data?.beats ?? [];
  const files = spec.files ?? {};
  const kinds = Object.fromEntries((spec.media ?? []).map((m) => [m.id, m.kind]));
  const D = Number(spec.durationSeconds);
  const ok = (id) => id && files[id] && kinds[id] === "image";
  const out = beats.map((b, i) => {
    if (!b || !ok(b.cutout)) return "";
    // transition.subject flies the product in before the cut, so its cut-out starts earlier.
    const start = Math.max(0, Number(b.start) - (i === 0 ? 0 : b.transition === "subject" ? 0.8 : lead));
    const len = Math.max(0.1, Number(b.start) + Number(b.seconds) - start);
    return `<img id="co${i}" class="cut${b.lift ? " lift" : ""} clip" src="${files[b.cutout]}" alt="" data-start="${Number(start.toFixed(3))}" data-duration="${Number(len.toFixed(3))}" data-track-index="${30 + i}" />`;
  });
  const endCut = spec.data?.endCutout;
  if (ok(endCut)) out.push(`<img id="coend" class="cut end-cut clip" src="${files[endCut]}" alt="" data-start="0" data-duration="${D}" data-track-index="95" />`);
  const frame = spec.brand?.frame;
  if (ok(frame)) out.push(`<img id="brandframe" class="brandframe clip" src="${files[frame]}" alt="" data-start="0" data-duration="${D}" data-track-index="94" />`);
  const logo = spec.brand?.logo;
  if (ok(logo)) out.push(`<img id="logo" class="logo clip" src="${files[logo]}" alt="" data-start="0" data-duration="${D}" data-track-index="96" />`);
  return out.filter(Boolean).join("\n      ");
}

/** Vendor layers the Director ships (templates/director/vendor/<name>/<name>.html). */
export function vendorNames(dir = join(TEMPLATES_DIR, "director", "vendor")) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, `${d.name}.html`)))
      .map((d) => d.name);
  } catch {
    return [];
  }
}

// Where a vendor layer paints: under the pictures (a ground), over the pictures
// but under the words (default), or over everything (grain, a vignette).
const LAYER_Z = { under: 0, over: 6, top: 8 };
// The registry's own tokens, set from the brand on every mount (the blocks read
// var(--bg), var(--fg), var(--accent)… with their original colour as fallback).
// Colours are written as the brand's own values, not var() chains: the first
// E1 render showed a block's var(--brand) falling back to its default green.
function layerTokens(brand = {}) {
  const hex = (c, fb) => (/^#[0-9a-fA-F]{3,8}$/.test(String(c ?? "")) ? c : fb);
  const g = hex(brand.ground, "#101820");
  const i = hex(brand.ink, "#ffffff");
  const a = hex(brand.accent, "#f2b84b");
  return `--bg: ${g}; --background: ${g}; --surface: ${g}; --fg: ${i}; --ink: ${i}; --brand: ${a}; --accent: ${a}; --accent-2: ${a}; --font-display: var(--head); --font-body: var(--body)`;
}

/**
 * E1: HyperFrames registry blocks imported by scripts/import-registry.js are
 * mounted as timed sub-compositions, where the Director puts
 * <!--__VENDOR_LAYERS__-->. Whole-video layers come from `data.layers`, beat
 * layers from `beat.layers` (start relative to the beat). Each entry:
 * { vendor, start?, seconds?, place?: "under"|"over"|"top", vars?: {}, opacity? }.
 * Unknown vendors, bad times and anything past the end are left out.
 */
export function vendorLayers(spec, names = vendorNames()) {
  if (spec.template && spec.template !== "director") return "";
  const known = new Set(names);
  const tokens = layerTokens(spec.brand);
  const D = Number(spec.durationSeconds);
  const out = [];
  const add = (l, t0, len0, tag) => {
    if (!l || typeof l !== "object" || !/^[a-z0-9][a-z0-9-]*$/.test(String(l.vendor)) || !known.has(l.vendor)) return;
    const start = t0 + (Number.isFinite(Number(l.start)) ? Math.max(0, Number(l.start)) : 0);
    const want = Number.isFinite(Number(l.seconds)) && Number(l.seconds) > 0 ? Number(l.seconds) : len0 - (start - t0);
    const len = Math.min(want, D - start);
    if (!(start >= 0) || !(len >= 0.1)) return;
    const z = LAYER_Z[l.place] ?? LAYER_Z.over;
    const op = Number(l.opacity);
    const opacity = Number.isFinite(op) && op >= 0 && op < 1 ? `; opacity: ${op}` : "";
    const vars = l.vars && typeof l.vars === "object" && !Array.isArray(l.vars) ? ` data-variable-values='${JSON.stringify(l.vars).replace(/'/g, "&#39;")}'` : "";
    const k = out.length;
    out.push(`<div id="vl${k}-${tag}" class="vendor clip" data-composition-id="${l.vendor}" data-composition-src="vendor/${l.vendor}/${l.vendor}.html" data-start="${Number(start.toFixed(3))}" data-duration="${Number(len.toFixed(3))}" data-track-index="${110 + k}" data-width="${spec.width}" data-height="${spec.height}"${vars} style="position: absolute; inset: 0; pointer-events: none; z-index: ${z}${opacity}; ${tokens}"></div>`);
  };
  for (const l of Array.isArray(spec.data?.layers) ? spec.data.layers : []) add(l, 0, D, "v");
  (spec.data?.beats ?? []).forEach((b, i) => {
    if (!b || !Array.isArray(b.layers)) return;
    for (const l of b.layers) add(l, Number(b.start) || 0, Number(b.seconds) || 0, `b${i}`);
  });
  return out.join("\n      ");
}

/**
 * Copies the template into workDir, downloads media and writes spec.js.
 * `prepare(full, workDir)` (the audio layer) may change the spec before it is
 * written, e.g. stretch beats to fit the voiceover; it returns { spec, mix }.
 */
export async function buildProject(spec, workDir, mediaUrls = {}, fetchImpl = fetch, opts = {}) {
  // E5: a Look (data.look) becomes plain spec fields (style, ground, layers, shot bible, transitions) first,
  // unless it would hide part of what the video is made of (look-guard.js).
  spec = lendPhotos(applyLook(guardLook(giveCaptionRoom(giveLineRoom(guardPattern(tidyLines(spec)))))));
  const src = join(TEMPLATES_DIR, spec.template);
  if (!existsSync(join(src, "index.html"))) throw new Error(`There's no template called "${spec.template}".`);
  await cp(src, workDir, { recursive: true });
  await mkdir(join(workDir, "assets", "media"), { recursive: true });
  // Shared open-licence fonts (SIL OFL), used when the brand has no font of its own.
  const shared = join(TEMPLATES_DIR, "_fonts");
  if (existsSync(shared)) await cp(shared, join(workDir, "assets", "fonts"), { recursive: true });

  let files = {};
  for (const m of spec.media) {
    const url = mediaUrls[m.id];
    if (!url) throw new Error(`Media "${m.id}" has no download link.`);
    const res = await fetchImpl(url);
    if (!res.ok) throw new Error(`Couldn't download media "${m.id}" (HTTP ${res.status}).`);
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const name = `${m.id}${TYPE_EXT[type] ?? EXT[m.kind]}`;
    await writeFile(join(workDir, "assets", "media", name), Buffer.from(await res.arrayBuffer()));
    files[m.id] = `assets/media/${name}`;
  }
  // Upright, solid and large enough before anything reads them.
  const plain = await (opts.photos ?? plainPhotos)(spec, files, workDir);
  files = plain.files;

  let fontFaces = spec.brand?.font ? await brandFont(spec.brand.font, workDir, fetchImpl) : "";
  if (spec.brand?.headFont && spec.brand.headFont !== spec.brand.font) fontFaces += await brandFont(spec.brand.headFont, workDir, fetchImpl, console.log, "head");
  fontFaces += await scriptFonts(spec, workDir, fetchImpl, fontFaces);

  let full = { ...spec, files, ...(Object.keys(plain.small).length ? { smallPhotos: plain.small } : {}) };
  // Screen demos zoom toward a point inside the recording, so they need each clip's shape.
  if (spec.template === "screen-demo") full.sizes = await videoSizes(spec, workDir, files, opts.probe ?? probe);
  if (spec.template === "director") full = checkCustomBeats(await (opts.cutouts ?? directorCutouts)(full, workDir));
  // A long lens on a photo with too few pixels for it gives way to a shorter one (before the framing reads the lens).
  full = await sharpLenses(full, workDir);
  // A photo of a person is framed on them (before the 3D moves are made from it).
  if (spec.template === "director") full = await (opts.faces ?? directorFaces)(full, workDir);
  if (opts.prepare) full = (await opts.prepare(full, workDir)).spec;
  // The owner's clips are framed so the words stay off the speaker's face, now that their cuts are final.
  if (spec.template === "director") full = await (opts.clips ?? directorClips)(full, workDir);
  // Graphics from the owner's spoken words get their video times now that the cuts are final (heard.js).
  if (full.data?.beats?.some((b) => b?.graphic)) full = { ...full, data: { ...full.data, beats: placeGraphics(full.data.beats) } };
  // A drawn chart keeps its labels and source clear of the voice captions.
  full = clearCharts(full);
  // A text card whose voice line says more than it shows keeps its captions.
  full = captionCards(full);
  // shot.depth clips are made once the beats have their final length (the voice can stretch them).
  if (spec.template === "director") full = await (opts.depth ?? directorDepth)(full, workDir);
  // A photo waits while the line before it still needs to be read (after the 3D moves: those beats play a clip, not a photo).
  full = holdLines(readableShots(full));
  if (spec.template === "director") full = await (opts.contrast ?? directorContrast)(full, workDir);
  // The templates that aren't the Director get their sizes, button ink and reading direction here.
  full = plainCards(full);
  await writeFile(join(workDir, "spec.js"), `window.__SPEC = ${JSON.stringify(full)};\n`);
  const html = await readFile(join(workDir, "index.html"), "utf8");
  const filled = pageLanguage(fillTemplate(html, full), full.data?.language);
  const css = fontFaces + accentCss(full) + endCss(full);
  await writeFile(join(workDir, "index.html"), css ? filled.replace("</head>", () => `    <style>\n${css}    </style>\n  </head>`) : filled);
  return full;
}

/** Width and height of each video file, by media id; a clip that can't be read is left out. */
export async function videoSizes(spec, workDir, files, probeImpl = probe) {
  const out = {};
  for (const m of spec.media ?? []) {
    if (m.kind !== "video" || !files[m.id]) continue;
    try {
      const info = await probeImpl(join(workDir, files[m.id]));
      if (info.width > 0 && info.height > 0) out[m.id] = [info.width, info.height];
    } catch {
      // Unknown shape: the template treats the picture as filling its box.
    }
  }
  return out;
}

/** The page says which language its words are in, so capitals and letter shapes follow it (Turkish "i" becomes "İ", not "I"). */
export function pageLanguage(html, language) {
  return typeof language === "string" && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(language) ? html.replace('<html lang="en">', `<html lang="${language}">`) : html;
}

// Scripts whose letters come from their own files: the characters each covers, and the open font used when the brand's own
// font has no letters for it.
const SCRIPT_FONTS = {
  ar: { subset: "arabic", family: "noto-sans-arabic", range: "U+0600-06FF, U+0750-077F, U+0870-08FF, U+FB50-FDFF, U+FE70-FEFF" },
  he: { subset: "hebrew", family: "noto-sans-hebrew", range: "U+0590-05FF, U+FB1D-FB4F" },
  hi: { subset: "devanagari", family: "noto-sans-devanagari", range: "U+0900-097F, U+1CD0-1CF9, U+20B9, U+A8E0-A8FF" },
  th: { subset: "thai", family: "noto-sans-thai", range: "U+0E00-0E7F" },
  // Not other scripts, but letters the Latin file doesn't have ("ł", "ş", "ğ", "ấ"), and the two alphabets most open fonts
  // carry beside it. Without these a word was drawn in two fonts, letter by letter. `letters` says when they are needed.
  ext: { subset: "latin-ext", family: "dm-sans", letters: /[\u0100-\u0130\u0132-\u0151\u0154-\u024F\u1E00-\u1E9F\u20A0-\u20AB\u20AD-\u20C0]/, range: "U+0100-0130, U+0132-0151, U+0154-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0" },
  vi: { subset: "vietnamese", family: "noto-sans", letters: /[\u1EA0-\u1EF9]/, range: "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303, U+0309, U+0323, U+1EA0-1EF9, U+20AB" },
  cyrillic: { subset: "cyrillic", family: "noto-sans", letters: /[\u0400-\u045F\u0490\u0491]/, range: "U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
  greek: { subset: "greek", family: "noto-sans", letters: /[\u0370-\u03FF]/, range: "U+0370-03FF" },
};

/**
 * Letters the brand font's Latin files don't have, in the brand's own font: Arabic, Hebrew, Hindi, Thai, Cyrillic, Greek,
 * Vietnamese and the accented Latin of Polish, Turkish, Czech and others. `brandFont` downloads Latin files only, so an Arabic video in
 * a brand font that has Arabic (Cairo, Tajawal) was drawn in whatever the machine had. Each script the words use is added
 * under the brand's font names and the shared one, for its own characters only, so every template picks it up; a brand
 * font without that script borrows a Noto one. Nothing found → "" and the machine's font, as before.
 */
export async function scriptFonts(spec, workDir, fetchImpl = fetch, faces = "") {
  const need = [...new Set(fontLanguages(spec, { all: true }).map((l) => (l === "fa" || l === "ur" ? "ar" : l === "mr" || l === "ne" ? "hi" : l)))].filter((l) => SCRIPT_FONTS[l] && !SCRIPT_FONTS[l].letters);
  const words = JSON.stringify([spec.brand?.name, spec.brand?.cta, spec.data ?? null]).normalize("NFC");
  need.push(...Object.keys(SCRIPT_FONTS).filter((l) => SCRIPT_FONTS[l].letters?.test(words)));
  if (!need.length) return "";
  const clean = (f) => String(f).replace(/["\\<>]/g, "").slice(0, 80);
  const names = [...new Set([spec.brand?.font, spec.brand?.headFont].filter(Boolean).map(clean)), "Pulse Sans"];
  const files = {};
  const get = async (slug, subset, weight, style = "normal") => {
    const file = `${slug}-${subset}-${weight}-${style}.woff2`;
    return (files[file] ??= (async () => {
      try {
        const res = await fetchImpl(`https://cdn.jsdelivr.net/npm/@fontsource/${slug}/files/${file}`);
        if (!res.ok) return null;
        const bytes = Buffer.from(await res.arrayBuffer());
        if (bytes.length < 1000 || bytes.subarray(0, 4).toString("latin1") !== "wOF2") return null;
        await mkdir(join(workDir, "assets", "fonts"), { recursive: true });
        await writeFile(join(workDir, "assets", "fonts", file), bytes);
        return file;
      } catch {
        return null;
      }
    })());
  };
  let css = "";
  for (const l of need) {
    const { subset, family, range, letters } = SCRIPT_FONTS[l];
    const face = (name, file, weight, style = "normal") => `      @font-face { font-family: "${name}"; src: url("assets/fonts/${file}") format("woff2"); font-weight: ${weight}; font-style: ${style}; font-display: block; unicode-range: ${range}; }\n`;
    for (const name of names) {
      const slug = fontSlug(name);
      const own = name !== "Pulse Sans" && slug && slug.length <= 60 && (await get(slug, subset, 400)) ? slug : family;
      // The same weights as the Latin files of that name: a weight with only Arabic in it sent its digits to another font.
      const latin = [...faces.matchAll(/font-family: "([^"]+)"[^}]*?font-weight: (\d+); font-style: normal/g)].filter((m) => m[1] === name).map((m) => Number(m[2]));
      for (const weight of name === "Pulse Sans" ? [500, 700] : latin.length ? latin : [400, 700]) {
        const file = (await get(own, subset, weight)) ?? (await get(own, subset, 400));
        if (file) css += face(name, file, weight);
      }
      // An italic headline word needs its own letters too; the other scripts have no italics.
      for (const m of letters ? faces.matchAll(/font-family: "([^"]+)"[^}]*?font-weight: (\d+); font-style: italic/g) : []) {
        const file = m[1] === name ? await get(own, subset, m[2], "italic") : null;
        if (file) css += face(name, file, m[2], "italic");
      }
    }
  }
  return css;
}

/** The fontsource package name for a Google font family ("Playfair Display" → "playfair-display"). */
export function fontSlug(family) {
  return String(family)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * The brand's font, when it's an open Google font: downloads its Latin files
 * (regular, medium, bold) from the fontsource packages on jsDelivr into
 * assets/fonts and returns the @font-face rules. Templates already ask for the
 * brand font first, so this is all they need. Anything missing → "" and the
 * video keeps the shared font; a font never stops a render.
 */
export async function brandFont(family, workDir, fetchImpl = fetch, log = console.log, prefix = "brand") {
  const slug = fontSlug(family);
  if (!slug || slug === "dm-sans" || slug.length > 60) return "";
  const name = String(family).replace(/["\\<>]/g, "").slice(0, 80);
  let css = "";
  for (const weight of [400, 500, 700]) {
    for (const style of prefix === "head" ? ["normal", "italic"] : ["normal"]) {
    const file = `${slug}-latin-${weight}-${style}.woff2`;
    try {
      const res = await fetchImpl(`https://cdn.jsdelivr.net/npm/@fontsource/${slug}/files/${file}`);
      if (!res.ok) continue;
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length < 1000 || bytes.subarray(0, 4).toString("latin1") !== "wOF2") continue;
      await mkdir(join(workDir, "assets", "fonts"), { recursive: true });
      const local = `${prefix}-${weight}${style === "italic" ? "i" : ""}.woff2`;
      await writeFile(join(workDir, "assets", "fonts", local), bytes);
      css += `      @font-face { font-family: "${name}"; src: url("assets/fonts/${local}") format("woff2"); font-weight: ${weight}; font-style: ${style}; font-display: block; }\n`;
    } catch {
      // Network trouble: try the next weight, and fall back to the shared font if none came.
    }
    }
  }
  if (!css) log(`Brand font "${name}" isn't an open font Pulse can fetch; using the shared font.`);
  return css;
}
