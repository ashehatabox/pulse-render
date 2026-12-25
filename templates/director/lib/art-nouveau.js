/*
 * Pulse Look part "nouveau" (Video styles plan section 6.3, framing devices: "art nouveau frame"; after the general
 * grammar of 1890s decorative posters: a round-topped picture window in front of a big ornamented halo disc, whiplash
 * vines with leaves curling up both sides, flat muted colours with one dark contour line, and the words on a lettering
 * panel; nothing copied, no real artist, poster, product or typeface; every part drawn by us from the brand's colours and
 * the owner's photo).
 *
 * data.lookWorld = "nouveau" (set by a Look's `world: "nouveau"`, e.g. look.art-nouveau). The whole video is ONE
 * decorative poster: a parchment field in a double contour frame, a halo disc of concentric rings and petal segments
 * turning slowly, two whiplash vines (cubic curves with leaves) climbing both sides, whole from frame 0, their leaves
 * breathing, a flower frieze along the bottom on 9:16. Each photo stands in the round-topped window, toned toward the
 * poster's colours; the line and kicker on the lettering panel. Every cut is a PETAL WIPE: the next photo opens as a pie
 * sweeping round the halo's centre while the halo's petals turn a step. A words-only beat fills the window with a flat
 * panel and the line large. Deterministic: SVG drawn once; per frame one rotation, one push, one pie path.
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

  /** Parchment, contour line, halo tones, leaf green, panel and words colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b"), g = hexOk(brand && brand.ground, "#f6efe4"), k = hexOk(brand && brand.ink, "#33241b");
    var dark = lum(g) <= lum(k) ? g : k;
    var paper = mixH(lum(g) > lum(k) ? g : k, "#efe4c8", 0.55); if (lum(paper) < 0.62) paper = mixH(paper, "#f6ecd2", 0.6);
    var line = mixH(dark, "#2a1e14", 0.5); for (var q = 0; q < 6 && con(line, paper) < 9; q++) line = mixH(line, "#000000", 0.25);
    var gold = mixH(a, "#c9a14a", 0.62);
    var halo1 = mixH(gold, paper, 0.45), halo2 = mixH(a, paper, 0.5);
    var leaf = mixH("#7f8f5e", a, 0.15);
    var panel = mixH(paper, "#fbf6e6", 0.5);
    var emph = a; for (var q2 = 0; q2 < 10 && con(emph, panel) < 4.5; q2++) emph = mixH(emph, line, 0.18);
    return { paper: paper, line: line, gold: gold, halo1: halo1, halo2: halo2, leaf: leaf, leafLight: mixH(leaf, paper, 0.4), flower: mixH(a, paper, 0.25), panel: panel, words: line, emph: emph, kick: mixH(gold, line, 0.45) };
  }

  /** Places in pixels. 9:16: the lettering panel inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.halo = { cx: 0.5 * W, cy: 0.29 * H, r: 0.43 * W };
      L.win = { x: 0.2 * W, y: 0.115 * H, w: 0.6 * W, h: 0.38 * H };
      L.panel = { x: 0.08 * W, y: 0.515 * H, w: 0.84 * W, h: 0.13 * H };
      L.frieze = { y: 0.7 * H, h: 0.22 * H };
    } else if (!wide) {
      L.halo = { cx: 0.32 * W, cy: 0.48 * H, r: 0.3 * W };
      L.win = { x: 0.15 * W, y: 0.13 * H, w: 0.34 * W, h: 0.74 * H };
      L.panel = { x: 0.59 * W, y: 0.2 * H, w: 0.36 * W, h: 0.6 * H };
      L.frieze = null;
    } else {
      L.halo = { cx: 0.3 * W, cy: 0.5 * H, r: 0.21 * W };
      L.win = { x: 0.2 * W, y: 0.12 * H, w: 0.2 * W, h: 0.76 * H };
      L.panel = { x: 0.52 * W, y: 0.26 * H, w: 0.38 * W, h: 0.48 * H };
      L.frieze = null;
    }
    L.margin = 3.2 * u;
    return L;
  }

  /** SVG path of the round-topped window (x, y, w, h). Pure (tests). */
  function archPath(x, y, w, h) {
    var r = w / 2;
    return "M" + x + "," + (y + h) + " L" + x + "," + (y + r) + " A" + r + "," + r + " 0 0 1 " + (x + w) + "," + (y + r) + " L" + (x + w) + "," + (y + h) + " Z";
  }

  /** A pie from angle 0 (top) clockwise to `p` (0..1) round (cx, cy), radius r. Pure (tests). */
  function pie(cx, cy, r, p) {
    p = clamp(p, 0, 1);
    if (p <= 0) return "M" + cx + "," + cy + " Z";
    if (p >= 0.9999) return "M" + (cx - r) + "," + cy + " A" + r + "," + r + " 0 1 1 " + (cx + r) + "," + cy + " A" + r + "," + r + " 0 1 1 " + (cx - r) + "," + cy + " Z";
    var a = p * Math.PI * 2 - Math.PI / 2, ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
    return "M" + cx + "," + cy + " L" + cx + "," + (cy - r) + " A" + r + "," + r + " 0 " + (p > 0.5 ? 1 : 0) + " 1 " + ex.toFixed(1) + "," + ey.toFixed(1) + " Z";
  }

  /** A whiplash vine from (x0, y0) up to (x1, y1): one S curve with a curl at the top, as a path string. Pure. */
  function vine(x0, y0, x1, y1, side) {
    var dx = x1 - x0, dy = y1 - y0, s = side;
    var c1x = x0 + s * Math.abs(dy) * 0.32, c1y = y0 + dy * 0.3, c2x = x1 - s * Math.abs(dy) * 0.38, c2y = y0 + dy * 0.62;
    var cr = Math.abs(dy) * 0.06;
    return "M" + x0.toFixed(1) + "," + y0.toFixed(1) + " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + x1.toFixed(1) + "," + y1.toFixed(1) +
      " c" + (s * cr * 1.4).toFixed(1) + "," + (-cr * 0.4).toFixed(1) + " " + (s * cr * 1.6).toFixed(1) + "," + (cr * 1.4).toFixed(1) + " " + (s * cr * 0.4).toFixed(1) + "," + (cr * 1.5).toFixed(1) +
      " c" + (-s * cr * 0.8).toFixed(1) + "," + (cr * 0.1).toFixed(1) + " " + (-s * cr * 0.9).toFixed(1) + "," + (-cr * 0.8).toFixed(1) + " " + (-s * cr * 0.3).toFixed(1) + "," + (-cr * 0.9).toFixed(1);
  }

  /** Font size for the lettering within `lines` lines (~0.56 em a character). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.56), h / (n * 1.18)));
    return best;
  }

  function tone(img, w, h, fx, fy, P) {
    var cw = Math.round(Math.min(900, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.filter = "saturate(0.62) contrast(1.06) sepia(0.22)";
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    x.filter = "none";
    // a soft wash of the poster's paper over the light tones, so the photo sits in the poster's colours
    x.globalCompositeOperation = "multiply"; x.fillStyle = mixH(P.paper, "#ffffff", 0.35); x.fillRect(0, 0, cw, ch);
    x.globalCompositeOperation = "source-over";
    return c.toDataURL("image/jpeg", 0.9);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }
  var uid = 0;

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), id = "nv" + (++uid);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "nouveaux");
    host.setAttribute("data-why", "the whole video one decorative poster: a round-topped window before a turning halo, whiplash vines up both sides");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    var dur = lastAt + 1, lw = Math.max(3, 0.42 * u), Hl = L.halo, Wn = L.win;
    // paper texture: a faint fibre wash
    div(host, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse at 50% 35%, " + mixH(P.paper, "#ffffff", 0.18) + ", " + P.paper + " 60%, " + mixH(P.paper, P.line, 0.08) + ")" });
    // the frame: a double contour inset
    var fs = svg(host, W, H, 1), m = L.margin;
    node(fs, "rect", { x: m, y: m, width: W - 2 * m, height: H - 2 * m, fill: "none", stroke: P.line, "stroke-width": lw * 1.4, rx: 1.2 * u });
    node(fs, "rect", { x: m + 1.1 * u, y: m + 1.1 * u, width: W - 2 * m - 2.2 * u, height: H - 2 * m - 2.2 * u, fill: "none", stroke: P.gold, "stroke-width": lw * 0.8, rx: 0.8 * u });
    // the halo: concentric rings, a ring of petal segments and dots; turns slowly, steps at every cut
    var haloWrap = div(host, { left: px(Hl.cx - Hl.r), top: px(Hl.cy - Hl.r), width: px(Hl.r * 2), height: px(Hl.r * 2), zIndex: 2, transformOrigin: "50% 50%" });
    haloWrap.setAttribute("data-why", "the halo disc behind the window: rings and petals, turning slowly; it steps a petal at every cut");
    var hs = svg(haloWrap, Hl.r * 2, Hl.r * 2, 0), R = Hl.r, c = R;
    node(hs, "circle", { cx: c, cy: c, r: R - lw, fill: P.halo1, stroke: P.line, "stroke-width": lw });
    node(hs, "circle", { cx: c, cy: c, r: R * 0.86, fill: P.halo2, stroke: P.line, "stroke-width": lw * 0.7 });
    var NP = 24;
    for (var p = 0; p < NP; p++) {
      var a0 = (p / NP) * Math.PI * 2, a1 = ((p + 1) / NP) * Math.PI * 2, r0 = R * 0.62, r1 = R * 0.84;
      var pt = function (aa, rr) { return (c + Math.cos(aa) * rr).toFixed(1) + "," + (c + Math.sin(aa) * rr).toFixed(1); };
      var mid = (a0 + a1) / 2;
      node(hs, "path", { d: "M" + pt(a0 + 0.02, r0) + " Q" + pt(mid, r1 * 1.07) + " " + pt(a1 - 0.02, r0) + " Z", fill: p % 2 ? P.halo1 : P.gold, stroke: P.line, "stroke-width": lw * 0.55 });
      node(hs, "circle", { cx: (c + Math.cos(mid) * R * 0.93).toFixed(1), cy: (c + Math.sin(mid) * R * 0.93).toFixed(1), r: R * 0.018, fill: P.line });
    }
    node(hs, "circle", { cx: c, cy: c, r: R * 0.6, fill: P.halo1, stroke: P.line, "stroke-width": lw * 0.7 });
    tl.fromTo(haloWrap, { rotation: 0 }, { rotation: 0.55 * dur, duration: dur, ease: "none", immediateRender: true }, 0);
    // the vines: two whiplash curves with leaves climbing both sides of the window, drawn in on the first beat
    var vs = svg(host, W, H, 3), vg = node(vs, "g", {});
    vs.setAttribute("data-why", "whiplash vines curling up both sides of the window, leaves breathing");
    var baseY = L.tall ? 0.7 * H : Wn.y + Wn.h + 0.5 * u, topY = Hl.cy - Hl.r * 0.72, vx = Math.max(m + 3 * u, Hl.cx - Hl.r * 1.02), vx2 = Math.min(W - m - 3 * u, Hl.cx + Hl.r * 1.02);
    var vinesD = [vine(vx + 2 * u, baseY, vx + Hl.r * 0.16, topY, -1), vine(vx2 - 2 * u, baseY, vx2 - Hl.r * 0.16, topY, 1)];
    var leaves = [];
    vinesD.forEach(function (d, vi) {
      var pth = node(vg, "path", { d: d, fill: "none", stroke: P.leaf, "stroke-width": lw * 3.2, "stroke-linecap": "round" });
      node(vg, "path", { d: d, fill: "none", stroke: P.line, "stroke-width": lw * 0.6, "stroke-linecap": "round", "stroke-opacity": 0.85 });
      var len = 0; try { len = pth.getTotalLength(); } catch (e) { len = 0; }
      if (len > 0) {
        for (var lf = 1; lf <= 5; lf++) {
          var at = pth.getPointAtLength(len * (0.12 + lf * 0.15)), side = lf % 2 ? 1 : -1, sz = 2.6 * u * (1.2 - lf * 0.08);
          var leafG = node(vg, "g", { transform: "translate(" + at.x.toFixed(1) + "," + at.y.toFixed(1) + ") rotate(" + ((vi ? 1 : -1) * (side * 50 + 10)) + ")" });
          node(leafG, "path", { d: "M0,0 Q" + sz * 0.6 + "," + -sz * 0.55 + " " + sz * 1.7 + ",0 Q" + sz * 0.6 + "," + sz * 0.55 + " 0,0 Z", fill: lf % 2 ? P.leaf : P.leafLight, stroke: P.line, "stroke-width": lw * 0.5 });
          leaves.push(leafG);
        }
      }
    });
    // 9:16: a flower frieze along the bottom (no words; under the apps' buttons)
    if (L.frieze) {
      var Fz = L.frieze, fz = svg(host, W, H, 2);
      fz.setAttribute("data-why", "a frieze of stylised flowers along the bottom of the poster");
      node(fz, "rect", { x: m + 1.1 * u, y: Fz.y, width: W - 2 * m - 2.2 * u, height: Fz.h, fill: mixH(P.leaf, P.paper, 0.72) });
      node(fz, "line", { x1: m + 1.1 * u, y1: Fz.y, x2: W - m - 1.1 * u, y2: Fz.y, stroke: P.line, "stroke-width": lw });
      // a gold tile band at the foot
      for (var tb = 0; tb < 18; tb++) node(fz, "rect", { x: m + 1.1 * u + tb * (W - 2 * m - 2.2 * u) / 18, y: Fz.y + Fz.h - 3.2 * u, width: (W - 2 * m - 2.2 * u) / 18, height: 3.2 * u, fill: tb % 2 ? P.gold : P.halo2, stroke: P.line, "stroke-width": lw * 0.4 });
      // tall stylised lilies of three heights with long leaves, the stems curving like the vines
      for (var fl = 0; fl < 5; fl++) {
        var fxp = W * (0.17 + fl * 0.165), hgt = Fz.h * (fl % 2 ? 0.55 : 0.72), fyp = Fz.y + Fz.h - 3.2 * u - hgt, rr2 = 4.6 * u, sx = (fl % 2 ? 1 : -1) * 2.4 * u;
        node(fz, "path", { d: "M" + fxp + "," + (Fz.y + Fz.h - 3.2 * u) + " C" + (fxp + sx) + "," + (fyp + hgt * 0.7) + " " + (fxp - sx) + "," + (fyp + hgt * 0.3) + " " + fxp + "," + (fyp + rr2 * 0.4), fill: "none", stroke: P.leaf, "stroke-width": lw * 1.8, "stroke-linecap": "round" });
        [-1, 1].forEach(function (sd) {
          var lx = fxp, ly = Fz.y + Fz.h - 3.2 * u - hgt * 0.18;
          node(fz, "path", { d: "M" + lx + "," + ly + " C" + (lx + sd * 4 * u) + "," + (ly - hgt * 0.2) + " " + (lx + sd * 6 * u) + "," + (ly - hgt * 0.45) + " " + (lx + sd * 7.5 * u) + "," + (ly - hgt * 0.6) + " C" + (lx + sd * 3 * u) + "," + (ly - hgt * 0.4) + " " + (lx + sd * 1.5 * u) + "," + (ly - hgt * 0.2) + " " + lx + "," + ly + " Z", fill: sd > 0 ? P.leaf : P.leafLight, stroke: P.line, "stroke-width": lw * 0.5 });
        });
        [-1, 0, 1].forEach(function (pe) {
          node(fz, "path", { d: "M" + fxp + "," + (fyp + rr2 * 0.4) + " C" + (fxp + pe * rr2 * 1.1 - rr2 * 0.4) + "," + (fyp - rr2 * 0.2) + " " + (fxp + pe * rr2 * 0.9) + "," + (fyp - rr2 * (pe ? 0.9 : 1.3)) + " " + (fxp + pe * rr2 * 0.7) + "," + (fyp - rr2 * (pe ? 1.1 : 1.5)) + " C" + (fxp + pe * rr2 * 0.3 + rr2 * 0.4) + "," + (fyp - rr2 * 0.6) + " " + (fxp + pe * rr2 * 0.2) + "," + fyp + " " + fxp + "," + (fyp + rr2 * 0.4) + " Z", fill: pe ? P.flower : mixH(P.flower, P.gold, 0.4), stroke: P.line, "stroke-width": lw * 0.55 });
        });
      }
    }
    // leaves breathe
    leaves.forEach(function (lg, j) { lg.style.transformBox = "fill-box"; });
    var breathe = { t: 0 };
    tl.fromTo(breathe, { t: 0 }, { t: dur, duration: dur, ease: "none", immediateRender: true, onUpdate: function () {
      for (var j = 0; j < leaves.length; j++) leaves[j].style.opacity = (0.86 + 0.14 * Math.sin(breathe.t * 1.3 + j)).toFixed(3);
      vs.style.transform = "translateY(" + (Math.sin(breathe.t * 0.7) * 0.25 * u).toFixed(2) + "px)";
    } }, 0);
    // the window: a contour arch; photos inside it are clipped to the arch
    var ws = svg(host, W, H, 5), defs = node(ws, "defs", {});
    var archD = archPath(Wn.x, Wn.y, Wn.w, Wn.h);
    var cp = node(defs, "clipPath", { id: id + "a" }); node(cp, "path", { d: archD });
    var picG = node(ws, "g", { "clip-path": "url(#" + id + "a)" });
    node(picG, "rect", { x: Wn.x, y: Wn.y, width: Wn.w, height: Wn.h, fill: P.panel });
    var frameTop = svg(host, W, H, 7);
    node(frameTop, "path", { d: archD, fill: "none", stroke: P.line, "stroke-width": lw * 2 });
    node(frameTop, "path", { d: archPath(Wn.x - 1.2 * u, Wn.y - 1.2 * u, Wn.w + 2.4 * u, Wn.h + 1.2 * u), fill: "none", stroke: P.gold, "stroke-width": lw });
    // the lettering panel: rounded cartouche with a gold inner rule
    var Pa = L.panel;
    var pan = div(host, { left: px(Pa.x), top: px(Pa.y), width: px(Pa.w), height: px(Pa.h), zIndex: 8, background: P.panel, border: px(lw) + " solid " + P.line, borderRadius: px(Math.min(Pa.h, Pa.w) * 0.22), boxShadow: "inset 0 0 0 " + px(0.8 * u) + " " + P.panel + ", inset 0 0 0 " + px(0.8 * u + lw * 0.8) + " " + P.gold });
    pan.setAttribute("data-why", "the lettering panel: the kicker in spaced capitals, the line beneath, the key word in the accent");
    var words = function (par, R, line, kick, base, lines) {
      var box = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" });
      var kh = 0;
      if (kick) { var kt = div(box, { position: "relative", color: P.kick, fontSize: px(Math.max(28, Math.min(line ? 3.2 * u : 4.6 * u, base * (line ? 0.42 : 1)))), marginBottom: px(0.8 * u) }, "nvkick"); kt.textContent = "\u2766 " + kick + " \u2766"; for (var q = 0; q < 12 && kt.scrollWidth > R.w; q++) kt.style.fontSize = px(Math.max(28, parseFloat(kt.style.fontSize) * 0.9)); if (kt.scrollWidth > R.w) { kt.style.whiteSpace = "normal"; kt.style.width = px(R.w); kt.style.lineHeight = "1.3"; } kh = kt.offsetHeight + 0.8 * u; }
      if (!line) return box;
      var tx = div(box, { position: "relative", width: px(R.w), color: P.words }, "nvline");
      var f = fit(line, R.w, R.h - kh, base, lines); tx.style.fontSize = px(f);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(s2); }
        else tx.appendChild(document.createTextNode(seg));
      });
      for (var t2 = 0; t2 < 16 && (box.scrollHeight > R.h + 1 || tx.scrollWidth > R.w + 1) && f > 3 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return box;
    };
    var inPad = 2.6 * u;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tOut = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      // the picture in the window (a photo toned to the poster, or a flat panel with the line large)
      var g = node(picG, "g", {}), clipId = id + "p" + k;
      var pc = node(defs, "clipPath", { id: clipId }), piePath = node(pc, "path", { d: pie(Hl.cx, Hl.cy, Math.hypot(W, H), k === 0 ? 1 : 0) });
      g.setAttribute("clip-path", "url(#" + clipId + ")");
      var holder = null;
      if (photo) {
        var im = node(g, "image", { x: Wn.x, y: Wn.y, width: Wn.w, height: Wn.h, preserveAspectRatio: "xMidYMid slice" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (im, img) { var go = function () { try { im.setAttribute("href", tone(img, Wn.w, Wn.h, fx, fy, P)); } catch (e) { im.setAttribute("href", img.src); } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(im, img);
        im.style.transformBox = "fill-box"; im.style.transformOrigin = (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%";
        tl.fromTo(im, { scale: 1.0 }, { scale: 1.07, duration: Math.max(1, tOut - t0 + 0.6), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else {
        node(g, "rect", { x: Wn.x, y: Wn.y, width: Wn.w, height: Wn.h, fill: P.panel });
        node(g, "rect", { x: Wn.x, y: Wn.y + Wn.h * 0.7, width: Wn.w, height: Wn.h * 0.3, fill: mixH(P.leaf, P.panel, 0.7) });
      }
      // words on the panel (and on a words-only beat, also large inside the window)
      var lay = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 9, visibility: k === 0 ? "visible" : "hidden" });
      lay.setAttribute("data-why", photo ? "this photo's line on the lettering panel" : "a words-only beat: the line large in the window, the kicker on the panel");
      if (photo) { if (line || kick) words(lay, { x: Pa.x + inPad, y: Pa.y + inPad * 0.6, w: Pa.w - 2 * inPad, h: Pa.h - 1.2 * inPad }, line, kick, (L.tall ? 6.2 : 6.6) * u, L.tall ? 2 : 5); }
      else {
        // audit 32: the line goes on the lettering panel, large (inside the narrow square window it shrank to about 3 u and
        // left the panel empty); the window holds one big fleuron in the leaf colour
        words(lay, { x: Pa.x + inPad, y: Pa.y + inPad * 0.6, w: Pa.w - 2 * inPad, h: Pa.h - 1.2 * inPad }, line, kick, (L.tall ? 7 : 7.4) * u, L.tall ? 3 : 5);
        var orn = div(lay, { left: px(Wn.x), top: px(Wn.y + Wn.h * 0.12), width: px(Wn.w), height: px(Wn.h * 0.56), display: "flex", alignItems: "center", justifyContent: "center", color: mixH(P.leaf, P.emph, 0.35), fontSize: px(Math.min(Wn.w * 0.5, Wn.h * 0.4)), lineHeight: "1" }, "nvorn");
        orn.textContent = "\u2766";
      }
      if (k > 0) {
        tl.set(lay, { visibility: "visible" }, t0 + 0.12);
        tl.fromTo(lay, { opacity: 0, y: 0.8 * u }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, t0 + 0.12);
        // the petal wipe: the next picture opens as a pie round the halo's centre, the halo steps one petal
        var pp = { p: 0 };
        tl.to(hs, { rotation: "+=15", duration: 0.6, ease: "power2.inOut", immediateRender: false }, t0 - 0.2);
        tl.fromTo(pp, { p: 0 }, { p: 1, duration: 0.6, ease: "power2.inOut", immediateRender: false, onUpdate: function () { piePath.setAttribute("d", pie(Hl.cx, Hl.cy, Math.hypot(W, H), pp.p)); } }, t0 - 0.2);
      }
      if (tNext != null) {
        tl.to(lay, { opacity: 0, duration: 0.18, ease: "power1.in", immediateRender: false }, tNext - 0.12);
        tl.set(lay, { visibility: "hidden" }, tNext + 0.1);
        tl.set(g, { attr: { visibility: "hidden" } }, tNext + 0.5);
      } else tl.set(lay, { visibility: "hidden" }, lastAt);
    });
  }

  G.PulseNouveau = { build: build, palette: palette, layout: layout, archPath: archPath, pie: pie, vine: vine, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseNouveau;
})(typeof window !== "undefined" ? window : globalThis);
