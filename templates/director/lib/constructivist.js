/*
 * Pulse Look part "constr" (Video styles plan section 6.3 / motion library Next steps: "Constructivism poster vs
 * industrial-poster"; after the general visual grammar of 1920s constructivist photomontage posters: a diagonal axis,
 * a solid circle, a piercing wedge, a hard black-and-white photo print, heavy upper-case type on a slanted bar; nothing
 * copied, no symbols, slogans or emblems of any movement or state; every part drawn by us from the brand's colours and
 * the owner's photo).
 *
 * data.lookWorld = "constr" (set by a Look's `world: "constr"`, e.g. look.constructivist-montage). The whole video is a run
 * of montage posters on one cream paper, three inks only: the brand's darkest tone (ink), the brand accent pushed to a
 * strong signal (red role) and the paper. Each photo beat: a big accent CIRCLE off centre, a WEDGE of the accent thrusting
 * in from a corner toward it, the owner's photo printed once as a hard black-and-white plate in a frame TILTED on the
 * poster's diagonal, the line in heavy upper case reversed out of an ink BAR laid on the same diagonal (the emphasis in the
 * signal colour), the kicker in spaced capitals on the paper along the axis, three thin ink rules running with it. The
 * axis flips side every beat (+/-7 degrees) and the circle swaps side with it. Parts arrive ALONG the diagonal (bar slides
 * in on its own axis, wedge thrusts, circle grows a little), then drift slowly along the axis while read. Every cut is a
 * DIAGONAL PUSH: the old poster leaves along its axis while the new one enters from the opposite end. Words-only beats:
 * the bar large across the middle over the circle. Deterministic: plates painted once with a fixed hash; plain tweens.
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
  var hash = function (x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /** Paper, ink, signal and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var ink = mixH(dark, "#141210", 0.55); for (var q = 0; q < 10 && lum(ink) > 0.018; q++) ink = mixH(ink, "#000000", 0.25);
    var paper = mixH(light, "#ece2cc", 0.55); for (var j = 0; j < 8 && con(paper, ink) < 11; j++) paper = mixH(paper, "#f6efe0", 0.35);
    // the signal (the poster's red role): the accent, saturated, kept apart from both paper and ink
    var sig = a; for (var e = 0; e < 10 && con(sig, paper) < 2.6; e++) sig = mixH(sig, ink, 0.12);
    for (var f = 0; f < 10 && con(sig, ink) < 2.4; f++) sig = mixH(sig, "#ffffff", 0.1);
    // the emphasis on the ink bar: the signal lifted until it reads (>= 4.5:1)
    var emph = sig; for (var m = 0; m < 14 && con(emph, ink) < 4.5; m++) emph = mixH(emph, "#fff3e0", 0.15);
    return { paper: paper, ink: ink, sig: sig, emph: emph, words: paper, kick: ink, plateLo: ink, plateHi: mixH(paper, "#ffffff", 0.3) };
  }

  /** The axis angle of beat k: alternating sides, 7 degrees. Pure (tests). */
  function axis(k) { return k % 2 ? 7 : -7; }

  /**
   * Parts of the poster in pixels for beat k (rectangles are centres + size before their turn). Pure (tests).
   * 9:16: everything that carries words inside 15-65% of the height (the Reels band); the lower third is bare paper.
   */
  function layout(W, H, k) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, flip = k % 2 === 1, L = { tall: tall, wide: wide, u: u, ang: axis(k) };
    var mx = function (x) { return flip ? W - x : x; };
    if (tall) {
      L.circle = { cx: mx(0.7 * W), cy: 0.25 * H, r: 0.3 * W };
      L.photo = { cx: 0.47 * W, cy: 0.36 * H, w: 0.7 * W, h: 0.24 * H };
      L.bar = { cx: 0.5 * W, cy: 0.55 * H, w: 0.9 * W, h: 0.105 * H };
      L.kick = { cx: 0.34 * W, cy: 0.188 * H, w: 0.6 * W, h: 0.03 * H };
      L.wedge = flip ? [[0, 0.025 * H], [0, 0.125 * H], [0.6 * W, 0.15 * H]] : [[W, 0.025 * H], [W, 0.125 * H], [0.4 * W, 0.15 * H]];
      L.rules = { cx: 0.5 * W, cy: 0.64 * H, w: 0.78 * W };
      L.stBar = { cx: 0.5 * W, cy: 0.4 * H, w: 0.94 * W, h: 0.2 * H };
      L.stCircle = { cx: mx(0.62 * W), cy: 0.34 * H, r: 0.36 * W };
    } else if (!wide) {
      L.circle = { cx: mx(0.72 * W), cy: 0.3 * H, r: 0.26 * W };
      L.photo = { cx: 0.44 * W, cy: 0.37 * H, w: 0.6 * W, h: 0.44 * H };
      L.bar = { cx: 0.5 * W, cy: 0.76 * H, w: 0.92 * W, h: 0.19 * H };
      L.kick = { cx: 0.5 * W, cy: 0.085 * H, w: 0.8 * W, h: 0.05 * H };
      L.wedge = flip ? [[0, 0.015 * H], [0, 0.15 * H], [0.55 * W, 0.115 * H]] : [[W, 0.015 * H], [W, 0.15 * H], [0.45 * W, 0.115 * H]];
      L.rules = { cx: 0.5 * W, cy: 0.905 * H, w: 0.8 * W };
      L.stBar = { cx: 0.5 * W, cy: 0.52 * H, w: 0.94 * W, h: 0.34 * H };
      L.stCircle = { cx: mx(0.62 * W), cy: 0.45 * H, r: 0.33 * W };
    } else {
      L.circle = { cx: flip ? 0.2 * W : 0.32 * W, cy: 0.42 * H, r: 0.3 * H };
      L.photo = { cx: 0.3 * W, cy: 0.5 * H, w: 0.4 * W, h: 0.62 * H };
      L.bar = { cx: 0.7 * W, cy: 0.55 * H, w: 0.54 * W, h: 0.3 * H };
      L.kick = { cx: 0.7 * W, cy: 0.3 * H, w: 0.5 * W, h: 0.07 * H };
      L.wedge = [[W, 0.98 * H], [W, 0.84 * H], [0.36 * W, 0.42 * H]];
      L.rules = { cx: 0.7 * W, cy: 0.78 * H, w: 0.5 * W };
      L.stBar = { cx: 0.5 * W, cy: 0.5 * H, w: 0.8 * W, h: 0.4 * H };
      L.stCircle = { cx: 0.62 * W, cy: 0.45 * H, r: 0.36 * H };
    }
    var pd = 2.4 * u;
    L.lineOf = function (bar) { return { w: bar.w - 2 * pd, h: bar.h - 1.2 * pd }; };
    return L;
  }

  /** The plate's tone: a firm S with a little shoulder, two inks and the paper's grey between. Pure (tests). */
  function tone(t) { t = clamp(t, 0, 1); var s = t * t * (3 - 2 * t); return clamp(0.5 + (s - 0.5) * 1.35, 0, 1); }

  /** Font size for the heavy line within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.74), (w * n) / (chars * 0.7), h / (n * 1.02)));
    return best;
  }

  /** The diagonal push's travel for an axis angle: a vector along the axis long enough to clear the frame. Pure (tests). */
  function travel(W, H, ang) { var r = (ang * Math.PI) / 180, d = Math.hypot(W, H) * 1.05; return { x: Math.cos(r) * d, y: Math.sin(r) * d }; }

  function plate(img, w, h, fx, fy, P) {
    var cw = Math.round(Math.min(900, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    var im = x.getImageData(0, 0, cw, ch), d = im.data, N = cw * ch, Y = new Float32Array(N);
    for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
    var smp = Array.from(Y.filter(function (v, ix) { return ix % 13 === 0; })).sort(function (a, b) { return a - b; });
    var lo = smp[Math.floor(smp.length * 0.03)], span = Math.max(24, smp[Math.floor(smp.length * 0.97)] - lo);
    var A = rgb(P.plateLo), Bh = rgb(P.plateHi);
    for (var q = 0; q < N; q++) {
      var xx = q % cw, yy = (q / cw) | 0, t = tone((Y[q] - lo) / span + (hash(xx >> 1, yy >> 1) - 0.5) * 0.08);
      d[q * 4] = A[0] + (Bh[0] - A[0]) * t; d[q * 4 + 1] = A[1] + (Bh[1] - A[1]) * t; d[q * 4 + 2] = A[2] + (Bh[2] - A[2]) * t; d[q * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.88);
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "constrx");
    host.setAttribute("data-why", "the whole video a run of montage posters on one paper: a diagonal axis, a circle, a wedge, a hard photo print and a slanted bar of heavy type");
    // a faint paper fibre, painted once
    var fib = document.createElement("canvas"); fib.width = 360; fib.height = Math.round((360 * H) / W);
    try { var fc = fib.getContext("2d"), fi = fc.createImageData(fib.width, fib.height), fd = fi.data; for (var z = 0; z < fib.width * fib.height; z++) { var v = hash(z, 5) * 255; fd[z * 4] = fd[z * 4 + 1] = fd[z * 4 + 2] = v; fd[z * 4 + 3] = 16; } fc.putImageData(fi, 0, 0); } catch (e) { /* no fibre */ }
    Object.assign(fib.style, { position: "absolute", left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, pointerEvents: "none" });
    host.appendChild(fib);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var rect = function (par, R, ang, css) {
      return div(par, Object.assign({ left: px(R.cx - R.w / 2), top: px(R.cy - R.h / 2), width: px(R.w), height: px(R.h), transform: "rotate(" + ang + "deg)", transformOrigin: "50% 50%" }, css || {}));
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start, L = layout(W, H, k), ang = L.ang;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a montage poster on the diagonal: circle, wedge, the photo as a hard print, the line on an ink bar" : "a words-only poster: the ink bar large across the circle");
      var dir = travel(W, H, ang);
      if (k > 0) { tl.set(layer, { visibility: "visible" }, t0 - 0.34); tl.fromTo(layer, { x: -dir.x, y: -dir.y }, { x: 0, y: 0, duration: 0.5, ease: "power3.out", immediateRender: false }, t0 - 0.34); }
      if (tNext != null) { tl.to(layer, { x: dir.x, y: dir.y, duration: 0.42, ease: "power2.in", immediateRender: false }, tNext - 0.34); tl.set(layer, { visibility: "hidden" }, tNext + 0.12); }
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var C = photo ? L.circle : L.stCircle;
      var circ = div(layer, { left: px(C.cx - C.r), top: px(C.cy - C.r), width: px(2 * C.r), height: px(2 * C.r), borderRadius: "50%", background: P.sig });
      var hold = Math.max(0.8, tEnd - t0);
      tl.fromTo(circ, { scale: 0.9 }, { scale: 1.03, duration: hold, ease: "sine.out", immediateRender: k === 0 }, t0);
      var bar = photo ? L.bar : L.stBar, along = function (d) { var r = (ang * Math.PI) / 180; return { x: Math.cos(r) * d, y: Math.sin(r) * d }; };
      if (photo) {
        var wg = div(layer, { left: 0, top: 0, width: px(W), height: px(H), background: P.ink, clipPath: "polygon(" + L.wedge.map(function (p) { return px(p[0]) + " " + px(p[1]); }).join(", ") + ")" });
        wg.setAttribute("data-why", "the wedge thrusts toward the circle: it points the eye at the product");
        var tip = L.wedge[2], base = [(L.wedge[0][0] + L.wedge[1][0]) / 2, (L.wedge[0][1] + L.wedge[1][1]) / 2];
        tl.fromTo(wg, { x: (base[0] - tip[0]) * 0.35, y: (base[1] - tip[1]) * 0.35 }, { x: 0, y: 0, duration: 0.55, ease: "power4.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 - 0.05);
        var Ph = L.photo, fr = Math.max(8, 1.2 * u);
        var pf = rect(layer, { cx: Ph.cx, cy: Ph.cy, w: Ph.w + 2 * fr, h: Ph.h + 2 * fr }, ang * 0.6, { background: P.ink, overflow: "hidden", boxShadow: px(1.6 * u) + " " + px(1.6 * u) + " 0 " + P.sig });
        var pim = document.createElement("div"); Object.assign(pim.style, { position: "absolute", left: px(fr), top: px(fr), width: px(Ph.w), height: px(Ph.h), backgroundSize: "cover", backgroundColor: P.plateHi, transformOrigin: "50% 50%" });
        pf.appendChild(pim);
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pim, img, w, h, fx, fy) { var go = function () { try { pim.style.backgroundImage = "url(" + plate(img, w, h, fx, fy, P) + ")"; } catch (e) { /* stays paper */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pim, img, Ph.w, Ph.h, fx, fy);
        pim.setAttribute("data-why", "a slow push along the axis toward the product");
        tl.fromTo(pim, { scale: 1.0 }, { scale: 1.06, duration: hold, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        var st = along(-2.4 * u);
        tl.fromTo(pf, { x: st.x, y: st.y }, { x: -st.x * 0.4, y: -st.y * 0.4, duration: hold, ease: "sine.out", immediateRender: k === 0 }, t0);
        // three thin rules running with the axis
        for (var r = 0; r < 3; r++) rect(layer, { cx: L.rules.cx, cy: L.rules.cy + r * 1.6 * u, w: L.rules.w * (1 - r * 0.18), h: Math.max(3, 0.45 * u) }, ang, { background: P.ink });
      }
      var barEl = rect(layer, bar, ang, { background: P.ink, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6 });
      var sl = along(1.6 * u), inFrom = along(-0.55 * W);
      tl.fromTo(barEl, { x: inFrom.x, y: inFrom.y }, { x: 0, y: 0, duration: 0.55, ease: "power4.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 - 0.02);
      tl.to(barEl, { x: sl.x, y: sl.y, duration: Math.max(0.4, hold - 0.6), ease: "sine.inOut", immediateRender: false }, (k === 0 ? 0 : t0) + 0.55);
      if (kick) {
        var KB = photo ? L.kick : { cx: L.stBar.cx, cy: L.stBar.cy - L.stBar.h / 2 - 4.5 * u, w: L.stBar.w * 0.8, h: 5 * u };
        var kb = rect(layer, KB, ang, { display: "flex", alignItems: "center", justifyContent: "flex-start", zIndex: 7 });
        var kt = div(kb, { position: "relative", color: P.kick, fontSize: px(Math.max(30, Math.min(KB.h * 0.75, 3.4 * u))), background: P.paper, padding: "0 " + px(1.2 * u) }, "constrkick");
        kt.textContent = kick;
      }
      if (line) {
        var LB = L.lineOf(bar), lines = photo ? (L.tall ? 2 : 3) : 4;
        var fs = fit(line, LB.w, LB.h, (photo ? 8.6 : 12.5) * u, lines);
        var tx = div(barEl, { position: "relative", width: px(LB.w), fontSize: px(fs), color: P.words, textAlign: "center" }, "constrline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(s2); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 16 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
      }
    });
  }

  G.PulseConstr = { build: build, palette: palette, layout: layout, axis: axis, tone: tone, fit: fit, travel: travel, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseConstr;
})(typeof window !== "undefined" ? window : globalThis);
