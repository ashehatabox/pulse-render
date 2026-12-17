// E5 Look layer (Video styles plan §3): a Look is a whole-video style the Director picks once per video.
// Every video = Look (visual and editing grammar) × Format (story structure) × Content (the brand's own material).
// Looks are named and classified only by their visual grammar, never by an industry or subject.
//
// `data.look` is a Look id from LOOKS (catalog kind "look") or an inline object with the same fields:
//   style        the Director's style pack for cards and words (editorial, bold, cinematic, …)
//   ground       the picture world behind the photos: a WebGL shader ("glowfield") or an E1 vendor layer
//                ("grain-field"), or { shader | vendor, amount?, speed?, vars? }
//   layers       more E1 vendor layers for the whole video (vignette, grain-overlay, …): [{ vendor, place?, opacity?, vars? }]
//   stock        the grade family (tungsten-500 | daylight-250 | clean-digital | faded-print | high-contrast-bw)
//   cadence      24 | 30 | 12;  air 0–3;  realism 0–2  (how the camera behaves in this Look)
//   captionSkin  the caption skin id (read by E4)
//   transitions  allowed transitions (2–3); "dissolve" = the plain blur dissolve
//   recipes      allowed shot recipes besides drift/statement/footage/end (the Look's motion whitelist)
//   pacing       { min, max } seconds a picture beat may hold, and hook: one line about frame 0
//   typePair     { head, body } only used when the brand has no fonts of its own (the brand's fonts always win)
//   treatment    one picture treatment for every photo and clip (E17): "gradient-map" | "dither-1bit" | "riso-2ink",
//                or { kind, palette?, cell?, grain?, amount? } (templates/director/lib/treatment.js)
// The worker expands it into plain spec fields before the template sees it, so the template reads one place:
// data.style, data.ground, data.layers, data.treatment, data.shotBible (stock, cadence, air, realism from the Look; light, weather and
// weight stay the Director brain's own decisions), data.captionSkin, beat transitions and recipes.
// Anything the Look doesn't set falls back to today's behaviour.

/** Registered Looks (catalog kind "look"). Looks 1–4 land here as they pass their showcase checks. */
export const LOOKS = {};

const STOCKS = ["tungsten-500", "daylight-250", "clean-digital", "faded-print", "high-contrast-bw"];
const SHADERS = ["glowfield"];
const TREATMENTS = ["gradient-map", "dither-1bit", "riso-2ink"];
const ALWAYS = new Set(["drift", "statement", "footage", "end", "hero"]);

/** The Look a spec asks for, normalised (null when it names none or an unknown id). */
export function resolveLook(look, looks = LOOKS) {
  if (!look) return null;
  const raw = typeof look === "string" ? looks[look] : look;
  if (!raw || typeof raw !== "object") return null;
  const id = typeof look === "string" ? look : typeof raw.id === "string" ? raw.id : "inline";
  const list = (v, n = 8) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x).slice(0, n) : []);
  const intIn = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
  let ground = null;
  if (typeof raw.ground === "string") ground = SHADERS.includes(raw.ground) ? { shader: raw.ground } : { vendor: raw.ground };
  else if (raw.ground && typeof raw.ground === "object") ground = { ...raw.ground };
  return {
    id,
    style: typeof raw.style === "string" ? raw.style : undefined,
    ground,
    layers: Array.isArray(raw.layers) ? raw.layers.filter((l) => l && typeof l === "object" && typeof l.vendor === "string") : [],
    stock: STOCKS.includes(raw.stock) ? raw.stock : undefined,
    cadence: [24, 30, 12].includes(raw.cadence) ? raw.cadence : undefined,
    air: intIn(raw.air, 0, 3),
    realism: intIn(raw.realism, 0, 2),
    captionSkin: typeof raw.captionSkin === "string" ? raw.captionSkin : undefined,
    transitions: list(raw.transitions, 3),
    recipes: list(raw.recipes, 24),
    pacing: raw.pacing && typeof raw.pacing === "object" ? { min: Number(raw.pacing.min) || undefined, max: Number(raw.pacing.max) || undefined, hook: typeof raw.pacing.hook === "string" ? raw.pacing.hook : undefined } : null,
    typePair: raw.typePair && typeof raw.typePair === "object" ? raw.typePair : null,
    treatment: typeof raw.treatment === "string" && TREATMENTS.includes(raw.treatment) ? { kind: raw.treatment } : raw.treatment && typeof raw.treatment === "object" && TREATMENTS.includes(raw.treatment.kind) ? { ...raw.treatment } : null,
  };
}

/**
 * Expands data.look into the plain fields the Director reads. Pure: returns a new spec (the old one is untouched).
 * Picture beats keep their own transitions only when the Look allows them; the rest take the Look's transitions in turn.
 */
export function applyLook(spec, looks = LOOKS) {
  if (!spec || spec.template !== "director") return spec;
  const data = spec.data ?? {};
  const L = resolveLook(data.look, looks);
  if (!L) return spec;
  const out = { ...data, lookId: L.id };
  if (L.style && !data.style) out.style = L.style;
  const layers = Array.isArray(data.layers) ? [...data.layers] : [];
  if (L.ground?.shader && SHADERS.includes(L.ground.shader)) out.ground = { shader: L.ground.shader, ...(Number.isFinite(L.ground.amount) ? { amount: L.ground.amount } : {}), ...(Number.isFinite(L.ground.speed) ? { speed: L.ground.speed } : {}) };
  else if (L.ground?.vendor) layers.unshift({ vendor: L.ground.vendor, place: "under", ...(L.ground.vars ? { vars: L.ground.vars } : {}) });
  layers.push(...L.layers);
  if (layers.length) out.layers = layers;
  const bible = { ...(data.shotBible ?? {}) };
  if (L.stock) bible.stock = L.stock;
  if (L.cadence) bible.cadence = L.cadence;
  if (L.air !== undefined) bible.air = L.air;
  if (L.realism !== undefined) bible.realism = L.realism;
  if (Object.keys(bible).length) out.shotBible = bible;
  if (L.captionSkin) out.captionSkin = L.captionSkin;
  if (L.treatment && !data.treatment) out.treatment = L.treatment;
  if (L.pacing) out.lookPacing = L.pacing;
  const beats = Array.isArray(data.beats) ? data.beats : [];
  let k = 0;
  out.beats = beats.map((b, i) => {
    if (!b || typeof b !== "object") return b;
    const nb = { ...b };
    if (L.recipes.length && typeof nb.recipe === "string" && !ALWAYS.has(nb.recipe) && !L.recipes.includes(nb.recipe)) nb.recipe = "drift";
    const picture = nb.media && nb.visual !== "end" && nb.recipe !== "end";
    if (L.transitions.length && picture && i > 0) {
      if (!nb.transition || !L.transitions.includes(nb.transition)) {
        const t = L.transitions[k % L.transitions.length];
        k += 1;
        if (t === "dissolve") delete nb.transition;
        else nb.transition = t;
      }
    }
    return nb;
  });
  const brand = { ...(spec.brand ?? {}) };
  if (L.typePair && !brand.font && typeof L.typePair.body === "string") brand.font = L.typePair.body;
  if (L.typePair && !brand.headFont && typeof L.typePair.head === "string") brand.headFont = L.typePair.head;
  return { ...spec, brand, data: out };
}

/** Picture beats that hold shorter or longer than the Look's pacing allows (for the critic; never changes timing). */
export function lookProblems(spec) {
  const p = spec?.data?.lookPacing;
  if (!p) return [];
  const out = [];
  (spec.data.beats ?? []).forEach((b, i) => {
    if (!b?.media || b.visual === "end") return;
    if (p.min && b.seconds < p.min) out.push(`beat ${i}: ${b.seconds}s is shorter than the Look's ${p.min}s`);
    if (p.max && b.seconds > p.max) out.push(`beat ${i}: ${b.seconds}s is longer than the Look's ${p.max}s`);
  });
  return out;
}
