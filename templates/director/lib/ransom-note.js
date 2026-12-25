/*
 * Pulse Look part "ransom" (Video styles plan section 6.3, explainer collage: "ransom-note collage (crumpled paper, one big
 * flat colour circle behind the hero, halftone and grid patches, word labels in mismatched cut-out letters)", ideas only;
 * after the general craft of zine and punk cut-and-paste collage; nothing copied, every part drawn by us from the brand's
 * colours, the owner's photo and the owner's words).
 *
 * data.lookWorld = "ransom" (set by a Look's `world: "ransom"`, e.g. look.ransom-collage). The whole video is ONE sheet of
 * crumpled paper (creases painted once from a fixed seed). Each beat is a new paste-up on it: one big flat circle in the
 * brand accent, the owner's photo cut out with scissors (a jagged hand-cut edge, a white paper margin, a slight turn), a
 * halftone patch and a grid-paper patch peeking from behind it; the line as a RANSOM NOTE: every word cut out on its own
 * label, labels changing paper (white, ink, accent, newsprint), type (head, body, serif, mono, heavy sans), case and turn,
 * landing one by one on twos as if pasted by hand. Every cut the paste-up is swept off the sheet in four steps and the
 * next one is pasted piece by piece. Words-only beats: the note alone, large, over the circle. Deterministic: creases and
 * all choices come from fixed seeds; every move is a plain seekable tween.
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
  var hash = function (x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /** Paper, ink, accent and the label papers with the word colour that reads on each (>= 4.5:1). Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var ink = mixH(dark, "#141414", 0.4); for (var q = 0; q < 10 && lum(ink) > 0.025; q++) ink = mixH(ink, "#000000", 0.25);
    var sheet = mixH(light, "#e9e4d8", 0.55); for (var j = 0; j < 8 && con(sheet, ink) < 10; j++) sheet = mixH(sheet, "#ffffff", 0.3);
    var white = "#fbfaf6", news = mixH("#ddd8cc", light, 0.2);
    var best = function (bg) { return con(ink, bg) >= con(white, bg) ? ink : white; };
    var labels = [{ bg: white, fg: ink }, { bg: ink, fg: white }, { bg: a, fg: best(a) }, { bg: news, fg: ink }];
    labels.forEach(function (l) { for (var e = 0; e < 10 && con(l.fg, l.bg) < 4.5; e++) l.bg = mixH(l.bg, l.fg === ink ? "#ffffff" : "#000000", 0.15); });
    var circle = a; if (con(circle, sheet) < 1.6) circle = mixH(a, ink, 0.3);
    return { sheet: sheet, ink: ink, white: white, news: news, accent: a, circle: circle, labels: labels, em: labels[2] };
  }

  /** Circle, photo cut, patches and note boxes in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.circle = { x: 0.1 * W, y: 0.09 * H, w: 0.8 * W, h: 0.8 * W };
      L.pic = { x: 0.13 * W, y: 0.12 * H, w: 0.74 * W, h: 0.33 * H };
      L.note = { x: 0.06 * W, y: 0.475 * H, w: 0.88 * W, h: 0.165 * H };
      L.kick = { x: 0.08 * W, y: 0.448 * H, w: 0.6 * W, h: 0.026 * H };
    } else if (W < H * 1.3) {
      L.circle = { x: 0.22 * W, y: 0.04 * H, w: 0.56 * H, h: 0.56 * H };
      L.pic = { x: 0.2 * W, y: 0.07 * H, w: 0.6 * W, h: 0.48 * H };
      L.note = { x: 0.06 * W, y: 0.63 * H, w: 0.88 * W, h: 0.31 * H };
      L.kick = { x: 0.08 * W, y: 0.575 * H, w: 0.6 * W, h: 0.045 * H };
    } else {
      L.circle = { x: 0.08 * W, y: 0.12 * H, w: 0.76 * H, h: 0.76 * H };
      L.pic = { x: 0.06 * W, y: 0.14 * H, w: 0.46 * W, h: 0.72 * H };
      L.note = { x: 0.56 * W, y: 0.3 * H, w: 0.4 * W, h: 0.5 * H };
      L.kick = { x: 0.56 * W, y: 0.2 * H, w: 0.36 * W, h: 0.06 * H };
    }
    L.halftone = { x: L.pic.x + 0.62 * L.pic.w, y: L.pic.y - 0.04 * L.pic.h, w: 0.42 * L.pic.w, h: 0.3 * L.pic.h };
    L.grid = { x: L.pic.x - 0.05 * L.pic.w, y: L.pic.y + 0.7 * L.pic.h, w: 0.36 * L.pic.w, h: 0.34 * L.pic.h };
    L.stNote = { x: 0.07 * W, y: tall ? 0.24 * H : 0.16 * H, w: 0.86 * W, h: tall ? 0.36 * H : 0.68 * H };
    L.stCircle = tall ? { x: 0.08 * W, y: 0.2 * H, w: 0.84 * W, h: 0.84 * W } : { x: (W - 0.8 * H) / 2, y: 0.1 * H, w: 0.8 * H, h: 0.8 * H };
    L.stKick = { x: 0.08 * W, y: tall ? 0.205 * H : 0.08 * H, w: 0.6 * W, h: tall ? 0.026 * H : 0.05 * H };
    return L;
  }

  /** A hand-cut edge: polygon points (% of a box) with small seeded jags along each side. Pure (tests). */
  function jagged(seed, n) {
    n = n || 7; var pts = [], side, t;
    var j = function (s) { return (hash(seed, s) - 0.5) * 2.4; };
    for (side = 0; side < 4; side++) for (t = 0; t < n; t++) {
      var f = t / n, s = side * 50 + t, a = 1.2 + j(s), b = f * 100 + j(s + 17) * 0.6;
      pts.push(side === 0 ? [b, a] : side === 1 ? [100 - a, b] : side === 2 ? [100 - b, 100 - a] : [a, 100 - b]);
    }
    return pts;
  }
  var poly = function (pts) { return "polygon(" + pts.map(function (p) { return p[0].toFixed(2) + "% " + p[1].toFixed(2) + "%"; }).join(", ") + ")"; };

  /** One label per word: paper, type, case, turn and lift, from seeds; the *emphasis* word always on the accent. Pure (tests). */
  function labelsFor(line, seed, P) {
    var out = [], parts = String(line || "").split(/(\*[^*]+\*)/), FONTS = ["head", "body", "serif", "mono", "heavy"];
    var n = 0, lastBg = -1;
    parts.forEach(function (seg) {
      if (!seg) return;
      var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
      txt.split(/(\s+)/).forEach(function (w, wi) {
        if (!w || /^\s+$/.test(w)) return;
        // punctuation stays on the label of the word it follows ("chain." never leaves "." on a label of its own)
        var lead = /^[^\p{L}\p{N}]+/u.exec(w);
        if (lead && out.length && !(wi > 0 && /^\s+$/.test(txt.split(/(\s+)/)[wi - 1] || ""))) {
          out[out.length - 1].word += lead[0]; w = w.slice(lead[0].length); if (!w) return;
        }
        if (!/[\p{L}\p{N}]/u.test(w) && out.length) { out[out.length - 1].word += w; return; }
        var h1 = hash(seed + n * 7, 11), h2 = hash(seed + n * 7, 23), h3 = hash(seed + n * 7, 37), h4 = hash(seed + n * 7, 51);
        var bg = em ? 2 : Math.floor(h1 * 4) % 4; if (bg === 2 && !em) bg = 3; if (bg === lastBg && !em) bg = (bg + 1) % 4 === 2 ? 0 : (bg + 1) % 4;
        lastBg = bg;
        out.push({ word: w, em: em, paper: P.labels[bg].bg, colour: P.labels[bg].fg, font: em ? "heavy" : FONTS[Math.floor(h2 * 5) % 5], upper: em || h3 < 0.45, turn: (h4 - 0.5) * 7, lift: (hash(seed + n, 77) - 0.5) * 0.18, scale: em ? 1.18 : 0.9 + hash(seed + n, 91) * 0.2 });
        n++;
      });
    });
    return out;
  }

  var FAMILY = { head: "var(--head)", body: "var(--body)", serif: "Georgia, 'DejaVu Serif', serif", mono: "'DejaVu Sans Mono', 'Courier New', monospace", heavy: "'Arial Black', 'DejaVu Sans', sans-serif" };

  function crumple(cv, P, W, H) {
    try {
      var c = cv.getContext("2d"), w = cv.width, h = cv.height;
      c.fillStyle = P.sheet; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 26; i++) {
        var x0 = hash(i, 1) * w, y0 = hash(i, 2) * h, ang = hash(i, 3) * Math.PI, len = (0.25 + hash(i, 4) * 0.6) * Math.max(w, h);
        var dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, wd = (0.05 + hash(i, 5) * 0.09) * Math.min(w, h);
        var g = c.createLinearGradient(x0 - nx * wd, y0 - ny * wd, x0 + nx * wd, y0 + ny * wd);
        var dk = 0.025 + hash(i, 6) * 0.035;
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.45, "rgba(255,255,255," + (dk * 1.1).toFixed(3) + ")");
        g.addColorStop(0.55, "rgba(0,0,0," + dk.toFixed(3) + ")"); g.addColorStop(1, "rgba(0,0,0,0)");
        c.save(); c.translate(x0, y0); c.rotate(ang); c.fillStyle = g;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.beginPath(); c.moveTo(x0 - dx * len / 2 - nx * wd, y0 - dy * len / 2 - ny * wd); c.lineTo(x0 + dx * len / 2 - nx * wd, y0 + dy * len / 2 - ny * wd);
        c.lineTo(x0 + dx * len / 2 + nx * wd, y0 + dy * len / 2 + ny * wd); c.lineTo(x0 - dx * len / 2 + nx * wd, y0 - dy * len / 2 + ny * wd); c.closePath(); c.fill(); c.restore();
      }
      var im = c.getImageData(0, 0, w, h), d = im.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var q = (y * w + x) * 4, n = (hash(x, y) - 0.5) * 10; d[q] += n; d[q + 1] += n; d[q + 2] += n; }
      c.putImageData(im, 0, 0);
    } catch (e) { /* the plain sheet colour stays */ }
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.sheet }, "ransomx");
    host.setAttribute("data-why", "the whole video one crumpled sheet; each line pasted up as a ransom note of cut-out word labels");
    var cv = document.createElement("canvas"); cv.width = Math.round(W / 2); cv.height = Math.round(H / 2);
    Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: px(W), height: px(H) }); host.appendChild(cv); crumple(cv, P, W, H);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var pasteAt = function (node, t, k, turn) { if (k === 0) return; tl.fromTo(node, { opacity: 0, scale: 1.08, rotation: turn + 2 }, { opacity: 1, scale: 1, rotation: turn, duration: 0.17, ease: "steps(2)", immediateRender: true }, t); };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a paste-up: accent circle, the photo cut out by hand, halftone and grid patches, the line as cut-out word labels" : "a words-only beat: the note alone over the circle");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.02);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.3);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var seed = 500 + i * 37, tp = t0 + 0.02;
      var C = photo ? L.circle : L.stCircle, cut = null;
      var circ = div(layer, { left: px(C.x), top: px(C.y), width: px(C.w), height: px(C.h), borderRadius: "50%", background: P.circle });
      pasteAt(circ, tp, k, 0);
      if (photo) {
        var ht = div(layer, { left: px(L.halftone.x), top: px(L.halftone.y), width: px(L.halftone.w), height: px(L.halftone.h), clipPath: poly(jagged(seed + 3, 4)),
          background: P.white + " radial-gradient(circle, " + P.ink + " " + px(0.55 * u) + ", rgba(0,0,0,0) " + px(0.62 * u) + ") 0 0 / " + px(1.7 * u) + " " + px(1.7 * u) });
        var gr = div(layer, { left: px(L.grid.x), top: px(L.grid.y), width: px(L.grid.w), height: px(L.grid.h), clipPath: poly(jagged(seed + 5, 4)),
          background: "repeating-linear-gradient(0deg, rgba(40,90,160,0.38) 0 1px, rgba(0,0,0,0) 1px " + px(2.4 * u) + "), repeating-linear-gradient(90deg, rgba(40,90,160,0.38) 0 1px, rgba(0,0,0,0) 1px " + px(2.4 * u) + "), " + P.news });
        var t1 = (hash(seed, 9) - 0.5) * 8, t2 = (hash(seed, 10) - 0.5) * 8;
        pasteAt(ht, tp + 0.08, k, t1); pasteAt(gr, tp + 0.08, k, t2);
        if (k === 0) { gsapSet(ht, t1); gsapSet(gr, t2); }
        var Pc = L.pic, turn = (hash(seed, 12) - 0.5) * 5, mg = Math.max(6, 1.1 * u);
        cut = div(layer, { left: px(Pc.x), top: px(Pc.y), width: px(Pc.w), height: px(Pc.h), clipPath: poly(jagged(seed, 7)), background: P.white, filter: "drop-shadow(0 " + px(0.5 * u) + " " + px(0.8 * u) + " rgba(0,0,0,0.25))" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        div(cut, { left: px(mg), top: px(mg), width: px(Pc.w - 2 * mg), height: px(Pc.h - 2 * mg), clipPath: poly(jagged(seed + 1, 7)), backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(cut.lastChild);
        if (k === 0) gsapSet(cut, turn);
        pasteAt(cut, tp + 0.16, k, turn);
      }
      // the kicker typed on a strip of label tape
      if (kick) {
        var KB = photo ? L.kick : L.stKick;
        var kt = div(layer, { left: px(KB.x), top: px(KB.y), height: px(KB.h), padding: "0 " + px(1.4 * u), background: P.ink, color: P.white, display: "flex", alignItems: "center",
          fontFamily: FAMILY.mono, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", fontSize: px(Math.max(28, Math.min(KB.h * 0.66, 2.9 * u))), whiteSpace: "nowrap" });
        kt.textContent = kick;
        if (k === 0) gsapSet(kt, -1.5);
        pasteAt(kt, tp + 0.24, k, -1.5);
      }
      if (line) {
        var NB = photo ? L.note : L.stNote, labs = labelsFor(line, seed, P);
        var box = div(layer, { left: px(NB.x), top: px(NB.y), width: px(NB.w), height: px(NB.h), display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", columnGap: px(1.1 * u), rowGap: px(1.0 * u) });
        var fs = (photo ? (L.tall ? 7.4 : W < H * 1.3 ? 8.2 : 6) : 10.5) * u;
        var nodes = labs.map(function (lb) {
          var n = document.createElement("span");
          n.className = "ransomword";
          n.textContent = lb.upper ? lb.word.toUpperCase() : lb.word;
          Object.assign(n.style, { display: "inline-block", position: "relative", background: lb.paper, color: lb.colour, fontFamily: FAMILY[lb.font], fontWeight: lb.font === "heavy" ? 900 : 700,
            fontSize: px(fs * lb.scale), padding: "0.08em 0.22em 0.12em", lineHeight: 1.05, whiteSpace: "nowrap", top: px(lb.lift * fs), boxShadow: "0 " + px(0.25 * u) + " " + px(0.4 * u) + " rgba(0,0,0,0.22)",
            clipPath: poly(jagged(Math.round(seed + lb.turn * 13), 3)) });
          box.appendChild(n);
          return { n: n, lb: lb };
        });
        // fit: every label inside the note box, the widest no wider than the box
        var tooBig = function () { if (box.scrollHeight > NB.h + 1) return true; for (var q = 0; q < nodes.length; q++) if (nodes[q].n.offsetWidth > NB.w) return true; return false; };
        for (var f2 = 0; f2 < 16 && tooBig() && fs > 3.2 * u; f2++) { fs *= 0.92; nodes.forEach(function (x) { x.n.style.fontSize = px(fs * x.lb.scale); x.n.style.top = px(x.lb.lift * fs); }); }
        nodes.forEach(function (x, j) {
          if (k === 0) gsapSet(x.n, x.lb.turn);
          else pasteAt(x.n, tp + 0.32 + j * 0.09, k, x.lb.turn);
        });
      }
      // never frozen: the camera eases in on the paste-up (1 -> 1.035) and the photo inside its cut pushes in a little more
      var tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt + 0.7 : t0 + 4), span = Math.max(0.6, tEnd - t0);
      layer.style.transformOrigin = "50% 45%";
      tl.fromTo(layer, { scale: 1 }, { scale: 1.035, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      if (photo && cut && cut.lastChild) tl.fromTo(cut.lastChild, { scale: 1 }, { scale: 1.06, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      // the cut: the whole paste-up swept off the sheet in four steps, the next pasted on behind it
      if (tNext != null) tl.to(layer, { x: -1.15 * W, rotation: -6, duration: 0.3, ease: "steps(4)", immediateRender: false }, tNext - 0.02);
    });
    function gsapSet(node, turn) { o.gsap.set(node, { rotation: turn }); }
  }

  G.PulseRansom = { build: build, palette: palette, layout: layout, jagged: jagged, labelsFor: labelsFor, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseRansom;
})(typeof window !== "undefined" ? window : globalThis);
