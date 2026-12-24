/*
 * Pulse Look part "orrery" (Video styles plan section 6.3, explainer collages: "botanical gold (sun disc, map circle,
 * leaves, gold dot stars, dotted orbit lines)"; ideas only, after the general grammar of old celestial and botanical
 * charts: deep blue ground, fine gold line work, dotted orbits, a sun disc; nothing copied).
 *
 * data.lookWorld = "orrery" (set by a Look's `world: "orrery"`, e.g. look.botanical-orrery). The whole video is ONE chart:
 * a deep night-blue ground with gold dot stars, a gold sun disc and dotted orbit ellipses drawn once, the orbits turning
 * slowly for the whole video. Each photo is a round "map circle" (the photo in a gold ring with a turning tick ring and a
 * dotted halo) that TRAVELS ON ITS ORBIT: it comes round from the back of the orbit (small, dim, behind the sun), swings
 * to the front where it is read (large, lit), and at the cut carries on round to the back while the next one comes round
 * the other way. A gold leaf sprig draws itself beside each circle as it arrives. The line in the head font in pale
 * cream (the emphasis italic in gold), the kicker in spaced gold capitals between dotted rules. Words-only beats: the line
 * large under the sun, the orbits still turning. Deterministic: every choice from fixed seeds; every move a seekable tween.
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
  var hash = function (x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /** Night-blue ground, gold, cream words, gold emphasis (words >= 10:1, gold >= 6:1 on the ground). Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#0f2a3a"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k;
    var sky = mixH(dark, "#0d1a3c", 0.6); for (var q = 0; q < 12 && lum(sky) > 0.025; q++) sky = mixH(sky, "#050a1c", 0.25);
    var gold = mixH(a, "#d8b45a", 0.6); for (var j = 0; j < 14 && con(gold, sky) < 6; j++) gold = mixH(gold, "#fff2c8", 0.15);
    var word = "#f4ecd8"; for (var e = 0; e < 6 && con(word, sky) < 10; e++) word = mixH(word, "#ffffff", 0.4);
    return { sky: sky, sky2: mixH(sky, "#000000", 0.45), gold: gold, goldDim: mixH(gold, sky, 0.55), word: word, em: gold, accent: a };
  }

  /** The chart's centre, orbit and hero circle, line and kicker boxes in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.c = { x: 0.5 * W, y: 0.2 * H }; L.orb = { rx: 0.36 * W, ry: 0.07 * H }; L.d = 0.56 * W;
      L.kick = { x: 0.1 * W, y: 0.48 * H, w: 0.8 * W, h: 0.03 * H };
      L.line = { x: 0.11 * W, y: 0.515 * H, w: 0.78 * W, h: 0.12 * H };
    } else if (W < H * 1.3) {
      L.c = { x: 0.5 * W, y: 0.27 * H }; L.orb = { rx: 0.34 * W, ry: 0.1 * H }; L.d = 0.46 * H;
      L.kick = { x: 0.15 * W, y: 0.69 * H, w: 0.7 * W, h: 0.045 * H };
      L.line = { x: 0.07 * W, y: 0.745 * H, w: 0.86 * W, h: 0.21 * H };
    } else {
      L.c = { x: 0.3 * W, y: 0.42 * H }; L.orb = { rx: 0.22 * W, ry: 0.12 * H }; L.d = 0.62 * H;
      L.kick = { x: 0.57 * W, y: 0.3 * H, w: 0.38 * W, h: 0.06 * H };
      L.line = { x: 0.56 * W, y: 0.38 * H, w: 0.4 * W, h: 0.36 * H };
    }
    L.stKick = tall ? { x: 0.1 * W, y: 0.43 * H, w: 0.8 * W, h: 0.03 * H } : { x: 0.15 * W, y: 0.56 * H, w: 0.7 * W, h: 0.05 * H };
    L.stLine = tall ? { x: 0.11 * W, y: 0.47 * H, w: 0.78 * W, h: 0.16 * H } : { x: 0.08 * W, y: 0.62 * H, w: 0.84 * W, h: 0.32 * H };
    return L;
  }

  /** A circle's place on the orbit at angle th (deg; 90 = front, read): centre, scale and light. Pure (tests). */
  function onOrbit(L, th) {
    var r = th * Math.PI / 180, depth = (1 + Math.sin(r)) / 2;
    // at the front the circle hangs below the sun so the hero disc sits in the upper picture band
    return { x: L.c.x + L.orb.rx * Math.cos(r), y: L.c.y + L.orb.ry * Math.sin(r) + depth * 0.09 * L.d, s: 0.22 + 0.78 * Math.pow(depth, 1.6), light: 0.35 + 0.65 * depth };
  }

  function leafPath(x, y, s, dir) {
    // a sprig: a curved stem with five leaves (each leaf two arcs)
    var d = "M" + x.toFixed(1) + "," + y.toFixed(1) + " q" + (dir * 6 * s).toFixed(1) + "," + (-10 * s).toFixed(1) + " " + (dir * 4 * s).toFixed(1) + "," + (-22 * s).toFixed(1);
    var leaves = [];
    for (var i = 0; i < 5; i++) {
      var t = (i + 1) / 6, lx = x + dir * (5.2 * s * t * (1 - t) * 4 * 0.6 + 4 * s * t * t), ly = y - 22 * s * t, side = i % 2 ? 1 : -1, len = (5.5 - i * 0.6) * s;
      var ex = lx + side * len, ey = ly - len * 0.55;
      leaves.push("M" + lx.toFixed(1) + "," + ly.toFixed(1) + " Q" + (lx + side * len * 0.5).toFixed(1) + "," + (ly - len * 0.95).toFixed(1) + " " + ex.toFixed(1) + "," + ey.toFixed(1) + " Q" + (lx + side * len * 0.55).toFixed(1) + "," + (ly + len * 0.05).toFixed(1) + " " + lx.toFixed(1) + "," + ly.toFixed(1));
    }
    return [d].concat(leaves);
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var NS = "http://www.w3.org/2000/svg";
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var sv = function (par, tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); par.appendChild(n); return n; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "radial-gradient(ellipse 90% 70% at " + (L.c.x / W * 100).toFixed(0) + "% " + (L.c.y / H * 100).toFixed(0) + "%, " + P.sky + ", " + P.sky2 + ")" }, "orreryx");
    host.setAttribute("data-why", "the whole video one celestial chart: each photo a map circle travelling on its orbit round a gold sun");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // stars: gold dots, painted once
    var stars = document.createElementNS(NS, "svg"); stars.setAttribute("width", W); stars.setAttribute("height", H);
    Object.assign(stars.style, { position: "absolute", left: 0, top: 0, zIndex: 1 }); host.appendChild(stars);
    for (var s = 0; s < 70; s++) {
      var r0 = hash(s, 1), sx = hash(s, 2) * W, sy = hash(s, 3) * H;
      if (r0 > 0.9) { var z = (0.7 + r0) * u; sv(stars, "path", { d: "M" + sx + "," + (sy - z) + " L" + (sx + z * 0.22) + "," + sy + " L" + sx + "," + (sy + z) + " L" + (sx - z * 0.22) + "," + sy + " Z M" + (sx - z) + "," + sy + " L" + sx + "," + (sy + z * 0.22) + " L" + (sx + z) + "," + sy + " L" + sx + "," + (sy - z * 0.22) + " Z", fill: P.gold, opacity: 0.8 }); }
      else sv(stars, "circle", { cx: sx.toFixed(1), cy: sy.toFixed(1), r: ((0.15 + r0 * 0.3) * u).toFixed(2), fill: P.gold, opacity: (0.35 + r0 * 0.5).toFixed(2) });
    }
    // the orbits: dotted ellipses round the sun, the whole set turning slowly for the whole video
    var orbBox = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, transformOrigin: px(L.c.x) + " " + px(L.c.y) });
    var orbs = document.createElementNS(NS, "svg"); orbs.setAttribute("width", W); orbs.setAttribute("height", H); Object.assign(orbs.style, { position: "absolute", left: 0, top: 0, overflow: "visible" }); orbBox.appendChild(orbs);
    [0.55, 0.8, 1, 1.28, 1.6].forEach(function (f, q) {
      sv(orbs, "ellipse", { cx: L.c.x, cy: L.c.y + 0.045 * L.d, rx: (L.orb.rx * f).toFixed(1), ry: (L.orb.ry * f + 0.06 * L.d * f).toFixed(1), fill: "none", stroke: q === 2 ? P.gold : P.goldDim, "stroke-width": (q === 2 ? 0.32 : 0.22) * u, "stroke-dasharray": (0.15 * u).toFixed(2) + " " + (q === 2 ? 1.1 : 1.5) * u, "stroke-linecap": "round", opacity: q === 2 ? 0.9 : 0.7 });
      // a small planet bead on each outer orbit
      if (q !== 2) sv(orbs, "circle", { cx: (L.c.x + L.orb.rx * f * Math.cos(q * 1.9)).toFixed(1), cy: (L.c.y + 0.045 * L.d + (L.orb.ry * f + 0.06 * L.d * f) * Math.sin(q * 1.9)).toFixed(1), r: (0.55 * u).toFixed(1), fill: P.gold, opacity: 0.85 });
    });
    orbBox.setAttribute("data-why", "the orbits keep turning: the chart is never still, and each photo's path is shown before it travels");
    tl.fromTo(orbBox, { rotation: -3 }, { rotation: 5, duration: Math.max(1, endT), ease: "none", immediateRender: true }, 0);
    // the sun disc with fine rays (one rotation tween)
    var sunD = 0.2 * L.d;
    var sun = div(host, { left: px(L.c.x - sunD), top: px(L.c.y - sunD), width: px(2 * sunD), height: px(2 * sunD), zIndex: 3 });
    var ss = document.createElementNS(NS, "svg"); ss.setAttribute("width", 2 * sunD); ss.setAttribute("height", 2 * sunD); ss.setAttribute("viewBox", "-100 -100 200 200"); sun.appendChild(ss);
    for (var rr = 0; rr < 36; rr++) { var ang = rr * 10 * Math.PI / 180, r1 = 58, r2 = rr % 2 ? 80 : 96; sv(ss, "line", { x1: (r1 * Math.cos(ang)).toFixed(1), y1: (r1 * Math.sin(ang)).toFixed(1), x2: (r2 * Math.cos(ang)).toFixed(1), y2: (r2 * Math.sin(ang)).toFixed(1), stroke: P.gold, "stroke-width": 1.6, opacity: 0.8 }); }
    sv(ss, "circle", { cx: 0, cy: 0, r: 50, fill: P.gold });
    sv(ss, "circle", { cx: 0, cy: 0, r: 41, fill: "none", stroke: P.sky, "stroke-width": 1.2, opacity: 0.6 });
    tl.fromTo(sun, { rotation: 0 }, { rotation: 40, duration: Math.max(1, endT), ease: "none", immediateRender: true }, 0);

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT, span = Math.max(0.6, tEnd - t0);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "the photo as a map circle on its orbit, swung to the front to be read" : "a words-only beat: the line under the sun");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.9);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.9);
      else tl.set(layer, { visibility: "hidden" }, endT);
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, D = L.d;
        var mover = div(layer, { left: px(-D / 2), top: px(-D / 2), width: px(D), height: px(D) });
        var disc = div(mover, { left: 0, top: 0, width: px(D), height: px(D), borderRadius: "50%", overflow: "hidden", background: "#000",
          boxShadow: "0 0 0 " + px(0.7 * u) + " " + P.gold + ", 0 0 0 " + px(1.5 * u) + " " + P.sky + ", 0 0 0 " + px(1.75 * u) + " " + P.goldDim + ", 0 " + px(2 * u) + " " + px(6 * u) + " rgba(0,0,0,0.6)" });
        var pic = div(disc, { left: px(-0.05 * D), top: px(-0.05 * D), width: px(1.1 * D), height: px(1.1 * D), backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "sepia(0.18) saturate(0.92) contrast(1.04)" });
        if (o.paint) o.paint(pic);
        div(disc, { left: 0, top: 0, width: px(D), height: px(D), background: "radial-gradient(circle at 38% 32%, rgba(255,240,200,0.12), rgba(0,0,0,0) 45%, rgba(5,10,28,0.45) 100%)" });
        // the tick ring (no figures) turning against the orbit
        var tick = document.createElementNS(NS, "svg"); tick.setAttribute("width", D * 1.24); tick.setAttribute("height", D * 1.24); tick.setAttribute("viewBox", "-62 -62 124 124");
        Object.assign(tick.style, { position: "absolute", left: px(-0.12 * D), top: px(-0.12 * D), overflow: "visible" }); mover.appendChild(tick);
        var Cc = 2 * Math.PI * 57;
        sv(tick, "circle", { cx: 0, cy: 0, r: 57, fill: "none", stroke: P.gold, "stroke-width": 2.2, "stroke-dasharray": (0.5).toFixed(2) + " " + (Cc / 120 - 0.5).toFixed(2) });
        sv(tick, "circle", { cx: 0, cy: 0, r: 60.5, fill: "none", stroke: P.goldDim, "stroke-width": 0.6, "stroke-dasharray": "0.6 2.4", "stroke-linecap": "round" });
        tl.fromTo(tick, { rotation: 0 }, { rotation: -24, duration: span + 1.8, ease: "none", immediateRender: k === 0 }, t0 - (k ? 0.9 : 0));
        // a leaf sprig drawn beside the circle as it arrives (stroke-dashoffset)
        var sp = document.createElementNS(NS, "svg"); sp.setAttribute("width", D); sp.setAttribute("height", D);
        Object.assign(sp.style, { position: "absolute", left: 0, top: 0, overflow: "visible" }); mover.appendChild(sp);
        var dir = k % 2 ? -1 : 1, lx = dir > 0 ? D * 0.97 : D * 0.03, paths = [];
        leafPath(lx, D * 0.98, 0.013 * D, dir).forEach(function (dd) { var pth = sv(sp, "path", { d: dd, fill: "none", stroke: P.gold, "stroke-width": (0.32 * u).toFixed(1), "stroke-linecap": "round", "stroke-linejoin": "round" }); paths.push(pth); });
        document.body.appendChild(sp); var lens = paths.map(function (pth) { try { return pth.getTotalLength() + 1; } catch (e) { return 200; } }); mover.appendChild(sp);
        paths.forEach(function (pth, q) { pth.setAttribute("stroke-dasharray", lens[q].toFixed(1)); pth.setAttribute("stroke-dashoffset", k === 0 ? "0" : lens[q].toFixed(1)); });
        if (k > 0) paths.forEach(function (pth, q) { tl.to(pth, { attr: { "stroke-dashoffset": 0 }, duration: q ? 0.25 : 0.4, ease: "power2.out", immediateRender: false }, t0 + 0.1 + (q ? 0.3 + q * 0.07 : 0)); });
        // the orbit: from the back (small, dim, behind the sun) round to the front, and on round to the back at the cut
        var side = k % 2 ? -1 : 1, a0 = side > 0 ? -40 : 220, a1 = 90, a2 = side > 0 ? 220 : -40;
        var place = function (th) { var p = onOrbit(L, th); gsap.set(mover, { x: p.x, y: p.y, scale: p.s }); disc.style.filter = "brightness(" + p.light.toFixed(3) + ")"; layer.style.zIndex = String(Math.sin(th * Math.PI / 180) < -0.05 ? 2 : 10 + k); };
        var pr = { th: k === 0 ? a1 : a0 };
        place(pr.th);
        if (k > 0) tl.fromTo(pr, { th: a0 }, { th: a1, duration: 1.15, ease: "power2.out", immediateRender: false, onUpdate: function () { place(pr.th); } }, t0 - 0.9);
        // read: the circle settles and breathes on the front of its orbit (never frozen)
        var pr2 = { th: a1 };
        tl.fromTo(pr2, { th: a1 }, { th: a1 + side * 4, duration: Math.max(0.3, span - 1.2), ease: "sine.inOut", immediateRender: false, onUpdate: function () { place(pr2.th); } }, t0 + 0.25);
        if (tNext != null) { var pr3 = { th: a1 + side * 4 }; tl.fromTo(pr3, { th: a1 + side * 4 }, { th: a2, duration: 1.1, ease: "power2.in", immediateRender: false, onUpdate: function () { place(pr3.th); } }, tNext - 0.95); }
      }
      var KB = photo ? L.kick : L.stKick, LB = photo ? L.line : L.stLine;
      var tIn = k === 0 ? 0 : t0 + 0.2, tOut = tNext != null ? tNext - 0.45 : null;
      var wordsBox = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 40 });
      if (kick) {
        var kb = div(wordsBox, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || W < H * 1.3 ? "center" : "flex-start", gap: px(1.6 * u) }, "orrkick");
        var rule = function () { return div(kb, { position: "relative", width: px(7 * u), height: px(0.4 * u), backgroundImage: "radial-gradient(circle, " + P.gold + " 40%, rgba(0,0,0,0) 45%)", backgroundSize: px(1.2 * u) + " " + px(0.4 * u), backgroundRepeat: "repeat-x" }); };
        if (L.tall || W < H * 1.3) rule();
        var kt = div(kb, { position: "relative", color: P.gold, fontFamily: "var(--body)", fontWeight: 700, letterSpacing: "0.3em", textTransform: "uppercase", fontSize: px(Math.max(30, Math.min(KB.h * 0.72, 3.2 * u))), whiteSpace: "nowrap" });
        kt.textContent = kick; rule();
        if (k > 0) tl.fromTo(kb, { opacity: 0, y: 1 * u }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", immediateRender: true }, tIn);
        if (tOut != null) tl.to(kb, { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tOut);
      }
      if (line) {
        var txt = div(wordsBox, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: "center", textAlign: L.tall || W < H * 1.3 ? "center" : "left" });
        var p2 = document.createElement("div"); p2.className = "orrline"; txt.appendChild(p2);
        var fsz = (photo ? (L.tall ? 6.8 : W < H * 1.3 ? 6.8 : 5.6) : 9.4) * u, words = [];
        String(line).split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return; var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
          t.split(/(\s+)/).forEach(function (w) {
            if (!w) return; if (/^\s+$/.test(w)) { p2.appendChild(document.createTextNode(" ")); return; }
            var s2 = document.createElement("span"); s2.textContent = w; s2.style.display = "inline-block";
            if (em) { s2.style.color = P.em; s2.style.fontStyle = "italic"; } p2.appendChild(s2); words.push(s2);
          });
        });
        Object.assign(p2.style, { color: P.word, fontSize: px(fsz), textShadow: "0 " + px(0.3 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.6)" });
        var tooBig = function () { if (p2.offsetHeight > LB.h * 0.92) return true; for (var q = 0; q < words.length; q++) if (words[q].offsetWidth > LB.w - 2 * u) return true; return false; };
        for (var f2 = 0; f2 < 20 && tooBig() && fsz > 3.2 * u; f2++) { fsz *= 0.92; p2.style.fontSize = px(fsz); }
        if (k > 0) tl.fromTo(words, { opacity: 0, y: 1.2 * u }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.05, immediateRender: true }, tIn + 0.05);
        tl.fromTo(txt, { scale: 1 }, { scale: photo ? 1.015 : 1.04, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0 + (k ? 0.5 : 0));
        if (tOut != null) tl.to(txt, { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tOut);
      }
    });
  }

  G.PulseOrrery = { build: build, palette: palette, layout: layout, onOrbit: onOrbit, leafPath: leafPath, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseOrrery;
})(typeof window !== "undefined" ? window : globalThis);
