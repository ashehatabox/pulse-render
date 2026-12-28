/*
 * Pulse Look part "facet" (Video styles plan section 6.3, photo treatments: "cubist fractured (the photo split into angled
 * facets, earth palette)" [prompts.soul Dgf-0U4k4j7], ideas only; after the general grammar of analytic cubism: one subject
 * seen from several viewpoints at once, broken into flat angled planes in a narrow earth palette; nothing copied).
 *
 * data.lookWorld = "facet" (set by a Look's `world: "facet"`, e.g. look.cubist-facets). The whole video is ONE earth canvas
 * of large faint angular planes (painted once from fixed seeds). Each photo beat the owner's photo is cut into about
 * eleven convex shards by seeded straight cuts; every shard shows the photo from its OWN viewpoint (its own offset, scale
 * and turn about the focus point) in one of three earth grades painted once at build (ochre, sienna, grey slate), with a
 * flat plane shade and a dark contour, so edges never line up across a shard border. The shards assemble from scattered
 * places, drift slowly between viewpoints while the line is read, and fly apart at the cut while the next picture
 * assembles over it. The line on an angular paper plane in the head font (emphasis italic in the accent), the kicker on a
 * tilted dark slab. Words-only beats: the line large on the paper plane over the canvas. Deterministic: every choice
 * from fixed seeds; every move a plain seekable tween.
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

  /** Earth canvas, paper plane, ink, emphasis and contour colours (words >= 9:1, emphasis >= 4.5:1 on the paper). Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var canvas = mixH(dark, "#4a3320", 0.55); for (var q = 0; q < 10 && lum(canvas) > 0.05; q++) canvas = mixH(canvas, "#000000", 0.18);
    var ink = mixH(dark, "#1b120a", 0.6); for (var j = 0; j < 10 && lum(ink) > 0.02; j++) ink = mixH(ink, "#000000", 0.25);
    var paper = mixH(light, "#eadcc0", 0.55); for (var e = 0; e < 10 && con(paper, ink) < 9; e++) paper = mixH(paper, "#ffffff", 0.3);
    var em = a; for (var f = 0; f < 14 && con(em, paper) < 4.5; f++) em = mixH(em, ink, 0.15);
    var slabText = paper, slab = ink;
    return { canvas: canvas, ink: ink, paper: paper, em: em, accent: a, slab: slab, slabText: slabText, line: mixH(ink, canvas, 0.25) };
  }

  /** Picture panel, kicker and line boxes in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.pic = { x: 0.07 * W, y: 0.075 * H, w: 0.86 * W, h: 0.39 * H };
      L.kick = { x: 0.09 * W, y: 0.472 * H, w: 0.7 * W, h: 0.032 * H };
      L.line = { x: 0.06 * W, y: 0.512 * H, w: 0.88 * W, h: 0.132 * H };
    } else if (W < H * 1.3) {
      L.pic = { x: 0.12 * W, y: 0.05 * H, w: 0.76 * W, h: 0.56 * H };
      L.kick = { x: 0.1 * W, y: 0.628 * H, w: 0.7 * W, h: 0.045 * H };
      L.line = { x: 0.06 * W, y: 0.69 * H, w: 0.88 * W, h: 0.25 * H };
    } else {
      L.pic = { x: 0.05 * W, y: 0.08 * H, w: 0.5 * W, h: 0.84 * H };
      L.kick = { x: 0.6 * W, y: 0.24 * H, w: 0.34 * W, h: 0.06 * H };
      L.line = { x: 0.59 * W, y: 0.34 * H, w: 0.37 * W, h: 0.46 * H };
    }
    L.stLine = tall ? { x: 0.07 * W, y: 0.3 * H, w: 0.86 * W, h: 0.3 * H } : { x: 0.1 * W, y: 0.22 * H, w: 0.8 * W, h: 0.56 * H };
    L.stKick = tall ? { x: 0.09 * W, y: 0.255 * H, w: 0.7 * W, h: 0.032 * H } : { x: 0.12 * W, y: 0.12 * H, w: 0.6 * W, h: 0.05 * H };
    return L;
  }

  var area = function (p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  var centroid = function (p) { var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; };

  /** Split a convex polygon by the line through c at angle th. Pure. */
  function split(p, c, th) {
    var nx = -Math.sin(th), ny = Math.cos(th), A = [], Bq = [];
    var side = function (q) { return (q[0] - c[0]) * nx + (q[1] - c[1]) * ny; };
    for (var i = 0; i < p.length; i++) {
      var a = p[i], b = p[(i + 1) % p.length], sa = side(a), sb = side(b);
      if (sa >= 0) A.push(a); if (sa <= 0) Bq.push(a);
      if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) { var t = sa / (sa - sb), m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; A.push(m); Bq.push(m); }
    }
    return [A, Bq];
  }

  /** About n convex shards covering a w x h panel, from seeded cuts (the largest shard is cut each time). Pure (tests). */
  function shards(w, h, seed, n) {
    n = n || 11; var list = [[[0, 0], [w, 0], [w, h], [0, h]]];
    for (var k = 1; k < n && k < 40; k++) {
      var bi = 0; list.forEach(function (p, i) { if (area(p) > area(list[bi])) bi = i; });
      var p = list[bi], c = centroid(p), j = 0.28;
      var bx = Math.max.apply(null, p.map(function (q) { return q[0]; })) - Math.min.apply(null, p.map(function (q) { return q[0]; }));
      var by = Math.max.apply(null, p.map(function (q) { return q[1]; })) - Math.min.apply(null, p.map(function (q) { return q[1]; }));
      c = [c[0] + (hash(seed, k * 3) - 0.5) * j * bx, c[1] + (hash(seed, k * 3 + 1) - 0.5) * j * by];
      // cut across the longer side, never parallel to the frame (angled planes)
      var base = bx >= by ? Math.PI / 2 : 0, th = base + (hash(seed, k * 3 + 2) - 0.5) * 1.1;
      if (Math.abs(Math.sin(th)) < 0.12 || Math.abs(Math.cos(th)) < 0.12) th += 0.25;
      var parts = split(p, c, th);
      if (parts[0].length < 3 || parts[1].length < 3 || area(parts[0]) < 1 || area(parts[1]) < 1) continue;
      list.splice(bi, 1, parts[0], parts[1]);
    }
    return list;
  }

  /** Each shard's own viewpoint: offset (share of the panel), scale, turn, grade and plane shade. Pure (tests). */
  function viewpoint(seed, i, focusShard) {
    var h = function (s) { return hash(seed + i * 13, s); };
    if (i === focusShard) return { dx: 0, dy: 0, s: 1.04, r: 0, grade: 0, shadeA: Math.round(h(5) * 360), shade: 0.08 };
    return { dx: (h(1) - 0.5) * 0.12, dy: (h(2) - 0.5) * 0.12, s: 1.05 + h(3) * 0.22, r: (h(4) - 0.5) * 9, grade: 1 + Math.floor(h(6) * 3) % 3, shadeA: Math.round(h(5) * 360), shade: 0.1 + h(7) * 0.2 };
  }

  // grades: 0 near-natural, 1 ochre, 2 sienna, 3 grey slate
  var GRADES = ["sepia(0.28) saturate(0.85)", "sepia(0.7) saturate(0.75) brightness(1.02)", "sepia(0.45) saturate(1.25) hue-rotate(-14deg) contrast(1.06)", "grayscale(0.9) sepia(0.28) contrast(1.12) brightness(0.96)"];

  function earth(cv, P, seed) {
    try {
      var c = cv.getContext("2d"), w = cv.width, h = cv.height;
      c.fillStyle = P.canvas; c.fillRect(0, 0, w, h);
      var pl = shards(w, h, seed, 14);
      pl.forEach(function (p, i) {
        var t = hash(seed, 900 + i);
        c.fillStyle = t < 0.5 ? "rgba(255,236,200," + (0.02 + t * 0.06).toFixed(3) + ")" : "rgba(0,0,0," + (0.03 + (t - 0.5) * 0.14).toFixed(3) + ")";
        c.beginPath(); p.forEach(function (q, k) { if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill();
        c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = Math.max(1, w / 400); c.stroke();
      });
      var im = c.getImageData(0, 0, w, h), d = im.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var q2 = (y * w + x) * 4, n = (hash(x, y) - 0.5) * 9; d[q2] += n; d[q2 + 1] += n; d[q2 + 2] += n; }
      c.putImageData(im, 0, 0);
    } catch (e) { /* the plain canvas colour stays */ }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.canvas }, "facetx");
    host.setAttribute("data-why", "the whole video one earth canvas; each photo broken into angled shards, each shard its own viewpoint");
    var cv = document.createElement("canvas"); cv.width = Math.round(W / 2); cv.height = Math.round(H / 2);
    Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: px(W), height: px(H) }); host.appendChild(cv); earth(cv, P, 77);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt + 0.7 : t0 + 4), span = Math.max(0.6, tEnd - t0);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one subject seen from several viewpoints at once: the photo broken into earth-graded shards" : "a words-only beat: the line on its paper plane");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.4);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.5);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var seed = 300 + i * 41;
      if (photo) {
        var Pc = L.pic, img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var panel = div(layer, { left: px(Pc.x), top: px(Pc.y), width: px(Pc.w), height: px(Pc.h) });
        var list = shards(Pc.w, Pc.h, seed, L.tall ? 11 : 10), fpt = [fx * Pc.w, fy * Pc.h], fs = 0;
        list.forEach(function (p, j) { var c = centroid(p), c0 = centroid(list[fs]); if (Math.hypot(c[0] - fpt[0], c[1] - fpt[1]) < Math.hypot(c0[0] - fpt[0], c0[1] - fpt[1])) fs = j; });
        // three earth grades painted once (no live filters): data URLs shared by the shards
        var urls = [null, null, null, null], src = img.getAttribute("src");
        var paint = function () {
          try {
            var iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
            var sc = Math.max(Pc.w / iw, Pc.h / ih) * 1.28, cw = Math.round(Math.min(1400, iw * sc)), ch = Math.round(cw * ih / iw);
            for (var g = 0; g < 4; g++) { var c2 = document.createElement("canvas"); c2.width = cw; c2.height = ch; var x2 = c2.getContext("2d"); x2.filter = GRADES[g]; x2.drawImage(img, 0, 0, cw, ch); urls[g] = c2.toDataURL("image/jpeg", 0.9); }
          } catch (e) { /* fall back to the photo itself */ }
        };
        if (img.complete && img.naturalWidth) paint();
        var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("width", Pc.w); svg.setAttribute("height", Pc.h);
        Object.assign(svg.style, { position: "absolute", left: 0, top: 0, overflow: "visible", zIndex: 40 });
        var ctr = [Pc.w / 2, Pc.h / 2];
        list.forEach(function (p, j) {
          var V = viewpoint(seed, j, fs), c = centroid(p);
          var sh = div(panel, { left: 0, top: 0, width: px(Pc.w), height: px(Pc.h), overflow: "hidden", clipPath: "polygon(" + p.map(function (q) { return px(q[0]) + " " + px(q[1]); }).join(", ") + ")", zIndex: 2 + j });
          // cover the panel at 1.28x so a viewpoint's offset never shows an empty corner
          var inner = div(sh, { left: px(-0.14 * Pc.w), top: px(-0.14 * Pc.h), width: px(1.28 * Pc.w), height: px(1.28 * Pc.h), backgroundImage: 'url("' + (urls[V.grade] || src) + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%",
            filter: urls[V.grade] ? "none" : GRADES[V.grade], transformOrigin: px(c[0] + 0.14 * Pc.w) + " " + px(c[1] + 0.14 * Pc.h) });
          if (o.paint && j === fs) o.paint(inner);
          div(sh, { left: 0, top: 0, width: px(Pc.w), height: px(Pc.h), background: "linear-gradient(" + V.shadeA + "deg, rgba(0,0,0," + V.shade.toFixed(2) + "), rgba(0,0,0,0) 70%)" });
          var pose = { x: V.dx * Pc.w, y: V.dy * Pc.h, scale: V.s, rotation: V.r };
          gsap.set(inner, pose);
          // while read: the viewpoint drifts a little (never frozen)
          tl.to(inner, { x: pose.x - V.dx * 0.35 * Pc.w + (hash(seed, j) - 0.5) * 2 * u, y: pose.y + (hash(seed, j + 50) - 0.5) * 2 * u, rotation: V.r * 0.6, scale: V.s * 1.03, duration: span + 0.4, ease: "sine.inOut" }, t0 - (k ? 0.4 : 0));
          var pl = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
          pl.setAttribute("points", p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "));
          pl.setAttribute("fill", "none"); pl.setAttribute("stroke", P.line); pl.setAttribute("stroke-width", (0.32 * u).toFixed(1)); pl.setAttribute("stroke-linejoin", "round");
          svg.appendChild(pl);
          // assemble: from scattered places outward of the panel's centre (shard by shard)
          var ox = (c[0] - ctr[0]) / Pc.w, oy = (c[1] - ctr[1]) / Pc.h, d = j * 0.035;
          if (k > 0) tl.fromTo(sh, { x: ox * 0.5 * W, y: oy * 0.4 * H, rotation: (hash(seed, j + 9) - 0.5) * 30, opacity: 0 }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.55, ease: "power3.out", immediateRender: true }, t0 - 0.4 + d);
          // fly apart at the cut while the next picture assembles over it
          if (tNext != null) tl.to(sh, { x: ox * 0.7 * W, y: oy * 0.55 * H + 0.04 * H, rotation: (hash(seed, j + 19) - 0.5) * 40, opacity: 0, duration: 0.42, ease: "power2.in", immediateRender: false }, tNext - 0.34 + d * 0.5);
        });
        panel.appendChild(svg);
        if (k > 0) tl.fromTo(svg, { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: true }, t0 + 0.05);
        if (tNext != null) tl.to(svg, { opacity: 0, duration: 0.15, immediateRender: false }, tNext - 0.36);
      }
      var KB = photo ? L.kick : L.stKick, LB = photo ? L.line : L.stLine;
      var tIn = k === 0 ? 0 : t0 + 0.15, tOut = tNext != null ? tNext - 0.45 : null;
      if (kick) {
        var ks = div(layer, { left: px(KB.x), top: px(KB.y), height: px(KB.h), padding: "0 " + px(1.6 * u), background: P.slab, color: P.slabText, display: "flex", alignItems: "center", fontFamily: "var(--body)", fontWeight: 700,
          letterSpacing: "0.22em", textTransform: "uppercase", fontSize: px(Math.max(32, Math.min(KB.h * 0.66, 3.6 * u))), whiteSpace: "nowrap", clipPath: "polygon(2% 0, 100% 8%, 97% 100%, 0 90%)", maxWidth: px(KB.w) }, "facetkick");
        ks.textContent = kick;
        gsap.set(ks, { rotation: -2.5 });
        if (k > 0) tl.fromTo(ks, { opacity: 0, x: -3 * u }, { opacity: 1, x: 0, duration: 0.35, ease: "power3.out", immediateRender: true }, tIn);
        if (tOut != null) tl.to(ks, { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tOut);
      }
      if (line) {
        var plane = div(layer, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), background: P.paper, clipPath: "polygon(0 6%, 97% 0, 100% 88%, 3% 100%)" });
        var txt = div(layer, { left: px(LB.x + 3 * u), top: px(LB.y), width: px(LB.w - 6 * u), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" });
        var p2 = document.createElement("div"); p2.className = "facetline"; txt.appendChild(p2);
        var fsz = (photo ? (L.tall ? 6.6 : W < H * 1.3 ? 6.6 : 5.6) : 9.5) * u;
        var words = [];
        String(line).split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return; var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
          t.split(/(\s+)/).forEach(function (w) {
            if (!w) return; if (/^\s+$/.test(w)) { p2.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span"); s.textContent = w; s.style.display = "inline-block";
            if (em) { s.style.color = P.em; s.style.fontStyle = "italic"; } p2.appendChild(s); words.push(s);
          });
        });
        Object.assign(p2.style, { color: P.ink, fontSize: px(fsz) });
        var tooBig = function () { if (p2.offsetHeight > LB.h * 0.86) return true; for (var q = 0; q < words.length; q++) if (words[q].offsetWidth > LB.w - 7 * u) return true; return false; };
        for (var f2 = 0; f2 < 18 && tooBig() && fsz > 3.4 * u; f2++) { fsz *= 0.92; p2.style.fontSize = px(fsz); }
        if (k > 0) {
          tl.fromTo(plane, { opacity: 0, x: 4 * u, rotation: 1.5 }, { opacity: 1, x: 0, rotation: 0, duration: 0.4, ease: "power3.out", immediateRender: true }, tIn);
          tl.fromTo(words, { opacity: 0, y: 1.4 * u, rotation: -4 }, { opacity: 1, y: 0, rotation: 0, duration: 0.3, ease: "power3.out", stagger: 0.04, immediateRender: true }, tIn + 0.04);
        }
        // never frozen: the plane leans very slowly while read
        tl.fromTo([plane, txt], { rotation: 0, scale: 1 }, { rotation: photo ? -0.8 : -1.6, scale: photo ? 1 : 1.04, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0 + (k ? 0.55 : 0));
        if (tOut != null) tl.to([plane, txt], { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tOut);
      }
    });
  }

  G.PulseFacet = { build: build, palette: palette, layout: layout, shards: shards, split: split, area: area, viewpoint: viewpoint, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseFacet;
})(typeof window !== "undefined" ? window : globalThis);
