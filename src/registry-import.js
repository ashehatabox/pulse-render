/*
 * Registry import (Video styles expansion plan, E1).
 *
 * Turns a HyperFrames registry block or component (Apache-2.0,
 * github.com/heygen-com/hyperframes) into a Director "vendor layer": a
 * mountable sub-composition under templates/director/vendor/<name>/ that the
 * worker writes into the Director's HTML as a timed layer (see vendorLayers()
 * in src/build.js), brand-tinted through CSS variables.
 *
 * Pure functions only (the CLI is scripts/import-registry.js), so the rules
 * are unit-tested:
 *   - refuse()      : blocks that show a real app, logo, brand UI, a country
 *                     or political content never come in (plan §3 E1).
 *   - scan()        : determinism and network checks on the code (comments
 *                     stripped first, so "no Math.random" in a header is fine).
 *   - brandify()    : fixed colours and fonts in CSS become the registry's own
 *                     tokens (--bg, --fg, --accent, --font-display…) with the
 *                     original as the fallback; the mount sets those tokens
 *                     from the brand.
 *   - pinGsap()     : the only allowed network script is the Director's own
 *                     pinned GSAP build (AGENTS.md).
 *   - scopeRoot()   : the block's `#root` is renamed so it can't collide with
 *                     the Director's own #root once the runtime inlines it.
 *   - wrapSnippet() : a paste-in snippet (vignette, grain-overlay) is wrapped
 *                     in a mountable shell with an empty paused timeline.
 */

export const REGISTRY_REPO = "https://github.com/heygen-com/hyperframes";
export const DIRECTOR_GSAP = "https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js";

/** Names and tags that are never imported: real apps, logos, brand UI, countries, politics. */
const DENY_NAME = [
  /^x-/, /reddit/, /spotify/, /^yt-/, /youtube/, /^apple-/, /^macos-/, /^ios/, /chatgpt/, /claude/, /slack/,
  /tiktok/, /instagram/, /heygen/, /vpn-/, /north-korea/, /spain-map/, /nyc-paris/, /^us-map/, /share-sheet/,
  /store-badge/, /logo-wall/, /trust-strip/, /testimonial/, /social-proof/, /star-rating/, /week-in-merges/,
  /blue-sweater/, /x-follow/, /notification/, /signup-flow/, /settings-toggle/, /pull-to-refresh/, /^vfx-iphone/,
  /browser-device/, /device-frame/, /multi-device/, /parallax-device/, /app-showcase/, /ai-chat/, /ai-answer/,
  /code-snippet/, /terminal/, /chat-message/, /chat-thread/, /message-thread/, /thread-message/, /typing-indicator/,
];
const DENY_TAG = ["logo", "brand-ui", "app-ui", "social-ui", "politics", "political", "country", "flag", "testimonial", "review", "rating"];

/** Why a registry item may not be imported, or null when it may. */
export function refuse(item) {
  const name = String(item?.name ?? "");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) return `"${name}" isn't a registry name.`;
  if (DENY_NAME.some((re) => re.test(name))) return `"${name}" shows a real app, logo, brand UI or a place/political subject.`;
  const tags = (item.tags ?? []).map((t) => String(t).toLowerCase());
  const bad = tags.find((t) => DENY_TAG.includes(t));
  if (bad) return `"${name}" is tagged "${bad}".`;
  return null;
}

/** Removes HTML, block and line comments (a rough pass: enough for the checks below). */
export function stripComments(src) {
  return String(src)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1");
}

/**
 * Determinism and network checks. `errors` stop the import; `warnings` are
 * recorded in the vendor's source.json for the reviewer.
 */
export function scan(html) {
  const code = stripComments(html);
  const errors = [];
  const warnings = [];
  if (/\bMath\.random\s*\(/.test(code)) errors.push("uses Math.random (not deterministic)");
  if (/\bDate\.now\s*\(|new Date\s*\(\s*\)|performance\.now\s*\(/.test(code)) errors.push("reads the clock");
  if (/\brequestAnimationFrame\s*\(/.test(code)) errors.push("uses requestAnimationFrame");
  if (/\bset(Timeout|Interval)\s*\(/.test(code)) errors.push("uses timers");
  if (/\bfetch\s*\(|XMLHttpRequest/.test(code)) errors.push("loads data at render time");
  const urls = [...code.matchAll(/https?:\/\/[^\s"'`)<>]+/g)].map((m) => m[0]);
  const external = [...new Set(urls)].filter((u) => !/^https?:\/\/www\.w3\.org\//.test(u) && !/cdn\.jsdelivr\.net\/npm\/gsap@[\d.]+\/dist\/gsap\.min\.js$/.test(u));
  if (external.length) errors.push(`loads from the network: ${external.join(", ")}`);
  if (/@keyframes|animation\s*:/.test(code)) warnings.push("uses CSS animations (seeked by HyperFrames' CSS adapter; check two renders match)");
  if (/<canvas|getContext\s*\(\s*["'](webgl|webgl2|2d)/.test(code)) warnings.push("draws on a canvas (needs the E2 WebGL check and a CSS fallback)");
  if (/navigator\.gpu/.test(code)) errors.push("needs WebGPU (off until the E2 runner check passes)");
  if (/data-slot=|\[data-slot/.test(code)) warnings.push("has slots: without slot content it shows its own demo content");
  return { errors, warnings };
}

function rgbOf(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
}

/** The brand role a fixed colour plays: dark grounds, light inks, saturated accents; null = leave it. */
export function roleOf(hex) {
  const [r, g, b] = rgbOf(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const chroma = max - min;
  if (chroma >= 0.3) return "accent";
  if (lum <= 0.16) return "bg";
  if (lum >= 0.82) return "fg";
  return null;
}

/**
 * In CSS (style blocks and style="" attributes), each fixed #hex colour that
 * isn't already a var() fallback becomes var(--<role>, #hex), and each fixed
 * font-family becomes var(--font-display, <families>) (headings) — the mount
 * sets these tokens from the brand. Script colours are left as they are and
 * listed for the reviewer.
 */
export function brandify(html) {
  const colours = [];
  const fonts = [];
  const fixCss = (css) =>
    css
      .replace(/(var\(\s*--[a-z0-9-]+\s*,\s*)?(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b)/g, (m, fallback, hex) => {
        if (fallback) return m;
        const role = roleOf(hex);
        if (!role) return m;
        colours.push({ hex: hex.toLowerCase(), role });
        return `var(--${role}, ${hex})`;
      })
      .replace(/font-family\s*:\s*(?!\s*var\()([^;}]+)/g, (m, fam) => {
        fonts.push(fam.trim());
        return `font-family: var(--font-display, ${fam.trim()})`;
      });
  let out = html.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, b) => a + fixCss(css) + b);
  out = out.replace(/style="([^"]*)"/g, (m, css) => `style="${fixCss(css).replace(/"/g, "'")}"`);
  const scriptColours = [];
  for (const m of out.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    for (const c of stripComments(m[1]).matchAll(/["']#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})["']/g)) scriptColours.push("#" + c[1].toLowerCase());
  }
  return { html: out, colours, fonts: [...new Set(fonts)], scriptColours: [...new Set(scriptColours)] };
}

/** Every GSAP CDN script becomes the Director's pinned build. */
export function pinGsap(html) {
  return html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@[\d.]+\/dist\/gsap\.min\.js/g, DIRECTOR_GSAP);
}

/** True when the file is a mountable sub-composition registering its own timeline under `name`. */
export function isMountable(html, name) {
  return /<template[\s>]/.test(html) && html.includes(`data-composition-id="${name}"`) && new RegExp(`__timelines\\[\\s*["']${name}["']\\s*\\]`).test(html);
}

/**
 * The block's own root element is `id="root"`; renamed to `hfv-<name>` (in the
 * template, its CSS and its script) so it never collides with the Director's
 * #root once the runtime inlines the block.
 */
export function scopeRoot(html, name) {
  const id = `hfv-${name}`;
  return html
    .replace(/id="root"/g, `id="${id}"`)
    .replace(/#root\b/g, `#${id}`)
    .replace(/getElementById\(\s*["']root["']\s*\)/g, `getElementById("${id}")`)
    .replace(/querySelector\(\s*["']#root["']\s*\)/g, `querySelector("#${id}")`);
}

/** Wraps a paste-in snippet in a mountable sub-composition with an empty paused timeline. */
export function wrapSnippet(name, snippet, duration = 4) {
  return `<!doctype html>
<!-- ${name}: a HyperFrames registry snippet, wrapped by scripts/import-registry.js as a mountable layer. -->
<html lang="en" data-composition-id="${name}" data-composition-duration="${duration}">
  <head>
    <meta charset="UTF-8" />
    <title>${name}</title>
  </head>
  <body>
    <template>
      <div id="root" data-composition-id="${name}" data-duration="${duration}" data-fps="30">
        <style>
          #root { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
        </style>
${snippet.trim().replace(/^/gm, "        ")}
        <script src="${DIRECTOR_GSAP}"></script>
        <script>
          (function () {
            var tl = gsap.timeline({ paused: true });
            tl.set({}, {}, ${duration});
            window.__timelines = window.__timelines || {};
            window.__timelines["${name}"] = tl;
          })();
        </script>
      </div>
    </template>
  </body>
</html>
`;
}

/** The composition's own length in seconds (data-composition-duration), or null. */
export function ownDuration(html) {
  const m = /data-composition-duration="([\d.]+)"/.exec(html);
  return m ? Number(m[1]) : null;
}

/** The variables a block declares (for the catalog and the Director's `vars`). */
export function declaredVariables(html) {
  const m = /data-composition-variables='([\s\S]*?)'/.exec(html);
  if (!m) return [];
  try {
    return JSON.parse(m[1]).map((v) => ({ id: v.id, type: v.type, default: v.default, options: v.options?.map((o) => o.value) }));
  } catch {
    return [];
  }
}

/**
 * The whole import of one item's main HTML: refuse → scan → wrap/scope → pin
 * GSAP → brandify. Returns { ok, reason?, html, source } where `source` is the
 * record written to vendor/<name>/source.json.
 */
export function importItem(item, html, { sha = "main", kind = "component" } = {}) {
  const reason = refuse(item);
  if (reason) return { ok: false, reason };
  const checks = scan(html);
  if (checks.errors.length) return { ok: false, reason: `"${item.name}" ${checks.errors.join("; ")}.` };
  let out = isMountable(html, item.name) ? html : null;
  if (!out) {
    if (/<template[\s>]/.test(html) || /<html/i.test(html)) return { ok: false, reason: `"${item.name}" is a composition but doesn't register a timeline under its own name.` };
    out = wrapSnippet(item.name, html);
  }
  out = scopeRoot(pinGsap(out), item.name);
  const b = brandify(out);
  const folder = kind === "block" ? "blocks" : "components";
  return {
    ok: true,
    html: b.html,
    source: {
      name: item.name,
      title: item.title ?? item.name,
      kind,
      description: item.description ?? "",
      tags: item.tags ?? [],
      source: `${REGISTRY_REPO}/tree/${sha}/registry/${folder}/${item.name}`,
      licence: "Apache-2.0 (HyperFrames registry, © HeyGen); adapted: brand variables, pinned GSAP, scoped root",
      duration: ownDuration(b.html),
      variables: declaredVariables(b.html),
      brandColours: b.colours,
      brandFonts: b.fonts,
      scriptColours: b.scriptColours,
      warnings: checks.warnings,
    },
  };
}
