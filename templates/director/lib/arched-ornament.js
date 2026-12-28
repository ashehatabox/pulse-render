/*
 * Pulse Look part "arcade" (Video styles plan section 6.3 "flat gold domes, deep blue, ornamental arches" [RRRR];
 * named by its grammar: symmetry, a pointed arch, line ornament; ideas only, every shape drawn by us in SVG/CSS,
 * colours from the brand).
 *
 * data.lookWorld = "arcade" (set by a Look's `world: "arcade"`, e.g. look.arched-ornament). The whole video is ONE
 * symmetrical wall at night: the deep ground from the brand's darkest tone pulled toward a night blue, a fine lattice of
 * eight-point stars drawn in thin gold lines over it (gold = the brand accent pulled toward gold, lifted to read), a row
 * of flat gold dome silhouettes along the top edge. Every beat the owner's photo stands in ONE pointed arch in the middle
 * of the wall, framed by a double gold outline with a finial and a small rosette in each spandrel. The cut is a pair of
 * ornamented DOORS: two leaves shaped by the arch close from the sides over the photo, meet, and open again onto the next
 * one (frame 0 starts open). The line sits centred in a gold-edged cartouche below the arch (light serif, the *emphasis*
 * in gold); the kicker in spaced gold capitals above the arch. A slow push inside the arch and a lamp glow in its crown
 * while the line is read. Words-only beats: the doors stay shut and the line stands large in the cartouche over them.
 * 9:16: kicker and cartouche inside the 288-1248 px band. Deterministic: the timeline only.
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

  /** Night, gold and words from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c8a050");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var night = mixH(dark, "#0b1430", 0.55);
    for (var n = 0; n < 6 && lum(night) > 0.03; n++) night = mixH(night, "#050914", 0.3);
    var gold = mixH(a, "#d6b25e", 0.55);
    for (var i = 0; i < 12 && con(gold, night) < 7; i++) gold = mixH(gold, "#f3dfa2", 0.14);
    var ink = mixH(light, "#fbf6ea", 0.4);
    for (var j = 0; j < 6 && con(ink, night) < 12; j++) ink = mixH(ink, "#ffffff", 0.3);
    return { night: night, wall: mixH(night, gold, 0.06), lattice: mixH(night, gold, 0.3), gold: gold, goldDeep: mixH(gold, night, 0.45), door: mixH(night, gold, 0.1), ink: ink, card: mixH(night, "#000000", 0.25) };
  }

  /** The wall's parts in pixels. 9:16: kicker and cartouche inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.domes = { y: 0, h: 0.1 * H };
      L.kick = { x: 0.1 * W, y: 0.152 * H, w: 0.8 * W, h: 0.028 * H };
      L.arch = { x: 0.19 * W, y: 0.218 * H, w: 0.62 * W, h: 0.33 * H };
      L.card = { x: 0.08 * W, y: 0.564 * H, w: 0.84 * W, h: 0.081 * H };
      L.stCard = { x: 0.1 * W, y: 0.3 * H, w: 0.8 * W, h: 0.2 * H };
    } else {
      var aw = Math.min(0.42 * W, 0.62 * H);
      L.domes = { y: 0, h: 0.09 * H };
      L.arch = { x: 0.07 * W + (0.42 * W - aw) / 2, y: 0.15 * H, w: aw, h: 0.79 * H };
      L.kick = { x: 0.53 * W, y: 0.27 * H, w: 0.41 * W, h: 0.06 * H };
      L.card = { x: 0.53 * W, y: 0.35 * H, w: 0.41 * W, h: 0.36 * H };
      L.stCard = { x: L.arch.x - 0.02 * W, y: 0.4 * H, w: Math.min(0.9 * W, 0.86 * W), h: 0.3 * H };
      L.stCard.x = (W - L.stCard.w) / 2;
    }
    return L;
  }

  /** A pointed arch inside w x h, as an SVG/CSS path string (origin at its box's corner). Pure (tests). */
  function archPath(w, h, inset) {
    var e = inset || 0, x0 = e, x1 = w - e, y0 = e, y1 = h - e, ww = x1 - x0, s = y0 + 0.62 * ww;
    var f = function (v) { return v.toFixed(1); };
    return "M" + f(x0) + " " + f(y1) + " L" + f(x0) + " " + f(s) + " C" + f(x0) + " " + f(s - 0.36 * ww) + " " + f(x0 + 0.3 * ww) + " " + f(y0 + 0.1 * ww) + " " + f(x0 + 0.5 * ww) + " " + f(y0) +
      " C" + f(x0 + 0.7 * ww) + " " + f(y0 + 0.1 * ww) + " " + f(x1) + " " + f(s - 0.36 * ww) + " " + f(x1) + " " + f(s) + " L" + f(x1) + " " + f(y1) + " Z";
  }

  /** An eight-point star (two squares) of radius r at cx, cy as a path. Pure (tests). */
  function starPath(cx, cy, r) {
    var d = "";
    [0, Math.PI / 4].forEach(function (rot) {
      d += "M";
      for (var k = 0; k < 4; k++) { var a = rot + k * Math.PI / 2; d += (cx + Math.cos(a) * r).toFixed(1) + " " + (cy + Math.sin(a) * r).toFixed(1) + (k < 3 ? " L" : " Z "); }
    });
    return d;
  }

  /** Font size for the line (serif, about 0.56 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.57), h / (n * 1.2)));
    return best;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), NS = "http://www.w3.org/2000/svg";
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var svg = function (par, w, h, css) { var s = document.createElementNS(NS, "svg"); s.setAttribute("width", w.toFixed(0)); s.setAttribute("height", h.toFixed(0)); s.setAttribute("viewBox", "0 0 " + w.toFixed(1) + " " + h.toFixed(1)); Object.assign(s.style, { position: "absolute", overflow: "visible" }, css || {}); par.appendChild(s); return s; };
    var path = function (s, d, a) { var p = document.createElementNS(NS, "path"); p.setAttribute("d", d); Object.keys(a).forEach(function (k) { p.setAttribute(k, a[k]); }); s.appendChild(p); return p; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.night }, "arcadefx");
    host.setAttribute("data-why", "the whole video is one symmetrical night wall; every photo stands in the same pointed arch, and each cut is a pair of doors closing and opening");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);

    // the lattice of eight-point stars, fixed
    var lat = svg(host, W, H, { left: "0", top: "0" }), cell = Math.min(W, H) / 7, dd = "";
    for (var yy = -1; yy * cell < H + cell; yy++) for (var xx = -1; xx * cell < W + cell; xx++) {
      var cx = W / 2 + xx * cell + ((yy % 2 + 2) % 2) * cell / 2 - Math.round(W / 2 / cell) * cell, cy = yy * cell * 0.87;
      dd += starPath(cx, cy, cell * 0.3);
    }
    path(lat, dd, { fill: "none", stroke: P.lattice, "stroke-width": Math.max(1.2, 0.16 * u).toFixed(1), opacity: "0.8" });
    // the domes along the top edge, flat gold silhouettes, symmetrical
    var dm = svg(host, W, L.domes.h + 0.04 * H, { left: "0", top: "0" }), dh = L.domes.h, dcount = L.tall ? 5 : 7, dsd = "";
    for (var di = 0; di < dcount; di++) {
      var mid = (di + 0.5) * W / dcount, big = di === Math.floor(dcount / 2), r = (big ? 0.5 : 0.3) * W / dcount * 0.9, base = dh * (big ? 1.0 : 0.85);
      dsd += "M" + (mid - r).toFixed(1) + " " + base.toFixed(1) + " C" + (mid - r).toFixed(1) + " " + (base - r * 1.1).toFixed(1) + " " + (mid - r * 0.2).toFixed(1) + " " + (base - r * 1.25).toFixed(1) + " " + mid.toFixed(1) + " " + (base - r * 1.7).toFixed(1) + " C" + (mid + r * 0.2).toFixed(1) + " " + (base - r * 1.25).toFixed(1) + " " + (mid + r).toFixed(1) + " " + (base - r * 1.1).toFixed(1) + " " + (mid + r).toFixed(1) + " " + base.toFixed(1) + " Z ";
      dsd += "M" + (mid - r * 1.1).toFixed(1) + " " + base.toFixed(1) + " h" + (2.2 * r).toFixed(1) + " v" + (0.12 * dh).toFixed(1) + " h" + (-2.2 * r).toFixed(1) + " Z ";
    }
    path(dm, dsd, { fill: P.goldDeep });
    div(host, { left: 0, top: px(dh + 0.12 * dh), width: px(W), height: px(Math.max(2, 0.3 * u)), background: P.goldDeep });

    // the arch: one window for the whole video
    var A = L.arch, ap = archPath(A.w, A.h, 0);
    var win = div(host, { left: px(A.x), top: px(A.y), width: px(A.w), height: px(A.h), clipPath: "path('" + ap + "')", WebkitClipPath: "path('" + ap + "')", background: P.card, zIndex: 3 });
    var doors = div(host, { left: px(A.x), top: px(A.y), width: px(A.w), height: px(A.h), clipPath: "path('" + ap + "')", WebkitClipPath: "path('" + ap + "')", zIndex: 5 });
    doors.setAttribute("data-why", "the cut: two leaves shaped by the arch close over the photo and open onto the next");
    var leaf = function (side) {
      var lf = div(doors, { left: side < 0 ? 0 : px(A.w / 2), top: 0, width: px(A.w / 2 + 1), height: px(A.h), background: P.door, transformOrigin: side < 0 ? "0% 50%" : "100% 50%" });
      var s = svg(lf, A.w / 2, A.h, { left: "0", top: "0" }), m = 0.07 * A.w, cxl = A.w / 4, d2 = "";
      d2 += "M" + m.toFixed(1) + " " + (A.h - m).toFixed(1) + " V" + (0.5 * A.w).toFixed(1) + " M" + (A.w / 2 - m).toFixed(1) + " " + (A.h - m).toFixed(1) + " V" + (0.5 * A.w).toFixed(1) + " M" + m.toFixed(1) + " " + (A.h - m).toFixed(1) + " H" + (A.w / 2 - m).toFixed(1);
      path(s, d2, { fill: "none", stroke: P.goldDeep, "stroke-width": Math.max(2, 0.3 * u).toFixed(1) });
      for (var q = 0; q < 3; q++) path(s, starPath(cxl, A.h * (0.45 + q * 0.18), A.w * 0.08), { fill: "none", stroke: P.gold, "stroke-width": Math.max(1.5, 0.22 * u).toFixed(1) });
      // the meeting edge
      div(lf, { left: side < 0 ? px(A.w / 2 - Math.max(2, 0.35 * u)) : 0, top: 0, width: px(Math.max(2, 0.35 * u)), height: px(A.h), background: P.gold, opacity: 0.85 });
      return lf;
    };
    var LL = leaf(-1), LR = leaf(1);
    var openD = function (at, dur) { tl.to([LL, LR], { scaleX: 0.02, duration: dur, ease: "power2.inOut", immediateRender: false }, at); };
    var closeD = function (at, dur) { tl.to([LL, LR], { scaleX: 1, duration: dur, ease: "power2.inOut", immediateRender: false }, at); };
    gsap.set([LL, LR], { scaleX: shown.length && isPhoto(shown[0]) ? 0.02 : 1 });
    // the outline: double gold line, a finial and the spandrel rosettes
    var ol = svg(host, A.w, A.h, { left: px(A.x), top: px(A.y), zIndex: 6 });
    path(ol, archPath(A.w, A.h, 0), { fill: "none", stroke: P.gold, "stroke-width": Math.max(3, 0.55 * u).toFixed(1) });
    path(ol, archPath(A.w, A.h, -1.4 * u), { fill: "none", stroke: P.goldDeep, "stroke-width": Math.max(1.5, 0.22 * u).toFixed(1) });
    path(ol, "M" + (A.w / 2).toFixed(1) + " " + (-1.4 * u).toFixed(1) + " V" + (-3.6 * u).toFixed(1), { fill: "none", stroke: P.gold, "stroke-width": Math.max(2, 0.4 * u).toFixed(1) });
    path(ol, "M" + (A.w / 2 - 1.1 * u).toFixed(1) + " " + (-3.8 * u).toFixed(1) + " a" + (1.1 * u).toFixed(1) + " " + (1.1 * u).toFixed(1) + " 0 1 0 " + (2.2 * u).toFixed(1) + " 0 a" + (1.1 * u).toFixed(1) + " " + (1.1 * u).toFixed(1) + " 0 1 0 " + (-2.2 * u).toFixed(1) + " 0", { fill: P.gold });
    [[-0.06, 0.12], [1.06, 0.12]].forEach(function (q) { path(ol, starPath(q[0] * A.w, q[1] * A.w, 0.05 * A.w), { fill: P.goldDeep }); });
    // the lamp glow in the crown, while a line is read
    var lamp = div(host, { left: px(A.x + A.w * 0.2), top: px(A.y - 0.05 * A.h), width: px(A.w * 0.6), height: px(A.w * 0.5), borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,226,160,0.35), rgba(0,0,0,0))", zIndex: 4, opacity: 0.6 });

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var nextPhoto = tNext != null && isPhoto(shown[k + 1]);
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, src = el("bi" + i).getAttribute("src");
        var pic = div(win, { left: 0, top: 0, width: px(A.w), height: px(A.h), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
        if (k > 0) { gsap.set(pic, { opacity: 0 }); tl.set(pic, { opacity: 1 }, t0 - 0.12); }
        if (tNext != null) tl.set(pic, { opacity: 0 }, tNext - 0.12);
        tl.fromTo(pic, { scale: 1.02 }, { scale: 1.07, duration: Math.max(0.8, tEnd - t0 + 0.4), ease: "none", immediateRender: false }, t0);
        if (k > 0) openD(t0 - 0.05, 0.75);
        tl.fromTo(lamp, { opacity: 0.45 }, { opacity: 0.9, duration: Math.max(0.6, (tEnd - t0) * 0.6), ease: "sine.inOut", immediateRender: false }, t0 + 0.2);
      }
      // the doors shut before the next beat (they stay shut over a words-only beat)
      if (tNext != null && photo) closeD(tNext - 0.55, 0.45);
      if (!photo && k > 0 && !isPhoto(shown[k - 1])) { /* already shut */ }
      if (kick && photo) {
        var kc = div(host, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", color: P.gold, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.8, 3 * u))), zIndex: 7 }, "arcadekick");
        kc.textContent = kick;
        if (k > 0) { gsap.set(kc, { opacity: 0 }); tl.to(kc, { opacity: 1, duration: 0.35, ease: "power1.out", immediateRender: false }, t0 + 0.15); }
        if (tNext != null) tl.to(kc, { opacity: 0, duration: 0.3, ease: "power2.in" }, tNext - 0.4);
      }
      if (line) {
        var LB = photo ? L.card : L.stCard;
        var cd = div(host, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), zIndex: 8, display: "flex", alignItems: "center", justifyContent: "center" });
        var cs = svg(cd, LB.w, LB.h, { left: "0", top: "0" }), nb = Math.min(LB.h * 0.5, 4 * u);
        var cpath = "M" + nb.toFixed(1) + " 0 H" + (LB.w - nb).toFixed(1) + " L" + LB.w.toFixed(1) + " " + (LB.h / 2).toFixed(1) + " L" + (LB.w - nb).toFixed(1) + " " + LB.h.toFixed(1) + " H" + nb.toFixed(1) + " L0 " + (LB.h / 2).toFixed(1) + " Z";
        path(cs, cpath, { fill: P.card, stroke: P.gold, "stroke-width": Math.max(2.5, 0.42 * u).toFixed(1) });
        var cpi = "M" + (nb + 1.1 * u).toFixed(1) + " " + (1.1 * u).toFixed(1) + " H" + (LB.w - nb - 1.1 * u).toFixed(1) + " L" + (LB.w - 1.6 * u).toFixed(1) + " " + (LB.h / 2).toFixed(1) + " L" + (LB.w - nb - 1.1 * u).toFixed(1) + " " + (LB.h - 1.1 * u).toFixed(1) + " H" + (nb + 1.1 * u).toFixed(1) + " L" + (1.6 * u).toFixed(1) + " " + (LB.h / 2).toFixed(1) + " Z";
        path(cs, cpi, { fill: "none", stroke: P.goldDeep, "stroke-width": Math.max(1.2, 0.18 * u).toFixed(1) });
        var padX = nb + 1.5 * u, padY = 1.4 * u;
        var fs = fit(line, LB.w - 2 * padX, LB.h - 2 * padY, (photo ? 6.8 : 8.6) * u, photo ? (L.tall ? 2 : 5) : 3);
        var tx = div(cd, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: "center", padding: "0 " + px(padX) }, "arcadeline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.gold; c.style.fontStyle = "italic"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h - padY || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (k > 0) {
          gsap.set(cd, { opacity: 0, scale: 0.96 });
          tl.to(cd, { opacity: 1, scale: 1, duration: 0.45, ease: "power2.out", immediateRender: false }, t0 + (photo ? 0.25 : 0.0));
        }
        if (tNext != null) tl.to(cd, { opacity: 0, duration: 0.3, ease: "power2.in" }, tNext - 0.4);
        else tl.to(cd, { opacity: 0, duration: 0.3, ease: "power2.in" }, Math.max(t0 + 0.8, endT - 0.35));
      }
      void nextPhoto;
    });
  }

  G.PulseArcade = { build: build, palette: palette, layout: layout, archPath: archPath, starPath: starPath, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseArcade;
})(typeof window !== "undefined" ? window : globalThis);
