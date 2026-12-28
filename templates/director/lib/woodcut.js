/*
 * Pulse Look part "relief" (Video styles plan section 6.3: woodcut, the relief-print family beside engraved-documentary
 * and dry-ink; after the general craft of woodcut and reduction printing, ideas only; every gouge, grain line and colour
 * block computed by us in canvas from the owner's photo with a fixed hash).
 *
 * data.lookWorld = "relief" (set by a Look's `world: "relief"`, e.g. look.woodcut-print). The whole video is ONE dark
 * printer's bench (planks painted once). Each photo beat the owner's photo (cover crop at the focus) is CARVED once at
 * build into a woodcut: big flat masses of black ink where the photo is dark, bare paper where it is light, and in the
 * middle tones WHITE GOUGE LINES cut into the black that run along the forms (parallel cuts bent by the photo's own large
 * shapes), wider where the photo is lighter; the photo's strong outlines stay as black ink; wood grain shows in the ink.
 * Under the black key a second block prints ONE colour (the brand accent pulled to a printing ink) over the subject's
 * mid-tones, a little off register. A beat starts on the CARVED BLOCK itself (pale cut wood with the inked relief,
 * mirrored, as a real block is) and the print is PULLED: the sheet peels off the block from one corner with its curl,
 * showing the print the right way round. Every cut is the next block on the bench; no dissolve. The line is set under
 * the print on the same sheet in the head font in black ink (>= 7:1), the *emphasis* reversed out of the colour block
 * (>= 4.5:1), the kicker small above it. Words-only beats: the line set big inside a thick carved black border.
 * 9:16: print and words inside the safe band for the words (288-1248 px); square: print on top, words under it; wide:
 * print left, words right. Deterministic: a fixed hash for every gouge and grain; plain seekable tweens.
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
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var sstep = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /** Bench, paper, ink, colour block and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var bench = mixH(mixH(dark, "#3b2a1c", 0.6), "#000000", 0.3); for (var i = 0; i < 8 && lum(bench) > 0.03; i++) bench = mixH(bench, "#000000", 0.2);
    var paper = mixH(mixH(light, "#f1e8d6", 0.6), "#ffffff", 0.05); for (var j = 0; j < 8 && lum(paper) < 0.72; j++) paper = mixH(paper, "#fbf7ee", 0.3);
    var ink = mixH(dark, "#141210", 0.75); for (var q = 0; q < 10 && con(ink, paper) < 9; q++) ink = mixH(ink, "#000000", 0.3);
    // the colour block: the accent pulled toward a printing ink, never as pale as the paper
    var block = mixH(a, "#b0402a", 0.15); for (var e = 0; e < 12 && con(block, paper) < 2.2; e++) block = mixH(block, ink, 0.12);
    // the emphasis is reversed out of the colour block: paper on the block, or ink on it when the block is light
    var emphText = con(paper, block) >= 4.5 ? paper : ink, emphBg = block;
    for (var r = 0; r < 14 && con(emphText, emphBg) < 4.5; r++) emphBg = emphText === paper ? mixH(emphBg, "#000000", 0.12) : mixH(emphBg, "#ffffff", 0.12);
    var wood = mixH("#d9b98a", light, 0.2);
    return { bench: bench, paper: paper, ink: ink, block: block, emphText: emphText, emphBg: emphBg, wood: wood, accent: a };
  }

  /** The bench's parts in pixels: the sheet, the print on it and the words. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.sheet = { x: 0.06 * W, y: 0.085 * H, w: 0.88 * W, h: 0.6 * H };
      L.print = { x: 0.11 * W, y: 0.11 * H, w: 0.78 * W, h: 0.39 * H };
      L.kick = { x: 0.11 * W, y: 0.52 * H, w: 0.78 * W, h: 0.024 * H };
      L.line = { x: 0.1 * W, y: 0.548 * H, w: 0.8 * W, h: 0.1 * H };
      L.stBox = { x: 0.12 * W, y: 0.17 * H, w: 0.76 * W, h: 0.44 * H };
    } else if (W < H * 1.3) {
      L.sheet = { x: 0.07 * W, y: 0.035 * H, w: 0.86 * W, h: 0.93 * H };
      L.print = { x: 0.13 * W, y: 0.075 * H, w: 0.74 * W, h: 0.55 * H };
      L.kick = { x: 0.13 * W, y: 0.655 * H, w: 0.74 * W, h: 0.045 * H };
      L.line = { x: 0.12 * W, y: 0.71 * H, w: 0.76 * W, h: 0.22 * H };
      L.stBox = { x: 0.15 * W, y: 0.12 * H, w: 0.7 * W, h: 0.76 * H };
      L.stack = true;
    } else {
      L.sheet = { x: 0.05 * W, y: 0.06 * H, w: 0.9 * W, h: 0.88 * H };
      L.print = { x: 0.08 * W, y: 0.11 * H, w: 0.48 * W, h: 0.78 * H };
      L.kick = { x: 0.6 * W, y: 0.27 * H, w: 0.32 * W, h: 0.06 * H };
      L.line = { x: 0.6 * W, y: 0.35 * H, w: 0.32 * W, h: 0.4 * H };
      L.stBox = { x: 0.14 * W, y: 0.17 * H, w: 0.72 * W, h: 0.66 * H };
    }
    return L;
  }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y, s) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** Is this point cut away (paper) or left standing (ink)? `t` the photo's tone 0..1 (light = 1), `phase` the position
   *  across the gouges in periods, `edge` 1 on a strong outline. Pure (tests). */
  function carved(t, phase, edge) {
    if (edge) return false;
    if (t < 0.2) return false;
    if (t > 0.84) return true;
    var w = 0.08 + 0.84 * sstep(0.2, 0.84, t), f = phase - Math.floor(phase);
    return Math.abs(f - 0.5) < 0.5 * w;
  }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.18)));
    return best;
  }

  function blurBox(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) { var acc = 0, n = 0; for (var x = -r; x < w + r; x++) { if (x + r < w) { acc += src[y * w + x + r]; n++; } if (x - r - 1 >= 0) { acc -= src[y * w + x - r - 1]; n--; } if (x >= 0 && x < w) tmp[y * w + x] = acc / Math.max(1, n); } }
    for (var x2 = 0; x2 < w; x2++) { var a2 = 0, m = 0; for (var y2 = -r; y2 < h + r; y2++) { if (y2 + r < h) { a2 += tmp[(y2 + r) * w + x2]; m++; } if (y2 - r - 1 >= 0) { a2 -= tmp[(y2 - r - 1) * w + x2]; m--; } if (y2 >= 0 && y2 < h) out[y2 * w + x2] = a2 / Math.max(1, m); } }
    return out;
  }

  /** The print (and the inked block, mirrored) painted into two canvases; false when there is no picture to read. */
  function carve(cv, blockCv, img, P, fx, fy, seed) {
    try {
      var w = cv.width, h = cv.height;
      if (!img || !img.naturalWidth) return false;
      var sm = document.createElement("canvas"); sm.width = w; sm.height = h;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), cw = w / s, ch = h / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      sc.drawImage(img, sx, sy, cw, ch, 0, 0, w, h);
      var d = sc.getImageData(0, 0, w, h).data, N = w * h, Y = new Float32Array(N);
      for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      // tones stretched between the photo's own 4th and 96th percentiles, so a pale or dark photo still carves
      var sample = Array.from(Y.filter(function (v, ix) { return ix % 7 === 0; })).sort(function (a, b) { return a - b; });
      var lo = sample[Math.floor(sample.length * 0.04)], hi = sample[Math.floor(sample.length * 0.96)], span = Math.max(20, hi - lo);
      var Ys = blurBox(Y, w, h, 1), Yb = blurBox(Y, w, h, Math.max(4, Math.round(w / 40)));
      var E = new Float32Array(N);
      for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
        var q = y * w + x, gx = Ys[q + 1] - Ys[q - 1], gy = Ys[q + w] - Ys[q - w];
        E[q] = Math.sqrt(gx * gx + gy * gy);
      }
      var es = Array.from(E.filter(function (v, ix) { return ix % 5 === 0; })).sort(function (a, b) { return a - b; }), eT = es[Math.floor(es.length * 0.93)];
      var ang = (0.18 + 0.5 * hash(seed, 2, 3)) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang), period = Math.max(4, w / 70);
      var ctx = cv.getContext("2d"), im = ctx.createImageData(w, h), O = im.data;
      var bctx = blockCv.getContext("2d"), bim = bctx.createImageData(w, h), BO = bim.data;
      var Pp = rgb(P.paper), Ik = rgb(P.ink), Bk = rgb(P.block), Wd = rgb(P.wood);
      var offX = Math.round(w / 160), offY = Math.round(w / 220), rx = 0.38 * w, ry = 0.42 * h, cx = 0.5 * w, cy = 0.5 * h;
      // the colour block (a second block, a little off register): the subject's mid and light tones round the focus
      var colour = new Uint8Array(N);
      for (var y1 = 0; y1 < h; y1++) for (var x1 = 0; x1 < w; x1++) {
        var dx = (x1 - cx) / rx, dy = (y1 - cy) / ry, tb = (Yb[y1 * w + x1] - lo) / span;
        var inside = dx * dx + dy * dy + 0.35 * (noise(x1 * 0.04, y1 * 0.04, seed + 5) - 0.5) < 1;
        colour[y1 * w + x1] = inside && tb > 0.3 && tb < 0.86 ? 1 : 0;
      }
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var o = yy * w + xx, oo = o * 4, t = clamp((Ys[o] - lo) / span, 0, 1);
        // the gouges run across one direction, bent by the photo's large shapes so they follow the forms
        var u2 = (xx * ca + yy * sa) / period + 2.6 * ((Yb[o] - lo) / span) + 0.35 * noise(xx * 0.02, yy * 0.02, seed);
        var cut = carved(t, u2, E[o] > eT);
        // ragged block edge: the outermost few pixels are cut away unevenly
        var edgeD = Math.min(xx, yy, w - 1 - xx, h - 1 - yy);
        if (edgeD < 2 + 3 * hash(xx >> 2, yy >> 2, seed + 7)) cut = true;
        var grain = 0.9 + 0.14 * noise(xx * 0.012, yy * 0.3, seed + 3);
        // a little paper speckle in the ink where the wood grain held less ink
        var speck = !cut && hash(xx, yy, seed + 11) < 0.025 * (1.1 - grain) * 6;
        var src = xx - offX, srcY = yy - offY, colourHere = src >= 0 && srcY >= 0 && src < w && srcY < h && colour[srcY * w + src];
        var base = colourHere ? Bk : Pp;
        if (cut || speck) { O[oo] = base[0]; O[oo + 1] = base[1]; O[oo + 2] = base[2]; }
        else { O[oo] = Ik[0] * grain + (colourHere ? 6 : 0); O[oo + 1] = Ik[1] * grain; O[oo + 2] = Ik[2] * grain; }
        O[oo + 3] = 255;
        // the block, mirrored: inked relief glossy black, cut-away wood pale with its grain
        var bo = (yy * w + (w - 1 - xx)) * 4, wg = 0.82 + 0.22 * noise(xx * 0.01, yy * 0.22, seed + 9);
        if (cut) { BO[bo] = Wd[0] * wg; BO[bo + 1] = Wd[1] * wg; BO[bo + 2] = Wd[2] * wg; }
        else { var sh = 18 * noise(xx * 0.03, yy * 0.03, seed + 13); BO[bo] = Ik[0] + sh; BO[bo + 1] = Ik[1] + sh; BO[bo + 2] = Ik[2] + sh; }
        BO[bo + 3] = 255;
      }
      ctx.putImageData(im, 0, 0); bctx.putImageData(bim, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** The bench: dark planks with grain, painted once (half scale). */
  function paintBench(cv, P, u) {
    var W = cv.width, H = cv.height, ctx = cv.getContext("2d"), im = ctx.createImageData(W, H), O = im.data, Bc = rgb(P.bench), ph = 14 * u;
    for (var y = 0; y < H; y++) {
      var row = Math.floor(y / ph), ry = y - row * ph;
      for (var x = 0; x < W; x++) {
        var tone = ry < 0.3 * u ? 0.5 : 0.85 + 0.25 * hash(row, 1, 2) + 0.3 * (noise(x * 0.006, y * 0.18 + row * 7, 4) - 0.5) + 0.05 * (hash(x, y, 6) - 0.5);
        var o = (y * W + x) * 4; O[o] = Bc[0] * tone + 6; O[o + 1] = Bc[1] * tone + 4; O[o + 2] = Bc[2] * tone + 2; O[o + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.bench }, "reliefx");
    host.setAttribute("data-why", "the whole video one printer's bench; each photo carved once into a woodcut, every beat the block shown then the print pulled off it");
    var bench = document.createElement("canvas"); bench.width = Math.round(W / 2); bench.height = Math.round(H / 2);
    Object.assign(bench.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) }); host.appendChild(bench);
    try { paintBench(bench, P, u / 2); } catch (e) { /* the plain bench colour stays */ }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var Sh = L.sheet, Pr = L.print;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a woodcut of the photo: the carved block, then the print pulled off it" : "a words-only beat: the line set big inside a carved black border");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var rot = (hash(k, 3, 17) - 0.5) * 1.4;
      var sheet = div(layer, { left: px(Sh.x), top: px(Sh.y), width: px(Sh.w), height: px(Sh.h), zIndex: 2, background: P.paper, boxShadow: "0 " + px(0.8 * u) + " " + px(2.4 * u) + " rgba(0,0,0,0.55)", transform: "rotate(" + rot.toFixed(2) + "deg)" });
      sheet.setAttribute("data-why", "the printed sheet on the bench");
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var rel = function (r) { return { left: px(r.x - Sh.x), top: px(r.y - Sh.y), width: px(r.w), height: px(r.h) }; };
      if (photo) {
        var plate = div(sheet, Object.assign(rel(Pr), { overflow: "hidden" }));
        var cv = document.createElement("canvas"); cv.width = Math.round(Pr.w / 2); cv.height = Math.round(Pr.h / 2);
        var blockCv = document.createElement("canvas"); blockCv.width = cv.width; blockCv.height = cv.height;
        var css = { position: "absolute", left: "0", top: "0", width: px(Pr.w), height: px(Pr.h), transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" };
        Object.assign(cv.style, css); Object.assign(blockCv.style, css);
        // the block sits on the bench where the print will be (under the sheet's paper): shown first, then the print peels on
        var blockBox = div(layer, Object.assign({}, { left: px(Pr.x), top: px(Pr.y), width: px(Pr.w), height: px(Pr.h), zIndex: 1, overflow: "hidden", boxShadow: "0 0 0 " + px(1.1 * u) + " " + mixH(P.wood, "#000000", 0.45) + ", 0 " + px(1 * u) + " " + px(3 * u) + " rgba(0,0,0,0.6)" }));
        blockBox.appendChild(blockCv); plate.appendChild(cv);
        var img = el("bi" + i);
        (function (cv, blockCv, img, fx, fy, seed) {
          var go = function () { carve(cv, blockCv, img, P, fx, fy, seed); };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, blockCv, img, fx, fy, 21 + k * 5);
        // the print is pulled: the sheet comes away from the block along a diagonal peel line that runs from the top-left
        // corner to the bottom-right (everything up-left of the line is the sheet lying flat), its curl riding the line
        var R = Sh.w + Sh.h, st = { p: k === 0 ? 0.8 : 0 }, Lg = 2 * Math.sqrt(Sh.w * Sh.w + Sh.h * Sh.h), th = 7 * u;
        var curl = div(layer, { left: px(Sh.x), top: px(Sh.y), width: px(Sh.w), height: px(Sh.h), zIndex: 4, overflow: "hidden", transform: "rotate(" + rot.toFixed(2) + "deg)" });
        var flap = div(curl, { left: px(-Lg / 2), top: px(-th / 2), width: px(Lg), height: px(th), background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.38) 30%, " + mixH(P.paper, "#000000", 0.18) + " 42%, " + mixH(P.paper, "#ffffff", 0.35) + " 70%, " + P.paper + " 100%)" });
        var setP = function () {
          var D = st.p * R;
          sheet.style.clipPath = st.p >= 1 ? "none" : "polygon(0 0, " + px(D) + " 0, 0 " + px(D) + ")";
          var vis = st.p > 0.001 && st.p < 0.999;
          flap.style.visibility = vis ? "inherit" : "hidden";
          blockBox.style.visibility = st.p < 0.999 ? "inherit" : "hidden";
          flap.style.transform = "translate(" + px(D / 2) + "," + px(D / 2) + ") rotate(-45deg)";
        };
        setP();
        tl.to(st, { p: 1, duration: k === 0 ? 0.4 : 0.85, ease: "power2.inOut", immediateRender: false, onUpdate: setP }, k === 0 ? 0 : t0 + 0.3);
        // a slow push on the print while it is looked at
        tl.fromTo(cv, { scale: 1.0 }, { scale: 1.035, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else {
        // words-only: a carved black border, the line set big inside it
        var SB = L.stBox;
        div(sheet, Object.assign(rel(SB), { boxShadow: "inset 0 0 0 " + px(2.2 * u) + " " + P.ink + ", inset 0 0 0 " + px(3.2 * u) + " " + P.paper + ", inset 0 0 0 " + px(3.8 * u) + " " + P.ink }));
        var st2 = { p: k === 0 ? 1 : 0 };
        var setW = function () { sheet.style.clipPath = st2.p >= 1 ? "none" : "inset(0 0 " + ((1 - st2.p) * 100).toFixed(1) + "% 0)"; };
        setW();
        if (k > 0) tl.to(st2, { p: 1, duration: 0.5, ease: "power2.out", immediateRender: false, onUpdate: setW }, t0 + 0.05);
        // the set type breathes closer while it is read (a held page must still move)
        var stv = sheet.lastChild;
        tl.fromTo(stv, { scale: 1 }, { scale: 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      if (line || (kick && photo)) {
        if (kick && photo) {
          var KB = L.kick, kc = div(sheet, Object.assign(rel(KB), { display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start" }));
          var kt = div(kc, { color: P.ink, fontSize: px(Math.max(28, Math.min(KB.h * 0.8, 3 * u))) }, "reliefkick");
          kt.textContent = kick;
        }
        if (line) {
          var TB = photo ? L.line : { x: L.stBox.x + 0.1 * L.stBox.w, y: L.stBox.y + 0.12 * L.stBox.h, w: 0.8 * L.stBox.w, h: 0.76 * L.stBox.h }, al = L.tall || L.stack || !photo ? "center" : "left";
          var lb = div(sheet, Object.assign(rel(TB), { display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start" }));
          var fs = fit(line, TB.w, TB.h, (photo ? (L.tall || L.stack ? 7.5 : 6.5) : 11) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
          var tx = div(lb, { fontSize: px(fs), color: P.ink, textAlign: al }, "reliefline");
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); Object.assign(c.style, { color: P.emphText, background: P.emphBg, padding: "0 0.12em", whiteSpace: "nowrap", boxDecorationBreak: "clone" }); tx.appendChild(c); }
            else tx.appendChild(document.createTextNode(seg));
          });
          for (var t2 = 0; t2 < 12 && (tx.offsetHeight > TB.h || tx.scrollWidth > TB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
          if (!photo) tl.fromTo(lb, { scale: 1 }, { scale: 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        }
      }
    });
  }

  G.PulseRelief = { build: build, palette: palette, layout: layout, hash: hash, carved: carved, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseRelief;
})(typeof window !== "undefined" ? window : globalThis);
