/*
 * Pulse Look part "wash" (Video styles plan section 6.3, "Watercolour storybook (drawn): wash fills, bleeding edges,
 * pencil line" [GGGG, PPPP]; the plan notes the runner needs a lighter wash than p5.brush: this is it, painted once).
 *
 * data.lookWorld = "wash" (set by a Look's `world: "wash"`, e.g. look.watercolour). The whole video is ONE sheet of
 * cold-press watercolour paper (paper tone from the brand's light colour, tooth and a few seeded speckles, painted once
 * into a canvas). Each beat the owner's photo is PAINTED as a watercolour, once, at build, into four canvases:
 *   pencil  - a thin graphite underdrawing (edges of the photo's own light, Sobel, thresholded, a little broken),
 *   wash 1  - the light wash (the photo's colours, blurred and lifted toward the paper),
 *   wash 2  - the body wash (flat colour pools: blurred, posterised to 5 levels a channel, a little more colour),
 *   wash 3  - the last pass: the same pools with pigment gathered at their edges (darker rims) and granulation.
 * Every wash is multiplied onto the paper (transparent like real pigment, so the paper's white is the highlight) and
 * cut out by one ragged, bleeding edge with a darker rim where the water stopped (a seeded noise mask), never a
 * rectangle. The painting follows the order it is made in (plan 6.5 "draw-on follows the medium"): the pencil draws on
 * left to right, then the washes land light to dark, then it holds with a slow push. The cut is WET: the old painting
 * blurs and fades as if the water ran, while a soft bloom of the brand's accent spreads where the next one is laid.
 * The line is lettered on the paper in the brand's dark tone (serif, >= 9:1), the *emphasis* sits on a painted
 * accent swash; the kicker in spaced pencil capitals. Words-only beats: large lettering with a swash under the page's
 * middle. 9:16: kicker, painting and line inside 288-1248 px. Deterministic: seeded noise, the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var con = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /** Paper, ink, pencil and the accent swash from the brand. The page is always light. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c06a3a");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(light, "#f7f1e3", 0.6);
    for (var z = 0; z < 8 && lum(paper) < 0.8; z++) paper = mixH(paper, "#fbf7ee", 0.5);
    var ink = mixH(dark, "#2a2118", 0.35);
    for (var i = 0; i < 10 && con(ink, paper) < 9; i++) ink = mixH(ink, "#000000", 0.25);
    var pencil = "#5d5850";
    for (var j = 0; j < 8 && con(pencil, paper) < 4.5; j++) pencil = mixH(pencil, "#000000", 0.15);
    // the swash under the emphasis: the accent, thinned with water until the dark words still read on it
    var swash = a;
    for (var q = 0; q < 16 && con(ink, swash) < 5.5; q++) swash = mixH(swash, paper, 0.14);
    return { paper: paper, tooth: mixH(paper, "#8a7f6c", 0.12), ink: ink, pencil: pencil, swash: swash, bloom: mixH(a, paper, 0.35) };
  }

  /** The sheet's parts in pixels. 9:16: kicker, painting and line inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100;
    var L = { tall: tall, u: u };
    if (tall) {
      L.kick = { x: 0.08 * W, y: 0.155 * H, w: 0.84 * W, h: 0.03 * H };
      L.panel = { x: 0.05 * W, y: 0.19 * H, w: 0.9 * W, h: 0.37 * H };
      L.line = { x: 0.08 * W, y: 0.565 * H, w: 0.84 * W, h: 0.08 * H };
      L.stLine = { x: 0.08 * W, y: 0.3 * H, w: 0.84 * W, h: 0.28 * H };
    } else {
      var pw = 0.52 * W;
      L.panel = { x: 0.03 * W, y: 0.06 * H, w: pw, h: 0.88 * H };
      L.kick = { x: 0.03 * W + pw + 0.04 * W, y: 0.25 * H, w: W - 0.11 * W - pw, h: 0.05 * H };
      L.line = { x: 0.03 * W + pw + 0.04 * W, y: 0.33 * H, w: W - 0.11 * W - pw, h: 0.42 * H };
      L.stLine = { x: 0.12 * W, y: 0.24 * H, w: 0.76 * W, h: 0.52 * H };
    }
    return L;
  }

  /** Smooth value noise on an nx x ny lattice, sampled at (x, y) in [0, 1]. Pure (tests). */
  function noise(nx, ny, seed) {
    var R = rng(seed), v = [];
    for (var i = 0; i < (nx + 1) * (ny + 1); i++) v.push(R());
    return function (x, y) {
      var fx = Math.max(0, Math.min(nx - 1e-6, x * nx)), fy = Math.max(0, Math.min(ny - 1e-6, y * ny));
      var ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      var a = v[iy * (nx + 1) + ix], b = v[iy * (nx + 1) + ix + 1], c = v[(iy + 1) * (nx + 1) + ix], d = v[(iy + 1) * (nx + 1) + ix + 1];
      return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
    };
  }

  /** The ragged edge where the water stopped: 1 inside the painting, 0 on bare paper, a soft step between. (x, y) in
   * [0, 1] of the panel; the edge wanders by low-frequency noise and stays clear of the panel's own border. Pure. */
  function edgeMask(seed) {
    var n1 = noise(7, 7, seed), n2 = noise(23, 23, seed + 9);
    return function (x, y) {
      var ax = Math.abs(2 * x - 1), ay = Math.abs(2 * y - 1), d = (1 - Math.pow(Math.pow(ax, 5) + Math.pow(ay, 5), 0.2)) / 2; // 0 at the border, 0.5 in the middle, round corners
      var e = d - 0.03 - 0.085 * n1(x, y) - 0.02 * n2(x, y);
      return Math.max(0, Math.min(1, e / 0.012));
    };
  }

  /** Font size for the lettered line (serif, about 0.56 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.57), h / (n * 1.22)));
    return best;
  }

  /** Paints the sheet once: paper tone, tooth (a fine seeded speckle) and a faint cockle shade. */
  function paintPaper(cv, P, seed) {
    try {
      var ctx = cv.getContext("2d"); if (!ctx) return false;
      var w = cv.width, h = cv.height, sw = Math.ceil(w / 2), sh = Math.ceil(h / 2);
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sc = sm.getContext("2d"), id = sc.createImageData(sw, sh), d = id.data, R = rng(seed), base = rgb(P.paper), nz = noise(5, 9, seed + 3);
      for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) {
        var o = (y * sw + x) * 4, t = (R() - 0.5) * 10 + (nz(x / sw, y / sh) - 0.5) * 9, s = R() < 0.004 ? -26 : 0;
        d[o] = base[0] + t + s; d[o + 1] = base[1] + t + s; d[o + 2] = base[2] + t * 1.1 + s; d[o + 3] = 255;
      }
      sc.putImageData(id, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(sm, 0, 0, w, h);
      return true;
    } catch (e) { return false; }
  }

  /** Paints one photo as pencil + three washes into four canvases of the panel's size. Returns true when painted. */
  function paintWatercolour(cvs, img, P, fx, fy, seed) {
    try {
      var w = cvs[0].width, h = cvs[0].height;
      if (!img.naturalWidth) return false;
      var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
      var sx = Math.max(0, Math.min(iw - sw, fx * iw - sw / 2)), sy = Math.max(0, Math.min(ih - sh, fy * ih - sh / 2));
      var q = 4, qw = Math.ceil(w / q), qh = Math.ceil(h / q);
      var mk = function (a, b) { var c = document.createElement("canvas"); c.width = a; c.height = b; return c; };
      // small blurred copy (the wet colour)
      var sm = mk(qw, qh), sc = sm.getContext("2d");
      sc.filter = "blur(2.6px) saturate(1.08) brightness(1.06)"; sc.drawImage(img, sx, sy, sw, sh, 0, 0, qw, qh); sc.filter = "none";
      var src = sc.getImageData(0, 0, qw, qh).data;
      var M = edgeMask(seed), pap = rgb(P.paper), R = rng(seed + 1), gr = noise(Math.ceil(qw / 3), Math.ceil(qh / 3), seed + 5);
      var lv = 6, step = 255 / (lv - 1), qz = function (v) { return Math.round(v / step) * step; };
      var pools = new Uint8ClampedArray(qw * qh * 3);
      for (var i = 0; i < qw * qh; i++) {
        var r = src[i * 4], g = src[i * 4 + 1], b = src[i * 4 + 2], m = (r + g + b) / 3;
        var f = qz(m) / Math.max(8, m); // pools by value only: the hue stays the photo's own (no colour fringes)
        pools[i * 3] = Math.min(255, (m + (r - m) * 1.1) * f); pools[i * 3 + 1] = Math.min(255, (m + (g - m) * 1.1) * f); pools[i * 3 + 2] = Math.min(255, (m + (b - m) * 1.1) * f);
      }
      // three wash layers at quarter size, alpha from the ragged edge, darker rim at the water line
      var layers = [mk(qw, qh), mk(qw, qh), mk(qw, qh)];
      var ids = layers.map(function (c) { return c.getContext("2d").createImageData(qw, qh); });
      for (var y = 0; y < qh; y++) for (var x = 0; x < qw; x++) {
        var p = y * qw + x, o = p * 4, mv = M((x + 0.5) / qw, (y + 0.5) / qh);
        if (mv <= 0) { for (var L0 = 0; L0 < 3; L0++) ids[L0].data[o + 3] = 0; continue; }
        var rim = mv < 1 ? 0.82 + 0.18 * mv : 1; // pigment gathers where the water stopped
        var pr = pools[p * 3], pg = pools[p * 3 + 1], pb = pools[p * 3 + 2];
        // edge darkening between pools (look right and down)
        var dn = 0;
        if (x + 1 < qw) { var pq = p + 1; dn += Math.abs(pools[pq * 3] - pr) + Math.abs(pools[pq * 3 + 1] - pg) + Math.abs(pools[pq * 3 + 2] - pb); }
        if (y + 1 < qh) { var pd = p + qw; dn += Math.abs(pools[pd * 3] - pr) + Math.abs(pools[pd * 3 + 1] - pg) + Math.abs(pools[pd * 3 + 2] - pb); }
        var edge = dn > 60 ? 0.9 : 1;
        var gran = 0.93 + 0.1 * gr(x / qw, y / qh) + (R() - 0.5) * 0.05;
        var a = Math.round(255 * Math.min(1, mv * 1.0));
        // wash 1: the wet colour lifted toward white (multiply keeps the paper's white)
        var d1 = ids[0].data, l1 = 0.58;
        d1[o] = src[o] + (255 - src[o]) * l1; d1[o + 1] = src[o + 1] + (255 - src[o + 1]) * l1; d1[o + 2] = src[o + 2] + (255 - src[o + 2]) * l1; d1[o + 3] = a;
        var d2 = ids[1].data, l2 = 0.34;
        d2[o] = pr + (255 - pr) * l2; d2[o + 1] = pg + (255 - pg) * l2; d2[o + 2] = pb + (255 - pb) * l2; d2[o + 3] = a;
        var d3 = ids[2].data, k3 = rim * edge * gran, l3 = 0.16; // never full density: the paper always shows through
        d3[o] = (pr + (255 - pr) * l3) * k3; d3[o + 1] = (pg + (255 - pg) * l3) * k3; d3[o + 2] = (pb + (255 - pb) * l3) * k3; d3[o + 3] = a;
      }
      layers.forEach(function (c, n) { c.getContext("2d").putImageData(ids[n], 0, 0); });
      // up to full size: each wash multiplied onto its own copy of the paper colour (so the canvases are opaque inside the
      // edge and see-through outside it)
      for (var n = 0; n < 3; n++) {
        var cv = cvs[n + 1], ctx = cv.getContext("2d");
        ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.filter = n === 2 ? "blur(1.6px)" : "blur(2.6px)";
        ctx.drawImage(layers[n], 0, 0, w, h); ctx.filter = "none";
        ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = P.paper; ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "destination-in"; ctx.filter = "blur(1.4px)"; ctx.drawImage(layers[n], 0, 0, w, h); ctx.filter = "none";
        ctx.globalCompositeOperation = "source-over";
      }
      // the pencil: Sobel on the photo's light at half size, thresholded, broken by noise
      var hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), hc = mk(hw, hh), hx = hc.getContext("2d");
      hx.filter = "grayscale(1) blur(0.8px)"; hx.drawImage(img, sx, sy, sw, sh, 0, 0, hw, hh); hx.filter = "none";
      var gd = hx.getImageData(0, 0, hw, hh).data, out = hx.createImageData(hw, hh), od = out.data, pc = rgb(P.pencil), brk = noise(Math.ceil(hw / 6), Math.ceil(hh / 6), seed + 11);
      var Lm = function (X, Y) { X = Math.max(0, Math.min(hw - 1, X)); Y = Math.max(0, Math.min(hh - 1, Y)); return gd[(Y * hw + X) * 4]; };
      for (var y2 = 1; y2 < hh - 1; y2++) for (var x2 = 1; x2 < hw - 1; x2++) {
        var gx = -Lm(x2 - 1, y2 - 1) - 2 * Lm(x2 - 1, y2) - Lm(x2 - 1, y2 + 1) + Lm(x2 + 1, y2 - 1) + 2 * Lm(x2 + 1, y2) + Lm(x2 + 1, y2 + 1);
        var gy = -Lm(x2 - 1, y2 - 1) - 2 * Lm(x2, y2 - 1) - Lm(x2 + 1, y2 - 1) + Lm(x2 - 1, y2 + 1) + 2 * Lm(x2, y2 + 1) + Lm(x2 + 1, y2 + 1);
        var mg = Math.sqrt(gx * gx + gy * gy), mm = M(x2 / hw, y2 / hh);
        var al = mg > 120 && mm > 0.5 && brk(x2 / hw, y2 / hh) > 0.28 ? Math.min(1, (mg - 120) / 140) * 0.9 : 0;
        var oo = (y2 * hw + x2) * 4; od[oo] = pc[0]; od[oo + 1] = pc[1]; od[oo + 2] = pc[2]; od[oo + 3] = Math.round(255 * al);
      }
      hx.putImageData(out, 0, 0);
      var pctx = cvs[0].getContext("2d"); pctx.clearRect(0, 0, w, h); pctx.imageSmoothingEnabled = true; pctx.drawImage(hc, 0, 0, w, h);
      return true;
    } catch (e) { return false; }
  }

  /** A painted swash: a ragged soft ellipse of colour with a darker rim, painted once (for the emphasis and blooms). */
  function paintSwash(cv, hex, seed, rimDark) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d"), id = ctx.createImageData(w, h), d = id.data, c = rgb(hex);
      var n1 = noise(6, 3, seed), n2 = noise(17, 7, seed + 2);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h * 2 - 1;
        var r = Math.sqrt(u * u * 0.9 + v * v) + 0.22 * (n1(x / w, y / h) - 0.5) + 0.07 * (n2(x / w, y / h) - 0.5);
        var a = Math.max(0, Math.min(1, (0.92 - r) / 0.05));
        var rim = a > 0 && r > 0.78 ? 1 - (rimDark || 0.14) : 1;
        var o = (y * w + x) * 4; d[o] = c[0] * rim; d[o + 1] = c[1] * rim; d[o + 2] = c[2] * rim; d[o + 3] = Math.round(255 * a * (0.82 + 0.18 * n2(x / w, y / h)));
      }
      ctx.putImageData(id, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var canvas = function (par, w, h, css) { var c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(w), height: px(h) }, css || {}); par.appendChild(c); return c; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "washfx");
    host.setAttribute("data-why", "the whole video is one sheet of watercolour paper; each beat a painting laid on it pencil first, then washes light to dark");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    paintPaper(canvas(host, W, H), P, 7);

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4 });
      grp.setAttribute("data-why", "one painting: pencil, then three washes light to dark; a wet cut into the next");
      var inAt = k === 0 ? 0 : t0 - 0.35;
      if (k > 0) { gsap.set(grp, { opacity: 0 }); tl.set(grp, { opacity: 1 }, inAt); }
      if (tNext != null) {
        // the wet cut: the painting runs (blur) and soaks away
        tl.set(grp, { filter: "blur(0px)" }, tNext - 0.41);
        tl.to(grp, { filter: "blur(" + px(0.9 * u) + ")", opacity: 0, duration: 0.5, ease: "power2.in" }, tNext - 0.4);
        tl.set(grp, { filter: "none" }, tNext + 0.12);
      }

      if (photo) {
        var PN = L.panel, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        // the bloom: a soft accent wash spreading where the painting is laid (under it)
        var bc = document.createElement("canvas"); bc.width = 160; bc.height = 110;
        Object.assign(bc.style, { position: "absolute", left: px(PN.x + 0.12 * PN.w), top: px(PN.y + 0.15 * PN.h), width: px(0.76 * PN.w), height: px(0.7 * PN.h), mixBlendMode: "multiply" });
        grp.appendChild(bc); paintSwash(bc, P.bloom, 70 + i, 0.2);
        gsap.set(bc, { opacity: 0, scale: 0.7 });
        tl.to(bc, { opacity: 0.42, scale: 1.12, duration: 0.7, ease: "power2.out", immediateRender: false }, k === 0 ? 0 : inAt + 0.12);
        tl.to(bc, { opacity: 0.18, duration: 0.6, ease: "power1.inOut" }, Math.max(0.7, inAt + 0.7));
        var pane = div(grp, { left: px(PN.x), top: px(PN.y), width: px(PN.w), height: px(PN.h) });
        var inner = div(pane, { left: 0, top: 0, width: px(PN.w), height: px(PN.h), transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
        var img = el("bi" + i), src = img.getAttribute("src");
        // fallback before the paint (or if the canvas can't read the photo): a soft, lifted copy with a soft edge
        var fb = div(inner, { left: px(0.05 * PN.w), top: px(0.05 * PN.h), width: px(0.9 * PN.w), height: px(0.9 * PN.h), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.15) contrast(0.92) brightness(1.06) blur(1px)", borderRadius: "46% 54% 50% 48% / 52% 46% 54% 48%", mixBlendMode: "multiply" });
        var cvs = [0, 1, 2, 3].map(function (n) { return canvas(inner, PN.w, PN.h, { display: "none", mixBlendMode: "multiply", zIndex: n === 0 ? 5 : n }); });
        (function (cvs, img, fb, fx, fy, seed) {
          var go = function () { if (paintWatercolour(cvs, img, P, fx, fy, seed)) { cvs.forEach(function (c) { c.style.display = "block"; }); fb.style.display = "none"; } };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cvs, img, fb, fx, fy, 31 + i * 7);
        var settle = Math.max(0.8, tEnd - t0 + 0.5);
        tl.fromTo(inner, { scale: 1 }, { scale: 1.03, duration: settle, ease: "none", immediateRender: false }, t0);
        if (k === 0) {
          // frame 0 is the hook: pencil and the first two washes already down, the last pass lands at once
          gsap.set(cvs[3], { opacity: 0 });
          tl.to(cvs[3], { opacity: 1, duration: 0.45, ease: "power1.out", immediateRender: false }, 0.15);
          gsap.set(cvs[0], { opacity: 0.55 });
        } else {
          gsap.set(cvs[0], { clipPath: "inset(0% 100% 0% 0%)" });
          tl.to(cvs[0], { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "power1.inOut", immediateRender: false }, inAt);
          [1, 2, 3].forEach(function (n) {
            gsap.set(cvs[n], { opacity: 0 });
            tl.to(cvs[n], { opacity: 1, duration: 0.34, ease: "power1.out", immediateRender: false }, inAt + 0.32 + (n - 1) * 0.24);
          });
          gsap.set(fb, { opacity: 0 });
          tl.to(fb, { opacity: 1, duration: 0.5, ease: "power1.out", immediateRender: false }, inAt + 0.3);
          tl.to(cvs[0], { opacity: 0.55, duration: 0.4, ease: "power1.inOut" }, inAt + 1.05);
        }
      }

      // the kicker: spaced pencil capitals
      if (kick && photo) {
        var kc = div(grp, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", color: P.pencil, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.62, 3 * u))) }, "washkick");
        kc.textContent = kick;
        if (k > 0) { gsap.set(kc, { opacity: 0 }); tl.to(kc, { opacity: 1, duration: 0.35, ease: "power1.out", immediateRender: false }, inAt + 0.2); }
        if (tNext != null) tl.to(kc, { opacity: 0, duration: 0.2, ease: "power2.in" }, tNext - 0.58);
      }
      // the line, lettered on the paper; the emphasis on a painted accent swash
      var LB = photo ? L.line : L.stLine;
      if (line) {
        var box = div(grp, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: L.tall || !photo ? "center" : "flex-start" });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 6.6 : 6.8) : 9.5) * u, photo ? (L.tall ? 2 : 4) : 4);
        var tx = div(box, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: L.tall || !photo ? "center" : "left", isolation: "isolate" }, "washline");
        tx.style.position = "relative";
        var ems = [];
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.fontStyle = "italic"; c.style.position = "relative"; c.style.whiteSpace = "nowrap"; tx.appendChild(c); ems.push(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        ems.forEach(function (c, n) {
          var sw = document.createElement("canvas"); sw.width = 140; sw.height = 60;
          Object.assign(sw.style, { position: "absolute", left: "-14%", top: "4%", width: "128%", height: "100%", zIndex: "-1", mixBlendMode: "multiply" });
          c.appendChild(sw); paintSwash(sw, P.swash, 90 + i * 3 + n, 0.12);
          if (k > 0) { gsap.set(sw, { opacity: 0, scaleX: 0.4, transformOrigin: "0% 50%" }); tl.to(sw, { opacity: 1, scaleX: 1, duration: 0.45, ease: "power2.out", immediateRender: false }, inAt + 0.75); }
        });
        if (!photo) {
          var big = document.createElement("canvas"); big.width = 220; big.height = 120;
          Object.assign(big.style, { position: "absolute", left: px(LB.x - 0.04 * W), top: px(LB.y + 0.1 * LB.h), width: px(LB.w + 0.08 * W), height: px(0.8 * LB.h), mixBlendMode: "multiply", zIndex: 0 });
          grp.insertBefore(big, box); paintSwash(big, P.bloom, 120 + i, 0.2);
          gsap.set(big, { opacity: k > 0 ? 0 : 0.32 });
          if (k > 0) tl.to(big, { opacity: 0.32, duration: 0.6, ease: "power2.out", immediateRender: false }, inAt);
        }
        if (k > 0) {
          gsap.set(tx, { opacity: 0, y: 0.5 * u });
          tl.to(tx, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, inAt + 0.4);
        }
        if (tNext != null) tl.to(box, { opacity: 0, duration: 0.22, ease: "power2.in" }, tNext - 0.6);
      }
    });
  }

  G.PulseWash = { build: build, palette: palette, layout: layout, noise: noise, edgeMask: edgeMask, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseWash;
})(typeof window !== "undefined" ? window : globalThis);
