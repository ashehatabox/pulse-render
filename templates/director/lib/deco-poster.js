/*
 * Pulse Look part "deco" (Video styles plan section 6.3, photo treatments: "Art Deco"; after the general visual grammar
 * of 1920s-30s Art Deco posters and lobbies: strict symmetry, a sunburst fan, stepped (ziggurat) frames, double metal
 * hairlines, chevrons, tall spaced capitals; nothing copied, no real building, poster, brand or emblem; every part drawn by
 * us from the brand's colours and the owner's photo).
 *
 * data.lookWorld = "deco" (set by a Look's `world: "deco"`, e.g. look.deco-poster). The whole video is one symmetrical
 * poster wall in the brand's deepest tone with ONE metal (the accent leaned toward brass, lifted until it reads): a fan of
 * thin rays from the bottom centre turning very slowly, a double hairline border with stepped corners. Each photo beat:
 * the owner's photo printed once as a two-tone plate (deep tone to the light tone, the accent in the middle tones) inside
 * a STEPPED window (three steps each side of its top, a flat foot), framed by two metal hairlines; above it the kicker in
 * widely spaced capitals between two chevrons; below it the line in tall upper case on a plaque with stepped ends, the
 * emphasis in the metal. Every cut is a FAN WIPE: the next poster opens from the bottom centre like a folding fan
 * sweeping left to right across the old one, its edge a metal ray. A words-only beat is the plaque large in the middle
 * over the fan. Deterministic: plates painted once; plain tweens and one proxy for the fan's angle.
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

  /** Wall, metal, plaque and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var wall = mixH(dark, "#0c0c10", 0.35); for (var q = 0; q < 10 && lum(wall) > 0.02; q++) wall = mixH(wall, "#000000", 0.22);
    var cream = mixH(light, "#f3ead6", 0.4); for (var j = 0; j < 8 && con(cream, wall) < 12; j++) cream = mixH(cream, "#ffffff", 0.3);
    var metal = mixH(a, "#c9a55a", 0.5); for (var e = 0; e < 14 && con(metal, wall) < 5.2; e++) metal = mixH(metal, "#f6e3a8", 0.16);
    var plaque = mixH(wall, metal, 0.1);
    return { wall: wall, cream: cream, metal: metal, plaque: plaque, words: cream, emph: metal, mid: mixH(a, wall, 0.2) };
  }

  /** The stepped window outline as polygon points (x, y in px), symmetric: three steps each side of the top. Pure (tests). */
  function stepped(x, y, w, h, st) {
    var s = st, pts = [[x, y + 3 * s], [x + s, y + 3 * s], [x + s, y + 2 * s], [x + 2 * s, y + 2 * s], [x + 2 * s, y + s], [x + 3 * s, y + s], [x + 3 * s, y],
      [x + w - 3 * s, y], [x + w - 3 * s, y + s], [x + w - 2 * s, y + s], [x + w - 2 * s, y + 2 * s], [x + w - s, y + 2 * s], [x + w - s, y + 3 * s], [x + w, y + 3 * s], [x + w, y + h], [x, y + h]];
    return pts;
  }

  /** Places in pixels. 9:16: every word inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.win = { x: 0.13 * W, y: 0.195 * H, w: 0.74 * W, h: 0.31 * H };
      L.kick = { cx: 0.5 * W, cy: 0.166 * H, w: 0.8 * W, h: 0.028 * H };
      L.plaque = { cx: 0.5 * W, cy: 0.583 * H, w: 0.88 * W, h: 0.124 * H };
      L.stPlaque = { cx: 0.5 * W, cy: 0.42 * H, w: 0.86 * W, h: 0.24 * H };
    } else if (!wide) {
      L.win = { x: 0.27 * W, y: 0.13 * H, w: 0.46 * W, h: 0.5 * H };
      L.kick = { cx: 0.5 * W, cy: 0.075 * H, w: 0.8 * W, h: 0.05 * H };
      L.plaque = { cx: 0.5 * W, cy: 0.79 * H, w: 0.84 * W, h: 0.19 * H };
      L.stPlaque = { cx: 0.5 * W, cy: 0.52 * H, w: 0.84 * W, h: 0.36 * H };
    } else {
      L.win = { x: 0.37 * W, y: 0.12 * H, w: 0.26 * W, h: 0.5 * H };
      L.kick = { cx: 0.5 * W, cy: 0.07 * H, w: 0.6 * W, h: 0.06 * H };
      L.plaque = { cx: 0.5 * W, cy: 0.8 * H, w: 0.62 * W, h: 0.2 * H };
      L.stPlaque = { cx: 0.5 * W, cy: 0.5 * H, w: 0.7 * W, h: 0.4 * H };
    }
    L.step = Math.max(10, 2.2 * u);
    L.fan = { cx: 0.5 * W, cy: H * 1.02, r: Math.hypot(W, H) * 1.1 };
    return L;
  }

  /** The fan wipe's clip polygon for sweep progress p (0 = closed on the left, 1 = open). Pure (tests). */
  function fanClip(cx, cy, r, p) {
    var a0 = Math.PI, a1 = Math.PI + Math.PI * clamp(p, 0, 1), n = 24, pts = [[cx, cy]];
    for (var i = 0; i <= n; i++) { var a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    if (p >= 1) pts.push([cx + r, cy + r], [cx - r, cy + r]);
    return "polygon(" + pts.map(function (q) { return px(q[0]) + " " + px(q[1]); }).join(", ") + ")";
  }

  /** Font size for the tall capitals within `lines` lines (spaced caps ~0.78 em a character). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.8), (w * n) / (chars * 0.76), h / (n * 1.12)));
    return best;
  }

  function plate(img, w, h, fx, fy, P) {
    var cw = Math.round(Math.min(900, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    var im = x.getImageData(0, 0, cw, ch), d = im.data, N = cw * ch, Y = new Float32Array(N);
    for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
    var smp = Array.from(Y.filter(function (v, ix) { return ix % 11 === 0; })).sort(function (a, b) { return a - b; });
    var lo = smp[Math.floor(smp.length * 0.02)], span = Math.max(24, smp[Math.floor(smp.length * 0.98)] - lo);
    var A = rgb(P.wall), M = rgb(P.mid), C = rgb(P.cream);
    for (var q = 0; q < N; q++) {
      var t = clamp((Y[q] - lo) / span, 0, 1); t = t * t * (3 - 2 * t);
      var r, g, b;
      if (t < 0.5) { var s = t / 0.5; r = A[0] + (M[0] - A[0]) * s; g = A[1] + (M[1] - A[1]) * s; b = A[2] + (M[2] - A[2]) * s; }
      else { var s2 = (t - 0.5) / 0.5; r = M[0] + (C[0] - M[0]) * s2; g = M[1] + (C[1] - M[1]) * s2; b = M[2] + (C[2] - M[2]) * s2; }
      d[q * 4] = r; d[q * 4 + 1] = g; d[q * 4 + 2] = b; d[q * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.88);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }
  var ptsStr = function (pts) { return pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); };
  var grow = function (pts, cx, cy, d) { return pts.map(function (q) { return [q[0] + Math.sign(q[0] - cx) * d, q[1] + Math.sign(q[1] - cy) * d]; }); };

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.wall }, "decox");
    host.setAttribute("data-why", "the whole video one symmetrical poster wall: a sunburst fan, stepped frames, one metal, every cut a fan wipe");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the fan of rays, drawn once, turning very slowly about the bottom centre
    var fanBox = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1 });
    var fs = svg(fanBox, W, H, 1), F = L.fan, rays = 34;
    for (var r = 0; r < rays; r++) {
      var a0 = Math.PI + (Math.PI * r) / rays, a1 = Math.PI + (Math.PI * (r + 0.5)) / rays;
      node(fs, "polygon", { points: ptsStr([[F.cx, F.cy], [F.cx + Math.cos(a0) * F.r, F.cy + Math.sin(a0) * F.r], [F.cx + Math.cos(a1) * F.r, F.cy + Math.sin(a1) * F.r]]), fill: P.metal, "fill-opacity": r % 2 ? 0.07 : 0.13 });
    }
    for (var ring = 1; ring <= 3; ring++) node(fs, "circle", { cx: F.cx, cy: F.cy, r: (0.16 + 0.07 * ring) * Math.max(W, H), fill: "none", stroke: P.metal, "stroke-opacity": 0.28, "stroke-width": Math.max(2, 0.25 * u) });
    fanBox.setAttribute("data-why", "the sunburst turns very slowly so the held poster never freezes");
    tl.fromTo(fanBox, { rotation: -2.5 }, { rotation: 2.5, duration: Math.max(4, lastAt), ease: "sine.inOut", transformOrigin: px(F.cx) + " " + px(F.cy), immediateRender: true }, 0);
    // the double border with stepped corners, fixed over everything but the words
    var bs = svg(host, W, H, 2), m = 2.6 * u, st = 1.6 * u;
    [0, 1.1 * u].forEach(function (d) {
      var x0 = m + d, y0 = m + d, x1 = W - m - d, y1 = H - m - d;
      node(bs, "polygon", { points: ptsStr([[x0 + st, y0], [x1 - st, y0], [x1 - st, y0 + st], [x1, y0 + st], [x1, y1 - st], [x1 - st, y1 - st], [x1 - st, y1], [x0 + st, y1], [x0 + st, y1 - st], [x0, y1 - st], [x0, y0 + st], [x0 + st, y0 + st]]), fill: "none", stroke: P.metal, "stroke-width": Math.max(2, 0.3 * u) });
    });
    // 9:16: a stepped fountain motif fills the lower poster under the words (no words there: under the apps' buttons)
    var fountBox = null;
    if (L.tall) {
      fountBox = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 });
      var ft = svg(fountBox, W, H, 2), fcx = W / 2, fy0 = 0.7 * H, fy1 = 0.9 * H;
      ft.setAttribute("data-why", "a fixed stepped fountain under the plaque keeps the tall poster symmetrical and full");
      for (var q = 0; q < 4; q++) {
        var hw = (0.12 + 0.075 * q) * W, top = fy0 + q * 0.028 * H, s3 = 1.4 * u;
        node(ft, "polyline", { points: ptsStr([[fcx - hw, fy1], [fcx - hw, top + 2 * s3], [fcx - hw + s3, top + 2 * s3], [fcx - hw + s3, top + s3], [fcx - hw + 2 * s3, top + s3], [fcx - hw + 2 * s3, top], [fcx + hw - 2 * s3, top], [fcx + hw - 2 * s3, top + s3], [fcx + hw - s3, top + s3], [fcx + hw - s3, top + 2 * s3], [fcx + hw, top + 2 * s3], [fcx + hw, fy1]]), fill: "none", stroke: P.metal, "stroke-opacity": 0.75 - q * 0.12, "stroke-width": Math.max(2, 0.28 * u) });
      }
      for (var v = -3; v <= 3; v++) node(ft, "line", { x1: fcx + v * 1.6 * u, y1: fy0 - 0.03 * H + Math.abs(v) * 0.012 * H, x2: fcx + v * 1.6 * u, y2: fy1, stroke: P.metal, "stroke-opacity": 0.5, "stroke-width": Math.max(2, 0.2 * u) });
      node(ft, "line", { x1: fcx - 0.4 * W, y1: fy1, x2: fcx + 0.4 * W, y2: fy1, stroke: P.metal, "stroke-width": Math.max(2, 0.3 * u) });
    }
    var plaqueOf = function (par, R, line, base, lines) {
      var s2 = Math.min(R.h * 0.22, 3 * u), x = R.cx - R.w / 2, y = R.cy - R.h / 2, w = R.w, h = R.h;
      var sv = svg(par, W, H, 5);
      var shape = [[x + s2, y], [x + w - s2, y], [x + w - s2, y + s2], [x + w, y + s2], [x + w, y + h - s2], [x + w - s2, y + h - s2], [x + w - s2, y + h], [x + s2, y + h], [x + s2, y + h - s2], [x, y + h - s2], [x, y + s2], [x + s2, y + s2]];
      node(sv, "polygon", { points: ptsStr(shape), fill: P.plaque, stroke: P.metal, "stroke-width": Math.max(2, 0.3 * u) });
      node(sv, "polygon", { points: ptsStr(grow(shape, R.cx, R.cy, -0.9 * u)), fill: "none", stroke: P.metal, "stroke-opacity": 0.55, "stroke-width": Math.max(1.5, 0.16 * u) });
      var inner = { w: w - 4 * s2, h: h - 1.6 * s2 };
      var box = div(par, { left: px(R.cx - inner.w / 2), top: px(R.cy - inner.h / 2), width: px(inner.w), height: px(inner.h), display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6 });
      var tx = div(box, { position: "relative", width: px(inner.w), color: P.words, textAlign: "center" }, "decoline");
      var f = fit(line, inner.w, inner.h, base, lines); tx.style.fontSize = px(f);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*[^*]+\*$/.test(seg)) { var sp = document.createElement("span"); sp.textContent = seg.slice(1, -1); Object.assign(sp.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(sp); }
        else tx.appendChild(document.createTextNode(seg));
      });
      for (var t2 = 0; t2 < 16 && (tx.offsetHeight > inner.h || tx.scrollWidth > inner.w + 1) && f > 3.2 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return { sv: sv, box: box };
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one poster: the photo in a stepped window, the kicker between chevrons, the line on a stepped plaque" : "a words-only poster: the plaque large over the fan");
      var hold = Math.max(0.8, tEnd - t0);
      if (k > 0) {
        // the fan wipe: this poster opens over the last from the bottom centre, left to right, its edge a metal ray
        var fw = { p: 0 }, cx = W / 2, cy = H * 1.02, R = Math.hypot(W, H) * 1.2, w0 = t0 - 0.5;
        var ew = Math.max(8, 0.9 * u), edge = div(host, { left: px(cx - ew / 2), top: px(cy - R), width: px(ew), height: px(R), background: "linear-gradient(90deg, rgba(0,0,0,0), " + P.metal + " 35%, #fff4d6 50%, " + P.metal + " 65%, rgba(0,0,0,0))", boxShadow: "0 0 " + px(2.4 * u) + " " + P.metal, zIndex: 60, transformOrigin: "50% 100%", visibility: "hidden" });
        edge.setAttribute("data-why", "the fan's leading rib: a bright metal ray sweeping the next poster in");
        tl.set(layer, { visibility: "visible", clipPath: fanClip(cx, cy, R, 0) }, w0);
        tl.set(edge, { visibility: "visible", rotation: -90 }, w0);
        tl.to(fw, { p: 1, duration: 0.5, ease: "power2.inOut", immediateRender: false, onUpdate: function () { layer.style.clipPath = fanClip(cx, cy, R, fw.p); edge.style.transform = "rotate(" + (-90 + 180 * fw.p).toFixed(2) + "deg)"; } }, w0);
        tl.set(layer, { clipPath: "none" }, t0 + 0.02);
        tl.set(edge, { visibility: "hidden" }, t0 + 0.02);
      }
      var back = div(layer, { left: 0, top: 0, width: px(W), height: px(H), background: "transparent" });
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.03);
      else tl.set(layer, { visibility: "hidden" }, lastAt);
      if (k > 0) {
        // during the wipe only, the new poster carries its own wall and fan so it covers the old one; then the shared,
        // turning fan shows through again
        back.style.background = P.wall; var fb2 = fanBox.cloneNode(true); fb2.style.transform = "none"; layer.insertBefore(fb2, back.nextSibling); fb2.style.zIndex = 0; back.style.zIndex = 0;
        var fo2 = fountBox ? fountBox.cloneNode(true) : null; if (fo2) { fo2.style.zIndex = 0; layer.insertBefore(fo2, fb2.nextSibling); }
        tl.set(fo2 ? [back, fb2, fo2] : [back, fb2], { visibility: "hidden" }, t0 + 0.06);
      }
      if (photo) {
        var Wn = L.win, sp = L.step, pts = stepped(Wn.x, Wn.y, Wn.w, Wn.h, sp), wcx = Wn.x + Wn.w / 2, wcy = Wn.y + Wn.h / 2;
        var win = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3, clipPath: "polygon(" + pts.map(function (q) { return px(q[0]) + " " + px(q[1]); }).join(", ") + ")" });
        var pim = div(win, { left: px(Wn.x), top: px(Wn.y), width: px(Wn.w), height: px(Wn.h), backgroundSize: "cover", backgroundColor: P.mid, transformOrigin: "50% 55%" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pim, img, w, h, fx, fy) { var go = function () { try { pim.style.backgroundImage = "url(" + plate(img, w, h, fx, fy, P) + ")"; } catch (e) { /* stays mid tone */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pim, img, Wn.w, Wn.h, fx, fy);
        pim.setAttribute("data-why", "a slow, level push toward the product: the poster stays symmetrical");
        tl.fromTo(pim, { scale: 1.0 }, { scale: 1.07, duration: hold, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        var fsv = svg(layer, W, H, 4);
        node(fsv, "polygon", { points: ptsStr(pts), fill: "none", stroke: P.metal, "stroke-width": Math.max(3, 0.45 * u) });
        node(fsv, "polygon", { points: ptsStr(grow(pts, wcx, wcy, 1.3 * u)), fill: "none", stroke: P.metal, "stroke-opacity": 0.6, "stroke-width": Math.max(2, 0.2 * u) });
        // a metal gleam that crosses the frame once while read
        var gl = div(layer, { left: px(Wn.x), top: px(Wn.y), width: px(Wn.w), height: px(Wn.h), zIndex: 3, pointerEvents: "none", overflow: "hidden" });
        gl.style.clipPath = "polygon(" + pts.map(function (q) { return px(q[0] - Wn.x) + " " + px(q[1] - Wn.y); }).join(", ") + ")";
        var gb = div(gl, { left: px(-0.5 * Wn.w), top: px(-0.2 * Wn.h), width: px(0.3 * Wn.w), height: px(1.4 * Wn.h), background: "linear-gradient(90deg, rgba(255,240,200,0), rgba(255,240,200,0.22), rgba(255,240,200,0))", transform: "rotate(18deg)" });
        tl.fromTo(gb, { x: 0 }, { x: 1.9 * Wn.w, duration: 1.4, ease: "power1.inOut", immediateRender: false }, t0 + Math.min(1.2, hold * 0.35));
        if (kick) {
          var KB = L.kick, kb = div(layer, { left: px(KB.cx - KB.w / 2), top: px(KB.cy - KB.h / 2), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6, color: P.metal, fontSize: px(Math.max(32, Math.min(KB.h * 0.95, 4 * u))) }, "decokick");
          kb.textContent = "\u00AB  " + kick + "  \u00BB";
        }
        if (line) {
          var pq = plaqueOf(layer, L.plaque, line, (L.tall ? 7 : 6.4) * u, L.tall ? 2 : 2);
          tl.fromTo(pq.box, { opacity: 0, y: 1.2 * u }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.05);
        }
      } else if (line) {
        var pq2 = plaqueOf(layer, L.stPlaque, line, 10 * u, 4);
        if (kick) {
          var KS = { cx: L.stPlaque.cx, cy: L.stPlaque.cy - L.stPlaque.h / 2 - 4.2 * u, w: L.stPlaque.w, h: 5 * u };
          var ks = div(layer, { left: px(KS.cx - KS.w / 2), top: px(KS.cy - KS.h / 2), width: px(KS.w), height: px(KS.h), display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6, color: P.metal, fontSize: px(Math.max(32, 4 * u)) }, "decokick");
          ks.textContent = "\u00AB  " + kick + "  \u00BB";
        }
        tl.fromTo(pq2.box, { scale: 0.97 }, { scale: 1.02, duration: hold, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
  }

  G.PulseDeco = { build: build, palette: palette, layout: layout, stepped: stepped, fanClip: fanClip, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseDeco;
})(typeof window !== "undefined" ? window : globalThis);
