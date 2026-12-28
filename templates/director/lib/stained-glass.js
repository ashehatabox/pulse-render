/*
 * Pulse Look part "leaded" (Video styles plan section 6.3: stained glass / leaded light, the photo-treatment family next to
 * mosaic and cloisonné; after the general craft of leaded glass windows, ideas only; every pane, came and streak computed by
 * us in canvas from the owner's photo with a fixed hash).
 *
 * data.lookWorld = "leaded" (set by a Look's `world: "leaded"`, e.g. look.stained-glass). The whole video is ONE stone wall
 * with ONE window: each photo beat the owner's photo (cover crop at the focus) is cut ONCE at build into large irregular
 * panes of coloured glass (a jittered Voronoi, about ten across), each pane its own saturated colour mixed with the photo's
 * own light so the product still reads, streaked like hand-made glass, held in thick dark lead cames. The glass is LIT FROM
 * BEHIND: the window starts dark (unlit glass) and the light comes on from the photo's focus outwards (a growing circle),
 * a slow band of sunlight drifts across it while it is looked at, and its coloured light glows on the stone round it. Every
 * cut is a CLOUD: the lit window dims, the next window is set in dark, and its light comes on again from its focus; no
 * dissolve. The line is painted in dark grisaille on a pale glass label pane in its own lead border under the window
 * (>= 7:1), the *emphasis* in deep ruby glass paint (>= 4.5:1), the kicker small above it on the same pane. 9:16: window,
 * label and words inside 288-1248 px for the words; square: window on top, label under it; wide: window left, label right.
 * Deterministic: a fixed hash for every seed and streak; plain seekable tweens.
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

  /** Stone, lead, label glass and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var stone = mixH(mixH(dark, "#5a554e", 0.55), "#000000", 0.25); for (var i = 0; i < 8 && lum(stone) > 0.05; i++) stone = mixH(stone, "#000000", 0.2);
    var lead = mixH(dark, "#141414", 0.7);
    var label = mixH(mixH(light, "#f2e3bf", 0.55), "#ffffff", 0.1); for (var j = 0; j < 8 && lum(label) < 0.7; j++) label = mixH(label, "#fffaf0", 0.3);
    var word = mixH(dark, "#2b1a0e", 0.5); for (var q = 0; q < 10 && con(word, label) < 7; q++) word = mixH(word, "#000000", 0.25);
    var emph = mixH(a, "#8a1424", 0.45); for (var e = 0; e < 14 && con(emph, label) < 4.5; e++) emph = mixH(emph, "#3a0008", 0.18);
    var sun = mixH("#fff1cf", a, 0.12);
    // the window's own tints for nearly grey glass: the accent, a cool cathedral blue and a pale opal, all softened
    var tints = [mixH(a, "#ffffff", 0.35), mixH(mixH(a, "#2f6fae", 0.75), "#ffffff", 0.3), mixH(light, "#f3e6c8", 0.6), mixH(mixH(a, "#4f8a5b", 0.7), "#ffffff", 0.3)];
    return { stone: stone, lead: lead, label: label, word: word, emph: emph, sun: sun, accent: a, tints: tints };
  }

  /** The wall's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      // the window may rise above the safe band (no words there); the label and its words sit inside 288-1248 px
      L.win = { x: 0.07 * W, y: 0.07 * H, w: 0.86 * W, h: 0.445 * H };
      L.lab = { x: 0.05 * W, y: 0.532 * H, w: 0.9 * W, h: 0.118 * H };
      L.kick = { x: 0.1 * W, y: 0.539 * H, w: 0.8 * W, h: 0.024 * H };
      L.line = { x: 0.08 * W, y: 0.566 * H, w: 0.84 * W, h: 0.078 * H };
      L.stLab = { x: 0.13 * W, y: 0.17 * H, w: 0.74 * W, h: 0.25 * H };
    } else if (W < H * 1.3) {
      L.win = { x: 0.1 * W, y: 0.045 * H, w: 0.8 * W, h: 0.6 * H };
      L.lab = { x: 0.06 * W, y: 0.68 * H, w: 0.88 * W, h: 0.27 * H };
      L.kick = { x: 0.1 * W, y: 0.7 * H, w: 0.8 * W, h: 0.05 * H };
      L.line = { x: 0.09 * W, y: 0.755 * H, w: 0.82 * W, h: 0.17 * H };
      L.stLab = { x: 0.17 * W, y: 0.17 * H, w: 0.66 * W, h: 0.35 * H };
      L.stack = true;
    } else {
      L.win = { x: 0.05 * W, y: 0.07 * H, w: 0.5 * W, h: 0.86 * H };
      L.lab = { x: 0.6 * W, y: 0.22 * H, w: 0.36 * W, h: 0.56 * H };
      L.kick = { x: 0.63 * W, y: 0.26 * H, w: 0.3 * W, h: 0.06 * H };
      L.line = { x: 0.63 * W, y: 0.34 * H, w: 0.3 * W, h: 0.4 * H };
      L.stLab = { x: 0.09 * W, y: 0.3 * H, w: 0.42 * W, h: 0.4 * H };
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

  /** The panes: seeds on a jittered grid of `cols` columns over a w x h box; small panes round the focus (fx, fy, 0..1),
   *  big ones (every other seed kept) away from it, as a glazier cuts the detail small. Pure (tests). */
  function seeds(w, h, cols, s, fx, fy) {
    var g = w / cols, rows = Math.max(2, Math.round(h / g)), gy = h / rows, out = [], n = 0;
    var cx = (fx == null ? 0.5 : fx) * w, cy = (fy == null ? 0.5 : fy) * h, rx = 0.32 * w, ry = 0.34 * h;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var x = (i + 0.15 + 0.7 * hash(i, j, s)) * g, y = (j + 0.15 + 0.7 * hash(i, j, s + 9)) * gy, dx = (x - cx) / rx, dy = (y - cy) / ry;
      var keep = dx * dx + dy * dy < 1 || (i % 2 === 0 && j % 2 === 0);
      out.push(keep ? { i: i, j: j, x: x, y: y } : null); if (keep) n++;
    }
    return { g: g, gy: gy, cols: cols, rows: rows, pts: out, n: n };
  }

  /** Nearest and second-nearest seed for a point (5x5 cells). Pure (tests). */
  function nearest(S, x, y) {
    var ci = Math.floor(x / S.g), cj = Math.floor(y / S.gy), d1 = 1e9, d2 = 1e9, id = 0;
    for (var dj = -2; dj <= 2; dj++) for (var di = -2; di <= 2; di++) {
      var i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= S.cols || j >= S.rows) continue;
      var p = S.pts[j * S.cols + i]; if (!p) continue;
      var dx = p.x - x, dy = p.y - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = j * S.cols + i; } else if (d < d2) d2 = d;
    }
    return { id: id, d1: d1, d2: d2 };
  }

  /** One glass colour from a pane's mean colour: more saturated, lifted towards lit glass; a nearly grey pane takes one of
   *  the window's tints (`tint`, rgb) instead, as cathedral glass is never plain grey. Pure (tests). */
  function glass(r, g, b, tint) {
    var y = 0.3 * r + 0.59 * g + 0.11 * b, k = 1.75, sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (tint && sat < 40) { var t = 0.55 * (1 - sat / 40); r += (tint[0] - r) * t; g += (tint[1] - g) * t; b += (tint[2] - b) * t; y = 0.3 * r + 0.59 * g + 0.11 * b; }
    var c = [y + (r - y) * k, y + (g - y) * k, y + (b - y) * k].map(function (v) { return clamp(v, 0, 255); });
    var lift = 0.55 + 0.45 * clamp(y / 255, 0, 1);
    return c.map(function (v) { return clamp(v * (0.75 + 0.5 * lift) + 18, 0, 255); });
  }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.18)));
    return best;
  }

  /** One window of glass painted into a canvas (half the window's size); false when there is no picture to read. */
  function paintGlass(cv, img, P, fx, fy, seed) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
      if (!img || !img.naturalWidth) return false;
      var sm = document.createElement("canvas"); sm.width = w; sm.height = h;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), cw = w / s, ch = h / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      sc.filter = "blur(1px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, w, h); sc.filter = "none";
      var d = sc.getImageData(0, 0, w, h).data, S = seeds(w, h, 18, seed, 0.5, 0.5), n = S.pts.length, tints = P.tints.map(rgb);
      var sum = new Float32Array(n * 4), ids = new Int32Array(w * h), gap = new Float32Array(w * h);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var q = nearest(S, x, y), o = y * w + x; ids[o] = q.id; gap[o] = q.d2 - q.d1;
        sum[q.id * 4] += d[o * 4]; sum[q.id * 4 + 1] += d[o * 4 + 1]; sum[q.id * 4 + 2] += d[o * 4 + 2]; sum[q.id * 4 + 3] += 1;
      }
      // grisaille: the glass painter traces the photo's own outlines in dark paint on the panes (blurred Sobel edges
      // above their 84th percentile), so a thin subject (a frame, a handle) still reads through the lead
      var Yv = new Float32Array(w * h), Tr = new Float32Array(w * h);
      for (var pp = 0; pp < w * h; pp++) Yv[pp] = 0.3 * d[pp * 4] + 0.59 * d[pp * 4 + 1] + 0.11 * d[pp * 4 + 2];
      for (var y3 = 1; y3 < h - 1; y3++) for (var x3 = 1; x3 < w - 1; x3++) {
        var q3 = y3 * w + x3, gx = Yv[q3 + 1] - Yv[q3 - 1] + 0.5 * (Yv[q3 - w + 1] - Yv[q3 - w - 1] + Yv[q3 + w + 1] - Yv[q3 + w - 1]), gy = Yv[q3 + w] - Yv[q3 - w] + 0.5 * (Yv[q3 + w - 1] - Yv[q3 - w - 1] + Yv[q3 + w + 1] - Yv[q3 - w + 1]);
        Tr[q3] = Math.sqrt(gx * gx + gy * gy);
      }
      var srt = Array.from(Tr.filter(function (v, ix) { return ix % 5 === 0; })).sort(function (a, b) { return a - b; }), lo = srt[Math.floor(srt.length * 0.84)], hi = srt[Math.floor(srt.length * 0.97)];
      var col = new Float32Array(n * 3);
      for (var c = 0; c < n; c++) { var m = Math.max(1, sum[c * 4 + 3]), gl = glass(sum[c * 4] / m, sum[c * 4 + 1] / m, sum[c * 4 + 2] / m, tints[Math.floor(hash(c, 5, seed) * tints.length) % tints.length]); col[c * 3] = gl[0]; col[c * 3 + 1] = gl[1]; col[c * 3 + 2] = gl[2]; }
      var im = ctx.createImageData(w, h), O = im.data, Ld = rgb(P.lead), leadW = Math.max(1.6, w / 260), ang = hash(seed, 3, 1) * Math.PI;
      var ca = Math.cos(ang), sa = Math.sin(ang), border = Math.max(3, w / 120);
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var p = yy * w + xx, oo = p * 4, edge = Math.min(xx, yy, w - 1 - xx, h - 1 - yy);
        if (gap[p] < leadW || edge < border) {
          // the lead came: dark, with a faint highlight along its middle
          var hl = edge < border ? 0 : Math.max(0, 1 - gap[p] / (leadW * 0.5)) * 18;
          O[oo] = Ld[0] + hl; O[oo + 1] = Ld[1] + hl; O[oo + 2] = Ld[2] + hl; O[oo + 3] = 255; continue;
        }
        var id = ids[p], u = xx * ca + yy * sa, v = -xx * sa + yy * ca;
        // hand-made glass: long streaks along one direction, seeds and a darker rim where the glass meets the lead
        var streak = 0.9 + 0.16 * noise(u * 0.012 + id * 3.1, v * 0.16, seed + 2) + 0.05 * (hash(xx >> 1, yy >> 1, seed + id) - 0.5);
        var rim = 0.72 + 0.28 * clamp((gap[p] - leadW) / (leadW * 2.5), 0, 1);
        var pr = d[oo], pg = d[oo + 1], pb = d[oo + 2], paint = 1 - 0.72 * clamp((Tr[p] - lo) / Math.max(1, hi - lo), 0, 1);
        rim *= paint;
        for (var ch2 = 0; ch2 < 3; ch2++) {
          var photo = [pr, pg, pb][ch2], g2 = col[id * 3 + ch2];
          O[oo + ch2] = clamp((g2 * 0.55 + photo * 0.45 * 1.08) * streak * rim, 0, 255);
        }
        O[oo + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** A quarry window for a words-only beat: diamond panes of pale tinted glass in lead, painted once (half scale). */
  function paintQuarry(cv, P, seed) {
    var w = cv.width, h = cv.height, ctx = cv.getContext("2d"), im = ctx.createImageData(w, h), O = im.data, Ld = rgb(P.lead), T = P.tints.map(rgb);
    var q = w / 7, lw = Math.max(1.4, w / 240), border = Math.max(3, w / 120);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var a = (x + y) / q, b = (x - y) / q, fa = a - Math.floor(a), fb = b - Math.floor(b), o = (y * w + x) * 4, edge = Math.min(x, y, w - 1 - x, h - 1 - y);
      var dl = Math.min(fa, 1 - fa, fb, 1 - fb) * q;
      if (dl < lw || edge < border) { O[o] = Ld[0]; O[o + 1] = Ld[1]; O[o + 2] = Ld[2]; O[o + 3] = 255; continue; }
      var t = T[Math.floor(hash(Math.floor(a), Math.floor(b), seed) * 9) % 3 === 0 ? 0 : 2], v = 0.92 + 0.12 * hash(x >> 2, y >> 2, seed);
      O[o] = t[0] * v; O[o + 1] = t[1] * v; O[o + 2] = t[2] * v; O[o + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  }

  /** The stone wall: big ashlar blocks with mortar and grain, painted once. */
  function paintStone(cv, P, u) {
    var W = cv.width, H = cv.height, ctx = cv.getContext("2d"), im = ctx.createImageData(W, H), O = im.data, St = rgb(P.stone);
    var bh = 9 * u, bw = 16 * u;
    for (var y = 0; y < H; y++) {
      var row = Math.floor(y / bh), off = (row % 2) * bw * 0.5, ry = y - row * bh;
      for (var x = 0; x < W; x++) {
        var col = Math.floor((x + off) / bw), rx = x + off - col * bw, mortar = ry < 0.35 * u || rx < 0.35 * u;
        var tone = mortar ? 0.6 : 0.88 + 0.22 * hash(col, row, 4) + 0.12 * (noise(x * 0.03, y * 0.03, 6) - 0.5) + 0.06 * (hash(x, y, 7) - 0.5);
        var o = (y * W + x) * 4; O[o] = St[0] * tone; O[o + 1] = St[1] * tone; O[o + 2] = St[2] * tone; O[o + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.stone }, "leadedfx");
    host.setAttribute("data-why", "the whole video one stone wall with one window; each photo cut into lit panes of coloured glass in lead, every cut a cloud passing and the light coming on again");
    var wall = document.createElement("canvas"); wall.width = Math.round(W / 2); wall.height = Math.round(H / 2);
    Object.assign(wall.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) }); host.appendChild(wall);
    try { paintStone(wall, P, u / 2); } catch (e) { /* the plain stone colour stays */ }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var Wn = L.win;
    // the window's stone surround (deep reveal, shadow inside) stays put; the glass changes inside it
    div(host, { left: px(Wn.x - 1.6 * u), top: px(Wn.y - 1.6 * u), width: px(Wn.w + 3.2 * u), height: px(Wn.h + 3.2 * u), zIndex: 2, background: P.stone, boxShadow: "0 0 0 " + px(0.5 * u) + " rgba(0,0,0,0.45), inset 0 0 " + px(2 * u) + " rgba(0,0,0,0.7)", filter: "brightness(1.18)" });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one window of lit glass cut from the photo; its light comes on from the focus" : "a words-only beat: one big painted glass label on the wall");
      // the layer is set in (dark) just before its beat; the one before is hidden once covered
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.16);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext - 0.02);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      if (photo) {
        var win = div(layer, { left: px(Wn.x), top: px(Wn.y), width: px(Wn.w), height: px(Wn.h), overflow: "hidden", background: P.lead });
        var cv = document.createElement("canvas"); cv.width = Math.round(Wn.w / 2); cv.height = Math.round(Wn.h / 2);
        var cvCss = { position: "absolute", left: "0", top: "0", width: px(Wn.w), height: px(Wn.h), transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" };
        Object.assign(cv.style, cvCss);
        var dim = document.createElement("canvas"); dim.width = cv.width; dim.height = cv.height; Object.assign(dim.style, cvCss, { filter: "brightness(0.28) saturate(0.7)" });
        // the coloured light it throws on the stone round it
        var spill = document.createElement("canvas"); spill.width = 64; spill.height = Math.max(16, Math.round(64 * Wn.h / Wn.w));
        Object.assign(spill.style, { position: "absolute", left: px(Wn.x - 6 * u), top: px(Wn.y - 6 * u), width: px(Wn.w + 12 * u), height: px(Wn.h + 12 * u), mixBlendMode: "screen", zIndex: 0 });
        layer.insertBefore(spill, win);
        win.appendChild(dim); win.appendChild(cv);
        var img = el("bi" + i);
        (function (cv, dim, spill, img, fx, fy, seed) {
          var go = function () {
            if (!paintGlass(cv, img, P, fx, fy, seed)) return;
            try { dim.getContext("2d").drawImage(cv, 0, 0); var sx = spill.getContext("2d"); sx.filter = "blur(3px)"; sx.drawImage(cv, 4, 4, spill.width - 8, spill.height - 8); sx.filter = "none"; } catch (e) { /* no spill */ }
          };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, dim, spill, img, fx, fy, 13 + k * 7);
        // the light comes on from the focus outwards (a circle growing over the lit copy)
        var R = Math.sqrt(Wn.w * Wn.w + Wn.h * Wn.h), cx = fx * Wn.w, cy = fy * Wn.h, st = { r: k === 0 ? 0.7 : 0 };
        var setR = function () { cv.style.clipPath = st.r >= 1 ? "none" : "circle(" + px(st.r * R) + " at " + px(cx) + " " + px(cy) + ")"; spill.style.opacity = (0.5 * st.r).toFixed(3); };
        setR();
        tl.to(st, { r: 1, duration: k === 0 ? 0.4 : 0.8, ease: "power2.out", immediateRender: false, onUpdate: setR }, k === 0 ? 0 : t0 - 0.05);
        if (tNext != null) {
          // a cloud: the light goes before the cut
          var out = { r: 1 };
          tl.to(out, { r: 0, duration: 0.3, ease: "power1.in", immediateRender: false, onUpdate: function () { cv.style.opacity = (0.08 + 0.92 * out.r).toFixed(3); spill.style.opacity = (0.5 * out.r).toFixed(3); } }, tNext - 0.46);
        }
        // a band of sunlight drifting across the glass, and the glass settling closer
        var sun = div(win, { left: px(-0.6 * Wn.w), top: px(-0.2 * Wn.h), width: px(0.6 * Wn.w), height: px(1.4 * Wn.h), background: "linear-gradient(90deg, rgba(0,0,0,0) 0%, " + P.sun + "55 50%, rgba(0,0,0,0) 100%)", transform: "rotate(14deg)", mixBlendMode: "screen" });
        tl.fromTo(sun, { x: 0 }, { x: 1.9 * Wn.w, duration: Math.max(0.8, tEnd - t0), ease: "none", immediateRender: k === 0 }, t0);
        tl.fromTo([cv, dim], { scale: 1.0 }, { scale: 1.03, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      if (!photo) {
        // a words-only beat: the window glazed in plain quarries, the inscription set into it on its own pane
        var qw = div(layer, { left: px(Wn.x), top: px(Wn.y), width: px(Wn.w), height: px(Wn.h), overflow: "hidden", background: P.lead });
        var qc = document.createElement("canvas"); qc.width = Math.round(Wn.w / 2); qc.height = Math.round(Wn.h / 2);
        Object.assign(qc.style, { position: "absolute", left: "0", top: "0", width: px(Wn.w), height: px(Wn.h) }); qw.appendChild(qc);
        try { paintQuarry(qc, P, 29 + k); } catch (e) { /* lead colour stays */ }
        var qs = div(qw, { left: px(-0.6 * Wn.w), top: px(-0.2 * Wn.h), width: px(0.6 * Wn.w), height: px(1.4 * Wn.h), background: "linear-gradient(90deg, rgba(0,0,0,0) 0%, " + P.sun + "55 50%, rgba(0,0,0,0) 100%)", transform: "rotate(14deg)", mixBlendMode: "screen" });
        tl.fromTo(qs, { x: 0 }, { x: 1.9 * Wn.w, duration: Math.max(0.8, tEnd - t0), ease: "none", immediateRender: k === 0 }, t0);
        tl.fromTo(qw, { opacity: 0.35 }, { opacity: 1, duration: 0.6, ease: "power2.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 - 0.05);
      }
      if (line || (kick && photo)) {
        var LB = photo ? L.lab : L.stLab;
        var lab = div(layer, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), zIndex: 5, background: "linear-gradient(180deg, " + mixH(P.label, "#ffffff", 0.25) + ", " + P.label + " 55%, " + mixH(P.label, P.stone, 0.12) + ")", boxShadow: "inset 0 0 0 " + px(0.75 * u) + " " + P.lead + ", inset 0 0 " + px(2.2 * u) + " rgba(90,60,20,0.25), 0 0 " + px(2.5 * u) + " " + P.sun + "33" });
        lab.setAttribute("data-why", "the words painted in grisaille on a pale glass label in its own lead");
        if (kick && photo) {
          var KB = L.kick, kc = div(layer, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start", zIndex: 6 });
          var kt = div(kc, { color: P.word, fontSize: px(Math.max(28, Math.min(KB.h * 0.78, 3 * u))) }, "leadkick");
          kt.textContent = kick;
        }
        if (line) {
          var TB = photo ? L.line : { x: LB.x + 0.06 * LB.w, y: LB.y + 0.1 * LB.h, w: 0.88 * LB.w, h: 0.8 * LB.h }, al = L.tall || L.stack || !photo ? "center" : "left";
          var lb = div(layer, { left: px(TB.x), top: px(TB.y), width: px(TB.w), height: px(TB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 6 });
          var fs = fit(line, TB.w, TB.h, (photo ? (L.tall || L.stack ? 7 : 6) : 11) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
          var tx = div(lb, { fontSize: px(fs), color: P.word, textAlign: al }, "leadline");
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.emph; c.style.whiteSpace = "nowrap"; tx.appendChild(c); }
            else tx.appendChild(document.createTextNode(seg));
          });
          for (var t2 = 0; t2 < 12 && (tx.offsetHeight > TB.h || tx.scrollWidth > TB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
          // the paint is laid on: the words come up out of the glass as the light reaches them
          if (k > 0) tx.style.opacity = "0";
          if (k > 0) tl.fromTo(tx, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out", immediateRender: false }, t0 + 0.12);
        }
        tl.fromTo(lab, { scale: 1 }, { scale: photo ? 1.0 : 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        if (!photo) tl.fromTo(lb, { scale: 1 }, { scale: 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
  }

  G.PulseLeaded = { build: build, palette: palette, layout: layout, hash: hash, seeds: seeds, nearest: nearest, glass: glass, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseLeaded;
})(typeof window !== "undefined" ? window : globalThis);
