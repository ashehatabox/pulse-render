/*
 * Pulse picture treatments (Video styles plan E17, first batch from the Lemo-Opuscar map).
 *
 * A treatment re-draws every photo and clip of a video in one print or sensor grammar, so the owner's own pictures
 * become part of a Look. One per video (continuity lock): data.treatment = { kind, ...options }, set by the worker from
 * the Look (src/looks.js) or written inline. Kinds:
 *   gradient-map  the picture's brightness through a colour ramp. palette "brand" (default: ground → accent → ink) or
 *                 "iron" (a heat-camera false-colour ramp: black, blue, purple, magenta, orange, yellow, white)
 *   dither-1bit   one-bit print: brightness against an 8 × 8 ordered (Bayer) threshold, drawn in two brand colours
 *                 (dark = the brand's ground, light = its ink); cell = pixels per dot (2–6)
 *   riso-2ink     two spot inks multiplied over paper, each plate slightly out of register (fixed for the whole video),
 *                 a static ink grain; paper = the brand's light colour, inks = the brand's accent and its dark colour
 * Each kind is one static SVG filter (no animation, no clock, no Math.random): the same frame every render.
 * The filter sits on a wrapper round each picture, so camera moves, dissolves and recipes keep working inside it.
 *
 * Sources (MIT code, Lemo-Opuscar by Lemomo (LemoLab), https://github.com/lemomo-ai/lemo-opuscar, commit 439b98a):
 * the iron palette stops (styles/thermal-camera/demo/src/glsl.js), the 8 × 8 Bayer matrix
 * (styles/one-bit-dither/demo/pipe.js) and the riso plate offsets (styles/risograph/demo/film.js). Changed by Pulse:
 * rebuilt as SVG filters for photos, brand colours instead of fixed inks. See templates/director/vendor/NOTICE.
 */
(function (G) {
  "use strict";

  var KINDS = ["gradient-map", "dither-1bit", "riso-2ink"];
  var IRON = [[0, [0, 0, 8]], [0.1, [18, 5, 84]], [0.25, [77, 8, 148]], [0.4, [153, 18, 148]], [0.55, [219, 51, 82]], [0.7, [250, 120, 18]], [0.86, [255, 191, 33]], [1, [255, 250, 219]]];
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  // Plate offsets in px at 1080 wide (the risograph demo's base registration, one sheet for the whole video).
  var REG = [[3, -2], [-3, 2.5]];  // × 2.2 in this file: a phone-size frame needs a wider gap to read

  var hex = function (h, d) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(h || "").trim());
    if (!m) return d;
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  var lum = function (c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  var f3 = function (v) { return (Math.round(v * 1000) / 1000).toString(); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };

  /** The treatment a spec asks for, checked (null when none or unknown). */
  function norm(raw) {
    if (typeof raw === "string") raw = { kind: raw };
    if (!raw || typeof raw !== "object" || KINDS.indexOf(raw.kind) < 0) return null;
    var t = { kind: raw.kind };
    if (raw.kind === "gradient-map") t.palette = raw.palette === "iron" ? "iron" : "brand";
    if (raw.kind === "dither-1bit") t.cell = clamp(Math.round(Number(raw.cell) || 3), 2, 6);
    if (raw.kind === "riso-2ink") t.grain = clamp(Number.isFinite(Number(raw.grain)) && raw.grain !== null && raw.grain !== "" ? Number(raw.grain) : 0.5, 0, 1);
    t.amount = clamp(Number.isFinite(Number(raw.amount)) && raw.amount !== null && raw.amount !== "" ? Number(raw.amount) : 1, 0, 1);
    return t;
  }

  /** The brand's dark and light colours (by brightness), and its accent. */
  function inks(brand) {
    brand = brand || {};
    var a = hex(brand.ground, [40, 32, 28]), b = hex(brand.ink, [250, 246, 238]);
    var dark = lum(a) <= lum(b) ? a : b, light = lum(a) <= lum(b) ? b : a;
    return { dark: dark, light: light, accent: hex(brand.accent, [217, 154, 78]) };
  }

  /** Colour stops for a gradient map: [[pos, [r, g, b]], …]. */
  function stops(t, brand) {
    if (t.palette === "iron") return IRON;
    var k = inks(brand);
    // the top stays a touch below the brand's light colour, so light headlines keep an edge over the brightest parts
    var top = k.light.map(function (c, i) { return Math.round(c * 0.8 + k.accent[i] * 0.2); });
    return [[0, k.dark], [0.55, k.accent], [1, top]];
  }

  /** n samples of the ramp per channel, as feFuncX tableValues strings. */
  function table(st, n) {
    var out = [[], [], []];
    for (var i = 0; i < n; i++) {
      var v = i / (n - 1), j = 1;
      while (j < st.length - 1 && v > st[j][0]) j++;
      var a = st[j - 1], b = st[j], f = b[0] === a[0] ? 0 : clamp((v - a[0]) / (b[0] - a[0]), 0, 1);
      for (var c = 0; c < 3; c++) out[c].push(f3((a[1][c] + (b[1][c] - a[1][c]) * f) / 255));
    }
    return out.map(function (x) { return x.join(" "); });
  }

  // Brightness into R, G and B (alpha kept).
  var LUMA = '<feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"';

  // A contrast curve on the brightness (slope, intercept), so pale kitchen photos still carry a picture.
  var CURVE = function (inp, slope, icpt, res) {
    var f = 'type="linear" slope="' + f3(slope) + '" intercept="' + f3(icpt) + '"';
    return '<feComponentTransfer in="' + inp + '" result="' + res + '"><feFuncR ' + f + '/><feFuncG ' + f + '/><feFuncB ' + f + '/></feComponentTransfer>';
  };

  /** The Bayer tile as an SVG data URI: 8 × 8 cells of `cell` px, each grey = its threshold. */
  function bayerTile(cell) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + 8 * cell + '" height="' + 8 * cell + '" shape-rendering="crispEdges">';
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var g = Math.round(((BAYER[y * 8 + x] + 0.5) / 64) * 255);
      s += '<rect x="' + x * cell + '" y="' + y * cell + '" width="' + cell + '" height="' + cell + '" fill="rgb(' + g + "," + g + "," + g + ')"/>';
    }
    return "data:image/svg+xml," + encodeURIComponent(s + "</svg>");
  }

  /** A seamless fractal-noise tile (seed 7) as an SVG data URI, `n` px square; its alpha carries the noise. */
  function noiseTile(n, freq, rgb) {
    var c = (rgb || [255, 255, 255]).map(function (v) { return f3(v / 255); });
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + n + '" height="' + n + '"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + f3(freq) + '" numOctaves="1" seed="7" stitchTiles="stitch"/>' +
      '<feColorMatrix type="matrix" values="0 0 0 0 ' + c[0] + ' 0 0 0 0 ' + c[1] + ' 0 0 0 0 ' + c[2] + ' 0 0 0 7 -4.1"/></filter><rect width="' + n + '" height="' + n + '" filter="url(#g)"/></svg>';
    return "data:image/svg+xml," + encodeURIComponent(s);
  }

  /** The <filter> markup for a treatment (id given), sized for a frame `width` px wide. */
  function filter(id, t, brand, width) {
    var k = inks(brand), sc = (width || 1080) / 1080;
    var head = '<filter id="' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">';
    var body = "";
    if (t.kind === "gradient-map") {
      var tv = table(stops(t, brand), 17);
      body = LUMA + ' result="l0"/>' + CURVE("l0", 1.3, -0.15, "l") +
        '<feComponentTransfer in="l" result="m"><feFuncR type="table" tableValues="' + tv[0] + '"/><feFuncG type="table" tableValues="' + tv[1] + '"/><feFuncB type="table" tableValues="' + tv[2] + '"/></feComponentTransfer>';
    } else if (t.kind === "dither-1bit") {
      var cell = Math.max(2, Math.round(t.cell * sc)), T = 8 * cell;
      var d = k.dark.map(function (c) { return c / 255; }), l = k.light.map(function (c) { return c / 255; });
      body = LUMA + ' result="l0"/>' + CURVE("l0", 1.55, -0.33, "l") +
        '<feImage href="' + bayerTile(cell) + '" x="0" y="0" width="' + T + '" height="' + T + '" preserveAspectRatio="none" result="tile0"/>' +
        '<feTile in="tile0" result="tile"/>' +
        // brightness − threshold + 0.5, then a hard step at 0.5: 1 = light ink, 0 = dark ink
        '<feComposite in="l" in2="tile" operator="arithmetic" k1="0" k2="1" k3="-1" k4="0.5" result="d0"/>' +
        '<feComponentTransfer in="d0" result="b"><feFuncR type="discrete" tableValues="0 1"/><feFuncG type="discrete" tableValues="0 1"/><feFuncB type="discrete" tableValues="0 1"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>' +
        '<feColorMatrix in="b" type="matrix" values="' + [
          f3(l[0] - d[0]), 0, 0, 0, f3(d[0]),
          0, f3(l[1] - d[1]), 0, 0, f3(d[1]),
          0, 0, f3(l[2] - d[2]), 0, f3(d[2]),
          0, 0, 0, 1, 0].join(" ") + '" result="m"/>';
    } else {
      // riso-2ink: plate A (accent) carries the mid-tones and shadows, plate B (the dark ink) only the deep shadows;
      // each plate is posterised to a few ink densities and sits out of register. The ink grain (paper-coloured
      // pinholes) is a static layer over the picture (grainLayer), not part of the filter: it costs nothing per frame.
      var A = k.accent, B = k.dark;
      var o = REG.map(function (r) { return [f3(r[0] * 2.2 * sc), f3(r[1] * 2.2 * sc)]; });
      // density in alpha from the curved brightness: gain × (1 − brightness) + off
      var dens = function (gain, off, res) {
        return '<feColorMatrix in="l" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ' + f3(-gain) + ' 0 0 0 ' + f3(gain + off) + '" result="' + res + '"/>';
      };
      var plate = function (dn, steps, ink, off, res) {
        return '<feComponentTransfer in="' + dn + '" result="' + dn + 'q"><feFuncA type="discrete" tableValues="' + steps + '"/></feComponentTransfer>' +
          '<feFlood flood-color="rgb(' + ink.join(",") + ')"/><feComposite in2="' + dn + 'q" operator="in"/>' +
          '<feOffset dx="' + off[0] + '" dy="' + off[1] + '" result="' + res + '"/>';
      };
      body = LUMA + ' result="l0"/>' + CURVE("l0", 1.3, -0.12, "l") +
        '<feFlood flood-color="rgb(' + k.light.join(",") + ')" result="paper"/>' +
        dens(1.35, -0.12, "da") + plate("da", "0 0.45 0.78 1", A, o[0], "pa") +
        dens(2.1, -1.15, "db") + plate("db", "0 0.6 1", B, o[1], "pb") +
        '<feBlend in="pa" in2="paper" mode="multiply" result="s1"/>' +
        '<feBlend in="pb" in2="s1" mode="multiply" result="m"/>';
    }
    // amount < 1 mixes the treated picture with the original
    if (t.amount < 1) body += '<feComposite in="m" in2="SourceGraphic" operator="arithmetic" k1="0" k2="' + f3(t.amount) + '" k3="' + f3(1 - t.amount) + '" k4="0" result="m"/>';
    // only where the picture is: an empty or fading wrapper stays empty (the floods and the dither fill the whole box)
    body += '<feComposite in="m" in2="SourceGraphic" operator="in"/>';
    return head + body + "</filter>";
  }

  /**
   * Puts the treatment on every picture (.pic, .vid) of the page: one hidden <svg> with the filter, and a wrapper per
   * picture carrying `filter: url(#…)` and the picture's own z-index when it has one (else they stack in page order, under the shades, cut-outs and words).
   * Returns { treatment, wrappers } ({ treatment: null } when there is none). The Director shows each wrapper only
   * while its picture is on (data-start … + data-duration), so hidden pictures cost no filter work.
   */
  function apply(doc, raw, brand, width, opts) {
    opts = opts || {};
    var t = norm(raw);
    if (!t || !doc) return { treatment: null, wrappers: [] };
    var id = "pulse-treat-" + t.kind;
    var holder = doc.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    holder.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>' + filter(id, t, brand, width) + "</defs></svg>";
    doc.body.appendChild(holder);
    var extra = typeof opts.extra === "string" && opts.extra ? " " + opts.extra : "";
    // a whole-frame pattern (list-panel, layer-buildup) paints its own copies of the photos: filter only, no wrappers
    if (opts.wrap === false) { doc.documentElement.setAttribute("data-treatment", t.kind); return { treatment: t, wrappers: [], filter: "url(#" + id + ")" + extra }; }
    var pics = doc.querySelectorAll(".pic, .vid"), wrappers = [];
    for (var i = 0; i < pics.length; i++) {
      var p = pics[i], w = doc.createElement("div");
      w.className = "layer treat";
      var z = parseInt(p.style.zIndex, 10) || 0; // never the track index: later beats would cover the cut-outs and the words
      w.style.cssText = "position:absolute;inset:0;filter:url(#" + id + ")" + extra + ";" + (z ? "z-index:" + z + ";" : "");
      p.parentNode.insertBefore(w, p);
      w.appendChild(p);
      if (t.kind === "riso-2ink" && t.grain > 0) {
        // outer wrapper: the filtered picture + a static paper-coloured speckle layer (ink pinholes) over it
        var o = doc.createElement("div");
        o.className = "layer treat-outer";
        o.style.cssText = w.style.cssText.replace(/filter:[^;]*;/, "");
        w.style.cssText = "position:absolute;inset:0;filter:url(#" + id + ")" + extra + ";";
        w.parentNode.insertBefore(o, w);
        o.appendChild(w);
        var gr = doc.createElement("div"), n = Math.round(128 * (width || 1080) / 1080);
        gr.className = "treat-grain";
        gr.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:" + f3(t.grain) + ";background-image:url(\"" + noiseTile(n, 0.75 * 1080 / (width || 1080), inks(brand).light) + "\");background-size:" + n + "px " + n + "px";
        o.appendChild(gr);
        w = o;
      }
      wrappers.push({ el: w, start: Number(p.getAttribute("data-start")) || 0, end: (Number(p.getAttribute("data-start")) || 0) + (Number(p.getAttribute("data-duration")) || 0) });
    }
    doc.documentElement.setAttribute("data-treatment", t.kind);
    return { treatment: t, wrappers: wrappers, filter: "url(#" + id + ")" + extra };
  }

  G.PulseTreat = { KINDS: KINDS, IRON: IRON, BAYER: BAYER, norm: norm, inks: inks, stops: stops, table: table, filter: filter, bayerTile: bayerTile, noiseTile: noiseTile, apply: apply };
})(typeof window !== "undefined" ? window : globalThis);
