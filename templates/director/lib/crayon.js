/*
 * Pulse Look part "crayon" (Video styles plan section 6.3, photo treatments: "crayon" [B]; after the general craft of
 * wax crayon on construction paper, ideas only; every stroke computed by us in canvas from the owner's photo).
 *
 * data.lookWorld = "crayon" (set by a Look's `world: "crayon"`, e.g. look.crayon). The whole video is a sketch pad of
 * light coloured paper (the brand's light tone with a little of its accent, a fixed paper tooth). Each photo beat the
 * owner's photo (cover crop at the focus) is DRAWN once at build in wax crayon: its colours reduced to five crayons of
 * its own (k-means, seeded from its light percentiles, a little more saturated), each region filled with short hatched
 * strokes at that crayon's own angle, wax skipping the paper's valleys (the tooth shows through), then a dark crayon
 * outline scribbled along the edges of its light. Laid outline first (stepped left-to-right wipe at 12 steps a second),
 * then the crayons dark to light; the drawing jitters a pixel on twos (hand-made life). Every cut the sheet FLIPS UP
 * off the pad (2-D squash, no 3-D) and the next sheet is under it. The line is written in the head font in the darkest
 * crayon on the paper (>= 7:1) with the wax tooth, the *emphasis* in the accent crayon with a scribbled underline; the
 * kicker on a torn strip of masking tape. 9:16: kicker, drawing and line inside 288-1248 px; square/wide: drawing left,
 * words right. Deterministic: a fixed hash for every stroke and the tooth; plain seekable tweens.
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

  /** Paper, word and tape colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) > lum(k) ? g : k;
    var paper = mixH(mixH(light, "#f4ecdc", 0.45), a, 0.1); for (var p = 0; p < 6 && lum(paper) < 0.62; p++) paper = mixH(paper, "#ffffff", 0.25);
    var word = mixH(dark, "#1b1410", 0.3); for (var i = 0; i < 8 && con(word, paper) < 7; i++) word = mixH(word, "#000000", 0.25);
    var emph = mixH(a, "#000000", 0.1); for (var j = 0; j < 14 && con(emph, paper) < 4.5; j++) emph = mixH(emph, "#000000", 0.1);
    return { paper: paper, paperLo: mixH(paper, "#7a6a55", 0.22), word: word, emph: emph, under: a, tape: mixH("#efe2b8", paper, 0.25), tapeInk: word, line: mixH(dark, "#000000", 0.35), desk: mixH(dark, "#000000", 0.25) };
  }

  /** The pad's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.sheet = { x: 0.04 * W, y: 0.11 * H, w: 0.92 * W, h: 0.65 * H };
      L.kick = { x: 0.3 * W, y: 0.152 * H, w: 0.4 * W, h: 0.032 * H };
      L.pic = { x: 0.09 * W, y: 0.196 * H, w: 0.82 * W, h: 0.34 * H };
      L.line = { x: 0.08 * W, y: 0.545 * H, w: 0.84 * W, h: 0.1 * H };
      L.stLine = { x: 0.1 * W, y: 0.3 * H, w: 0.8 * W, h: 0.3 * H };
    } else if (W < H * 1.3) {
      // square: the drawing across the top of the sheet, the words under it
      L.sheet = { x: 0.03 * W, y: 0.03 * H, w: 0.94 * W, h: 0.94 * H };
      L.kick = { x: 0.3 * W, y: 0.055 * H, w: 0.4 * W, h: 0.055 * H };
      L.pic = { x: 0.08 * W, y: 0.12 * H, w: 0.84 * W, h: 0.5 * H };
      L.line = { x: 0.07 * W, y: 0.65 * H, w: 0.86 * W, h: 0.25 * H };
      L.stLine = { x: 0.1 * W, y: 0.22 * H, w: 0.8 * W, h: 0.56 * H };
      L.stack = true;
    } else {
      L.sheet = { x: 0.03 * W, y: 0.04 * H, w: 0.94 * W, h: 0.92 * H };
      L.pic = { x: 0.07 * W, y: 0.1 * H, w: 0.5 * W, h: 0.8 * H };
      L.kick = { x: 0.61 * W, y: 0.26 * H, w: 0.3 * W, h: 0.06 * H };
      L.line = { x: 0.61 * W, y: 0.35 * H, w: 0.33 * W, h: 0.4 * H };
      L.stLine = { x: 0.12 * W, y: 0.22 * H, w: 0.76 * W, h: 0.56 * H };
    }
    return L;
  }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  /** The paper's tooth 0..1 at a pixel (wax catches where it is high). Pure (tests). */
  function tooth(x, y) { return 0.6 * noise(x * 0.45, y * 0.45) + 0.4 * noise(x * 1.2 + 7, y * 1.2); }

  /** Five crayons from a photo's pixels: k-means seeded from light percentiles, darkest first. Pure (tests). */
  function crayons(px3, k) {
    k = k || 5;
    var n = px3.length / 3, idx = [];
    for (var i = 0; i < n; i++) idx.push(i);
    var L = function (i) { return 0.3 * px3[i * 3] + 0.59 * px3[i * 3 + 1] + 0.11 * px3[i * 3 + 2]; };
    idx.sort(function (a, b) { return L(a) - L(b); });
    var C = []; for (var c = 0; c < k; c++) { var s = idx[Math.floor(((c + 0.5) / k) * (n - 1))]; C.push([px3[s * 3], px3[s * 3 + 1], px3[s * 3 + 2]]); }
    var lab = new Uint8Array(n);
    for (var it = 0; it < 8; it++) {
      var sum = C.map(function () { return [0, 0, 0, 0]; });
      for (var p = 0; p < n; p++) {
        var best = 0, bd = 1e12;
        for (var q = 0; q < k; q++) { var dr = px3[p * 3] - C[q][0], dg = px3[p * 3 + 1] - C[q][1], db = px3[p * 3 + 2] - C[q][2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = q; } }
        lab[p] = best; sum[best][0] += px3[p * 3]; sum[best][1] += px3[p * 3 + 1]; sum[best][2] += px3[p * 3 + 2]; sum[best][3]++;
      }
      for (var q2 = 0; q2 < k; q2++) if (sum[q2][3]) C[q2] = [sum[q2][0] / sum[q2][3], sum[q2][1] / sum[q2][3], sum[q2][2] / sum[q2][3]];
    }
    var order = C.map(function (c, i) { return i; }).sort(function (a, b) { var la = 0.3 * C[a][0] + 0.59 * C[a][1] + 0.11 * C[a][2], lb = 0.3 * C[b][0] + 0.59 * C[b][1] + 0.11 * C[b][2]; return la - lb; });
    var rank = new Uint8Array(k); order.forEach(function (o, r) { rank[o] = r; });
    for (var z = 0; z < n; z++) lab[z] = rank[lab[z]];
    return { colors: order.map(function (o) { return C[o]; }), labels: lab };
  }
  /** A crayon's colour: a little more saturated than the photo's own. Pure (tests). */
  function waxy(c) { var m = (c[0] + c[1] + c[2]) / 3; return toHex(m + (c[0] - m) * 1.35, m + (c[1] - m) * 1.35, m + (c[2] - m) * 1.35); }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.16)));
    return best;
  }

  /** When the outline and each crayon go on after the sheet arrives. Pure (tests). */
  function drawTimes(first) { return first ? { outline: -0.5, fill: [-0.3, -0.15, 0, 0.1, 0.2] } : { outline: -0.38, fill: [0.0, 0.16, 0.32, 0.48, 0.62] }; }

  /** The tooth as a mask image (a data URL), painted once. */
  function toothMask(size) {
    var c = document.createElement("canvas"); c.width = size; c.height = size;
    var x = c.getContext("2d"), im = x.createImageData(size, size), D = im.data;
    for (var y = 0; y < size; y++) for (var xx = 0; xx < size; xx++) { var t = tooth(xx, y), o = (y * size + xx) * 4; D[o] = D[o + 1] = D[o + 2] = 0; D[o + 3] = t > 0.36 ? 255 : Math.round(255 * clamp((t - 0.26) / 0.1, 0, 1)); }
    x.putImageData(im, 0, 0);
    return c.toDataURL();
  }

  /** The photo drawn in crayon into layers: outline + five fills. */
  function paintCrayon(layers, img, P, fx, fy, seed) {
    try {
      var w = layers[0].width, h = layers[0].height;
      if (!img.naturalWidth) return false;
      var sw = 84, sh = Math.max(40, Math.round(120 * h / w));
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(sw / iw, sh / ih), cw = sw / s, ch = sh / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      sc.filter = "blur(1.2px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, sw, sh); sc.filter = "none";
      var d = sc.getImageData(0, 0, sw, sh).data, N = sw * sh, P3 = new Float32Array(N * 3), V = new Float32Array(N);
      for (var p = 0; p < N; p++) { P3[p * 3] = d[p * 4]; P3[p * 3 + 1] = d[p * 4 + 1]; P3[p * 3 + 2] = d[p * 4 + 2]; V[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2]; }
      var K = crayons(P3, 5), cell = w / sw;
      var angles = [0.78, -0.62, 1.2, 0.25, -1.05];
      for (var c = 0; c < 5; c++) {
        var ctx = layers[c + 1].getContext("2d"), col = waxy(K.colors[c]);
        if (c === 4 && lum(col) > lum(P.paper) * 0.92) continue; // the lightest crayon is the paper itself
        ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.globalAlpha = 0.72;
        var a = angles[c], ca = Math.cos(a), sa = Math.sin(a), len = cell * 3.2;
        for (var yy = 0; yy < sh; yy++) for (var xx = 0; xx < sw; xx++) {
          if (K.labels[yy * sw + xx] !== c) continue;
          for (var m = 0; m < 2; m++) {
            var jx = (hash(xx, yy, seed + m) - 0.5) * cell, jy = (hash(yy, xx, seed + m + 9) - 0.5) * cell, cx = (xx + 0.5) * cell + jx, cy = (yy + 0.5) * cell + jy;
            var ll = len * (0.7 + 0.5 * hash(xx + m, yy, seed + 4)), aa = a + (hash(xx, yy + m, seed + 2) - 0.5) * 0.35;
            ctx.lineWidth = cell * (0.3 + 0.16 * hash(xx, yy, seed + 7 + m));
            ctx.beginPath(); ctx.moveTo(cx - Math.cos(aa) * ll / 2, cy - Math.sin(aa) * ll / 2); ctx.lineTo(cx + Math.cos(aa) * ll / 2, cy + Math.sin(aa) * ll / 2); ctx.stroke();
          }
        }
      }
      // the outline: short dark strokes along the edges of the photo's light (Sobel), following the edge
      var oc = layers[0].getContext("2d"); oc.strokeStyle = P.line; oc.lineCap = "round"; oc.globalAlpha = 0.9;
      var mags = [];
      for (var y2 = 1; y2 < sh - 1; y2++) for (var x2 = 1; x2 < sw - 1; x2++) {
        var o = y2 * sw + x2, gx = V[o + 1 - sw] + 2 * V[o + 1] + V[o + 1 + sw] - V[o - 1 - sw] - 2 * V[o - 1] - V[o - 1 + sw], gy = V[o + sw - 1] + 2 * V[o + sw] + V[o + sw + 1] - V[o - sw - 1] - 2 * V[o - sw] - V[o - sw + 1];
        mags.push(Math.hypot(gx, gy));
      }
      var sorted = mags.slice().sort(function (a, b) { return a - b; }), thr = Math.max(60, sorted[Math.floor(sorted.length * 0.86)]);
      for (var y3 = 1; y3 < sh - 1; y3++) for (var x3 = 1; x3 < sw - 1; x3++) {
        var o3 = y3 * sw + x3, gx3 = V[o3 + 1] - V[o3 - 1], gy3 = V[o3 + sw] - V[o3 - sw], mg = mags[(y3 - 1) * (sw - 2) + (x3 - 1)];
        if (mg < thr || hash(x3, y3, seed + 21) < 0.25) continue;
        var ta = Math.atan2(gy3, gx3) + Math.PI / 2, l2 = cell * (1.6 + hash(x3, y3, seed + 22)), cx3 = (x3 + 0.5) * cell, cy3 = (y3 + 0.5) * cell;
        oc.lineWidth = cell * (0.42 + 0.3 * clamp((mg - thr) / thr, 0, 1));
        oc.beginPath(); oc.moveTo(cx3 - Math.cos(ta) * l2 / 2, cy3 - Math.sin(ta) * l2 / 2); oc.lineTo(cx3 + Math.cos(ta) * l2 / 2, cy3 + Math.sin(ta) * l2 / 2); oc.stroke();
      }
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "radial-gradient(130% 100% at 50% 30%, " + mixH(P.desk, "#ffffff", 0.06) + ", " + P.desk + ")" }, "crayfx");
    host.setAttribute("data-why", "the whole video on a sketch pad; each photo drawn in wax crayon, outline first, and every cut the sheet flips up off the pad");
    var mask = null; try { mask = toothMask(256); } catch (e) { mask = null; }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var SH = L.sheet, pad = Math.max(4, 0.45 * u);
    // the pad under the sheets: a few sheet edges and a cardboard back
    for (var e = 3; e >= 1; e--) div(host, { left: px(SH.x + e * pad * 0.6), top: px(SH.y + e * pad), width: px(SH.w), height: px(SH.h), background: mixH(P.paper, "#000000", 0.08 + e * 0.05), borderRadius: px(0.6 * u) });
    var n = shown.length;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      // sheets stack with the first on top; each flips up off the pad at its cut
      var sheet = div(host, { left: px(SH.x), top: px(SH.y), width: px(SH.w), height: px(SH.h), zIndex: 2 + (n - k), background: P.paper, borderRadius: px(0.6 * u), overflow: "hidden", transformOrigin: "50% 0%", boxShadow: "0 " + px(0.6 * u) + " " + px(1.6 * u) + " rgba(0,0,0,0.35)" });
      sheet.setAttribute("data-why", "one sheet of the pad; it flips up and away at the cut");
      if (mask) div(sheet, { left: 0, top: 0, width: "100%", height: "100%", background: P.paperLo, WebkitMaskImage: "url(" + mask + ")", maskImage: "url(" + mask + ")", WebkitMaskSize: "256px 256px", maskSize: "256px 256px", opacity: 0.35 });
      var shade = div(sheet, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(180deg, rgba(0,0,0,0.35), rgba(0,0,0,0))", opacity: 0, zIndex: 9 });
      if (tNext != null) {
        tl.to(sheet, { scaleY: 0.06, y: -0.05 * H, rotation: -2.5, duration: 0.42, ease: "power2.in", immediateRender: false }, tNext - 0.42);
        tl.to(shade, { opacity: 1, duration: 0.42, ease: "power2.in", immediateRender: false }, tNext - 0.42);
        tl.set(sheet, { visibility: "hidden" }, tNext + 0.02);
      }
      var rx = function (b2) { return { x: b2.x - SH.x, y: b2.y - SH.y, w: b2.w, h: b2.h }; };
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var FB = rx(L.pic), fw = Math.round(FB.w), fh = Math.round(FB.h);
        var box = div(sheet, { left: px(FB.x), top: px(FB.y), width: px(fw), height: px(fh), zIndex: 3 });
        if (mask) { box.style.webkitMaskImage = "url(" + mask + ")"; box.style.maskImage = "url(" + mask + ")"; box.style.webkitMaskSize = "256px 256px"; box.style.maskSize = "256px 256px"; }
        var layers = [0, 1, 2, 3, 4, 5].map(function (q) { var c = document.createElement("canvas"); c.width = fw; c.height = fh; Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(fw), height: px(fh), zIndex: q === 0 ? 8 : q }); box.appendChild(c); return c; });
        var img = el("bi" + i);
        (function (layers, img, fx, fy, seed) {
          var go = function () { paintCrayon(layers, img, P, fx, fy, seed); };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(layers, img, fx, fy, 3 + k * 5);
        // laid in: the outline wiped on left to right in 12 steps a second, then the crayons dark to light
        var T = drawTimes(k === 0), base = k === 0 ? 0 : t0;
        var wipe = function (node, at, dur) {
          var st = { r: 100 }; node.style.clipPath = "inset(0 100% 0 0)";
          tl.to(st, { r: 0, duration: dur, ease: "steps(" + Math.max(2, Math.round(dur * 12)) + ")", immediateRender: false, onUpdate: function () { node.style.clipPath = "inset(0 " + st.r.toFixed(1) + "% 0 0)"; } }, at);
          if (at < 0) node.style.clipPath = "inset(0 0% 0 0)";
        };
        if (k > 0) { wipe(layers[0], base + T.outline, 0.42); T.fill.forEach(function (ft, q) { wipe(layers[q + 1], base + ft, 0.34); }); }
        else {
          // frame 0: the outline and the dark crayons are on, the light ones go on in the first moments
          [0, 1, 2, 3, 4].forEach(function (q) { layers[q].style.clipPath = "none"; });
          wipe(layers[5], 0.05, 0.34);
        }
        // hand-made life: the drawing shifts by a pixel on twos (stepped, from the timeline)
        var jit = { p: 0 }, dur = Math.max(0.6, (tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4)) - t0);
        tl.to(jit, { p: Math.floor(dur * 12), duration: dur, ease: "none", immediateRender: false, onUpdate: function () { var s = Math.floor(jit.p / 2); box.style.transform = "translate(" + ((hash(s, k, 1) - 0.5) * 2.2).toFixed(1) + "px," + ((hash(k, s, 2) - 0.5) * 2.2).toFixed(1) + "px)"; } }, t0);
      }
      if (kick && photo) {
        var KB = rx(L.kick);
        var kc = div(sheet, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start", zIndex: 5 });
        var tp = div(kc, { position: "relative", padding: px(0.5 * u) + " " + px(2 * u), background: P.tape, color: P.tapeInk, opacity: 0.94, transform: "rotate(-2deg)", clipPath: "polygon(0 8%, 3% 0, 97% 4%, 100% 0, 99% 92%, 96% 100%, 4% 96%, 1% 100%)", fontSize: px(Math.max(28, Math.min(KB.h * 0.62, 3.1 * u))) }, "craykick");
        tp.textContent = kick;
      }
      if (line) {
        var LB = rx(photo ? L.line : L.stLine), al = L.tall || L.stack || !photo ? "center" : "left";
        var lb = div(sheet, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 5 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall || L.stack ? 7.4 : 6.2) : 11) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.word, textAlign: al }, "crayline");
        if (mask) { tx.style.webkitMaskImage = "url(" + mask + ")"; tx.style.maskImage = "url(" + mask + ")"; tx.style.webkitMaskSize = "180px 180px"; tx.style.maskSize = "180px 180px"; }
        var under = null;
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) {
            var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.emph; c.style.whiteSpace = "nowrap"; c.style.position = "relative"; c.style.display = "inline-block";
            var sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("viewBox", "0 0 100 10"); sv.setAttribute("preserveAspectRatio", "none");
            Object.assign(sv.style, { position: "absolute", left: "-4%", width: "108%", bottom: "-0.12em", height: "0.28em", overflow: "visible" });
            var pa = document.createElementNS("http://www.w3.org/2000/svg", "path"); pa.setAttribute("d", "M2 6 C 20 3, 40 8, 60 5 S 90 4, 98 6 M8 8 C 30 6, 55 9, 92 7");
            pa.setAttribute("fill", "none"); pa.setAttribute("stroke", P.under); pa.setAttribute("stroke-width", "2.2"); pa.setAttribute("stroke-linecap", "round"); pa.setAttribute("vector-effect", "non-scaling-stroke"); pa.style.strokeWidth = px(Math.max(4, fs * 0.08));
            sv.appendChild(pa); c.appendChild(sv); tx.appendChild(c); under = pa;
          } else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (under) { var Lp = 300; under.setAttribute("stroke-dasharray", Lp); if (k > 0) { under.setAttribute("stroke-dashoffset", Lp); tl.to(under, { attr: { "stroke-dashoffset": 0 }, duration: 0.4, ease: "steps(5)", immediateRender: false }, t0 + 0.55); } else under.setAttribute("stroke-dashoffset", 0); }
        if (k > 0) { gsap.set(tx, { opacity: 0 }); tl.to(tx, { opacity: 1, duration: 0.25, ease: "steps(3)", immediateRender: false }, t0 - 0.1); }
        // the words drift a touch closer while they are read (a words-only sheet is never a frozen frame)
        var tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
        tl.fromTo(lb, { scale: 1 }, { scale: photo ? 1.025 : 1.06, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
  }

  G.PulseCrayon = { build: build, palette: palette, layout: layout, hash: hash, tooth: tooth, crayons: crayons, waxy: waxy, fit: fit, drawTimes: drawTimes };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseCrayon;
})(typeof window !== "undefined" ? window : globalThis);
