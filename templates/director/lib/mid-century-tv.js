/*
 * Pulse Look part "tele" (Video styles plan §6.3, Look "Rubber hose / limited animation / 60s TV": mid-century cartoon
 * shapes, limited animation on twos, a bouncing set; ideas only, every shape drawn by us, no character or show copied).
 *
 * data.lookWorld = "tele" (set by a Look's `world: "tele"`, e.g. look.mid-century-tv). The whole video plays in #fx
 * (z 6): ONE mid-century living-room wall (a pale tint of the accent, an atomic print of starbursts and boomerangs in
 * two brand-derived colours, a flat floor) with one cartoon TV set on splayed legs, rabbit-ear antenna, two knobs and a
 * speaker grille. The owner's photo plays ON the TV in black and white (grey, a cool brand tint), with scanlines, the
 * glass's bulge and glare; the line sits on a boomerang-shaped banner (the accent) above the set (beside it on square
 * and wide), its words bouncing in one by one. Everything moves on TWOS (12 steps a second, limited animation): the set
 * breathes with a rubber-hose squash and stretch, the antenna wobbles, two starbursts on the wall twinkle. Between beats
 * the CHANNEL CHANGES: a knob clunks round, the picture collapses to a line and a dot (CRT off), a burst of static, the
 * next picture rolls down into place; the banner swings out and the next swings in. A words-only beat is a title card
 * on the screen itself (white words on the dark glass). Frame 0 is the first picture on the set with its banner.
 * Deterministic: seeded hashes and the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var contrast = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  function hsl(h) {
    var c = rgb(h).map(function (v) { return v / 255; }), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, d = mx - mn, s = 0, hu = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      hu = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
      hu *= 60; if (hu < 0) hu += 360;
    }
    return [hu, s, l];
  }
  function fromHsl(hu, s, l) {
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hu / 60) % 2) - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (hu < 60) { r = c; g = x; } else if (hu < 120) { r = x; g = c; } else if (hu < 180) { g = c; b = x; } else if (hu < 240) { g = x; b = c; } else if (hu < 300) { r = x; b = c; } else { r = c; b = x; }
    return toHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Wall, print colours, cabinet wood, banner and its ink from the brand. The banner's words read ≥ 4.5:1. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var dark = lum(g) <= lum(k) ? g : k;
    var A = hsl(a), s = Math.max(0.5, Math.min(0.8, A[1]));
    var banner = fromHsl(A[0], s, 0.56), ink = mixH(dark, "#000000", 0.4);
    if (contrast(banner, ink) < 4.5) banner = fromHsl(A[0], s, 0.66);
    return {
      wall: fromHsl(A[0], 0.42, 0.9), wall2: fromHsl((A[0] + 180) % 360, 0.3, 0.86),
      print: [fromHsl((A[0] + 180) % 360, 0.45, 0.55), fromHsl(A[0], s, 0.6)],
      floor: mixH(dark, fromHsl(A[0], 0.4, 0.3), 0.35),
      wood: mixH(fromHsl(28, 0.48, 0.38), dark, 0.25), woodHi: fromHsl(30, 0.45, 0.52),
      bezel: mixH(dark, "#000000", 0.55), glass: fromHsl((A[0] + 180) % 360, 0.12, 0.16),
      tint: fromHsl((A[0] + 180) % 360, 0.25, 0.7), banner: banner, ink: ink, metal: "#c9c5bd",
    };
  }

  /** The set and the banner. 9:16: banner and screen inside the 288-1248 px band. Pure (tests). */
  function layout(W, H) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9 && W < H * 1.3) {
      var tq = 0.6 * W, cq = { x: (W - tq) / 2, y: 0.33 * H, w: tq, h: tq * 0.72 };
      var sq = { x: cq.x + 0.05 * cq.w, y: cq.y + 0.07 * cq.h, w: 0.72 * cq.w, h: 0.86 * cq.h };
      return { cab: cq, screen: sq, panel: { x: sq.x + sq.w + 0.03 * cq.w, y: sq.y, w: cq.w * 0.15, h: sq.h, side: true }, legs: cq.y + cq.h, floor: cq.y + cq.h + 0.06 * H, banner: { x: 0.08 * W, y: 0.045 * H, w: 0.84 * W, h: 0.2 * H } };
    }
    if (W >= H * 0.9) {
      var tvW = Math.min(0.5 * W, 0.78 * H);
      var cab = { x: 0.05 * W, y: 0.28 * H, w: tvW, h: tvW * 0.74 };
      var scr = { x: cab.x + 0.05 * cab.w, y: cab.y + 0.07 * cab.h, w: 0.7 * cab.w, h: 0.86 * cab.h };
      var bx = cab.x + cab.w + 4 * u;
      return { cab: cab, screen: scr, panel: { x: scr.x + scr.w + 0.03 * cab.w, y: scr.y, w: cab.w * 0.17, h: scr.h, side: true }, legs: cab.y + cab.h, floor: Math.min(0.9 * H, cab.y + cab.h + 0.08 * H), banner: { x: bx, y: 0.2 * H, w: W - bx - 0.04 * W, h: 0.56 * H } };
    }
    var c9 = { x: 0.07 * W, y: 0.33 * H, w: 0.86 * W, h: 0.33 * H };
    var s9 = { x: c9.x + 0.06 * c9.w, y: c9.y + 0.06 * c9.h, w: 0.88 * c9.w, h: 0.7 * c9.h };
    return { cab: c9, screen: s9, panel: { x: s9.x, y: s9.y + s9.h + 0.03 * c9.h, w: s9.w, h: 0.15 * c9.h, side: false }, legs: c9.y + c9.h, floor: c9.y + c9.h + 0.05 * H, banner: { x: 0.07 * W, y: 0.155 * H, w: 0.86 * W, h: 0.155 * H } };
  }

  /** Font size: at most `lines` lines, the longest word on one line. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.66), (w * lines) / (chars * 0.6), h / (lines * 1.16));
  }

  /** On twos: a 0..1 progress held for 1/12 s at a time over `seconds`. Pure (tests). */
  function twos(p, seconds) { var n = Math.max(1, Math.round(seconds * 12)); return Math.floor(p * n + 1e-6) / n; }

  /** The rubber-hose breath at time t (seconds): squash and stretch about the feet, on twos. Pure (tests). */
  function breath(t) { var q = Math.floor(t * 12 + 1e-6) / 12, s = Math.sin(q * 2 * Math.PI / 1.0); return { sx: 1 + 0.018 * s, sy: 1 - 0.026 * s, ant: 5 * Math.sin(q * 2 * Math.PI / 0.75) }; }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) { var n = document.createElementNS(SVGNS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
  function star(cx, cy, r, c, w) {
    var g = svgEl("g", { stroke: c, "stroke-width": w, "stroke-linecap": "round" });
    for (var j = 0; j < 8; j++) { var a = j * Math.PI / 4, rr = j % 2 ? r * 0.55 : r; g.appendChild(svgEl("line", { x1: cx, y1: cy, x2: (cx + Math.cos(a) * rr).toFixed(1), y2: (cy + Math.sin(a) * rr).toFixed(1) })); }
    g.appendChild(svgEl("circle", { cx: cx, cy: cy, r: w * 1.1, fill: c, stroke: "none" }));
    return g;
  }
  function boomerang(cx, cy, r, rot, c) {
    return svgEl("path", { d: "M " + (-r) + " 0 Q 0 " + (-r * 0.9) + " " + r + " 0 Q 0 " + (-r * 0.35) + " " + (-r) + " 0 Z", fill: c, transform: "translate(" + cx.toFixed(1) + " " + cy.toFixed(1) + ") rotate(" + rot.toFixed(1) + ")" });
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 1.3;
    var P = palette(S.brand), L = layout(W, H), C = L.cab, SC = L.screen;
    var host = document.createElement("div");
    host.className = "telefx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.wall });
    el("fx").appendChild(host);
    var imgOf = function (i) { var m = el("bi" + i); return m && m.tagName === "IMG" ? m : null; };
    var isPhoto = function (i) { return !!(imgOf(i) && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var D = (Number(S.durationSeconds) || endT + 3) + 0.5;

    // the wall: an atomic print (static), a floor; two big starbursts that twinkle on twos
    var wall = svgEl("svg", { width: W, height: H });
    Object.assign(wall.style, { position: "absolute", left: 0, top: 0, zIndex: 0 });
    for (var j = 0; j < 46; j++) {
      var x = hash(j, 1) * W, y = hash(j, 2) * L.floor, r = (2.2 + hash(j, 3) * 2.2) * u;
      if (j % 2) wall.appendChild(star(x, y, r, P.print[j % 4 === 1 ? 0 : 1], Math.max(1.5, 0.3 * u)));
      else wall.appendChild(boomerang(x, y, r * 1.1, hash(j, 4) * 360, P.print[j % 4 === 0 ? 1 : 0]));
    }
    wall.appendChild(svgEl("rect", { x: 0, y: L.floor, width: W, height: H - L.floor, fill: P.floor }));
    wall.appendChild(svgEl("rect", { x: 0, y: L.floor - 0.6 * u, width: W, height: 0.6 * u, fill: P.woodHi }));
    // a round rug under the set, and floorboards
    for (var fb = 1; fb < 7; fb++) wall.appendChild(svgEl("line", { x1: 0, y1: L.floor + fb * (H - L.floor) / 6, x2: W, y2: L.floor + fb * (H - L.floor) / 6, stroke: mixH(P.floor, "#000000", 0.2), "stroke-width": Math.max(1, 0.25 * u) }));
    wall.appendChild(svgEl("ellipse", { cx: C.x + C.w / 2, cy: L.floor + (wide ? 0.05 : 0.045) * H, rx: C.w * 0.5, ry: (wide ? 0.04 : 0.035) * H, fill: P.print[0] }));
    wall.appendChild(svgEl("ellipse", { cx: C.x + C.w / 2, cy: L.floor + (wide ? 0.05 : 0.045) * H, rx: C.w * 0.4, ry: (wide ? 0.028 : 0.024) * H, fill: "none", stroke: P.wall, "stroke-width": 0.5 * u, "stroke-dasharray": (1.4 * u) + " " + (1.1 * u) }));
    host.appendChild(wall);
    var twinkles = [];
    [[0.9, 0.1], [0.12, wide ? 0.1 : 0.7]].forEach(function (q, n) {
      var s = svgEl("svg", { width: 16 * u, height: 16 * u, viewBox: "-50 -50 100 100" });
      Object.assign(s.style, { position: "absolute", left: px(q[0] * W - 8 * u), top: px(q[1] * H - 8 * u), zIndex: 1, overflow: "visible" });
      s.appendChild(star(0, 0, 44, P.print[n], 5));
      host.appendChild(s);
      twinkles.push(s);
    });

    // the set: legs, cabinet, screen, panel, antenna; the whole set breathes about its feet
    var set = document.createElement("div");
    Object.assign(set.style, { position: "absolute", left: 0, top: 0, width: px(W), height: px(H), zIndex: 3, transformOrigin: px(C.x + C.w / 2) + " " + px(L.floor) });
    host.appendChild(set);
    var legs = svgEl("svg", { width: W, height: H });
    Object.assign(legs.style, { position: "absolute", left: 0, top: 0 });
    [[0.14, -1], [0.86, 1]].forEach(function (q) {
      var lx = C.x + q[0] * C.w;
      legs.appendChild(svgEl("line", { x1: lx, y1: C.y + C.h - u, x2: lx + q[1] * 3 * u, y2: L.floor - 0.4 * u, stroke: P.bezel, "stroke-width": 1.4 * u, "stroke-linecap": "round" }));
    });
    set.appendChild(legs);
    var ant = svgEl("svg", { width: 40 * u, height: 26 * u, viewBox: "-50 -60 100 62" });
    Object.assign(ant.style, { position: "absolute", left: px(C.x + C.w * 0.62 - 20 * u), top: px(C.y - 25 * u), overflow: "visible", transformOrigin: "50% 100%" });
    ant.appendChild(svgEl("path", { d: "M0 0 L-30 -52 M0 0 L26 -55", stroke: P.metal, "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" }));
    ant.appendChild(svgEl("circle", { cx: -30, cy: -52, r: 3.5, fill: P.bezel }));
    ant.appendChild(svgEl("circle", { cx: 26, cy: -55, r: 3.5, fill: P.bezel }));
    ant.appendChild(svgEl("ellipse", { cx: 0, cy: 0, rx: 11, ry: 5, fill: P.bezel }));
    set.appendChild(ant);
    var cab = document.createElement("div");
    Object.assign(cab.style, { position: "absolute", left: px(C.x), top: px(C.y), width: px(C.w), height: px(C.h), borderRadius: px(4.5 * u), background: "linear-gradient(180deg, " + P.woodHi + " 0%, " + P.wood + " 22%, " + P.wood + " 100%)", boxShadow: "inset 0 " + px(-1.2 * u) + " 0 rgba(0,0,0,0.25), 0 " + px(1.2 * u) + " 0 rgba(0,0,0,0.18)" });
    set.appendChild(cab);
    var bez = document.createElement("div");
    Object.assign(bez.style, { position: "absolute", left: px(SC.x - 1.6 * u), top: px(SC.y - 1.6 * u), width: px(SC.w + 3.2 * u), height: px(SC.h + 3.2 * u), borderRadius: "16% / 20%", background: P.bezel });
    set.appendChild(bez);
    var glass = document.createElement("div");
    Object.assign(glass.style, { position: "absolute", left: px(SC.x), top: px(SC.y), width: px(SC.w), height: px(SC.h), borderRadius: "14% / 18%", overflow: "hidden", background: P.glass, zIndex: 2 });
    set.appendChild(glass);
    var chans = document.createElement("div");
    Object.assign(chans.style, { position: "absolute", inset: 0 });
    glass.appendChild(chans);
    // static (seeded noise tile, shifted on twos) for the channel change
    var noise = document.createElement("canvas");
    noise.width = 160; noise.height = 120;
    var nc = noise.getContext && noise.getContext("2d");
    if (nc) { var im = nc.createImageData(160, 120); for (var q = 0; q < 160 * 120; q++) { var v = Math.floor(hash(q, 99) * 255); im.data[q * 4] = v; im.data[q * 4 + 1] = v; im.data[q * 4 + 2] = v; im.data[q * 4 + 3] = 255; } nc.putImageData(im, 0, 0); }
    Object.assign(noise.style, { position: "absolute", left: "-10%", top: "-10%", width: "120%", height: "120%", zIndex: 30, opacity: 0, imageRendering: "pixelated" });
    glass.appendChild(noise);
    var lines = document.createElement("div");
    Object.assign(lines.style, { position: "absolute", inset: 0, zIndex: 31, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 2px, transparent 2px 5px)", pointerEvents: "none" });
    glass.appendChild(lines);
    var bulge = document.createElement("div");
    Object.assign(bulge.style, { position: "absolute", inset: 0, zIndex: 32, boxShadow: "inset 0 0 " + px(5 * u) + " " + px(1.6 * u) + " rgba(0,0,0,0.75)", background: "linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.05) 28%, transparent 40%)" });
    glass.appendChild(bulge);
    // the panel: two knobs and a speaker grille
    var PN = L.panel, knobs = [];
    var pnl = document.createElement("div");
    Object.assign(pnl.style, { position: "absolute", left: px(PN.x), top: px(PN.y), width: px(PN.w), height: px(PN.h), zIndex: 2 });
    set.appendChild(pnl);
    var kd = PN.side ? PN.w * 0.62 : PN.h * 0.86;
    for (var n2 = 0; n2 < 2; n2++) {
      var kb = svgEl("svg", { width: kd, height: kd, viewBox: "-50 -50 100 100" });
      Object.assign(kb.style, { position: "absolute", left: px(PN.side ? (PN.w - kd) / 2 : PN.w - (2 - n2) * kd * 1.25), top: px(PN.side ? PN.h * (0.1 + n2 * 0.3) : (PN.h - kd) / 2) });
      kb.appendChild(svgEl("circle", { cx: 0, cy: 0, r: 46, fill: P.bezel }));
      kb.appendChild(svgEl("circle", { cx: 0, cy: 0, r: 36, fill: P.metal }));
      kb.appendChild(svgEl("rect", { x: -5, y: -36, width: 10, height: 30, rx: 4, fill: P.bezel }));
      pnl.appendChild(kb);
      knobs.push(kb);
    }
    var grille = svgEl("svg", { width: PN.side ? PN.w : PN.w * 0.55, height: PN.side ? PN.h * 0.34 : PN.h });
    Object.assign(grille.style, { position: "absolute", left: 0, top: px(PN.side ? PN.h * 0.66 : 0) });
    for (var g2 = 0; g2 < 6; g2++) {
      if (PN.side) grille.appendChild(svgEl("rect", { x: PN.w * 0.15, y: (g2 + 0.3) * PN.h * 0.34 / 6, width: PN.w * 0.7, height: PN.h * 0.34 / 14, rx: 3, fill: P.bezel }));
      else grille.appendChild(svgEl("rect", { x: (g2 + 0.3) * PN.w * 0.55 / 6, y: PN.h * 0.15, width: PN.w * 0.55 / 14, height: PN.h * 0.7, rx: 3, fill: P.bezel }));
    }
    pnl.appendChild(grille);

    // the clock: breath, antenna, twinkles, static on twos
    var drv = { t: 0 }, lastN = -1, staticOn = [];
    var tick = function () {
      var n = Math.floor(drv.t * 12 + 1e-6);
      if (n === lastN) return;
      lastN = n;
      var br = breath(drv.t);
      set.style.transform = "scale(" + br.sx.toFixed(4) + ", " + br.sy.toFixed(4) + ")";
      ant.style.transform = "rotate(" + br.ant.toFixed(2) + "deg)";
      twinkles.forEach(function (s, m) { s.style.transform = "scale(" + (0.85 + 0.25 * hash(n >> 1, m + 5)).toFixed(3) + ") rotate(" + ((n % 4) * 4 * (m ? -1 : 1)) + "deg)"; });
      var on = staticOn.some(function (w) { return drv.t >= w[0] && drv.t < w[1]; });
      noise.style.opacity = on ? "0.9" : "0";
      if (on) noise.style.transform = "translate(" + ((hash(n, 1) - 0.5) * 16).toFixed(1) + "%, " + ((hash(n, 2) - 0.5) * 16).toFixed(1) + "%)";
    };
    tick();
    tl.to(drv, { t: D, duration: D, ease: "none", onUpdate: tick }, 0);

    var bannerShape = "polygon(4% 12%, 50% 0%, 96% 12%, 100% 55%, 94% 100%, 50% 90%, 6% 100%, 0% 55%)";
    var pages = [], banners = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.6, tNext - t0);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var ch = document.createElement("div");
      Object.assign(ch.style, { position: "absolute", inset: 0, zIndex: 1 + k, background: P.glass, transformOrigin: "50% 50%" });
      chans.appendChild(ch);
      pages.push(ch);
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + imgOf(i).getAttribute("src").replace(/"/g, "%22") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.25) brightness(1.05)" });
        ch.appendChild(pic);
        var tint = document.createElement("div");
        Object.assign(tint.style, { position: "absolute", inset: 0, background: P.tint, mixBlendMode: "soft-light", opacity: 0.55 });
        ch.appendChild(tint);
        ch.setAttribute("data-why", "the photo on the TV in black and white, pushed in on twos (limited animation)");
        var pushP = { p: 0 };
        tl.to(pushP, { p: 1, duration: span, ease: "none", immediateRender: false, onUpdate: function () { var q = twos(this.progress(), span); pic.style.transform = "scale(" + (1.03 + 0.06 * q).toFixed(4) + ")"; } }, t0);
        pic.style.transform = "scale(1.03)";
      } else {
        // a words-only beat is a title card on the screen itself
        var tc = document.createElement("div");
        var tfs = Math.max(5 * u, fit(line, SC.w * 0.84, SC.h * 0.7, (wide ? 9 : 10) * u, 3));
        tc.textContent = line.replace(/\*/g, "");
        Object.assign(tc.style, { position: "absolute", left: "8%", width: "84%", top: "50%", transform: "translateY(-50%)", textAlign: "center", color: "#f4f1ea", fontFamily: "var(--head)", fontWeight: 800, fontSize: px(tfs), lineHeight: 1.12, textWrap: "balance", textShadow: "0 0 " + px(1.2 * u) + " rgba(255,255,255,0.45)" });
        ch.appendChild(tc);
      }
      // the banner (photo beats; a title card carries its own words)
      var bn = null;
      if (photo && (line || kick)) {
        var BX = L.banner;
        bn = document.createElement("div");
        Object.assign(bn.style, { position: "absolute", left: px(BX.x), top: px(BX.y), width: px(BX.w), height: px(BX.h), zIndex: 8 + k, transformOrigin: wide ? "0% 50%" : "50% 0%" });
        host.appendChild(bn);
        var fs = Math.max((wide ? 4.2 : 5.2) * u, fit(line || kick, BX.w * 0.82, BX.h * (kick && line ? 0.6 : 0.78), (wide ? 8 : 8.4) * u, wide ? 4 : 2));
        var plate = document.createElement("div");
        Object.assign(plate.style, { position: "absolute", left: 0, top: 0, width: "100%", background: P.banner, clipPath: bannerShape, zIndex: 0 });
        bn.appendChild(plate);
        var tx = document.createElement("div");
        Object.assign(tx.style, { position: "relative", padding: px(fs * 0.55) + " " + px(BX.w * 0.09), textAlign: "center", color: P.ink, zIndex: 1 });
        if (kick) {
          var kp = document.createElement("div");
          kp.textContent = kick;
          Object.assign(kp.style, { fontFamily: "var(--body)", fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", fontSize: px(Math.max(2.8 * u, fs * 0.4)), marginBottom: px(fs * 0.15), whiteSpace: "nowrap" });
          tx.appendChild(kp);
        }
        var spans = [];
        if (line) {
          var lw = document.createElement("div");
          Object.assign(lw.style, { fontFamily: "var(--head)", fontWeight: 800, fontSize: px(fs), lineHeight: 1.1, textWrap: "balance" });
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
            txt.split(/(\s+)/).forEach(function (w) {
              if (!w) return;
              if (/^\s+$/.test(w)) { lw.appendChild(document.createTextNode(" ")); return; }
              var s = document.createElement("span");
              s.textContent = w;
              Object.assign(s.style, { display: "inline-block", transformOrigin: "50% 100%" });
              if (em) Object.assign(s.style, { background: P.ink, color: P.banner, padding: "0 0.16em", borderRadius: "0.2em" });
              lw.appendChild(s);
              spans.push(s);
            });
          });
          tx.appendChild(lw);
        }
        bn.appendChild(tx);
        var th = tx.offsetHeight || fs * 3;
        plate.style.height = px(th);
        var top = wide ? BX.y + (BX.h - th) / 2 : BX.y + Math.max(0, BX.h - th);
        bn.style.top = px(top);
        // words bounce in, on twos: squash on landing
        if (spans.length) {
          gsap.set(spans, { y: -fs * 0.9, scaleX: 0.9, scaleY: 1.15, opacity: k === 0 ? 1 : 0 });
          if (k === 0) gsap.set(spans, { y: 0, scaleX: 1, scaleY: 1 });
          else spans.forEach(function (s, w) {
            var at = t0 + 0.35 + w * 0.083;
            tl.set(s, { opacity: 1, y: -fs * 0.5, scaleX: 0.9, scaleY: 1.15 }, at);
            tl.set(s, { y: 0, scaleX: 1.14, scaleY: 0.84 }, at + 1 / 12);
            tl.set(s, { y: -fs * 0.06, scaleX: 0.97, scaleY: 1.04 }, at + 2 / 12);
            tl.set(s, { y: 0, scaleX: 1, scaleY: 1 }, at + 3 / 12);
          });
        }
      }
      banners.push(bn);
      if (k === 0) return;
      // the channel change: knob clunk, CRT collapse, static, the next picture rolls down; banners swing
      var prev = pages[k - 1], pb = banners[k - 1];
      gsap.set(ch, { autoAlpha: 0 });
      var kb2 = knobs[0];
      tl.set(kb2, { rotation: (k * 45) - 22 }, t0 - 0.42);
      tl.set(kb2, { rotation: k * 45 }, t0 - 0.34);
      tl.set(prev, { scaleY: 0.5 }, t0 - 0.34);
      tl.set(prev, { scaleY: 0.02, filter: "brightness(3)" }, t0 - 0.26);
      tl.set(prev, { scaleY: 0.02, scaleX: 0.04 }, t0 - 0.18);
      tl.set(prev, { autoAlpha: 0 }, t0 - 0.1);
      staticOn.push([t0 - 0.1, t0 + 0.08]);
      tl.set(ch, { autoAlpha: 1, yPercent: -100 }, t0);
      tl.set(ch, { yPercent: -45 }, t0 + 1 / 12);
      tl.set(ch, { yPercent: 12 }, t0 + 2 / 12);
      tl.set(ch, { yPercent: 0 }, t0 + 3 / 12);
      if (pb) {
        tl.set(pb, { rotation: wide ? 0 : -6, scale: 0.92 }, t0 - 0.42);
        tl.set(pb, { rotation: wide ? 0 : 12, scale: 0.4, autoAlpha: 0.6 }, t0 - 0.34);
        tl.set(pb, { autoAlpha: 0 }, t0 - 0.26);
      }
      if (bn) {
        gsap.set(bn, { autoAlpha: 0 });
        tl.set(bn, { autoAlpha: 1, scale: 0.5, rotation: wide ? 0 : -10 }, t0 + 0.08);
        tl.set(bn, { scale: 1.08, rotation: wide ? 0 : 4 }, t0 + 0.08 + 1 / 12);
        tl.set(bn, { scale: 0.97, rotation: wide ? 0 : -1.5 }, t0 + 0.08 + 2 / 12);
        tl.set(bn, { scale: 1, rotation: 0 }, t0 + 0.08 + 3 / 12);
      }
    });
  }

  G.PulseTele = { build: build, palette: palette, layout: layout, fit: fit, twos: twos, breath: breath, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseTele;
})(typeof window !== "undefined" ? window : globalThis);
