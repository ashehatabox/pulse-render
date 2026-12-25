/*
 * Pulse Look part "benday" (Video styles plan section 6.3: halftone pop comic; after the general grammar of 1960s pop-art
 * panels blown up from comic printing: big regular Ben-Day dots, a black key plate, a few flat process colours, a
 * rectangular caption box and a jagged burst; nothing copied, no real artist, painting, comic or character; every part
 * drawn by us from the brand's colours and the owner's photo).
 *
 * data.lookWorld = "benday" (set by a Look's `world: "benday"`, e.g. look.pop-halftone). Each photo becomes ONE big
 * pop-art panel: printed once as a black key plate for the shadows, solid accent in the dark middle tones, a screen of
 * big regular accent DOTS whose size follows the tone in the middle, a second, finer dot screen in a light pop colour in
 * the light tones, and bare paper in the highlights; a thick black panel border on a paper ground with a dot field. The
 * kicker shouts from a jagged BURST, the line sits in a pale rectangular CAPTION BOX in comic capitals. Every cut is a
 * DOT SWELL: a full-frame screen of accent dots grows until the frame is solid colour, then shrinks off the next panel.
 * Deterministic: panels painted once; the swell is one pattern circle's radius driven by a proxy.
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

  /** Paper, key, accent dot, pop colour, caption box and burst colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#e4572e"), g = hexOk(brand && brand.ground, "#f6efe4"), k = hexOk(brand && brand.ink, "#33241b");
    var light = lum(g) >= lum(k) ? g : k;
    var paper = mixH(light, "#fbf7ec", 0.6); if (lum(paper) < 0.8) paper = mixH(paper, "#ffffff", 0.5);
    var key = "#111014";
    var dot = a; for (var q = 0; q < 10 && con(dot, paper) < 2.6; q++) dot = mixH(dot, "#000000", 0.14);
    for (var q2 = 0; q2 < 6 && con(dot, key) < 2.2; q2++) dot = mixH(dot, "#ffffff", 0.12);
    // the pop colour: a light yellow leaned a little toward the accent (process yellow in pop art)
    var pop = mixH("#ffd93b", a, 0.12); if (con(pop, dot) < 1.6) pop = mixH("#7fd3f0", a, 0.1);
    var box = mixH(pop, "#fff6c8", 0.55);
    return { paper: paper, key: key, dot: dot, pop: pop, box: box, words: key, emph: con(dot, box) >= 3 ? dot : mixH(dot, key, 0.45), burst: pop, burstInk: key };
  }

  /** Dot radius (in cells) for a tone t (0 = black, 1 = white) inside the dot band [lo, hi]: darker = bigger. Pure. */
  function dotR(t, lo, hi) { var s = clamp((t - lo) / (hi - lo), 0, 1); return 0.5 * Math.sqrt(1 - s) * 1.1; }

  /** Places in pixels. 9:16: every word inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.panel = { x: 0.06 * W, y: 0.2 * H, w: 0.88 * W, h: 0.42 * H };
      L.box = { x: 0.08 * W, y: 0.155 * H, w: 0.7 * W, h: 0.105 * H };
      L.burst = { cx: 0.76 * W, cy: 0.585 * H, r: 0.14 * W };
      L.stBox = { x: 0.1 * W, y: 0.27 * H, w: 0.8 * W, h: 0.3 * H };
    } else if (!wide) {
      L.panel = { x: 0.06 * W, y: 0.06 * H, w: 0.88 * W, h: 0.88 * H };
      L.box = { x: 0.08 * W, y: 0.08 * H, w: 0.62 * W, h: 0.2 * H };
      L.burst = { cx: 0.8 * W, cy: 0.8 * H, r: 0.13 * W };
      L.stBox = { x: 0.12 * W, y: 0.26 * H, w: 0.76 * W, h: 0.46 * H };
    } else {
      L.panel = { x: 0.2 * W, y: 0.06 * H, w: 0.6 * W, h: 0.88 * H };
      L.box = { x: 0.22 * W, y: 0.08 * H, w: 0.42 * W, h: 0.2 * H };
      L.burst = { cx: 0.74 * W, cy: 0.8 * H, r: 0.08 * W };
      L.stBox = { x: 0.26 * W, y: 0.26 * H, w: 0.48 * W, h: 0.46 * H };
    }
    L.cell = Math.max(12, 1.7 * u);
    return L;
  }

  /** The jagged burst's points round (cx, cy): `n` spikes, alternating radii. Pure (tests). */
  function burst(cx, cy, r, n) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) { var a = (Math.PI * i) / n - Math.PI / 2, rr = i % 2 ? r * 0.68 : r * (0.96 + 0.06 * Math.sin(i * 2.3)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82]); }
    return pts;
  }

  /** Font size for comic capitals within `lines` lines (~0.64 em a character). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.68), (w * n) / (chars * 0.64), h / (n * 1.12)));
    return best;
  }

  function panelPaint(img, w, h, fx, fy, P, cellPx) {
    var cw = Math.round(Math.min(1000, w)), ch = Math.round((cw * h) / w), sc = cw / w, cell = cellPx * sc;
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.filter = "blur(" + Math.max(1, cell * 0.32).toFixed(1) + "px)";
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    x.filter = "none";
    var d = x.getImageData(0, 0, cw, ch).data, N = cw * ch, Y = new Float32Array(N);
    for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
    var smp = Array.from(Y.filter(function (v, ix) { return ix % 13 === 0; })).sort(function (a, b) { return a - b; });
    var lo = smp[Math.floor(smp.length * 0.03)], span = Math.max(30, smp[Math.floor(smp.length * 0.97)] - lo);
    var tone = function (xx, yy) { var xi = clamp(Math.round(xx), 0, cw - 1), yi = clamp(Math.round(yy), 0, ch - 1); return clamp((Y[yi * cw + xi] - lo) / span, 0, 1); };
    // tone blurred over a cell (so the plates read as flat shapes, not photo texture)
    var cellTone = function (cx2, cy2, r) { var s = 0, n = 0; for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) { s += tone(cx2 + ox * r * 0.6, cy2 + oy * r * 0.6); n++; } return s / n; };
    x.fillStyle = P.paper; x.fillRect(0, 0, cw, ch);
    // light pop-colour screen (finer, 45 degrees) in the light middle tones
    var c2 = cell * 0.7;
    x.fillStyle = P.pop;
    for (var gy = -c2; gy < ch + c2; gy += c2 * 0.7071) for (var gx = ((Math.round(gy / (c2 * 0.7071)) % 2) * c2) / 2 - c2; gx < cw + c2; gx += c2) {
      var t2 = cellTone(gx, gy, c2); if (t2 < 0.55 || t2 > 0.9) continue;
      var r2 = c2 * 0.5 * Math.sqrt(1 - (t2 - 0.55) / 0.35) * 1.05; x.beginPath(); x.arc(gx, gy, r2, 0, Math.PI * 2); x.fill();
    }
    // accent: solid in the dark middle tones, big regular dots (0 degrees) in the middle tones
    x.fillStyle = P.dot;
    for (var yy = cell / 2; yy < ch + cell; yy += cell) for (var xx = cell / 2; xx < cw + cell; xx += cell) {
      var t = cellTone(xx, yy, cell);
      if (t < 0.16 || t > 0.62) continue;
      if (t < 0.28) { x.fillRect(xx - cell / 2, yy - cell / 2, cell + 0.6, cell + 0.6); continue; }
      x.beginPath(); x.arc(xx, yy, cell * dotR(t, 0.28, 0.62), 0, Math.PI * 2); x.fill();
    }
    // black key plate in the shadows, smoothed to flat shapes on a half-cell grid
    x.fillStyle = P.key; var kc = cell / 2;
    for (var ky = 0; ky < ch; ky += kc) for (var kx = 0; kx < cw; kx += kc) { if (cellTone(kx + kc / 2, ky + kc / 2, kc * 1.6) < 0.16) x.fillRect(kx, ky, kc + 0.6, kc + 0.6); }
    return c.toDataURL("image/jpeg", 0.9);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }
  var ptsStr = function (pts) { return pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); };
  var uid = 0;

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), cell = L.cell;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "bendayx");
    host.setAttribute("data-why", "the whole video pop-art panels: each photo printed in big dots and a black key, a caption box and a burst");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the paper ground: a faint dot field everywhere, so the whole frame is printed matter
    var gsv = svg(host, W, H, 0), id = "bdg" + (++uid);
    var pat = node(node(gsv, "defs", {}), "pattern", { id: id, width: cell * 1.4, height: cell * 1.4, patternUnits: "userSpaceOnUse" });
    node(pat, "circle", { cx: cell * 0.7, cy: cell * 0.7, r: cell * 0.18, fill: P.dot, "fill-opacity": 0.22 });
    node(gsv, "rect", { x: 0, y: 0, width: W, height: H, fill: "url(#" + id + ")" });
    if (L.tall) {
      // 9:16: under the panel (the apps' buttons, no words) a second, smaller panel strip of the same dots, cropped
      var lo = svg(host, W, H, 1);
      node(lo, "rect", { x: 0.06 * W, y: 0.69 * H, width: 0.88 * W, height: 0.2 * H, fill: mixH(P.pop, P.paper, 0.55), stroke: P.key, "stroke-width": Math.max(5, 0.9 * u) });
      var id2 = "bdl" + uid, p2 = node(node(lo, "defs", {}), "pattern", { id: id2, width: cell, height: cell, patternUnits: "userSpaceOnUse" });
      node(p2, "circle", { cx: cell / 2, cy: cell / 2, r: cell * 0.32, fill: P.dot });
      node(lo, "rect", { x: 0.06 * W, y: 0.69 * H, width: 0.88 * W, height: 0.2 * H, fill: "url(#" + id2 + ")", "fill-opacity": 0.4 });
      var cpid = "bdc" + uid, cp = node(node(lo, "defs", {}), "clipPath", { id: cpid }); node(cp, "rect", { x: 0.06 * W, y: 0.69 * H, width: 0.88 * W, height: 0.2 * H });
      var lg = node(lo, "g", { "clip-path": "url(#" + cpid + ")" });
      for (var sp = 0; sp < 9; sp++) node(lg, "line", { x1: 0.5 * W, y1: 0.79 * H, x2: 0.5 * W + Math.cos(sp * 0.7) * W, y2: 0.79 * H + Math.sin(sp * 0.7) * 0.3 * H, stroke: P.pop, "stroke-width": Math.max(4, 0.6 * u), "stroke-opacity": 0.9 });
    }
    // the dot swell for cuts: one full-frame layer whose pattern circle grows to solid and shrinks
    var sv = svg(host, W, H, 50), sid = "bds" + uid;
    var spat = node(node(sv, "defs", {}), "pattern", { id: sid, width: cell * 2, height: cell * 2, patternUnits: "userSpaceOnUse" });
    var sc1 = node(spat, "circle", { cx: cell, cy: cell, r: 0, fill: P.dot });
    var sc2 = node(spat, "circle", { cx: 0, cy: 0, r: 0, fill: P.dot }), sc3 = node(spat, "circle", { cx: cell * 2, cy: cell * 2, r: 0, fill: P.dot });
    var sc4 = node(spat, "circle", { cx: cell * 2, cy: 0, r: 0, fill: P.dot }), sc5 = node(spat, "circle", { cx: 0, cy: cell * 2, r: 0, fill: P.dot });
    node(sv, "rect", { x: 0, y: 0, width: W, height: H, fill: "url(#" + sid + ")" });
    sv.style.visibility = "hidden"; sv.setAttribute("data-why", "the cut: a screen of dots swells into solid colour and shrinks off the next panel");
    var swell = { r: 0 }, setR = function () { var r = (swell.r * cell * 1.36).toFixed(2); [sc1, sc2, sc3, sc4, sc5].forEach(function (c) { c.setAttribute("r", r); }); };
    var boxWords = function (par, R, line, base, lines) {
      var bx = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), background: P.box, border: px(Math.max(4, 0.7 * u)) + " solid " + P.key, boxShadow: px(1.1 * u) + " " + px(1.1 * u) + " 0 " + P.key, zIndex: 8 });
      var iw = R.w - 4 * u, ih = R.h - 2.4 * u;
      var inner = div(bx, { left: px(2 * u - Math.max(4, 0.7 * u)), top: px(1.2 * u - Math.max(4, 0.7 * u)), width: px(iw), height: px(ih), display: "flex", alignItems: "center", justifyContent: "flex-start" });
      var tx = div(inner, { position: "relative", width: px(iw), color: P.words, textAlign: "left" }, "bendayline");
      var f = fit(line, iw, ih, base, lines); tx.style.fontSize = px(f);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(s2); }
        else tx.appendChild(document.createTextNode(seg));
      });
      for (var t2 = 0; t2 < 16 && (tx.offsetHeight > ih || tx.scrollWidth > iw + 1) && f > 3.2 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return bx;
    };
    var kickIn = function (wrap, kick, bw, bh, r) {
      var kw = r * 1.26, kh = r * 0.86;
      var kb = div(wrap, { left: px(bw / 2 - kw / 2), top: px(bh / 2 - kh / 2), width: px(kw), height: px(kh), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", zIndex: 2, color: P.burstInk, transform: "rotate(-6deg)" }, "bendaykick");
      var t = div(kb, { position: "relative", width: px(kw) }); t.textContent = kick;
      var f = Math.max(30, Math.min(r * 0.36, 5 * u)); t.style.fontSize = px(f);
      for (var n = 0; n < 14 && (t.scrollWidth > kw + 1 || t.offsetHeight > kh) && f > 30; n++) { f *= 0.9; t.style.fontSize = px(Math.max(30, f)); }
      return kb;
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var hold = Math.max(0.8, tEnd - t0);
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one pop-art panel: the photo in dots and a black key, the line in a caption box, the kicker in a burst" : "a words-only panel: the caption box large on a dot field");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.02); else tl.set(layer, { visibility: "hidden" }, lastAt);
      if (photo) {
        var Pn = L.panel, pan = div(layer, { left: px(Pn.x), top: px(Pn.y), width: px(Pn.w), height: px(Pn.h), overflow: "hidden", background: P.paper, border: px(Math.max(6, 1.0 * u)) + " solid " + P.key, boxSizing: "border-box", zIndex: 2 });
        var pim = div(pan, { left: 0, top: 0, width: "100%", height: "100%", backgroundSize: "cover", transformOrigin: ((Number.isFinite(b.focusX) ? b.focusX : 0.5) * 100).toFixed(0) + "% 55%" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pim, img, w, h, fx, fy) { var go = function () { try { pim.style.backgroundImage = "url(" + panelPaint(img, w, h, fx, fy, P, cell) + ")"; } catch (e) { /* stays paper */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pim, img, Pn.w, Pn.h, fx, fy);
        pim.setAttribute("data-why", "a slow push into the dots toward the product, as if the panel were blown up further");
        tl.fromTo(pim, { scale: 1.0 }, { scale: 1.08, duration: hold + 0.2, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        if (line) {
          var bx = boxWords(layer, L.box, line, (L.tall ? 6.4 : 5.6) * u, 2);
          tl.fromTo(bx, { x: -1.5 * u, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: "power3.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.12);
        }
        if (kick) {
          var Bu = L.burst, bw0 = Bu.r * 2.4, bh0 = Bu.r * 2.1;
          var bwrap = div(layer, { left: px(Bu.cx - bw0 / 2), top: px(Bu.cy - bh0 / 2), width: px(bw0), height: px(bh0), zIndex: 9, transformOrigin: "50% 50%" });
          var bs = svg(bwrap, bw0, bh0, 1);
          node(bs, "polygon", { points: ptsStr(burst(bw0 / 2 + 0.8 * u, bh0 / 2 + 0.8 * u, Bu.r, 12)), fill: P.key });
          node(bs, "polygon", { points: ptsStr(burst(bw0 / 2, bh0 / 2, Bu.r, 12)), fill: P.burst, stroke: P.key, "stroke-width": Math.max(4, 0.6 * u) });
          kickIn(bwrap, kick, bw0, bh0, Bu.r);
          var popIn = k === 0 ? 0 : t0 + 0.2;
          bwrap.setAttribute("data-why", "the burst pops once, then breathes");
          tl.fromTo(bwrap, { scale: k === 0 ? 1 : 0.2 }, { scale: 1, duration: 0.35, ease: "back.out(1.6)", immediateRender: k === 0 }, popIn);
          tl.to(bwrap, { scale: 1.04, duration: Math.max(0.4, (hold - 0.6) / 2), ease: "sine.inOut", yoyo: true, repeat: 1, immediateRender: false }, popIn + 0.36);
        }
      } else if (line) {
        var bx2 = boxWords(layer, L.stBox, line, 9 * u, 4);
        if (kick) {
          var Bu2 = { cx: L.stBox.x + L.stBox.w * 0.86, cy: L.stBox.y - 2 * u, r: L.burst.r * 0.8 }, bw2 = Bu2.r * 2.4, bh2 = Bu2.r * 2.1;
          var bwrap2 = div(layer, { left: px(Bu2.cx - bw2 / 2), top: px(Bu2.cy - bh2 / 2), width: px(bw2), height: px(bh2), zIndex: 9 });
          node(svg(bwrap2, bw2, bh2, 1), "polygon", { points: ptsStr(burst(bw2 / 2, bh2 / 2, Bu2.r, 12)), fill: P.burst, stroke: P.key, "stroke-width": Math.max(4, 0.6 * u) });
          kickIn(bwrap2, kick, bw2, bh2, Bu2.r);
        }
        tl.fromTo(bx2, { scale: 0.97 }, { scale: 1.02, duration: hold, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      if (k > 0) {
        // the dot swell over the cut: grow to solid 0.28 s before, shrink 0.3 s after
        tl.set(sv, { visibility: "visible" }, t0 - 0.3);
        tl.fromTo(swell, { r: 0 }, { r: 1, duration: 0.28, ease: "power2.in", immediateRender: false, onUpdate: setR }, t0 - 0.3);
        tl.to(swell, { r: 0, duration: 0.32, ease: "power2.out", immediateRender: false, onUpdate: setR }, t0 - 0.02);
        tl.set(sv, { visibility: "hidden" }, t0 + 0.32);
      }
    });
  }

  G.PulseBenday = { build: build, palette: palette, layout: layout, burst: burst, dotR: dotR, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBenday;
})(typeof window !== "undefined" ? window : globalThis);
