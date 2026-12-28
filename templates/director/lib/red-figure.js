/*
 * Pulse Look part "amphora" (Video styles plan section 6.3 "Cave painting, black-figure / red-figure amphora": terracotta
 * figures on black, fine engraved lines, worn clay texture with faint cracks, a key border top and bottom, name labels on
 * entrance; ideas only, every shape drawn by us, colours from the brand).
 *
 * data.lookWorld = "amphora" (set by a Look's `world: "amphora"`, e.g. look.red-figure). The whole video is the body of
 * ONE black-glazed vase seen straight on: the glaze from the brand's darkest tone, a fixed soft sheen on the left (the
 * light stays while the vase turns), a running key (meander) border above the frieze and below it, a band of rays near
 * the foot, a few faint seeded cracks over everything. Each beat is one panel of the frieze: the owner's photo painted
 * ONCE into a canvas as a red-figure picture — the bright shapes left in the clay tone of the brand's accent, the dark
 * ones and the ground filled with glaze, the edges drawn as fine black relief lines, faded to glaze at the panel's edge —
 * its kicker painted above it as a spaced name label, the line in clay-light serif with the *emphasis* word set black on
 * a clay chip (black-figure inside red-figure). Every cut is the vase turning: the panel rounds the curve to the left
 * (slides, narrows, fades) while the next comes round from the right, and the key borders run the same way by whole
 * key units. Slow push inside the panel while it is read. Words-only beats: the line large in the frieze with a rosette.
 * 9:16: label and line inside the 288-1248 px band. Deterministic: seeded cracks, the timeline only.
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

  /** Glaze, clay tones and line colours from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#d0703a");
    var dark = lum(g) <= lum(k) ? g : k;
    var glaze = mixH(dark, "#0b0806", 0.72);
    // the clay: the brand accent pulled toward fired terracotta, lifted until it stands well off the glaze
    var clay = mixH(a, "#c8653a", 0.5);
    for (var i = 0; i < 12 && con(clay, glaze) < 5.5; i++) clay = mixH(clay, "#f0c8a0", 0.12);
    var light = mixH(clay, "#f6dcc0", 0.45);
    for (var j = 0; j < 8 && con(light, glaze) < 9; j++) light = mixH(light, "#fff4e8", 0.2);
    return { glaze: glaze, sheen: mixH(glaze, clay, 0.1), clay: clay, light: light, deep: mixH(clay, glaze, 0.38), line: mixH(glaze, "#000000", 0.4), crack: mixH(glaze, clay, 0.22), chipInk: glaze };
  }

  /** The vase's parts in pixels. 9:16: label and line inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100;
    var L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.neck = { y: 0.095 * H };
      L.top = { x: 0, y: 0.128 * H, w: W, h: 0.034 * H };
      L.label = { x: 0.07 * W, y: 0.17 * H, w: 0.86 * W, h: 0.028 * H };
      L.panel = { x: 0.07 * W, y: 0.205 * H, w: 0.86 * W, h: 0.3 * H };
      L.line = { x: 0.07 * W, y: 0.515 * H, w: 0.86 * W, h: 0.12 * H };
      L.stLine = { x: 0.08 * W, y: 0.3 * H, w: 0.84 * W, h: 0.26 * H };
      L.bot = { x: 0, y: 0.655 * H, w: W, h: 0.034 * H };
      L.rays = { y: 0.71 * H, h: 0.07 * H };
      L.foot = { y: 0.82 * H };
    } else {
      var px0 = wide ? 0.07 * W : 0.06 * W, pw = wide ? 0.46 * W : 0.5 * W;
      L.neck = { y: 0.03 * H };
      L.top = { x: 0, y: 0.06 * H, w: W, h: 0.05 * H };
      L.label = { x: px0, y: 0.135 * H, w: pw, h: 0.04 * H };
      L.panel = { x: px0, y: 0.185 * H, w: pw, h: 0.63 * H };
      L.line = { x: px0 + pw + 0.04 * W, y: 0.22 * H, w: W - 2 * px0 - pw - 0.04 * W, h: 0.56 * H };
      L.stLine = { x: 0.1 * W, y: 0.26 * H, w: 0.8 * W, h: 0.46 * H };
      L.bot = { x: 0, y: 0.85 * H, w: W, h: 0.05 * H };
      L.rays = { y: 0.92 * H, h: 0.06 * H };
      L.foot = null;
    }
    L.cell = L.top.h;
    return L;
  }

  /** One unit of the running key in a square cell of side s (a stroked polyline, joined to its neighbours along the
   * bottom). Pure (tests). */
  function keyPath(x0, s) {
    var q = s / 6, P = [[0.5, 5.5], [0.5, 0.5], [5, 0.5], [5, 4], [2.5, 4], [2.5, 2.5], [3.5, 2.5]];
    var d = "M" + P.map(function (p) { return (x0 + p[0] * q).toFixed(1) + " " + (p[1] * q).toFixed(1); }).join(" L");
    return d + " M" + (x0 + 0.5 * q).toFixed(1) + " " + (5.5 * q).toFixed(1) + " L" + (x0 + 6.5 * q).toFixed(1) + " " + (5.5 * q).toFixed(1);
  }

  /** Faint cracks over the glaze: seeded polylines. Pure (tests). */
  function cracks(seed, W, H, n) {
    var R = rng(seed), out = [];
    for (var c = 0; c < n; c++) {
      var x = R() * W, y = R() * H, a = R() * Math.PI * 2, pts = [[x, y]], len = 3 + Math.floor(R() * 4);
      for (var k = 0; k < len; k++) { a += (R() - 0.5) * 1.1; var st = (0.02 + R() * 0.035) * Math.min(W, H); x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]); }
      out.push(pts);
    }
    return out;
  }

  /** Font size for the line (serif, about 0.55 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.56), h / (n * 1.18)));
    return best;
  }

  /** Paints the red-figure picture of `img` (cover-cropped at the focus) into canvas `cv` ONCE. Returns false when the
   * picture can't be read (the CSS filter version stays). */
  function paintFigure(cv, img, P, fx, fy, seed) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
      if (!ctx || !img.naturalWidth) return false;
      var hw = Math.max(2, Math.round(w / 2)), hh = Math.max(2, Math.round(h / 2));
      var t = document.createElement("canvas"); t.width = hw; t.height = hh;
      var tc = t.getContext("2d");
      var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(hw / iw, hh / ih), sw = hw / s, sh = hh / s;
      var sx = Math.max(0, Math.min(iw - sw, fx * iw - sw / 2)), sy = Math.max(0, Math.min(ih - sh, fy * ih - sh / 2));
      tc.filter = "blur(1px)"; tc.drawImage(img, sx, sy, sw, sh, 0, 0, hw, hh); tc.filter = "none";
      var d = tc.getImageData(0, 0, hw, hh), p = d.data, n = hw * hh, Lm = new Float32Array(n), hist = [];
      for (var i = 0; i < n; i++) { Lm[i] = (0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2]) / 255; if (i % 7 === 0) hist.push(Lm[i]); }
      hist.sort(function (a, b) { return a - b; });
      var med = hist[Math.floor(hist.length / 2)] || 0.5, th = Math.max(0.12, med * 0.72), hi = Math.min(0.92, med * 1.28 + 0.06);
      var G1 = rgb(P.glaze), C = rgb(P.clay), Lt = rgb(P.light), D = rgb(P.deep), K = rgb(P.line), R = rng(seed);
      for (var y = 0; y < hh; y++) for (var x = 0; x < hw; x++) {
        var k = y * hw + x, o = k * 4, l = Lm[k];
        var ex = x > 0 && x < hw - 1 && y > 0 && y < hh - 1 ? Math.abs(Lm[k + 1] - Lm[k - 1]) + Math.abs(Lm[k + hw] - Lm[k - hw]) : 0;
        var dx = (x / hw - 0.5) / 0.52, dy = (y / hh - 0.5) / 0.52, r = Math.sqrt(dx * dx + dy * dy), m = r < 0.55 ? 1 : r > 1 ? 0 : Math.pow(1 - (r - 0.55) / 0.45, 0.8);
        var c;
        if (m * (l + 0.12) < th + 0.06 || m < 0.25) c = G1;
        else if (ex > 0.16) c = K;
        else c = l > hi ? Lt : l < th + 0.1 ? D : C;
        var g = (R() - 0.5) * 10;
        // the glaze stays see-through, so the vase's own sheen runs on behind the figures
        p[o] = c[0] + g; p[o + 1] = c[1] + g; p[o + 2] = c[2] + g; p[o + 3] = c === G1 ? 0 : 255;
      }
      tc.putImageData(d, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(t, 0, 0, w, h);
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.glaze }, "amphorafx");
    host.setAttribute("data-why", "the whole video is the body of one black-glazed vase; each beat one panel of its red-figure frieze");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var NS = "http://www.w3.org/2000/svg";

    // the fixed light: one soft sheen down the left of the vase body and a darker turn at both edges (no full-frame gradient)
    div(host, { left: px(0.12 * W), top: px(-0.1 * H), width: px(0.2 * W), height: px(1.2 * H), borderRadius: "50%", background: "radial-gradient(closest-side, " + P.sheen + ", rgba(0,0,0,0))", opacity: 0.85 });
    div(host, { left: 0, top: 0, width: px(W), height: px(H), boxShadow: "inset " + px(0.05 * W) + " 0 " + px(0.09 * W) + " rgba(0,0,0,0.45), inset " + px(-0.05 * W) + " 0 " + px(0.09 * W) + " rgba(0,0,0,0.45)", zIndex: 8 });

    // the key borders: one long strip each, run by whole key units at every turn
    var cell = L.cell, travel = Math.ceil(shown.length * 3 + 4), stripW = W + travel * cell * 1.2;
    var band = function (B0) {
      var wrap = div(host, { left: 0, top: px(B0.y), width: px(W), height: px(B0.h), overflow: "hidden", zIndex: 2 });
      var sv = document.createElementNS(NS, "svg");
      sv.setAttribute("width", stripW.toFixed(0)); sv.setAttribute("height", B0.h.toFixed(0));
      sv.style.position = "absolute"; sv.style.left = "0"; sv.style.top = "0";
      var dd = "", cs = B0.h * 0.78, off = (B0.h - cs) / 2;
      for (var x = 0; x < stripW; x += cs * 1.08) dd += keyPath(x, cs) + " ";
      var g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(0 " + off.toFixed(1) + ")");
      var pth = document.createElementNS(NS, "path"); pth.setAttribute("d", dd); pth.setAttribute("fill", "none"); pth.setAttribute("stroke", P.clay); pth.setAttribute("stroke-width", Math.max(2, cs / 6 * 0.62).toFixed(1)); pth.setAttribute("stroke-linecap", "square");
      g.appendChild(pth); sv.appendChild(g);
      [0.4, B0.h - 0.4 - Math.max(1.5, 0.14 * u)].forEach(function (yy) { var r = document.createElementNS(NS, "rect"); r.setAttribute("x", "0"); r.setAttribute("y", yy.toFixed(1)); r.setAttribute("width", stripW.toFixed(0)); r.setAttribute("height", Math.max(1.5, 0.14 * u).toFixed(1)); r.setAttribute("fill", P.clay); sv.appendChild(r); });
      wrap.appendChild(sv);
      return { svg: sv, step: cs * 1.08 };
    };
    var bands = [band(L.top), band(L.bot)];
    // neck lines, the rays near the foot (they turn with the vase too) and the foot ring
    if (L.neck) div(host, { left: 0, top: px(L.neck.y), width: px(W), height: px(Math.max(2, 0.3 * u)), background: P.clay, opacity: 0.9 });
    var rays = document.createElementNS(NS, "svg");
    rays.setAttribute("width", stripW.toFixed(0)); rays.setAttribute("height", L.rays.h.toFixed(0));
    Object.assign(rays.style, { position: "absolute", left: "0", top: px(L.rays.y), zIndex: 2 });
    var rw = L.rays.h * 0.42, rd = "";
    for (var rx = 0; rx < stripW; rx += rw * 1.5) rd += "M" + rx.toFixed(1) + " " + L.rays.h.toFixed(1) + " L" + (rx + rw / 2).toFixed(1) + " 0 L" + (rx + rw).toFixed(1) + " " + L.rays.h.toFixed(1) + " Z ";
    var rp = document.createElementNS(NS, "path"); rp.setAttribute("d", rd); rp.setAttribute("fill", P.clay); rp.setAttribute("opacity", "0.85"); rays.appendChild(rp);
    var raysWrap = div(host, { left: 0, top: 0, width: px(W), height: px(H), overflow: "hidden", zIndex: 2 });
    raysWrap.appendChild(rays);
    if (L.foot) div(host, { left: 0, top: px(L.foot.y), width: px(W), height: px(Math.max(3, 0.6 * u)), background: P.clay, opacity: 0.8 });

    // the frieze panels
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4, transformOrigin: "50% 50%", willChange: "transform, opacity" });
      grp.setAttribute("data-why", "one panel of the frieze; at the cut the vase turns and the panel rounds the curve");
      // the name label, painted spaced above the picture
      if (kick && photo) {
        var lab = div(grp, { left: px(L.label.x), top: px(L.label.y), width: px(L.label.w), height: px(L.label.h), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", color: P.clay, fontSize: px(Math.max(28, Math.min(L.label.h * 0.85, 3.2 * u))) }, "amphlabel");
        lab.textContent = kick;
      }
      if (photo) {
        var PN = L.panel, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var img = el("bi" + i), src = img.getAttribute("src");
        var pane = div(grp, { left: px(PN.x), top: px(PN.y), width: px(PN.w), height: px(PN.h), overflow: "hidden" });
        var inner = div(pane, { left: 0, top: 0, width: px(PN.w), height: px(PN.h), transformOrigin: "50% 55%" });
        // fallback: the photo toned to the clay and faded to the glaze (CSS), hidden once the canvas is painted
        var fb = div(inner, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.7) sepia(1) saturate(2.2) hue-rotate(-12deg) brightness(0.8)", WebkitMaskImage: "radial-gradient(closest-side, #000 72%, transparent 100%)", maskImage: "radial-gradient(closest-side, #000 72%, transparent 100%)" });
        var cv = document.createElement("canvas");
        cv.width = Math.round(PN.w); cv.height = Math.round(PN.h);
        Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(PN.w), height: px(PN.h), visibility: "hidden" });
        inner.appendChild(cv);
        (function (cv, img, fb, fx, fy, seed) {
          var go = function () { if (paintFigure(cv, img, P, fx, fy, seed)) { cv.style.visibility = "visible"; fb.style.display = "none"; } };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, img, fb, fx, fy, 17 + i * 13);
        tl.fromTo(inner, { scale: 1 }, { scale: 1.045, duration: Math.max(0.8, tEnd - t0 + 0.6), ease: "none", immediateRender: false }, t0);
      }
      // the line: clay-light serif; the emphasis black on a clay chip
      var LB = photo ? L.line : L.stLine;
      if (line) {
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 7.6 : 6.4) : 9.4) * u, photo ? 3 : 4);
        var lx = div(grp, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: L.tall || !photo ? "flex-start" : "center", justifyContent: L.tall || !photo ? "center" : "flex-start" });
        var tx = div(lx, { position: "relative", fontSize: px(fs), color: P.light, textAlign: L.tall || !photo ? "center" : "left" }, "amphline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.className = "amphchip"; c.textContent = seg.slice(1, -1); Object.assign(c.style, { background: P.clay, color: P.chipInk, padding: "0 0.18em", borderRadius: "0.08em", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }); tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 10 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.4 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (!photo) {
          // a rosette above a words-only line
          var ro = div(lx, { left: "50%", top: px(-7 * u), width: px(5 * u), height: px(5 * u), marginLeft: px(-2.5 * u) });
          for (var pe = 0; pe < 8; pe++) div(ro, { left: px(2.5 * u + Math.cos(pe * Math.PI / 4) * 1.6 * u - 0.6 * u), top: px(2.5 * u + Math.sin(pe * Math.PI / 4) * 1.6 * u - 0.6 * u), width: px(1.2 * u), height: px(1.2 * u), borderRadius: "50%", background: P.clay });
          div(ro, { left: px(1.9 * u), top: px(1.9 * u), width: px(1.2 * u), height: px(1.2 * u), borderRadius: "50%", background: P.light });
        }
      }
      // the turn: the next panel comes round from the right, this one rounds the curve to the left
      if (k > 0) {
        gsap.set(grp, { x: 0.7 * W, scaleX: 0.45, opacity: 0 });
        tl.to(grp, { x: 0, scaleX: 1, opacity: 1, duration: 0.75, ease: "power2.out", immediateRender: false }, t0 - 0.12);
      }
      if (tNext != null) {
        tl.to(grp, { x: -0.7 * W, scaleX: 0.45, opacity: 0, duration: 0.45, ease: "power2.in" }, tNext - 0.6);
        tl.set(grp, { visibility: "hidden" }, tNext);
        var shift = -3 * (k + 1);
        bands.forEach(function (q) { tl.to(q.svg, { x: shift * q.step, duration: 1.0, ease: "sine.inOut" }, tNext - 0.55); });
        tl.to(rays, { x: shift * L.cell * 1.05, duration: 1.0, ease: "sine.inOut" }, tNext - 0.55);
      }
    });

    // faint cracks in the glaze, over everything, fixed
    var cs2 = document.createElementNS(NS, "svg");
    cs2.setAttribute("width", W); cs2.setAttribute("height", H);
    Object.assign(cs2.style, { position: "absolute", left: "0", top: "0", zIndex: 7, pointerEvents: "none" });
    cracks(11, W, H, 9).forEach(function (pts) { var pl = document.createElementNS(NS, "polyline"); pl.setAttribute("points", pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ")); pl.setAttribute("fill", "none"); pl.setAttribute("stroke", P.crack); pl.setAttribute("stroke-width", Math.max(1, 0.12 * u).toFixed(1)); pl.setAttribute("opacity", "0.55"); cs2.appendChild(pl); });
    host.appendChild(cs2);
  }

  G.PulseAmphora = { build: build, palette: palette, layout: layout, keyPath: keyPath, cracks: cracks, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseAmphora;
})(typeof window !== "undefined" ? window : globalThis);
