/*
 * Pulse Look part "vellum" (Video styles plan section 6.3, framing devices: illuminated manuscript; after the general
 * craft of illuminated books — a miniature in a gilded frame, a gilded initial, rubrics in red, a vine border — ideas only;
 * no manuscript, letter or ornament copied; every vine, leaf and gold sheen drawn by us, colours from the brand).
 *
 * data.lookWorld = "vellum" (set by a Look's `world: "vellum"`, e.g. look.illuminated-page). The whole video is ONE
 * vellum page per beat (the brand's light colour pulled toward warm calfskin, faint ruling, darker at the edges). Each
 * photo beat the owner's photo becomes the page's MINIATURE: painted once in canvas as flat tempera (soft colour levels,
 * a little more colour, the photo's own outlines inked thin) inside a burnished gold frame with a deep blue band of gold
 * dots. The line is the TEXT of the page in the head font in iron-gall ink (>= 7:1), its FIRST LETTER a big GILDED
 * INITIAL (a gold square with the letter in deep blue, a vine tendril off it), the *emphasis* RUBRICATED in red
 * (>= 4.5:1), the kicker a small red rubric above. A vine border (stem and leaves in the accent and gold) runs down the
 * outer margin and along the foot.
 * Every beat is illuminated in order, as a scribe works: the vine border draws on, the miniature is laid in from the top,
 * the gold initial is set and catches the light (a sheen passes over all the gold), then the text is written line by line
 * (left-to-right clips). Every cut is the next page: the old page goes pale and the new one is illuminated; no dissolve.
 * Words-only beats: a page of text only, the initial bigger, between two ruled red lines.
 * 9:16: miniature, initial and text inside the safe band for the words (288-1248 px); square: miniature on top, text
 * under it; wide: miniature left, text right. Deterministic: a fixed hash; plain seekable tweens.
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
  var SVGNS = "http://www.w3.org/2000/svg";

  /** Vellum, ink, rubric red, gold, blue and vine colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var vellum = mixH(mixH(light, "#efe0bf", 0.6), "#ffffff", 0.04); for (var i = 0; i < 8 && lum(vellum) < 0.68; i++) vellum = mixH(vellum, "#f8f0dc", 0.3);
    var ink = mixH(dark, "#2a1d12", 0.6); for (var q = 0; q < 10 && con(ink, vellum) < 7.5; q++) ink = mixH(ink, "#000000", 0.25);
    var red = mixH("#b3261e", a, 0.2); for (var e = 0; e < 14 && con(red, vellum) < 4.5; e++) red = mixH(red, "#3d0505", 0.15);
    var blue = mixH("#233d8c", a, 0.08); for (var b = 0; b < 10 && con(blue, "#d9b25a") < 4.5; b++) blue = mixH(blue, "#000020", 0.2);
    var vine = mixH(a, "#3f6b3a", 0.35); for (var v = 0; v < 10 && con(vine, vellum) < 3; v++) vine = mixH(vine, "#000000", 0.15);
    return { vellum: vellum, ink: ink, red: red, blue: blue, vine: vine, gold: "#d9b25a", goldHi: "#f6e2a0", goldLo: "#9a7228", accent: a };
  }

  /** The page's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.mini = { x: 0.16 * W, y: 0.105 * H, w: 0.68 * W, h: 0.37 * H };
      L.kick = { x: 0.14 * W, y: 0.5 * H, w: 0.72 * W, h: 0.022 * H };
      L.cap = { x: 0.12 * W, y: 0.53 * H, w: 0.19 * W, h: 0.19 * W };
      L.line = { x: 0.325 * W, y: 0.528 * H, w: 0.56 * W, h: 0.12 * H };
      L.stCap = { x: 0.12 * W, y: 0.33 * H, w: 0.22 * W, h: 0.22 * W };
      L.stLine = { x: 0.37 * W, y: 0.325 * H, w: 0.52 * W, h: 0.2 * H };
      L.vine = { x: 0.04 * W, y: 0.06 * H, w: 0.06 * W, h: 0.88 * H };
    } else if (W < H * 1.3) {
      L.mini = { x: 0.2 * W, y: 0.06 * H, w: 0.6 * W, h: 0.5 * H };
      L.kick = { x: 0.14 * W, y: 0.6 * H, w: 0.72 * W, h: 0.045 * H };
      L.cap = { x: 0.13 * W, y: 0.665 * H, w: 0.19 * H, h: 0.19 * H };
      L.line = { x: 0.335 * W, y: 0.66 * H, w: 0.55 * W, h: 0.27 * H };
      L.stCap = { x: 0.12 * W, y: 0.3 * H, w: 0.24 * H, h: 0.24 * H };
      L.stLine = { x: 0.39 * W, y: 0.29 * H, w: 0.5 * W, h: 0.42 * H };
      L.vine = { x: 0.035 * W, y: 0.05 * H, w: 0.06 * W, h: 0.9 * H };
      L.stack = true;
    } else {
      L.mini = { x: 0.1 * W, y: 0.1 * H, w: 0.42 * W, h: 0.78 * H };
      L.kick = { x: 0.57 * W, y: 0.22 * H, w: 0.34 * W, h: 0.06 * H };
      L.cap = { x: 0.57 * W, y: 0.31 * H, w: 0.12 * W, h: 0.12 * W };
      L.line = { x: 0.7 * W, y: 0.3 * H, w: 0.23 * W, h: 0.5 * H };
      L.stCap = { x: 0.18 * W, y: 0.3 * H, w: 0.22 * H, h: 0.22 * H };
      L.stLine = { x: 0.32 * W, y: 0.28 * H, w: 0.5 * W, h: 0.44 * H };
      L.vine = { x: 0.03 * W, y: 0.06 * H, w: 0.04 * W, h: 0.88 * H };
    }
    return L;
  }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }

  function vnoise(x, y, s) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** The first letter and the rest of a line, `*` emphasis kept on the rest. Pure (tests). */
  function initial(line) {
    var s = String(line || "").trim(), m = s.match(/^(\*?)([A-Za-z0-9\u00C0-\u024F])/);
    if (!m) return { cap: "", rest: s };
    var rest = m[1] ? "*" + s.slice(2) : s.slice(1);
    if (rest === "*" || /^\*\*/.test(rest)) rest = rest.replace(/^\*\*?/, "");
    // an emphasis that was only the initial's word: "*B*read" stays readable
    rest = rest.replace(/^\*(\s)/, "$1");
    return { cap: m[2].toUpperCase(), rest: rest };
  }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.22)));
    return best;
  }

  /** The miniature painted as flat tempera into a canvas (half scale); false without a picture. */
  function paintMini(cv, img, P, fx, fy) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
      if (!img || !img.naturalWidth) return false;
      var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), cw = w / s, ch = h / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      ctx.filter = "blur(1.2px) saturate(1.35)"; ctx.drawImage(img, sx, sy, cw, ch, 0, 0, w, h); ctx.filter = "none";
      var im = ctx.getImageData(0, 0, w, h), d = im.data, N = w * h, Y = new Float32Array(N), Ink = rgb(P.ink), Vl = rgb(P.vellum);
      for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      var E = new Float32Array(N);
      for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) { var q = y * w + x, gx = Y[q + 1] - Y[q - 1], gy = Y[q + w] - Y[q - w]; E[q] = Math.sqrt(gx * gx + gy * gy); }
      var es = Array.from(E.filter(function (v, ix) { return ix % 5 === 0; })).sort(function (a, b) { return a - b; }), eT = es[Math.floor(es.length * 0.9)];
      var step = 42;
      for (var o = 0; o < N; o++) {
        var oo = o * 4;
        for (var c = 0; c < 3; c++) {
          // flat colour levels, pulled a little toward the vellum (tempera sits on the page)
          var v = Math.round(d[oo + c] / step) * step;
          d[oo + c] = clamp(v * 0.9 + Vl[c] * 0.1, 0, 255);
        }
        if (E[o] > eT) { var t = clamp((E[o] - eT) / (eT + 1), 0.4, 0.85); for (var c2 = 0; c2 < 3; c2++) d[oo + c2] = d[oo + c2] * (1 - t) + Ink[c2] * t; }
      }
      ctx.putImageData(im, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** The vellum: warm calfskin with faint mottling and darker edges, painted once (quarter scale). */
  function paintVellum(cv, P) {
    var W = cv.width, H = cv.height, ctx = cv.getContext("2d"), im = ctx.createImageData(W, H), O = im.data, V = rgb(P.vellum);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2, edge = 1 - 0.13 * Math.pow(Math.max(Math.abs(dx), Math.abs(dy)), 3);
      var mott = 0.975 + 0.05 * vnoise(x / 18, y / 18, 4) + 0.025 * vnoise(x / 5, y / 5, 8) + 0.012 * hash(x, y, 5), o = (y * W + x) * 4;
      O[o] = V[0] * edge * mott; O[o + 1] = V[1] * edge * mott; O[o + 2] = V[2] * edge * mott * 0.98; O[o + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  }

  /** The vine border's path (a stem winding down a w x h box, and its leaves). Pure (tests). */
  function vinePath(w, h, seed) {
    var turns = Math.max(4, Math.round(h / (w * 2.2))), seg = h / turns, d = "M " + (w / 2).toFixed(1) + " 0", leaves = [];
    for (var i = 0; i < turns; i++) {
      var y0 = i * seg, side = i % 2 === 0 ? 1 : -1;
      d += " C " + (w / 2 + side * w * 0.55).toFixed(1) + " " + (y0 + seg * 0.25).toFixed(1) + ", " + (w / 2 + side * w * 0.55).toFixed(1) + " " + (y0 + seg * 0.75).toFixed(1) + ", " + (w / 2).toFixed(1) + " " + (y0 + seg).toFixed(1);
      leaves.push({ x: w / 2 + side * w * 0.42, y: y0 + seg * 0.5, r: side > 0 ? 35 : -35 - 180 * 0, side: side, big: hash(i, 2, seed) > 0.5 });
    }
    return { d: d, leaves: leaves };
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.vellum }, "vellumfx");
    host.setAttribute("data-why", "the whole video one illuminated book; each photo a miniature in gold, each line the page's text with a gilded initial");
    var bg = document.createElement("canvas"); bg.width = Math.round(W / 2); bg.height = Math.round(H / 2);
    Object.assign(bg.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) }); host.appendChild(bg);
    try { paintVellum(bg, P); } catch (e) { /* the plain vellum stays */ }
    var gold = "linear-gradient(135deg, " + P.goldLo + " 0%, " + P.gold + " 30%, " + P.goldHi + " 48%, " + P.gold + " 62%, " + P.goldLo + " 100%)";
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var sheen = function (par, box, at, k) {
      var s2 = div(par, { left: "0", top: "0", width: px(box.w), height: px(box.h), overflow: "hidden", pointerEvents: "none" });
      var band = div(s2, { left: px(-0.6 * box.w), top: px(-0.5 * box.h), width: px(0.45 * box.w), height: px(2 * box.h), background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,250,225,0.75), rgba(255,255,255,0))", transform: "rotate(20deg)", mixBlendMode: "screen" });
      tl.fromTo(band, { x: 0 }, { x: 2.1 * box.w, duration: 0.9, ease: "power1.inOut", immediateRender: k === 0 }, at);
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a page: the miniature in gold, the gilded initial and the text written on" : "a words-only page: a big gilded initial and the text between red rules");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0);
      if (tNext != null) {
        // the old page goes pale just before the next one is illuminated
        tl.to(layer, { opacity: 0.0, duration: 0.25, ease: "power1.in", immediateRender: false }, tNext - 0.25);
        tl.set(layer, { visibility: "hidden" }, tNext);
      } else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var T = k === 0 ? 0 : t0, spd = k === 0 ? 0.3 : 1;
      // the vine border draws on down the outer margin
      var Vb = L.vine, svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("width", Vb.w.toFixed(0)); svg.setAttribute("height", Vb.h.toFixed(0)); svg.setAttribute("viewBox", "0 0 " + Vb.w.toFixed(1) + " " + Vb.h.toFixed(1));
      Object.assign(svg.style, { position: "absolute", left: px(Vb.x), top: px(Vb.y), overflow: "visible" });
      layer.appendChild(svg);
      var vp = vinePath(Vb.w, Vb.h, 7 + k), stem = document.createElementNS(SVGNS, "path");
      stem.setAttribute("d", vp.d); stem.setAttribute("fill", "none"); stem.setAttribute("stroke", P.vine); stem.setAttribute("stroke-width", (0.55 * u).toFixed(1)); stem.setAttribute("stroke-linecap", "round");
      svg.appendChild(stem);
      var len = 0; try { len = stem.getTotalLength(); } catch (e) { len = Vb.h * 1.6; }
      if (!len) len = Vb.h * 1.6;
      stem.setAttribute("stroke-dasharray", len.toFixed(1)); stem.setAttribute("stroke-dashoffset", k === 0 ? "0" : len.toFixed(1));
      if (k > 0) tl.to(stem, { attr: { "stroke-dashoffset": 0 }, duration: 0.9, ease: "power1.inOut", immediateRender: false }, T);
      vp.leaves.forEach(function (lf, j) {
        var g = document.createElementNS(SVGNS, "g"); g.setAttribute("transform", "translate(" + lf.x.toFixed(1) + " " + lf.y.toFixed(1) + ")");
        var e1 = document.createElementNS(SVGNS, "ellipse"), rr = (lf.big ? 1.6 : 1.2) * u;
        e1.setAttribute("rx", (rr * 1.7).toFixed(1)); e1.setAttribute("ry", rr.toFixed(1)); e1.setAttribute("transform", "rotate(" + (lf.side > 0 ? -35 : 35) + ")");
        e1.setAttribute("fill", j % 3 === 2 ? P.gold : P.vine);
        g.appendChild(e1); svg.appendChild(g);
        var inner = e1; // leaves open as the stem reaches them
        tl.fromTo(inner, { opacity: k === 0 ? 1 : 0 }, { opacity: 1, duration: 0.2, ease: "none", immediateRender: k === 0 }, T + (k === 0 ? 0 : 0.9 * (j + 0.5) / vp.leaves.length));
      });
      if (photo) {
        var M = L.mini, fr = 1.2 * u, band = 1.6 * u;
        var frame = div(layer, { left: px(M.x - fr - band), top: px(M.y - fr - band), width: px(M.w + 2 * (fr + band)), height: px(M.h + 2 * (fr + band)), background: gold, boxShadow: "0 " + px(0.4 * u) + " " + px(1.2 * u) + " rgba(60,40,10,0.35)" });
        frame.setAttribute("data-why", "the miniature's burnished gold frame and blue band of gold dots");
        var blueB = div(frame, { left: px(fr), top: px(fr), width: px(M.w + 2 * band), height: px(M.h + 2 * band), background: P.blue, backgroundImage: "radial-gradient(" + P.gold + " 0 " + px(0.28 * u) + ", rgba(0,0,0,0) " + px(0.34 * u) + ")", backgroundSize: px(2.2 * u) + " " + px(2.2 * u), backgroundPosition: px(0.5 * u) + " " + px(0.5 * u) });
        var pic = div(blueB, { left: px(band), top: px(band), width: px(M.w), height: px(M.h), overflow: "hidden", background: P.vellum });
        var cv = document.createElement("canvas"); cv.width = Math.round(M.w / 2); cv.height = Math.round(M.h / 2);
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(M.w), height: px(M.h), transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
        pic.appendChild(cv);
        var img = el("bi" + i);
        (function (cv, img, fx, fy) { var go = function () { paintMini(cv, img, P, fx, fy); }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(cv, img, fx, fy);
        // the miniature is laid in from the top, then breathes closer
        var st = { p: k === 0 ? 1 : 0 }, setM = function () { cv.style.clipPath = st.p >= 1 ? "none" : "inset(0 0 " + ((1 - st.p) * 100).toFixed(1) + "% 0)"; };
        setM();
        if (k > 0) tl.to(st, { p: 1, duration: 0.6, ease: "steps(6)", immediateRender: false, onUpdate: setM }, T + 0.1);
        tl.fromTo(frame, { opacity: k === 0 ? 1 : 0 }, { opacity: 1, duration: 0.25, ease: "power1.out", immediateRender: k === 0 }, T);
        tl.fromTo(cv, { scale: 1.0 }, { scale: 1.035, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        sheen(frame, { w: M.w + 2 * (fr + band), h: M.h + 2 * (fr + band) }, T + 0.6 * spd, k);
      }
      if (kick && photo) {
        var KB = L.kick, kc = div(layer, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start" });
        var kt = div(kc, { color: P.red, fontSize: px(Math.max(28, Math.min(KB.h * 0.82, 3 * u))) }, "vellumkick");
        kt.textContent = kick;
        tl.fromTo(kc, { opacity: k === 0 ? 1 : 0 }, { opacity: 1, duration: 0.25, immediateRender: k === 0 }, T + 0.7 * spd);
      }
      if (line) {
        var parts = initial(line), CB = photo ? L.cap : L.stCap, TB = photo ? L.line : L.stLine;
        if (!photo) {
          // the words-only page: two ruled red lines above and below the text
          div(layer, { left: px(CB.x), top: px(Math.min(CB.y, TB.y) - 2.4 * u), width: px(TB.x + TB.w - CB.x), height: px(0.35 * u), background: P.red });
          div(layer, { left: px(CB.x), top: px(Math.max(CB.y + CB.h, TB.y + TB.h) + 2.4 * u), width: px(TB.x + TB.w - CB.x), height: px(0.35 * u), background: P.red });
        }
        if (parts.cap) {
          var cap = div(layer, { left: px(CB.x), top: px(CB.y), width: px(CB.w), height: px(CB.h), background: gold, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 0 0 " + px(0.45 * u) + " " + P.blue + ", inset 0 0 0 " + px(0.9 * u) + " " + P.goldHi });
          cap.setAttribute("data-why", "the gilded initial: the line's first letter in blue on burnished gold");
          var cl = div(cap, { position: "relative", color: P.blue, fontSize: px(CB.h * 0.74), lineHeight: "1" }, "vellumcap");
          cl.textContent = parts.cap;
          // a tendril off the initial's corner
          var tsv = document.createElementNS(SVGNS, "svg"); tsv.setAttribute("width", (CB.w * 0.6).toFixed(0)); tsv.setAttribute("height", (CB.h * 0.6).toFixed(0));
          Object.assign(tsv.style, { position: "absolute", left: px(CB.x - CB.w * 0.32), top: px(CB.y + CB.h * 0.72), overflow: "visible" });
          var tp = document.createElementNS(SVGNS, "path"), tw = CB.w * 0.6, th2 = CB.h * 0.6;
          tp.setAttribute("d", "M " + (tw * 0.55).toFixed(1) + " 0 C " + (tw * 0.1).toFixed(1) + " " + (th2 * 0.2).toFixed(1) + ", " + (tw * 0.05).toFixed(1) + " " + (th2 * 0.7).toFixed(1) + ", " + (tw * 0.45).toFixed(1) + " " + (th2 * 0.75).toFixed(1));
          tp.setAttribute("fill", "none"); tp.setAttribute("stroke", P.vine); tp.setAttribute("stroke-width", (0.45 * u).toFixed(1)); tp.setAttribute("stroke-linecap", "round");
          tsv.appendChild(tp); layer.insertBefore(tsv, cap);
          tl.fromTo(cap, { scale: k === 0 ? 1 : 0.86, opacity: k === 0 ? 1 : 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.6)", immediateRender: k === 0 }, T + 0.45 * spd);
          tl.fromTo(tsv, { opacity: k === 0 ? 1 : 0 }, { opacity: 1, duration: 0.3, immediateRender: k === 0 }, T + 0.6 * spd);
          sheen(cap, { w: CB.w, h: CB.h }, T + 0.8 * spd, k);
        }
        var al = "left";
        var lb = div(layer, { left: px(TB.x), top: px(TB.y), width: px(TB.w), height: px(TB.h), display: "flex", alignItems: "flex-start", justifyContent: "flex-start" });
        var restPlain = parts.rest.trim();
        // Audit 33: a words-only page held its text to three lines, so a ten-word statement came out at photo-line size in the
        // top third of its ruled block on 9:16; it may now take five lines and fills the block.
        var fs = fit(parts.cap + restPlain, TB.w, TB.h, (photo ? (L.tall || L.stack ? 6.2 : 5.5) : 9) * u, photo ? (L.tall || L.stack ? 3 : 5) : 5);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: al }, "vellumline");
        // the initial's letter is shown in the gold square; the text starts with the rest of its first word
        parts.rest.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.red; c.style.whiteSpace = "nowrap"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > TB.h || tx.scrollWidth > TB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        // the scribe writes it: a left-to-right clip per line of text (lines measured once at build)
        var lh = fs * 1.2, nl = Math.max(1, Math.round(tx.offsetHeight / lh) || 1), wr = { p: k === 0 ? nl : 0 };
        var setT = function () {
          if (wr.p >= nl) { tx.style.clipPath = "none"; return; }
          var full = Math.floor(wr.p), part = wr.p - full, hFull = (full / nl) * 100, hPart = ((full + 1) / nl) * 100;
          tx.style.clipPath = "polygon(0 0, 100% 0, 100% " + hFull.toFixed(2) + "%, " + (part * 100).toFixed(2) + "% " + hFull.toFixed(2) + "%, " + (part * 100).toFixed(2) + "% " + hPart.toFixed(2) + "%, 0 " + hPart.toFixed(2) + "%)";
        };
        setT();
        if (k > 0) tl.to(wr, { p: nl, duration: Math.min(1.2, 0.45 * nl), ease: "none", immediateRender: false, onUpdate: setT }, T + 0.6);
      }
    });
  }

  G.PulseVellum = { build: build, palette: palette, layout: layout, hash: hash, initial: initial, fit: fit, vinePath: vinePath };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseVellum;
})(typeof window !== "undefined" ? window : globalThis);
