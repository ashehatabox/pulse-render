/*
 * Pulse Look part "scope" (Video styles plan section 6.3: "Oscilloscope art: a green phosphor beam drawing the subject as
 * one continuous vector line on black, faint graticule, afterglow trail"; deep-read viashaan Deh6V_IxsHH, caption only,
 * ideas only; after the general craft of oscilloscope vector art; nothing copied, every part drawn by us from the brand's
 * colours and the owner's photo).
 *
 * data.lookWorld = "scope" (set by a Look's `world: "scope"`, e.g. look.oscilloscope). The whole video is ONE dark
 * instrument: a rounded CRT screen with a faint graticule (10 x 8 divisions, a centre cross with ticks, no figures) in a
 * dark bezel, the phosphor in the brand accent lifted to glow. Each photo beat the owner's photo is read ONCE at build:
 * cover-cropped at the focus, edges found (Sobel on a small grey copy), the edge points chained nearest-first into ONE
 * beam path (the beam blanks on long jumps), drawn on the screen by a bright beam dot with a soft glow line under it
 * (stroke-dashoffset), then kept alive by a brighter refresh pass that keeps travelling the trace while it is read
 * (persistence). The line is typed word by word in the head font on a dark readout strip under the screen, the kicker as
 * a small channel tag ("CH1 ▸ <kicker>", never a figure). Every cut is a SINE SWEEP: the old trace decays (opacity) while a
 * sine wave runs across the screen left to right, then the next picture draws. Words-only beats: a slow Lissajous figure
 * on the screen and the line large on the readout. Deterministic: traces built once from the pixels; plain tweens.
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

  /** Screen, bezel, phosphor and readout colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k;
    var screen = mixH(dark, "#030504", 0.82), bezel = mixH(dark, "#16181a", 0.6);
    for (var q = 0; q < 8 && lum(bezel) > 0.03; q++) bezel = mixH(bezel, "#000000", 0.2);
    // the phosphor: the accent lifted until it glows on the screen (>= 7:1)
    var beam = a; for (var e = 0; e < 16 && con(beam, screen) < 7; e++) beam = mixH(beam, "#ffffff", 0.12);
    var hot = mixH(beam, "#ffffff", 0.55), grat = mixH(screen, beam, 0.2), words = mixH(beam, "#ffffff", 0.35);
    for (var w = 0; w < 10 && con(words, bezel) < 9; w++) words = mixH(words, "#ffffff", 0.2);
    return { screen: screen, bezel: bezel, beam: beam, hot: hot, grat: grat, words: words, emph: beam, kick: mixH(beam, bezel, 0.15) };
  }

  /** The screen and the readout in pixels. Pure (tests). 9:16: screen 8-46%, readout 49-63% (inside the Reels band). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) { L.screen = { x: 0.07 * W, y: 0.085 * H, w: 0.86 * W, h: 0.375 * H }; L.read = { x: 0.07 * W, y: 0.49 * H, w: 0.86 * W, h: 0.14 * H }; }
    else if (!wide) { L.screen = { x: 0.08 * W, y: 0.05 * H, w: 0.84 * W, h: 0.6 * H }; L.read = { x: 0.08 * W, y: 0.69 * H, w: 0.84 * W, h: 0.25 * H }; }
    else { L.screen = { x: 0.04 * W, y: 0.08 * H, w: 0.54 * W, h: 0.84 * H }; L.read = { x: 0.61 * W, y: 0.24 * H, w: 0.35 * W, h: 0.52 * H }; }
    return L;
  }

  /**
   * Edge points of a grey image (Sobel), strongest share `keep`, chained nearest-first into one beam path.
   * Returns [[x, y, jump], ...] in image pixels, jump = the beam blanks before this point. Pure (tests).
   */
  function trace(grey, w, h, keep, jumpAt, focus) {
    var mag = new Float32Array(w * h), all = [];
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var p = function (dx, dy) { return grey[(y + dy) * w + x + dx]; };
      var gx = p(1, -1) + 2 * p(1, 0) + p(1, 1) - p(-1, -1) - 2 * p(-1, 0) - p(-1, 1);
      var gy = p(-1, 1) + 2 * p(0, 1) + p(1, 1) - p(-1, -1) - 2 * p(0, -1) - p(1, -1);
      var rx = (x - w / 2) / (w * 0.42), ry = (y - h / 2) / (h * 0.46), m = Math.hypot(gx, gy) * Math.exp(-(rx * rx + ry * ry) * (focus || 0)); mag[y * w + x] = m; if (m > 0) all.push(m);
    }
    if (!all.length) return [];
    all.sort(function (a, b) { return a - b; });
    var th = all[Math.floor(all.length * (1 - keep))], pts = [];
    // thin: keep a point only when it is the strongest of its 2x2 cell
    for (var yy = 1; yy < h - 1; yy += 2) for (var xx = 1; xx < w - 1; xx += 2) {
      var best = -1, bx = 0, by = 0;
      for (var j = 0; j < 2; j++) for (var i = 0; i < 2; i++) { var v = mag[(yy + j) * w + xx + i]; if (v > best) { best = v; bx = xx + i; by = yy + j; } }
      if (best >= th) pts.push([bx, by]);
    }
    if (!pts.length) return [];
    var used = new Uint8Array(pts.length), out = [], cur = 0, ox = w / 2, oy = h / 2, bd = Infinity;
    pts.forEach(function (q, ix) { var d = Math.hypot(q[0] - ox, q[1] - oy); if (d < bd) { bd = d; cur = ix; } });
    for (var n = 0; n < pts.length; n++) {
      used[cur] = 1; var c = pts[cur], d0 = out.length ? Math.hypot(c[0] - out[out.length - 1][0], c[1] - out[out.length - 1][1]) : 0;
      out.push([c[0], c[1], out.length === 0 || d0 > jumpAt]);
      var nb = -1, nd = Infinity;
      for (var m2 = 0; m2 < pts.length; m2++) { if (used[m2]) continue; var dd = Math.abs(pts[m2][0] - c[0]) + Math.abs(pts[m2][1] - c[1]); if (dd < nd) { nd = dd; nb = m2; if (dd <= 2) break; } }
      if (nb < 0) break; cur = nb;
    }
    return out;
  }

  /** SVG path data for a chained trace mapped into a box; short beam stubs (< `minRun` points) dropped. Pure (tests). */
  function pathOf(pts, sx, sy, ox, oy, minRun) {
    var runs = [], cur = null;
    pts.forEach(function (p) { if (p[2] || !cur) { cur = []; runs.push(cur); } cur.push(p); });
    // smooth each run (two passes of a 3-point average) so the beam draws curves, not pixel stairs
    var smooth = function (r) { for (var pass = 0; pass < 2; pass++) r = r.map(function (p, i) { var a = r[Math.max(0, i - 1)], c = r[Math.min(r.length - 1, i + 1)]; return [(a[0] + 2 * p[0] + c[0]) / 4, (a[1] + 2 * p[1] + c[1]) / 4, p[2]]; }); return r; };
    return runs.filter(function (r) { return r.length >= minRun; }).map(function (r) {
      return smooth(r).map(function (p, i) { return (i ? "L" : "M") + (ox + p[0] * sx).toFixed(1) + " " + (oy + p[1] * sy).toFixed(1); }).join("");
    }).join("");
  }

  /** A Lissajous figure (3:2, phase 0.6) as path data inside a box. Pure (tests). */
  function lissajous(cx, cy, rx, ry, n) {
    var s = ""; for (var i = 0; i <= n; i++) { var t = (i / n) * Math.PI * 2; s += (i ? "L" : "M") + (cx + rx * Math.sin(3 * t + 0.6)).toFixed(1) + " " + (cy + ry * Math.sin(2 * t)).toFixed(1); }
    return s;
  }

  /** A sine sweep across the screen as path data. Pure (tests). */
  function sine(x, y, w, amp, cycles, n) {
    var s = ""; for (var i = 0; i <= n; i++) { var f = i / n; s += (i ? "L" : "M") + (x + f * w).toFixed(1) + " " + (y + amp * Math.sin(f * cycles * Math.PI * 2)).toFixed(1); }
    return s;
  }

  function readTrace(img, sw, sh, fx, fy) {
    var w = 170, h = Math.max(40, Math.round((w * sh) / sw));
    var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(w / iw, h / ih), cw = w / k, ch = h / k;
    x.filter = "blur(1px)";
    x.drawImage(img, clamp(fx * iw - cw / 2, 0, iw - cw), clamp(fy * ih - ch / 2, 0, ih - ch), cw, ch, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (var p = 0; p < w * h; p++) g[p] = (0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2]) / 255;
    return { pts: trace(g, w, h, 0.11, 4.5, 1.1), w: w, h: h };
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), Sc = L.screen;
    var NS = "http://www.w3.org/2000/svg";
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var svgEl = function (par, tag, at) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); par.appendChild(e); return e; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.bezel }, "scopex");
    host.setAttribute("data-why", "one instrument for the whole video: the photo drawn by one phosphor beam on a CRT screen");
    var rad = 3.2 * u, bz = Math.max(10, 1.4 * u);
    div(host, { left: px(Sc.x - bz), top: px(Sc.y - bz), width: px(Sc.w + 2 * bz), height: px(Sc.h + 2 * bz), borderRadius: px(rad + bz), background: mixH(P.bezel, "#ffffff", 0.05), boxShadow: "inset 0 0 0 " + px(0.35 * u) + " " + mixH(P.bezel, "#ffffff", 0.12) });
    var scr = div(host, { left: px(Sc.x), top: px(Sc.y), width: px(Sc.w), height: px(Sc.h), borderRadius: px(rad), overflow: "hidden", background: "radial-gradient(ellipse 75% 70% at 50% 48%, " + mixH(P.screen, P.beam, 0.07) + ", " + P.screen + " 78%)" });
    var svg = svgEl(scr, "svg", { width: Sc.w, height: Sc.h, viewBox: "0 0 " + Sc.w + " " + Sc.h, style: "position:absolute;left:0;top:0;overflow:visible" });
    // the graticule: 10 x 8 divisions, a centre cross with small ticks, no figures
    var gr = svgEl(svg, "g", { stroke: P.grat, "stroke-width": Math.max(1.5, 0.18 * u), fill: "none" });
    for (var gi = 1; gi < 10; gi++) svgEl(gr, "line", { x1: (Sc.w * gi) / 10, y1: 0, x2: (Sc.w * gi) / 10, y2: Sc.h, "stroke-dasharray": gi === 5 ? "none" : "2 " + (0.9 * u).toFixed(1), opacity: gi === 5 ? 0.9 : 0.6 });
    for (var gj = 1; gj < 8; gj++) svgEl(gr, "line", { x1: 0, y1: (Sc.h * gj) / 8, x2: Sc.w, y2: (Sc.h * gj) / 8, "stroke-dasharray": gj === 4 ? "none" : "2 " + (0.9 * u).toFixed(1), opacity: gj === 4 ? 0.9 : 0.6 });
    for (var tk = 1; tk < 50; tk++) { svgEl(gr, "line", { x1: (Sc.w * tk) / 50, y1: Sc.h / 2 - 0.6 * u, x2: (Sc.w * tk) / 50, y2: Sc.h / 2 + 0.6 * u, opacity: 0.8 }); }
    var traceG = svgEl(svg, "g", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
    var dot = div(scr, { left: 0, top: 0, width: px(3.4 * u), height: px(3.4 * u), marginLeft: px(-1.7 * u), marginTop: px(-1.7 * u), borderRadius: "50%", background: "radial-gradient(circle, " + P.hot + " 0 18%, " + P.beam + "88 34%, rgba(0,0,0,0) 70%)", zIndex: 5, opacity: 0 });
    dot.setAttribute("data-why", "the beam: a bright dot drawing the trace");
    // a soft glass sheen over the screen
    div(scr, { left: 0, top: 0, width: px(Sc.w), height: px(Sc.h), background: "linear-gradient(160deg, rgba(255,255,255,0.06), rgba(255,255,255,0) 38%)", zIndex: 6, pointerEvents: "none" });
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var sw = Math.max(2.6, 0.36 * u);
    var addPath = function (g, d, k, t0, tEnd, draw) {
      var glow = svgEl(g, "path", { d: d, stroke: P.beam, "stroke-width": sw * 3.4, opacity: 0.16, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": k === 0 ? 0 : 1 });
      var core = svgEl(g, "path", { d: d, stroke: P.beam, "stroke-width": sw, opacity: 0.9, pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": k === 0 ? 0 : 1 });
      var ref = svgEl(g, "path", { d: d, stroke: P.hot, "stroke-width": sw * 1.2, opacity: 0.95, pathLength: 1, "stroke-dasharray": "0.12 0.88", "stroke-dashoffset": 0, opacity: k === 0 ? 0.95 : 0 });
      if (k > 0) {
        [glow, core].forEach(function (p) { tl.fromTo(p, { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 }, duration: draw, ease: "power1.inOut", immediateRender: false }, t0 + 0.05); });
        tl.fromTo(ref, { opacity: 0 }, { opacity: 0.95, duration: 0.2, ease: "none", immediateRender: false }, t0 + 0.05 + draw);
        // the beam dot rides the head of the trace while it is drawn (power1.inOut sampled, as the stroke)
        try {
          var len = core.getTotalLength(), n = 24, ez = function (f) { return f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; };
          var at = function (f) { var q = core.getPointAtLength(len * ez(f)); return { x: q.x, y: q.y }; }, p0 = at(0);
          tl.set(dot, { opacity: 1, x: p0.x, y: p0.y }, t0 + 0.05);
          for (var s1 = 1; s1 <= n; s1++) { var q1 = at(s1 / n); tl.to(dot, { x: q1.x, y: q1.y, duration: draw / n, ease: "none", immediateRender: false }, t0 + 0.05 + (draw * (s1 - 1)) / n); }
          tl.to(dot, { opacity: 0, duration: 0.15, ease: "none", immediateRender: false }, t0 + 0.05 + draw);
        } catch (e) { /* no dot */ }
      }
      // persistence: the refresh pass keeps travelling the trace while it is read
      var from = k === 0 ? 0 : t0 + 0.05 + draw, run = Math.max(0.5, tEnd - from);
      tl.fromTo(ref, { attr: { "stroke-dashoffset": 0 } }, { attr: { "stroke-dashoffset": -run / 1.4 }, duration: run, ease: "none", immediateRender: k === 0 }, from);
      return [glow, core, ref];
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt + 0.7 : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var g = svgEl(traceG, "g", { visibility: k === 0 ? "visible" : "hidden" });
      if (k > 0) tl.set(g, { visibility: "visible" }, t0);
      tl.set(g, { visibility: "hidden" }, tEnd + 0.4);
      // a slow zoom toward the subject on the screen (the timebase stretching), so a held trace never stands still
      g.style.transformOrigin = (Sc.w / 2) + "px " + (Sc.h / 2) + "px";
      tl.fromTo(g, { scale: 1 }, { scale: 1.07, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      var draw = Math.min(1.5, Math.max(0.8, (tEnd - t0) * 0.38)), paths = null, beamD = null;
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pad = 0.05, bw = Sc.w * (1 - 2 * pad), bh = Sc.h * (1 - 2 * pad);
        (function (g, img, fx, fy, k, t0, tEnd, draw) {
          var go = function () {
            try {
              var r = readTrace(img, bw, bh, fx, fy), s = bw / r.w, d = pathOf(r.pts, s, s, Sc.w * pad, Sc.h * pad + (bh - r.h * s) / 2, 6);
              if (d) addPath(g, d, k, t0, tEnd, draw);
            } catch (e) { /* screen stays bare */ }
          };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(g, img, fx, fy, k, t0, tEnd, draw);
        g.setAttribute("data-why", "the photo read as its edges and drawn by one beam; a refresh pass keeps the trace alive while it is read");
      } else {
        beamD = lissajous(Sc.w / 2, Sc.h / 2, Sc.w * 0.36, Sc.h * 0.34, 360);
        paths = addPath(g, beamD, k, t0, tEnd, draw);
        var cz = svgEl(g, "g", {}); cz.appendChild(paths[0]); cz.appendChild(paths[1]); cz.appendChild(paths[2]);
        cz.style.transformOrigin = (Sc.w / 2) + "px " + (Sc.h / 2) + "px";
        tl.fromTo(cz, { rotation: -4 }, { rotation: 4, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        g.setAttribute("data-why", "a words-only beat: a slow Lissajous figure while the line is read");
      }
      // the cut: the old trace decays while a sine wave sweeps across the screen
      if (tNext != null) {
        tl.to(g, { opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, tNext - 0.3);
        var sp = svgEl(traceG, "path", { d: sine(0, Sc.h / 2, Sc.w, Sc.h * 0.16, 3, 160), stroke: P.hot, "stroke-width": sw * 1.4, fill: "none", pathLength: 1, "stroke-dasharray": "0.35 1.4", "stroke-dashoffset": 0.35, opacity: 0 });
        sp.setAttribute("data-why", "the cut: a sine wave sweeps across while the old picture decays");
        tl.set(sp, { opacity: 0.95 }, tNext - 0.3);
        tl.fromTo(sp, { attr: { "stroke-dashoffset": 0.35 } }, { attr: { "stroke-dashoffset": -1.05 }, duration: 0.42, ease: "power1.in", immediateRender: false }, tNext - 0.3);
        tl.set(sp, { opacity: 0 }, tNext + 0.14);
      }
      // the readout: the kicker as a channel tag, the line typed word by word
      var R = L.read, rd = div(host, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), zIndex: 10, visibility: k === 0 ? "visible" : "hidden" });
      if (k > 0) tl.set(rd, { visibility: "visible" }, t0);
      tl.set(rd, { visibility: "hidden" }, tNext != null ? tNext : tEnd);
      var tagH = kick ? Math.max(30, 3.4 * u) * 1.25 : 0;
      if (kick) { var kt = div(rd, { left: 0, top: 0, color: P.kick, fontSize: px(Math.max(30, 3.4 * u)), whiteSpace: "nowrap" }, "scopekick"); kt.textContent = "CH1 \u25B8 " + kick; }
      if (line) {
        var lh = R.h - tagH - 0.5 * u, lb = div(rd, { left: 0, top: px(tagH + 0.5 * u), width: px(R.w), height: px(lh), display: "flex", alignItems: "flex-start" });
        var base = (photo ? (L.tall ? 7.2 : 6.4) : (L.tall ? 8.6 : 7.4)) * u;
        var tx = div(lb, { position: "relative", width: px(R.w), fontSize: px(base), color: P.words, textShadow: "0 0 " + px(1.2 * u) + " " + P.beam + "66" }, "scopeline");
        var ws = [];
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
          txt.split(/(\s+)/).forEach(function (wd) {
            if (!wd) return;
            if (/^\s+$/.test(wd)) { tx.appendChild(document.createTextNode(" ")); return; }
            var sp2 = document.createElement("span"); sp2.textContent = wd; if (em) Object.assign(sp2.style, { color: P.emph, borderBottom: px(Math.max(3, 0.4 * u)) + " solid " + P.emph }); tx.appendChild(sp2); ws.push(sp2);
          });
        });
        var fs = base; for (var t2 = 0; t2 < 16 && (tx.offsetHeight > lh || tx.scrollWidth > R.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (k > 0) ws.forEach(function (sp3, wi) { tl.fromTo(sp3, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: "none", immediateRender: false }, t0 + 0.12 + wi * 0.09); });
      }
    });
  }

  G.PulseScope = { build: build, palette: palette, layout: layout, trace: trace, pathOf: pathOf, lissajous: lissajous, sine: sine };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseScope;
})(typeof window !== "undefined" ? window : globalThis);
