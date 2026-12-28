/*
 * Pulse Look part "opart" (Video styles plan section 6.3: "op art (concentric lines that vibrate round the subject)",
 * framelab_aistudio Dcz70JCOqrM, ideas only; after the general craft of 1960s op-art line paintings: one field of parallel
 * lines that bend; every line computed by us in canvas from the owner's photo).
 *
 * data.lookWorld = "opart" (set by a Look's `world: "opart"`, e.g. look.op-art). The whole video is ONE field of parallel
 * horizontal lines in the brand's darkest tone on a pale ground, edge to edge. Each photo beat the owner's photo (cover
 * crop at the focus point) is not shown as a picture: it BENDS the lines. Where the photo is dark a line is pushed down
 * and swells; where it is light it stays thin and straight, so the picture appears as relief in the one line field and
 * fades out to straight lines at the edges. The lines creep slowly upward the whole time (a quarter of a line spacing a
 * second), so the field seems to vibrate while the picture holds still. Every cut is a MORPH, not a picture change: the
 * bends of one photo flow into the bends of the next (0.9 s), the lines never break. Words sit on one flat paper label
 * with an ink rule and an accent bar; the kicker in spaced capitals in the accent, the *emphasis* in the accent (>= 4.5:1).
 * Words-only beats: the lines swell over one round bulge behind the label. Flash safety: a line edge crosses a pixel at
 * most about once a second (well under 3 a second). Deterministic: one clock tween repaints the field from its time.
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

  /** Ground, ink, accent and label colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(light, "#f7f5f0", 0.6); for (var j = 0; j < 8 && lum(paper) < 0.82; j++) paper = mixH(paper, "#ffffff", 0.3);
    var ink = mixH(dark, "#111214", 0.55); for (var q = 0; q < 10 && con(ink, paper) < 12; q++) ink = mixH(ink, "#000000", 0.3);
    var acc = a; for (var e = 0; e < 14 && con(acc, paper) < 4.5; e++) acc = mixH(acc, ink, 0.12);
    return { paper: paper, ink: ink, accent: acc, label: paper };
  }

  /** The bent region (where the photo lives in the line field), the label and the words, in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.pic = { x: 0, y: 0.04 * H, w: W, h: 0.5 * H };
      L.label = { x: 0.07 * W, y: 0.555 * H, w: 0.86 * W, h: 0.093 * H };
      L.stBox = { x: 0.1 * W, y: 0.26 * H, w: 0.8 * W, h: 0.2 * H };
    } else if (W < H * 1.3) {
      L.pic = { x: 0, y: 0.02 * H, w: W, h: 0.6 * H };
      L.label = { x: 0.08 * W, y: 0.64 * H, w: 0.84 * W, h: 0.31 * H };
      L.stBox = { x: 0.12 * W, y: 0.3 * H, w: 0.76 * W, h: 0.4 * H };
      L.stack = true;
    } else {
      L.pic = { x: 0, y: 0, w: 0.6 * W, h: H };
      L.label = { x: 0.6 * W, y: 0.2 * H, w: 0.36 * W, h: 0.6 * H };
      L.stBox = { x: 0.26 * W, y: 0.28 * H, w: 0.48 * W, h: 0.44 * H };
    }
    var lb = L.label, pad = 2.4 * u;
    L.kick = { x: lb.x + pad + 1.2 * u, y: lb.y + 1.1 * u, w: lb.w - 2 * pad - 1.2 * u, h: Math.max(3 * u, 0.2 * lb.h) };
    L.line = { x: lb.x + pad + 1.2 * u, y: L.kick.y + L.kick.h, w: lb.w - 2 * pad - 1.2 * u, h: lb.y + lb.h - 1.1 * u - (L.kick.y + L.kick.h) };
    L.spacing = Math.max(14, Math.round(Math.min(W, H) / 70));
    return L;
  }

  /** How much of a pixel the line covers: f is the place inside one spacing (0..1), duty the line's share, sp the spacing in px. Pure (tests). */
  function cover(f, duty, sp) {
    f = f - Math.floor(f);
    var e = f < duty ? Math.min(f, duty - f) : -Math.min(f - duty, 1 - f);
    return clamp(e * sp + 0.5, 0, 1);
  }

  /** A soft window: 1 inside the box, falling to 0 over `fe` pixels to its edges. Pure (tests). */
  function feather(x, y, b, fe) {
    var d = Math.min(x - b.x, b.x + b.w - x, y - b.y, b.y + b.h - y);
    if (d <= 0) return 0;
    var t = clamp(d / fe, 0, 1); return t * t * (3 - 2 * t);
  }

  function blurBox(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) { var acc = 0, n = 0; for (var x = -r; x < w + r; x++) { if (x + r < w) { acc += src[y * w + x + r]; n++; } if (x - r - 1 >= 0) { acc -= src[y * w + x - r - 1]; n--; } if (x >= 0 && x < w) tmp[y * w + x] = acc / Math.max(1, n); } }
    for (var x2 = 0; x2 < w; x2++) { var a2 = 0, m = 0; for (var y2 = -r; y2 < h + r; y2++) { if (y2 + r < h) { a2 += tmp[(y2 + r) * w + x2]; m++; } if (y2 - r - 1 >= 0) { a2 -= tmp[(y2 - r - 1) * w + x2]; m--; } if (y2 >= 0 && y2 < h) out[y2 * w + x2] = a2 / Math.max(1, m); } }
    return out;
  }

  /**
   * The bend field of one photo at canvas size (cw x ch): D (shift in line spacings) and U (the line's share of a spacing).
   * `img` null = a round bulge (words-only beats). Returns null when the photo can't be read.
   */
  function field(img, cw, ch, box, fx, fy, sp, res) {
    try {
      var N = cw * ch, D = new Float32Array(N), U = new Float32Array(N), bx = { x: box.x * res, y: box.y * res, w: box.w * res, h: box.h * res };
      var fe = 0.14 * Math.min(bx.w, bx.h);
      if (!img) {
        var cx = cw / 2, cy = 0.42 * ch, R = 0.46 * Math.min(cw, ch * 1.2);
        for (var y0 = 0; y0 < ch; y0++) for (var x0 = 0; x0 < cw; x0++) { var dx = (x0 - cx) / R, dy = (y0 - cy) / R, q = 1 - dx * dx - dy * dy, p = y0 * cw + x0; D[p] = q > 0 ? 1.7 * Math.sqrt(q) : 0; U[p] = 0.5 + (q > 0 ? 0.12 * Math.sqrt(q) : 0); }
        return { D: D, U: U };
      }
      if (!img.naturalWidth) return null;
      var bw = Math.max(2, Math.round(bx.w)), bh = Math.max(2, Math.round(bx.h)), sm = document.createElement("canvas"); sm.width = bw; sm.height = bh;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(bw / iw, bh / ih), cwi = bw / k, chi = bh / k;
      var sx = clamp(fx * iw - cwi / 2, 0, iw - cwi), sy = clamp(fy * ih - chi / 2, 0, ih - chi);
      sc.drawImage(img, sx, sy, cwi, chi, 0, 0, bw, bh);
      var d = sc.getImageData(0, 0, bw, bh).data, Y = new Float32Array(bw * bh);
      for (var i = 0; i < bw * bh; i++) Y[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
      var smp = Array.from(Y.filter(function (v, ix) { return ix % 9 === 0; })).sort(function (a, b) { return a - b; });
      var lo = smp[Math.floor(smp.length * 0.03)], span = Math.max(24, smp[Math.floor(smp.length * 0.97)] - lo);
      // smooth over about half a line spacing so a bend reads as a shape, not as noise
      var Yb = blurBox(Y, bw, bh, Math.max(4, Math.round(sp * res * 3)));
      Y = blurBox(Y, bw, bh, Math.max(1, Math.round(sp * res * 0.5)));
      // local contrast (an unsharp pass) so the subject's shape survives the lines
      for (var z = 0; z < bw * bh; z++) Y[z] = Y[z] + 0.9 * (Y[z] - Yb[z]);
      var ox = Math.round(bx.x), oy = Math.round(bx.y);
      for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) {
        var p2 = yy * cw + xx, wgt = feather(xx + 0.5, yy + 0.5, bx, fe);
        if (wgt <= 0) { U[p2] = 0.5; continue; }
        var lx = clamp(xx - ox, 0, bw - 1), ly = clamp(yy - oy, 0, bh - 1), t = clamp((Y[ly * bw + lx] - lo) / span, 0, 1), v = Math.pow(1 - t, 1.1);
        D[p2] = wgt * 0.7 * v;
        U[p2] = 0.5 + wgt * (0.05 + 0.88 * v - 0.5);
      }
      return { D: D, U: U };
    } catch (e) { return null; }
  }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.2)));
    return best;
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), sp = L.spacing;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "opartx");
    host.setAttribute("data-why", "the whole video one field of parallel lines; each photo bends the lines and every cut morphs one photo's bends into the next");
    // the line field is painted at 3/4 size (crisp enough at phone size, a third of the work) and scaled up
    var res = 0.75, cw = Math.round(W * res), ch = Math.round(H * res), spr = sp * res;
    var cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
    Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H), zIndex: 1 });
    host.appendChild(cv);
    var ctx = cv.getContext("2d"), im = ctx.createImageData(cw, ch), buf = new Uint32Array(im.data.buffer);
    var Pi = rgb(P.paper), Ki = rgb(P.ink), LUT = new Uint32Array(257);
    for (var c = 0; c <= 256; c++) { var t = c / 256; LUT[c] = (255 << 24) | (Math.round(Pi[2] + (Ki[2] - Pi[2]) * t) << 16) | (Math.round(Pi[1] + (Ki[1] - Pi[1]) * t) << 8) | Math.round(Pi[0] + (Ki[0] - Pi[0]) * t); }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    // the morph windows: shown[k] takes over from shown[k-1] between its start - 0.3 s and its start + 0.6 s
    var starts = shown.map(function (i, k) { return k === 0 ? 0 : B[i].start; });
    var clock = { t: 0 };
    var flat = { D: new Float32Array(cw * ch), U: new Float32Array(cw * ch).fill(0.5) };
    var F = shown.map(function () { return flat; });
    var bulge = null;
    shown.forEach(function (i, k) {
      var b = B[i];
      if (!isPhoto(i)) { bulge = bulge || field(null, cw, ch, L.pic, 0.5, 0.5, sp, res) || flat; F[k] = bulge; return; }
      var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var go = function () { F[k] = field(img, cw, ch, L.pic, fx, fy, sp, res) || flat; draw(); };
      if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
    });
    function draw() {
      var T = clock.t, k = 0;
      for (var j = 1; j < starts.length; j++) if (T >= starts[j] - 0.3) k = j;
      var A = F[k], Bf = null, m = 1;
      if (k > 0 && T < starts[k] + 0.6) { var q = clamp((T - (starts[k] - 0.3)) / 0.9, 0, 1); m = q * q * (3 - 2 * q); Bf = F[k - 1]; }
      // the lines creep upward a quarter of a spacing a second: the field vibrates while the picture holds
      var phase = 0.25 * T, inv = 1 / spr;
      for (var y = 0; y < ch; y++) {
        var base = (y + 0.5) * inv + phase, row = y * cw;
        for (var x = 0; x < cw; x++) {
          var p = row + x, Dv, Uv;
          if (Bf) { Dv = Bf.D[p] + (A.D[p] - Bf.D[p]) * m; Uv = Bf.U[p] + (A.U[p] - Bf.U[p]) * m; } else { Dv = A.D[p]; Uv = A.U[p]; }
          var f = base - Dv; f -= Math.floor(f);
          var e = f < Uv ? (f < Uv - f ? f : Uv - f) : -((f - Uv) < (1 - f) ? (f - Uv) : (1 - f));
          var cov = e * spr + 0.5; cov = cov < 0 ? 0 : cov > 1 ? 1 : cov;
          buf[p] = LUT[(cov * 256) | 0];
        }
      }
      ctx.putImageData(im, 0, 0);
    }
    draw();
    var endT = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (starts[starts.length - 1] || 0) + 4;
    tl.to(clock, { t: endT, duration: endT, ease: "none", immediateRender: false, onUpdate: draw }, 0);
    if (Number.isFinite(o.endAt)) tl.set(host, { visibility: "hidden" }, o.endAt + 0.7);
    // the words: one flat paper label per beat with an ink rule and an accent bar
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = starts[k], tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      if (!line && !kick) return;
      var LB = photo ? L.label : L.stBox, KB = photo ? L.kick : { x: LB.x + 3.6 * u, y: LB.y + 1.4 * u, w: LB.w - 7.2 * u, h: 0.2 * LB.h }, TB = photo ? L.line : { x: KB.x, y: KB.y + KB.h, w: KB.w, h: LB.y + LB.h - 1.4 * u - (KB.y + KB.h) };
      var words = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 5 + k, opacity: k === 0 ? 1 : 0 });
      words.setAttribute("data-why", "the line on one flat paper label over the line field");
      div(words, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), background: P.label, boxShadow: "0 0 0 " + px(Math.max(2, 0.32 * u)) + " " + P.ink });
      div(words, { left: px(LB.x + 1.2 * u), top: px(LB.y + 1.2 * u), width: px(Math.max(4, 0.9 * u)), height: px(LB.h - 2.4 * u), background: P.accent });
      if (kick) {
        var kc = div(words, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center" });
        var kt = div(kc, { position: "relative", color: P.accent, fontSize: px(Math.max(28, Math.min(KB.h * 0.62, 3 * u))) }, "opkick"); kt.textContent = kick;
      }
      if (line) {
        var lb = div(words, { left: px(TB.x), top: px(TB.y), width: px(TB.w), height: px(TB.h), display: "flex", alignItems: "center" });
        var fs = fit(line, TB.w, TB.h, (photo ? (L.tall ? 6.4 : 7) : 9.5) * u, photo ? (L.tall ? 2 : 4) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: "left" }, "opline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.accent, whiteSpace: "nowrap" }); tx.appendChild(s2); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > TB.h || tx.scrollWidth > TB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
      }
      if (k > 0) tl.fromTo(words, { opacity: 0, y: 1.2 * u }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, t0 + 0.35);
      if (tNext != null) tl.to(words, { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tNext - 0.3);
      else if (Number.isFinite(o.endAt)) tl.set(words, { opacity: 0 }, o.endAt + 0.7);
    });
  }

  G.PulseOpart = { build: build, palette: palette, layout: layout, cover: cover, feather: feather, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseOpart;
})(typeof window !== "undefined" ? window : globalThis);
