/*
 * Pulse Look part "gouache" (Video styles plan section 6.3, photo treatments: the mid-century gouache travel poster from
 * the engine scout 2026-12-24 run 44; after the general craft of gouache posters, ideas only; every shape, brush streak
 * and grain computed by us in canvas from the owner's photo with a fixed hash).
 *
 * data.lookWorld = "gouache" (set by a Look's `world: "gouache"`, e.g. look.gouache-poster). The whole video is a run of
 * painted posters on one wall. Each photo beat the owner's photo (cover crop at the focus) is painted once as a gouache
 * poster: FIVE flat opaque colours by the photo's tone (equal shares, small specks merged into their neighbours), no
 * outlines and no gradients, dry-brush edges (the boundary between two colours ragged and streaked along one brush
 * direction) and a paper and brush grain that stays fixed. The palette TURNS halfway through the video: the first posters
 * in warm coats (cream, peach, the brand's coral accent, sage, deep plum), the later ones in cool coats (pale blue, sky,
 * indigo, deep night) with amber, pulled from the accent, the only warmth. The poster is built from five stacked coats
 * (each covers the shapes at least that dark), so a gentle sway moves the darker coats a little further than the lighter
 * ones: soft layer parallax with no gaps. Every cut the next poster is painted over the last coat by coat, light to dark,
 * the palest coat filling in last; no dissolve. The line is the poster's title in the head font in upper case, set in a
 * flat band of the deepest coat under the picture (>= 7:1), the *emphasis* in the warm coat (>= 4.5:1), the kicker small
 * above. Words-only beats: a plain poster with one big sun disc and the title under it.
 * 9:16: the poster's picture and title band inside the safe band for the words (288-1248 px); square: picture on top,
 * band under it; wide: picture left, band right. Deterministic: a fixed hash; plain seekable tweens.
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

  /** One set of five coats, light to dark, plus the title band's colours. Pure (tests). */
  function coats(brand, cool) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var c0, mids, c4;
    if (!cool) {
      c0 = mixH(light, "#f4e6d2", 0.55);
      mids = [mixH(a, "#f5cfae", 0.62), mixH(a, "#e0684f", 0.35), mixH("#6f8f6e", dark, 0.22)];
      c4 = mixH(dark, "#2d1f2e", 0.55);
    } else {
      c0 = mixH(light, "#e6ebf1", 0.55);
      mids = [mixH("#9cb3cf", light, 0.15), mixH(a, "#e9a23b", 0.6), mixH("#3e4c84", dark, 0.22)];
      c4 = mixH("#151a35", dark, 0.3);
    }
    for (var i = 0; i < 8 && lum(c0) < 0.72; i++) c0 = mixH(c0, "#fbf8f2", 0.3);
    for (var j = 0; j < 10 && lum(c4) > 0.03; j++) c4 = mixH(c4, "#000000", 0.2);
    // the three middle coats ordered light to dark, kept apart from the end coats
    mids.sort(function (x, y) { return lum(y) - lum(x); });
    for (var m = 0; m < 3; m++) {
      for (var n = 0; n < 8 && con(mids[m], c0) < 1.25; n++) mids[m] = mixH(mids[m], c4, 0.1);
      for (var q = 0; q < 8 && con(mids[m], c4) < 1.6; q++) mids[m] = mixH(mids[m], c0, 0.1);
    }
    var C = [c0, mids[0], mids[1], mids[2], c4];
    var band = c4, title = c0; for (var t = 0; t < 8 && con(title, band) < 7; t++) title = mixH(title, "#ffffff", 0.3);
    // the emphasis: the warm coat (the accent coat warm, amber cool), lightened until it reads on the band
    var emph = cool ? mixH(a, "#e9a23b", 0.6) : mixH(a, "#e0684f", 0.35);
    for (var e = 0; e < 14 && con(emph, band) < 4.5; e++) emph = mixH(emph, "#ffffff", 0.12);
    var kick = C[1]; for (var r = 0; r < 10 && con(kick, band) < 4.5; r++) kick = mixH(kick, "#ffffff", 0.15);
    var wordInk = c4; // words-only poster: deep title on the palest coat
    var stEmphText = c4, stEmphBg = C[2]; if (con(stEmphText, stEmphBg) < 4.5) { stEmphText = title; stEmphBg = c4; }
    return { C: C, band: band, title: title, emph: emph, kick: kick, wordInk: wordInk, stEmphText: stEmphText, stEmphBg: stEmphBg, wall: mixH(c4, "#000000", 0.25), sun: C[2] };
  }

  /** The poster's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.poster = { x: 0.06 * W, y: 0.055 * H, w: 0.88 * W, h: 0.605 * H };
      L.pic = { x: 0.09 * W, y: 0.072 * H, w: 0.82 * W, h: 0.4 * H };
      L.band = { x: 0.09 * W, y: 0.472 * H, w: 0.82 * W, h: 0.172 * H };
      L.kick = { x: 0.12 * W, y: 0.488 * H, w: 0.76 * W, h: 0.022 * H };
      L.line = { x: 0.11 * W, y: 0.515 * H, w: 0.78 * W, h: 0.118 * H };
    } else if (W < H * 1.3) {
      L.poster = { x: 0.08 * W, y: 0.035 * H, w: 0.84 * W, h: 0.93 * H };
      L.pic = { x: 0.11 * W, y: 0.065 * H, w: 0.78 * W, h: 0.55 * H };
      L.band = { x: 0.11 * W, y: 0.615 * H, w: 0.78 * W, h: 0.32 * H };
      L.kick = { x: 0.14 * W, y: 0.64 * H, w: 0.72 * W, h: 0.045 * H };
      L.line = { x: 0.13 * W, y: 0.695 * H, w: 0.74 * W, h: 0.22 * H };
      L.stack = true;
    } else {
      L.poster = { x: 0.05 * W, y: 0.06 * H, w: 0.9 * W, h: 0.88 * H };
      L.pic = { x: 0.075 * W, y: 0.105 * H, w: 0.5 * W, h: 0.79 * H };
      L.band = { x: 0.575 * W, y: 0.105 * H, w: 0.35 * W, h: 0.79 * H };
      L.kick = { x: 0.6 * W, y: 0.27 * H, w: 0.3 * W, h: 0.06 * H };
      L.line = { x: 0.6 * W, y: 0.35 * H, w: 0.3 * W, h: 0.42 * H };
    }
    var Pp = L.pic, Bn = L.band;
    L.sun = { cx: Pp.x + 0.5 * Pp.w, cy: Pp.y + 0.45 * Pp.h, r: 0.3 * Math.min(Pp.w, Pp.h) };
    L.stLine = tall ? { x: Bn.x + 0.03 * W, y: Bn.y + 0.012 * H, w: Bn.w - 0.06 * W, h: Bn.h - 0.024 * H } : L.line;
    return L;
  }

  /** Which coat (0 light .. 4 dark) a tone t (0 dark .. 1 light) falls in, from the cut points (dark to light). Pure. */
  function coatOf(t, cuts) { var d = 4; for (var i = 0; i < cuts.length; i++) if (t > cuts[i]) d = 3 - i; return d; }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y, s) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** Font size for upper-case poster lettering within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.8), (w * n) / (chars * 0.76), h / (n * 1.12)));
    return best;
  }

  function blurBox(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) { var acc = 0, n = 0; for (var x = -r; x < w + r; x++) { if (x + r < w) { acc += src[y * w + x + r]; n++; } if (x - r - 1 >= 0) { acc -= src[y * w + x - r - 1]; n--; } if (x >= 0 && x < w) tmp[y * w + x] = acc / Math.max(1, n); } }
    for (var x2 = 0; x2 < w; x2++) { var a2 = 0, m = 0; for (var y2 = -r; y2 < h + r; y2++) { if (y2 + r < h) { a2 += tmp[(y2 + r) * w + x2]; m++; } if (y2 - r - 1 >= 0) { a2 -= tmp[(y2 - r - 1) * w + x2]; m--; } if (y2 >= 0 && y2 < h) out[y2 * w + x2] = a2 / Math.max(1, m); } }
    return out;
  }

  /** Paint the five coats of one poster into five canvases (coat k covers the shapes k or darker). */
  function paintCoats(cvs, img, Pal, fx, fy, seed) {
    try {
      var w = cvs[0].width, h = cvs[0].height, N = w * h;
      if (!img || !img.naturalWidth) return false;
      var sm = document.createElement("canvas"); sm.width = w; sm.height = h;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), cw = w / s, ch = h / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      sc.drawImage(img, sx, sy, cw, ch, 0, 0, w, h);
      var d = sc.getImageData(0, 0, w, h).data, Y = new Float32Array(N);
      for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      var Yb = blurBox(Y, w, h, Math.max(2, Math.round(w / 110)));
      // dry-brush edges: the tone wobbled by streaks along one brush direction before it is cut into coats
      var ang = (0.1 + 0.3 * hash(seed, 1, 2)) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang), T = new Float32Array(N);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var a2 = (x * ca + y * sa), b2 = (-x * sa + y * ca);
        T[y * w + x] = Yb[y * w + x] / 255 + 0.05 * (noise(a2 * 0.02, b2 * 0.35, seed) - 0.5) + 0.04 * (noise(x * 0.06, y * 0.06, seed + 3) - 0.5);
      }
      // equal shares: cut points at the tone's own quantiles (dark to light)
      var sample = Array.from(T.filter(function (v, ix) { return ix % 5 === 0; })).sort(function (q, r) { return q - r; });
      var cuts = [0.2, 0.42, 0.64, 0.84].map(function (f) { return sample[Math.floor(sample.length * f)]; });
      var D = new Uint8Array(N);
      for (var q = 0; q < N; q++) D[q] = coatOf(T[q], cuts);
      // merge small specks: two passes of a 5 x 5 majority
      for (var pass = 0; pass < 3; pass++) {
        var D2 = new Uint8Array(N), cnt = [0, 0, 0, 0, 0];
        for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
          cnt[0] = cnt[1] = cnt[2] = cnt[3] = cnt[4] = 0;
          for (var j = -2; j <= 2; j++) { var Y2 = clamp(yy + j, 0, h - 1); for (var i = -2; i <= 2; i++) cnt[D[Y2 * w + clamp(xx + i, 0, w - 1)]]++; }
          var best = D[yy * w + xx]; for (var c = 0; c < 5; c++) if (cnt[c] > cnt[best]) best = c;
          D2[yy * w + xx] = best;
        }
        D = D2;
      }
      for (var k = 0; k < 5; k++) {
        var ctx = cvs[k].getContext("2d"), im = ctx.createImageData(w, h), O = im.data, Cc = rgb(Pal.C[k]);
        for (var y3 = 0; y3 < h; y3++) for (var x3 = 0; x3 < w; x3++) {
          var o = y3 * w + x3, oo = o * 4;
          if (D[o] < k) { O[oo + 3] = 0; continue; }
          // brush streaks inside the coat and a fixed paper grain: a few per cent either way, never a gradient
          var a3 = (x3 * ca + y3 * sa), b3 = (-x3 * sa + y3 * ca);
          var g2 = 1 + 0.05 * (noise(a3 * 0.015, b3 * 0.5, seed + 7 + k) - 0.5) + 0.035 * (hash(x3, y3, seed + 11) - 0.5);
          O[oo] = Cc[0] * g2; O[oo + 1] = Cc[1] * g2; O[oo + 2] = Cc[2] * g2; O[oo + 3] = 255;
        }
        ctx.putImageData(im, 0, 0);
      }
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u;
    var WARM = coats(S.brand, false), COOL = coats(S.brand, true);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: WARM.wall }, "gouachex");
    host.setAttribute("data-why", "the whole video a run of painted gouache posters; five flat coats from each photo, the palette turning warm to cool halfway");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var turnAt = Math.ceil(shown.length / 2), Po = L.poster, Pc = L.pic, Bn = L.band;
    // the wall behind the posters turns with the palette
    var wallCool = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, background: COOL.wall, opacity: 0 });
    if (turnAt < shown.length) tl.to(wallCool, { opacity: 1, duration: 0.6, ease: "sine.inOut", immediateRender: false }, B[shown[turnAt]].start);
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start, Pal = k >= turnAt ? COOL : WARM;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a gouache poster of the photo in five flat coats, painted over the last light to dark" : "a words-only poster: one sun disc and the title");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.05);
      // the next poster is painted over this one: hide it once the next one's last coat is down
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.9);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      // the poster's paper border and its shadow on the wall (fades in with the first coat)
      var paper = div(layer, { left: px(Po.x), top: px(Po.y), width: px(Po.w), height: px(Po.h), zIndex: 1, background: Pal.C[0], boxShadow: "0 " + px(0.8 * u) + " " + px(2.6 * u) + " rgba(0,0,0,0.45)" });
      var pic = div(layer, { left: px(Pc.x), top: px(Pc.y), width: px(Pc.w), height: px(Pc.h), zIndex: 2, overflow: "hidden" });
      var inner = div(pic, { left: 0, top: 0, width: px(Pc.w), height: px(Pc.h), transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
      var cvs = [];
      if (photo) {
        for (var c = 0; c < 5; c++) {
          var cv = document.createElement("canvas"); cv.width = Math.round(Pc.w / 2); cv.height = Math.round(Pc.h / 2);
          // a little bigger than the window so the sway never shows an edge
          Object.assign(cv.style, { position: "absolute", left: px(-0.02 * Pc.w), top: px(-0.02 * Pc.h), width: px(1.04 * Pc.w), height: px(1.04 * Pc.h), zIndex: String(c) });
          inner.appendChild(cv); cvs.push(cv);
        }
        var img = el("bi" + i);
        (function (cvs, img, Pal, fx, fy, seed) {
          var go = function () { paintCoats(cvs, img, Pal, fx, fy, seed); };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cvs, img, Pal, fx, fy, 31 + k * 7);
      } else {
        // words-only: a plain poster in the palest coat with one sun disc above the title
        var sky = div(inner, { left: 0, top: 0, width: px(Pc.w), height: px(Pc.h), background: Pal.C[1] }); cvs.push(sky);
        var Sn = L.sun;
        var sun = div(inner, { left: px(Sn.cx - Pc.x - Sn.r), top: px(Sn.cy - Pc.y - Sn.r), width: px(2 * Sn.r), height: px(2 * Sn.r), borderRadius: "50%", background: Pal.sun }); cvs.push(sun);
      }
      // the coats come down light to dark over the last poster, the palest last: a painter's order, no dissolve
      var order = photo ? [1, 2, 3, 4, 0] : [0, 1];
      var parts = [paper, pic];
      if (k === 0) { /* frame 0: the first poster finished */ }
      else {
        tl.fromTo(paper, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power1.out", immediateRender: false }, t0 + 0.12 * (order.length - 1));
        order.forEach(function (c, n) {
          var node = cvs[c];
          node.style.opacity = "0";
          tl.to(node, { opacity: 1, duration: 0.2, ease: "power1.out", immediateRender: false }, t0 + 0.12 * n);
        });
        paper.style.opacity = "0";
      }
      // the sway: darker coats move a little further than the lighter ones (soft layer parallax), plus a slow push
      var amp = 0.0016 * W, sw = { t: 0 }, dur = Math.max(0.6, tEnd + (tNext != null ? 0.9 : 0) - t0);
      var setS = function () {
        for (var c2 = 1; c2 < cvs.length; c2++) {
          var ph = 2 * Math.PI * sw.t / 5.5 + c2 * 0.6;
          cvs[c2].style.transform = "translate(" + px(amp * c2 * Math.sin(ph)) + "," + px(0.4 * amp * c2 * Math.cos(ph * 0.8)) + ")";
        }
      };
      setS();
      tl.to(sw, { t: dur, duration: dur, ease: "none", immediateRender: false, onUpdate: setS }, t0);
      tl.fromTo(inner, { scale: 1 }, { scale: 1.035, duration: dur, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      // the title band and its words
      var band = div(layer, { left: px(Bn.x), top: px(Bn.y), width: px(Bn.w), height: px(Bn.h), zIndex: 3, background: photo ? Pal.band : "transparent", opacity: k === 0 ? 1 : 0 });
      if (k > 0) tl.to(band, { opacity: 1, duration: 0.25, ease: "power1.out", immediateRender: false }, t0 + 0.3);
      var words = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 5, opacity: k === 0 ? 1 : 0 });
      if (k > 0) tl.to(words, { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, t0 + 0.45);
      // the old title stays until the next poster's band has come down over it
      if (tNext != null) tl.set(words, { opacity: 0 }, tNext + 0.6);
      if (kick && photo) {
        var KB = L.kick, kc = div(words, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start" });
        var kt = div(kc, { position: "relative", color: Pal.kick, fontSize: px(Math.max(28, Math.min(KB.h * 0.85, 2.9 * u))) }, "gouachekick");
        kt.textContent = kick;
      }
      if (!photo) band.style.background = "transparent";
      if (line) {
        var TB = photo ? L.line : (L.tall ? L.stLine : { x: Bn.x + 0.04 * Bn.w, y: L.line.y - 0.04 * H, w: 0.92 * Bn.w, h: L.line.h + 0.06 * H }), al = L.tall || L.stack || !photo ? "center" : "left";
        if (!photo && !L.tall && !L.stack) al = "left";
        var lb = div(words, { left: px(TB.x), top: px(TB.y), width: px(TB.w), height: px(TB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start" });
        var fs = fit(line, TB.w, TB.h, (photo ? (L.tall || L.stack ? 6.6 : 5.8) : 8.5) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: photo ? Pal.title : Pal.wordInk, textAlign: al }, "gouacheline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var sp = document.createElement("span"); sp.textContent = seg.slice(1, -1); Object.assign(sp.style, photo ? { color: Pal.emph, whiteSpace: "nowrap" } : { color: Pal.stEmphText, background: Pal.stEmphBg, padding: "0 0.14em", whiteSpace: "nowrap" }); tx.appendChild(sp); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > TB.h || tx.scrollWidth > TB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (!photo) tl.fromTo(lb, { scale: 1 }, { scale: 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
  }

  G.PulseGouache = { build: build, coats: coats, layout: layout, coatOf: coatOf, hash: hash, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseGouache;
})(typeof window !== "undefined" ? window : globalThis);
