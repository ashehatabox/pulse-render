// The render spec: what Pulse asks the worker to make. Version 1.
// Pulse builds it (apps/web/src/products/video/render.ts in ashehatabox/pulse)
// and the worker checks it again here before touching anything.

export const SIZES = {
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "16:9": { width: 1920, height: 1080 },
};

export const QUALITIES = ["draft", "standard", "high"];

const HEX = /^#[0-9a-fA-F]{6}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,60}$/;
const ID = /^[A-Za-z0-9_-]{1,80}$/;

function text(v, max) {
  if (v == null) return "";
  if (typeof v !== "string") throw new Error("Text fields must be strings.");
  if (v.length > max) throw new Error(`A text field is longer than ${max} characters.`);
  return v;
}

function colour(v, fallback) {
  if (v == null || v === "") return fallback;
  if (typeof v !== "string" || !HEX.test(v)) throw new Error(`"${v}" isn't a colour like #1a2b3c.`);
  return v.toLowerCase();
}

/**
 * Checks a spec and returns a clean copy with defaults filled in.
 * Throws an Error with a plain message when something is wrong.
 */
export function normalizeSpec(raw) {
  if (!raw || typeof raw !== "object") throw new Error("The spec is missing.");
  if (raw.version !== 1) throw new Error("Only spec version 1 is supported.");
  const template = raw.template;
  if (typeof template !== "string" || !SLUG.test(template)) throw new Error("The template name is missing or not allowed.");
  const size = raw.size ?? "9:16";
  if (!SIZES[size]) throw new Error(`Size "${size}" isn't one of ${Object.keys(SIZES).join(", ")}.`);
  const quality = raw.quality ?? "standard";
  if (!QUALITIES.includes(quality)) throw new Error(`Quality "${quality}" isn't one of ${QUALITIES.join(", ")}.`);
  const duration = Number(raw.durationSeconds ?? 5);
  if (!Number.isFinite(duration) || duration < 2 || duration > 180) throw new Error("Length must be between 2 and 180 seconds.");
  const type = Number(raw.type ?? 0);
  if (!Number.isInteger(type) || type < 0 || type > 18) throw new Error("Video type must be 0 (test) or 1 to 18.");

  const b = raw.brand ?? {};
  const brand = {
    name: text(b.name, 120),
    ground: colour(b.ground, "#101820"),
    ink: colour(b.ink, "#ffffff"),
    accent: colour(b.accent, "#f2b84b"),
    font: b.font ? text(b.font, 80) : "",
    // Headline font for the Director's cards (an open Google font, often a serif).
    headFont: b.headFont ? text(b.headFont, 80) : "",
    // The brand's logo, as a media id (an image in media).
    logo: b.logo && ID.test(String(b.logo)) ? String(b.logo) : "",
    // A brand frame (from the client's Canva kit: corners, sprigs, a border), as a media id; shown on brand cards.
    frame: b.frame && ID.test(String(b.frame)) ? String(b.frame) : "",
    cta: text(b.cta, 80),
    url: text(b.url, 120),
  };
  // Text drawn over photos and video sits on a dark shade, so it must be light.
  // A brand whose text colour is dark (it reads on a light ground) gets white there.
  brand.photoInk = luminance(brand.ink) >= 0.55 ? brand.ink : "#ffffff";
  // The spoken word in the captions lights up on a dark box: a dark accent
  // (deep red, navy) is lightened toward white until it reads there.
  brand.captionAccent = lighten(brand.accent, 0.3);

  const t = raw.text ?? {};
  const words = { title: text(t.title, 120), subtitle: text(t.subtitle, 200) };

  const media = Array.isArray(raw.media) ? raw.media : [];
  if (media.length > 60) throw new Error("A video can use up to 60 media files.");
  const cleanMedia = media.map((m) => {
    if (!m || typeof m !== "object" || !ID.test(String(m.id ?? ""))) throw new Error("Each media file needs a simple id.");
    if (!["image", "video", "audio", "font"].includes(m.kind)) throw new Error(`Media "${m.id}" has an unknown kind.`);
    return { id: String(m.id), kind: m.kind, name: text(m.name, 120) };
  });

  return {
    version: 1,
    renderId: String(raw.renderId ?? ""),
    type,
    template,
    size,
    ...SIZES[size],
    quality,
    durationSeconds: Math.round(duration * 100) / 100,
    brand,
    text: words,
    media: cleanMedia,
    // Template-specific settings pass through as data; templates read only what they know.
    data: raw.data && typeof raw.data === "object" ? raw.data : {},
  };
}

/**
 * What the worker actually made, for Pulse to keep: the final length and each
 * beat's start and length after retiming to the voice, the owner's recording
 * or their footage (the plan's own times can differ). At most 60 beats.
 */
export function timingOf(full, videoSeconds) {
  const round = (n) => Math.round(Number(n) * 100) / 100;
  const beats = Array.isArray(full?.data?.beats) ? full.data.beats : [];
  return {
    durationSeconds: round(Number.isFinite(Number(videoSeconds)) && Number(videoSeconds) > 0 ? videoSeconds : full?.durationSeconds ?? 0),
    beats: beats.slice(0, 60).map((b) => ({ start: round(b.start ?? 0), seconds: round(b.seconds ?? 0), visual: typeof b.visual === "string" ? b.visual.slice(0, 20) : null })),
    captions: Array.isArray(full?.audio?.groups) ? full.audio.groups.length : 0,
  };
}

/** Relative luminance of a #rrggbb colour, 0 (black) to 1 (white). */
export function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex));
  if (!m) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The colour mixed toward white just enough to reach a luminance of at least `min`. */
export function lighten(hex, min) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex));
  if (!m || luminance(hex) >= min) return hex;
  const rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const out = "#" + rgb.map((c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, "0")).join("");
    if (luminance(out) >= min) return out;
  }
  return "#ffffff";
}
