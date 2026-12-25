/*
 * Pulse Look part "bauhaus" (Video styles plan section 6.3, photo treatments: "Bauhaus"; after the general grammar of
 * 1920s school-of-design posters and books: one strict modular grid, the three primitive shapes (circle, square,
 * triangle) in a few flat colours, thick black rules and bars, flush-left sans lettering, the photo as a hard
 * black-and-white print cut into one primitive; everything placed and moved only on right angles; nothing copied: no
 * real poster, book, school mark, typeface or slogan; every part drawn by us from the brand's colours, the owner's photo
 * and the owner's words).
 *
 * data.lookWorld = "bauhaus" (set by a Look's `world: "bauhaus"`, e.g. look.bauhaus-grid). The whole video is ONE
 * off-white sheet with a faint modular grid. Each beat is ONE composition on that grid: the photo printed once as a hard
 * black-and-white print (shadows in the brand's dark, lights in the paper) inside a CIRCLE or a SQUARE (they alternate),
 * one big triangle in the accent, one black bar, one small circle in a counter colour turned from the accent's hue
 * (it rolls slowly along a grid line while the line is read), a thick rule over the words; the kicker beside a small
 * square, the line flush left. Every cut is a GRID SHIFT: each part slides off along its own row or column (never on a
 * slant), a band of the accent sweeps across the sheet, and the next composition slides in part by part on the grid.
 * A words-only beat: the line large, flush left, over a big circle and a bar. Deterministic: prints painted once.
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
  var hueOf = function (h) { var c = rgb(h).map(function (v) { return v / 255; }), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), d = mx - mn; if (!d) return 20; var hh = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; return (hh * 60 + 360) % 360; };
  var hsl = function (h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l), f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); }; return toHex(f(0) * 255, f(8) * 255, f(4) * 255); };

  /** Paper, ink, accent, counter colour, grid line and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d8432c"), g = hexOk(brand && brand.ground, "#f1ede4"), k = hexOk(brand && brand.ink, "#161412");
    var light = lum(g) >= lum(k) ? g : k, dark = lum(g) >= lum(k) ? k : g;
    var paper = mixH("#f2eee5", light, 0.2); for (var q = 0; q < 6 && lum(paper) < 0.78; q++) paper = mixH(paper, "#f6f3ec", 0.4);
    var ink = mixH(dark, "#111111", 0.6); for (var q1 = 0; q1 < 8 && con(ink, paper) < 12; q1++) ink = mixH(ink, "#000000", 0.3);
    // the accent as a flat shape: it has to stand off the paper
    var shape = a; for (var q2 = 0; q2 < 8 && con(shape, paper) < 2.2; q2++) shape = mixH(shape, ink, 0.15);
    var h = hueOf(a), counter = hsl(h + 150, 55, 46); for (var q3 = 0; q3 < 6 && con(counter, paper) < 2.2; q3++) counter = mixH(counter, ink, 0.15);
    var emph = a; for (var q4 = 0; q4 < 12 && con(emph, paper) < 4.5; q4++) emph = mixH(emph, ink, 0.14);
    var grid = mixH(paper, ink, 0.08);
    return { paper: paper, ink: ink, shape: shape, counter: counter, grid: grid, words: ink, emph: emph, kick: ink };
  }

  /** The grid and the places of the words and the photo, in pixels. 9:16: every word inside 288-1248 px; the photo
   *  below the words. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.cols = 6; L.cell = W / 6; L.rows = Math.ceil(H / L.cell);
      L.rule = { x: 0.083 * W, y: 0.156 * H, w: 0.5 * W, h: Math.max(10, 1.6 * u) };
      L.kick = { x: 0.083 * W, y: 0.172 * H, w: 0.84 * W, h: 0.03 * H };
      L.box = { x: 0.083 * W, y: 0.207 * H, w: 0.84 * W, h: 0.135 * H };
      L.photo = { cx: 0.5 * W, cy: 0.6 * H, r: 0.34 * W };
      L.textBox = { x: 0.083 * W, y: 0.22 * H, w: 0.84 * W, h: 0.25 * H };
    } else {
      L.cols = W > H * 1.3 ? 12 : 8; L.cell = W / L.cols; L.rows = Math.ceil(H / L.cell);
      L.photo = { cx: 0.27 * W, cy: 0.52 * H, r: Math.min(0.21 * W, 0.34 * H) };
      var x0 = L.photo.cx + L.photo.r + 0.05 * W;
      L.rule = { x: x0, y: 0.2 * H, w: 0.26 * W, h: Math.max(10, 1.6 * u) };
      L.kick = { x: x0, y: 0.235 * H, w: W - x0 - 0.05 * W, h: 0.06 * H };
      L.box = { x: x0, y: 0.31 * H, w: W - x0 - 0.05 * W, h: 0.5 * H };
      L.textBox = { x: 0.1 * W, y: 0.24 * H, w: 0.8 * W, h: 0.28 * H };
    }
    return L;
  }

  /** The big circle of a words-only composition, kept below the words' box. Pure (tests). */
  function wordsCircle(W, H, L) { return L.tall ? { cx: 0.7 * W, cy: 0.72 * H, r: 0.3 * W } : { cx: 0.78 * W, cy: 0.8 * H, r: 0.24 * H }; }

  /** Which primitive frames the photo of the k-th shown beat: circle, square, circle, ... Pure (tests). */
  function frameOf(k) { return k % 2 ? "square" : "circle"; }

  /** The direction each part slides at a cut: only along a row or a column. Pure (tests). */
  function slideOf(k, part) { var d = [[1, 0], [0, 1], [-1, 0], [0, -1]][(k + part) % 4]; return { x: d[0], y: d[1] }; }

  /** Font size for the line within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.58), h / (n * 1.08)));
    return best;
  }

  function printPaint(img, w, h, fx, fy, P) {
    var cw = Math.round(Math.min(900, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    var im = x.getImageData(0, 0, cw, ch), d = im.data, N = cw * ch, Y = new Float32Array(N);
    for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
    var smp = Array.from(Y.filter(function (v, ix) { return ix % 9 === 0; })).sort(function (a, b) { return a - b; });
    var lo = smp[Math.floor(smp.length * 0.04)], hi = smp[Math.floor(smp.length * 0.97)], span = Math.max(20, hi - lo);
    var ink = rgb(P.ink), pap = rgb(mixH(P.paper, P.ink, 0.1));
    for (var p2 = 0; p2 < N; p2++) {
      var v = clamp((Y[p2] - lo) / span, 0, 1);
      v = v * v * (3 - 2 * v); v = v * v * (3 - 2 * v); // a hard print: two smoothsteps
      var gr = ((p2 * 2654435761) >>> 0) % 997 / 997 - 0.5; v = clamp(v + gr * 0.05, 0, 1);
      d[p2 * 4] = ink[0] + (pap[0] - ink[0]) * v; d[p2 * 4 + 1] = ink[1] + (pap[1] - ink[1]) * v; d[p2 * 4 + 2] = ink[2] + (pap[2] - ink[2]) * v; d[p2 * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.9);
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "bauhausx");
    host.setAttribute("data-why", "the whole video one sheet on a modular grid: each line a composition of the three primitive shapes");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the grid, drawn once
    var gl = []; for (var c = 1; c < L.cols; c++) gl.push("linear-gradient(90deg, transparent " + px(c * L.cell - 1) + ", " + P.grid + " " + px(c * L.cell - 1) + ", " + P.grid + " " + px(c * L.cell + 1) + ", transparent " + px(c * L.cell + 1) + ")");
    for (var r = 1; r < L.rows; r++) gl.push("linear-gradient(180deg, transparent " + px(r * L.cell - 1) + ", " + P.grid + " " + px(r * L.cell - 1) + ", " + P.grid + " " + px(r * L.cell + 1) + ", transparent " + px(r * L.cell + 1) + ")");
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 0, backgroundImage: gl.join(", ") }).setAttribute("data-why", "the faint modular grid every part sits and moves on");
    var snap = function (v) { return Math.round(v / L.cell) * L.cell; };
    var lineText = function (par, R, line, base, lines) {
      var tx = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), color: P.words, textAlign: "left" }, "bauline");
      var f = fit(line, R.w, R.h, base, lines); tx.style.fontSize = px(f);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(s2); }
        else tx.appendChild(document.createTextNode(seg));
      });
      for (var t2 = 0; t2 < 18 && (tx.offsetHeight > R.h || tx.scrollWidth > R.w + 1) && f > 3 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return tx;
    };
    var sweepC = 0;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var hold = Math.max(0.8, tEnd - t0);
      var comp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + k, visibility: k === 0 ? "visible" : "hidden" });
      comp.setAttribute("data-why", photo ? "one grid composition: the photo as a hard print in a " + frameOf(k) + ", a triangle, a bar and a rolling circle" : "a words-only composition: the line large and flush left over a circle and a bar");
      var parts = [];
      var Ph = L.photo, R0 = Ph.r;
      // decoration first (under the photo and words)
      var tri, bar, dot, big;
      if (photo) {
        var flipT = k % 2 === 1;
        var ts = 0.62 * R0 * 2;
        var tx0 = L.tall ? (flipT ? 0.04 * W : W - 0.04 * W - ts) : (flipT ? Ph.cx - R0 - 0.06 * W : Ph.cx + R0 - ts * 0.55);
        var ty0 = L.tall ? Ph.cy + R0 - ts * 0.55 : Ph.cy + R0 - ts * 0.75;
        tri = div(comp, { left: px(tx0), top: px(ty0), width: px(ts), height: px(ts), background: P.shape, clipPath: flipT ? "polygon(0 0, 100% 100%, 0 100%)" : "polygon(100% 0, 100% 100%, 0 100%)", zIndex: 1 });
        bar = div(comp, { left: px(L.tall ? 0 : snap(Ph.cx - R0 - 0.02 * W)), top: px(L.tall ? snap(Ph.cy - R0 - 0.5 * L.cell) - 0.4 * L.cell : 0.12 * H), width: px(L.tall ? (flipT ? 0.5 : 0.72) * W : Math.max(1.2 * u, 0.3 * L.cell)), height: px(L.tall ? 0.3 * L.cell : 0.76 * H), background: P.ink, zIndex: 2 });
        var dr = 0.28 * L.cell;
        dot = div(comp, { left: px(L.tall ? (flipT ? 0.68 * W : 0.08 * W) : Ph.cx - R0 * 0.85), top: px(L.tall ? Ph.cy - R0 - 0.5 * L.cell - 0.4 * L.cell - dr + 0.15 * L.cell : 0.07 * H), width: px(2 * dr), height: px(2 * dr), borderRadius: "50%", background: P.counter, zIndex: 4, overflow: "hidden" });
        div(dot, { left: px(dr - 0.12 * dr), top: 0, width: px(0.24 * dr), height: px(2 * dr), background: P.paper, opacity: 0.85 });
      } else {
        var bc = wordsCircle(W, H, L);
        big = div(comp, { left: px(bc.cx - bc.r), top: px(bc.cy - bc.r), width: px(2 * bc.r), height: px(2 * bc.r), borderRadius: "50%", background: P.shape, zIndex: 1 });
        bar = div(comp, { left: 0, top: px(L.tall ? 0.645 * H : 0.8 * H), width: px(L.tall ? 0.62 * W : 0.56 * W), height: px(0.3 * L.cell), background: P.ink, zIndex: 2 });
        var dr2 = 0.3 * L.cell;
        dot = div(comp, { left: px(L.tall ? 0.12 * W : 0.1 * W), top: px(L.tall ? 0.72 * H : 0.12 * H), width: px(2 * dr2), height: px(2 * dr2), borderRadius: "50%", background: P.counter, zIndex: 4, overflow: "hidden" });
        div(dot, { left: px(dr2 - 0.12 * dr2), top: 0, width: px(0.24 * dr2), height: px(2 * dr2), background: P.paper, opacity: 0.85 });
      }
      var pic = null;
      if (photo) {
        var fr = frameOf(k), sq = fr === "square" ? R0 * 0.9 : R0;
        pic = div(comp, { left: px(Ph.cx - sq), top: px(Ph.cy - sq), width: px(2 * sq), height: px(2 * sq), borderRadius: fr === "circle" ? "50%" : "0", overflow: "hidden", background: P.grid, zIndex: 3 });
        var pim = div(pic, { left: 0, top: 0, width: "100%", height: "100%", backgroundSize: "cover", transformOrigin: "50% 50%" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pim, img, w, h, fx, fy) { var go = function () { try { pim.style.backgroundImage = "url(" + printPaint(img, w, h, fx, fy, P) + ")"; } catch (e) { /* stays grey */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pim, img, 2 * sq, 2 * sq, fx, fy);
        pim.setAttribute("data-why", "a slow push into the print toward the product, so the sheet is never frozen");
        tl.fromTo(pim, { scale: 1.0 }, { scale: 1.05, duration: hold + 0.4, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      // words: rule, kicker, line
      var R = photo ? L.box : L.textBox;
      var rule = div(comp, { left: px(L.rule.x), top: px(photo ? L.rule.y : R.y - 0.05 * H), width: px(L.rule.w), height: px(L.rule.h), background: P.ink, zIndex: 5 });
      var kb = null;
      if (kick) {
        var kr = photo ? L.kick : { x: R.x, y: R.y - 0.035 * H, w: R.w, h: 0.03 * H };
        kb = div(comp, { left: px(kr.x), top: px(kr.y), width: px(kr.w), height: px(kr.h), display: "flex", alignItems: "center", gap: px(1.4 * u), color: P.kick, fontSize: px(Math.max(30, Math.min(kr.h * 0.7, (L.tall ? 4 : 3.4) * u))), zIndex: 5 }, "baukick");
        var sqm = document.createElement("span"); Object.assign(sqm.style, { display: "inline-block", width: "0.62em", height: "0.62em", background: P.shape, flex: "0 0 auto" }); kb.appendChild(sqm);
        var kt = document.createElement("span"); kt.textContent = kick; kb.appendChild(kt);
        for (var n2 = 0; n2 < 12 && kb.scrollWidth > kr.w + 1; n2++) kb.style.fontSize = px(Math.max(30, parseFloat(kb.style.fontSize) * 0.9));
      }
      var tx = line ? lineText(comp, R, line, (photo ? (L.tall ? 7.6 : 6.6) : (L.tall ? 10 : 8.6)) * u, photo && L.tall ? 3 : 4) : null;
      if (tx) tx.style.zIndex = 6;
      // the counter circle rolls slowly along its grid line while the line is read
      var roll = (L.tall ? 0.6 : 0.5) * L.cell * (k % 2 ? -1 : 1);
      dot.setAttribute("data-why", "the small circle rolls along its grid line while the line is read, so nothing stands frozen");
      tl.fromTo(dot, { x: 0, rotation: 0 }, { x: roll, rotation: (roll / (0.3 * L.cell)) * 57.3, duration: hold, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      // enter: each part slides in along its row or column, one after another
      parts = [bar, tri || big, pic, rule, kb, tx].filter(Boolean);
      if (k > 0) {
        tl.set(comp, { visibility: "visible" }, t0 - 0.02);
        parts.forEach(function (p, j) {
          var s = slideOf(k, j), dist = (j >= 3 ? 0.35 : 0.9) * Math.max(W, H);
          tl.fromTo(p, { x: s.x * dist, y: s.y * dist }, { x: 0, y: 0, duration: j >= 3 ? 0.55 : 0.7, ease: "power4.out", immediateRender: false }, t0 + 0.02 + j * 0.07);
        });
      }
      if (big) { big.setAttribute("data-why", "the big circle drifts along its row while the words are read"); tl.fromTo(big, { x: 0 }, { x: -0.5 * L.cell, duration: Math.max(0.6, hold - 0.6), ease: "sine.inOut", immediateRender: false }, t0 + 0.6); }
      if (tNext != null) {
        // exit: the parts slide off on the grid, then one flat band sweeps across the whole sheet over the change
        parts.forEach(function (p, j) {
          var s = slideOf(k + 1, j + 2), dist = 1.1 * Math.max(W, H);
          tl.to(p, { x: s.x * dist, y: s.y * dist, duration: 0.3, ease: "power3.in", immediateRender: false }, tNext - 0.46 + j * 0.02);
        });
        var swc = sweepC++ % 2 ? P.ink : P.shape, swr = 0.32 * Math.min(W, H);
        var sw = div(host, { left: 0, top: 0, width: px(W), height: px(H), background: swc, backgroundImage: "radial-gradient(circle at 50% 50%, " + P.paper + " 0 " + px(swr) + ", transparent " + px(swr + 1) + "), " + gl.slice(0, L.cols - 1).join(", "), zIndex: 40, visibility: "hidden" });
        sw.setAttribute("data-why", "the cut: one flat band sweeps across the grid, hiding the change of composition");
        tl.set(sw, { visibility: "visible", x: -W }, tNext - 0.3);
        tl.to(sw, { x: W, duration: 0.6, ease: "power2.inOut", immediateRender: false }, tNext - 0.3);
        tl.set(sw, { visibility: "hidden" }, tNext + 0.32);
        tl.set(comp, { visibility: "hidden" }, tNext - 0.06);
      } else tl.set(comp, { visibility: "hidden" }, lastAt);
    });
  }

  G.PulseBauhaus = { build: build, palette: palette, layout: layout, frameOf: frameOf, wordsCircle: wordsCircle, slideOf: slideOf, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBauhaus;
})(typeof window !== "undefined" ? window : globalThis);
