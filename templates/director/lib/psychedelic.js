/*
 * Pulse Look part "psych" (Video styles plan section 6.3, photo treatments: "60s psychedelic" [RRRR]; after the general
 * grammar of late-1960s concert and gallery posters: concentric wavy bands of saturated, vibrating colours, a picture
 * posterised to a few flat colours inside a melting blob, swelling hand-drawn lettering with a heavy outline; nothing
 * copied: no real poster, artist, band, venue or lettering; every part drawn by us from the brand's accent, the owner's
 * photo and the owner's words).
 *
 * data.lookWorld = "psych" (set by a Look's `world: "psych"`, e.g. look.psychedelic-poster). The whole video is ONE
 * slowly turning field of wavy concentric bands in four colours turned round the brand accent's hue (two palettes,
 * swapped at every cut). Each photo is posterised ONCE into four flat colours with ink contours and set in a MELTING
 * BLOB whose outline ripples on twelve steps a second, double-outlined in ink and a light pop colour. The line is SWOLLEN
 * LETTERING: cream letters with a heavy ink outline, each word bulging in the middle and its letters swaying gently, on
 * a dark puddle so it always reads; the kicker on an ink pill. Every cut is a MELT-SWIRL: the blob spins down to
 * nothing, a light ring opens from its centre and the next blob spins up out of it while the bands change colour.
 * Deterministic: prints and band fields painted once; ripples and sways are functions of the timeline time.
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

  /** Band palettes (two, swapped at cuts), print tones, ink, pop and word colours, all turned from the accent's hue. Pure. */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#e4572e"), h = hueOf(a);
    var ink = hsl(h + 210, 45, 12);
    var bandsA = [hsl(h, 82, 52), hsl(h + 40, 90, 60), hsl(h + 160, 55, 42), hsl(h + 300, 60, 46)];
    var bandsB = [hsl(h + 180, 62, 44), hsl(h + 220, 55, 54), hsl(h + 20, 88, 58), hsl(h + 60, 85, 56)];
    var pop = hsl(h + 55, 95, 72); if (lum(pop) < 0.5) pop = mixH(pop, "#fff3b0", 0.5);
    var cream = "#fff4d8";
    var print = [ink, hsl(h + 200, 55, 34), mixH(a, hsl(h, 85, 52), 0.4), mixH(pop, cream, 0.35)];
    var puddle = mixH(ink, "#000000", 0.2);
    var emph = pop; for (var q = 0; q < 8 && con(emph, puddle) < 7; q++) emph = mixH(emph, "#ffffff", 0.2);
    return { ink: ink, bandsA: bandsA, bandsB: bandsB, pop: pop, cream: cream, print: print, puddle: puddle, words: cream, emph: emph, kick: pop };
  }

  /** Places in pixels: the blob (centre, radius), the line box, the kicker. 9:16: every word inside 288-1248 px. Pure. */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) { L.blob = { cx: 0.5 * W, cy: 0.545 * H, r: 0.36 * W }; L.box = { x: 0.07 * W, y: 0.19 * H, w: 0.86 * W, h: 0.112 * H }; L.kick = { cx: 0.5 * W, y: 0.152 * H }; L.st = { x: 0.08 * W, y: 0.27 * H, w: 0.84 * W, h: 0.34 * H }; }
    else if (!wide) { L.blob = { cx: 0.29 * W, cy: 0.53 * H, r: 0.25 * W }; L.box = { x: 0.6 * W, y: 0.3 * H, w: 0.37 * W, h: 0.46 * H }; L.kick = { cx: 0.785 * W, y: 0.2 * H }; L.st = { x: 0.12 * W, y: 0.24 * H, w: 0.76 * W, h: 0.52 * H }; }
    else { L.blob = { cx: 0.31 * W, cy: 0.52 * H, r: 0.38 * H }; L.box = { x: 0.56 * W, y: 0.3 * H, w: 0.38 * W, h: 0.44 * H }; L.kick = { cx: 0.75 * W, y: 0.19 * H }; L.st = { x: 0.2 * W, y: 0.24 * H, w: 0.6 * W, h: 0.52 * H }; }
    return L;
  }

  /** The blob's outline radius factor at angle `an` and time t: rippled on 12 steps a second. Pure (tests). */
  function ripple(an, t, seed) { var s = Math.floor(t * 12) / 12, ph = s * 2.2 + (seed || 0); return 1 + 0.05 * Math.sin(5 * an + ph) + 0.028 * Math.sin(3 * an - ph * 1.3) + 0.016 * Math.sin(8 * an + ph * 0.7); }

  /** SVG path of the blob round (cx, cy) with radius r at time t. Pure (tests). */
  function blobPath(cx, cy, r, t, seed) {
    var n = 96, out = [];
    for (var j = 0; j < n; j++) { var an = (Math.PI * 2 * j) / n, rr = r * ripple(an, t, seed); out.push((j ? "L" : "M") + (cx + Math.cos(an) * rr).toFixed(1) + "," + (cy + Math.sin(an) * rr).toFixed(1)); }
    return out.join(" ") + " Z";
  }

  /** A word's letter bulge: vertical scale for letter j of n (middle letters swell). Pure (tests). */
  function bulge(j, n) { return n <= 2 ? 1.08 : 1 + 0.2 * Math.sin((Math.PI * (j + 0.5)) / n); }

  /** Font size for the swollen lettering within `lines` lines (~0.62 em a character, room for the bulge). Pure. */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.68), (w * n) / (chars * 0.62), h / (n * 1.42)));
    return best;
  }

  function bandsPaint(D, cx, cy, cols, period) {
    var s = 3, cw = Math.ceil(D / s), c = document.createElement("canvas"); c.width = cw; c.height = cw; var x = c.getContext("2d");
    var im = x.createImageData(cw, cw), d = im.data, C = cols.map(rgb), half = cw / 2;
    for (var yy = 0; yy < cw; yy++) for (var xx = 0; xx < cw; xx++) {
      var dx = xx - half, dy = yy - half, r = Math.sqrt(dx * dx + dy * dy) * s, an = Math.atan2(dy, dx);
      var v = r / period + 0.32 * Math.sin(6 * an + r / 260) + 0.12 * Math.sin(11 * an - r / 120);
      var bi = ((Math.floor(v) % 4) + 4) % 4, fr = v - Math.floor(v), cc = C[bi];
      // a thin ink rim at each band's edge
      var rim = fr < 0.06 ? 0.55 : 1;
      var p = (yy * cw + xx) * 4; d[p] = cc[0] * rim; d[p + 1] = cc[1] * rim; d[p + 2] = cc[2] * rim; d[p + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.88);
  }

  function printPaint(img, size, fx, fy, P) {
    var cw = Math.round(Math.min(640, size)), c = document.createElement("canvas"); c.width = cw; c.height = cw; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, cw / ih), sw = cw / k, sh = cw / k;
    x.filter = "blur(2.6px) saturate(1.2)";
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, cw);
    x.filter = "none";
    var im = x.getImageData(0, 0, cw, cw), d = im.data, N = cw * cw, Y = new Float32Array(N);
    for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
    var smp = Array.from(Y.filter(function (v, ix) { return ix % 9 === 0; })).sort(function (a, b) { return a - b; });
    var q = function (f) { return smp[Math.floor(smp.length * f)]; }, t1 = q(0.2), t2 = q(0.48), t3 = q(0.76);
    var lv = new Uint8Array(N); for (var p2 = 0; p2 < N; p2++) { var v = Y[p2]; lv[p2] = v < t1 ? 0 : v < t2 ? 1 : v < t3 ? 2 : 3; }
    var C = P.print.map(rgb), ink = rgb(P.ink);
    for (var i = 0; i < N; i++) { var l = lv[i], xx = i % cw, cc = C[l]; if ((xx + 1 < cw && lv[i + 1] !== l) || (i + cw < N && lv[i + cw] !== l)) cc = ink; d[i * 4] = cc[0]; d[i * 4 + 1] = cc[1]; d[i * 4 + 2] = cc[2]; d[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.9);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }
  var uid = 0;

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), Bl = L.blob;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.bandsA[0] }, "psychx");
    host.setAttribute("data-why", "the whole video one psychedelic poster: wavy colour bands, the photo in a melting blob, swollen lettering");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the band field: two palettes painted once round the blob's centre, turning slowly; swapped at every cut
    var D = Math.ceil(2.3 * Math.max(Math.hypot(Bl.cx, Bl.cy), Math.hypot(W - Bl.cx, H - Bl.cy))), period = 9 * u;
    var turn = div(host, { left: px(Bl.cx - D / 2), top: px(Bl.cy - D / 2), width: px(D), height: px(D), zIndex: 0, transformOrigin: "50% 50%" });
    turn.setAttribute("data-why", "the bands turn slowly round the picture so the whole poster seems to vibrate");
    var fieldA = div(turn, { left: 0, top: 0, width: px(D), height: px(D), backgroundSize: "100% 100%", backgroundImage: "url(" + bandsPaint(D, 0, 0, P.bandsA, period) + ")" });
    var fieldB = div(turn, { left: 0, top: 0, width: px(D), height: px(D), backgroundSize: "100% 100%", backgroundImage: "url(" + bandsPaint(D, 0, 0, P.bandsB, period * 1.12) + ")", visibility: "hidden" });
    tl.fromTo(turn, { rotation: 0 }, { rotation: lastAt * 3.2, duration: lastAt, ease: "none", immediateRender: true }, 0);
    // one shared driver: the blob ripples and the letters sway, stepped 12 times a second
    var live = [], drv = { t: 0 };
    var step = function () {
      var t = drv.t;
      live.forEach(function (it) {
        if (t < it.a - 0.8 || t > it.b + 0.4) return;
        if (it.paths) { var d = blobPath(it.r * 1.2, it.r * 1.2, it.r, t, it.seed), d2 = blobPath(it.r * 1.2, it.r * 1.2, it.r * 1.075, t, it.seed + 1.7); it.paths[0].setAttribute("d", d); it.paths[1].setAttribute("d", d); it.paths[2].setAttribute("d", d2); }
        if (it.letters) { var s = Math.floor(t * 12) / 12; it.letters.forEach(function (lt, j) { lt.el.style.transform = "translateY(" + (0.035 * Math.sin(s * 3.4 + j * 0.62)).toFixed(3) + "em) scaleY(" + lt.k.toFixed(3) + ")"; }); }
      });
    };
    tl.fromTo(drv, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: step }, 0);
    var lettering = function (par, R, line, base, lines, big) {
      var pud = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), background: P.puddle, borderRadius: px(Math.min(R.h, R.w) * 0.42), boxShadow: "0 0 0 " + px(Math.max(4, 0.7 * u)) + " " + P.pop + ", 0 0 0 " + px(Math.max(7, 1.3 * u)) + " " + P.ink, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 8 });
      var iw = R.w - (big ? 8 : 6) * u, ih = R.h - 3 * u;
      var tx = div(pud, { position: "relative", width: px(iw), color: P.words, textAlign: "center", lineHeight: 1.32 }, "psychline");
      var f = fit(line, iw, ih, base, lines); tx.style.fontSize = px(f);
      var letters = [];
      // a comma or quote mark written against the marked word belongs to it, or it stands alone ("Thursday ,") and can open the next row
      var parts = line.replace(/([^\s*]*)\*([^*]+)\*([^\s*]*)/g, "*$1$2$3*").split(/(\*[^*]+\*)/);
      parts.forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), words = (em ? seg.slice(1, -1) : seg).split(/(\s+)/);
        words.forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { tx.appendChild(document.createTextNode(" ")); return; }
          var ws = document.createElement("span"); ws.style.whiteSpace = "nowrap"; ws.style.display = "inline-block"; tx.appendChild(ws);
          var ch = Array.from(w);
          ch.forEach(function (c, j) { var ls = document.createElement("span"); ls.textContent = c; Object.assign(ls.style, { display: "inline-block", transformOrigin: "50% 60%", color: em ? P.emph : P.words }); ls.className = "psychlet"; ws.appendChild(ls); letters.push({ el: ls, k: bulge(j, ch.length) }); });
        });
      });
      for (var t2 = 0; t2 < 18 && (tx.offsetHeight * 1.08 > ih || tx.scrollWidth > iw + 1) && f > 2.8 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return { box: pud, letters: letters };
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one poster: the photo posterised in a melting blob, the line in swollen letters" : "a words-only poster: the swollen line large on its puddle");
      var it = { a: t0, b: tEnd, seed: k * 1.9 };
      if (photo) {
        var r = Bl.r, side = r * 2.4;
        var bw = div(layer, { left: px(Bl.cx - side / 2), top: px(Bl.cy - side / 2), width: px(side), height: px(side), zIndex: 2, transformOrigin: "50% 50%" });
        bw.setAttribute("data-why", "the blob melts in and out at the cuts and ripples while read");
        var s = svg(bw, side, side, 1), cid = "psc" + (++uid);
        var cp = node(node(s, "defs", {}), "clipPath", { id: cid }), cpath = node(cp, "path", { d: blobPath(side / 2, side / 2, r, t0, it.seed) });
        var ring = node(s, "path", { d: blobPath(side / 2, side / 2, r * 1.075, t0, it.seed + 1.7), fill: P.pop, stroke: P.ink, "stroke-width": Math.max(5, 1.1 * u) });
        var im = node(s, "image", { x: side / 2 - r * 1.1, y: side / 2 - r * 1.1, width: r * 2.2, height: r * 2.2, "clip-path": "url(#" + cid + ")", preserveAspectRatio: "xMidYMid slice" });
        var out = node(s, "path", { d: blobPath(side / 2, side / 2, r, t0, it.seed), fill: "none", stroke: P.ink, "stroke-width": Math.max(5, 1.2 * u) });
        it.paths = [cpath, out, ring]; it.r = r;
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (im, img, size, fx, fy) { var go = function () { try { im.setAttribute("href", printPaint(img, size, fx, fy, P)); } catch (e) { /* ring only */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(im, img, r * 2.2, fx, fy);
        if (k > 0) {
          tl.fromTo(bw, { scale: 0.02, rotation: -110 }, { scale: 1, rotation: 0, duration: 0.55, ease: "back.out(1.3)", immediateRender: false }, t0);
          gsap.set(bw, { scale: 0.02 });
        }
        var rs = t0 + (k > 0 ? 0.56 : 0); tl.to(bw, { rotation: k % 2 ? 6 : -6, duration: Math.max(0.3, tEnd - 0.34 - rs), ease: "sine.inOut", immediateRender: false }, rs);
        if (tNext != null) tl.to(bw, { scale: 0.02, rotation: "+=110", duration: 0.3, ease: "power2.in", immediateRender: false }, tNext - 0.3);
      }
      if (line) {
        var R = photo ? L.box : L.st, W2 = lettering(layer, R, line, photo ? (L.tall ? 7.4 : 6.2) * u : 10 * u, photo ? (L.tall ? 2 : 4) : 4, !photo);
        it.letters = W2.letters;
        if (k > 0) { gsap.set(W2.letters.map(function (x) { return x.el; }), { opacity: 0 }); tl.to(W2.letters.map(function (x) { return x.el; }), { opacity: 1, duration: 0.2, stagger: Math.min(0.025, 0.5 / Math.max(1, W2.letters.length)), ease: "power2.out", immediateRender: false }, t0 + 0.08); gsap.set(W2.box, { scale: 0.9, opacity: 0 }); tl.to(W2.box, { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(1.6)", immediateRender: false }, t0); }
        if (tNext != null) tl.to(W2.box, { opacity: 0, scale: 0.94, duration: 0.25, ease: "power2.in", immediateRender: false }, tNext - 0.3);
        if (!photo) tl.fromTo(W2.box, { rotation: -1.2 }, { rotation: 1.2, duration: Math.max(0.8, tEnd - t0), ease: "sine.inOut", immediateRender: false }, t0 + 0.3);
      }
      if (kick) {
        var K = photo ? L.kick : { cx: L.st.x + L.st.w / 2, y: L.st.y - 6 * u };
        var kp = div(layer, { left: px(K.cx - 0.4 * W), top: px(K.y), width: px(0.8 * W), height: px(6 * u), display: "flex", justifyContent: "center", zIndex: 9 });
        var kb = div(kp, { position: "relative", padding: "0 " + px(2.6 * u), height: px(6 * u), lineHeight: px(6 * u), borderRadius: px(3 * u), background: P.ink, color: P.kick, fontSize: px(Math.max(30, 3.3 * u)), boxShadow: "0 0 0 " + px(Math.max(3, 0.5 * u)) + " " + P.pop }, "psychkick");
        kb.textContent = kick;
        if (k > 0) { gsap.set(kp, { opacity: 0, y: -1.5 * u }); tl.to(kp, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", immediateRender: false }, t0 + 0.15); }
        if (tNext != null) tl.to(kp, { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tNext - 0.3);
      }
      live.push(it);
      if (k > 0) {
        tl.set(layer, { visibility: "visible" }, t0 - 0.02);
        // the cut: a light ring opens from the blob's centre while the bands change colour
        var rg = div(host, { left: px(Bl.cx - Bl.r), top: px(Bl.cy - Bl.r), width: px(2 * Bl.r), height: px(2 * Bl.r), borderRadius: "50%", border: px(Math.max(8, 2.2 * u)) + " solid " + P.pop, boxSizing: "border-box", zIndex: 40, opacity: 0 });
        rg.setAttribute("data-why", "the melt-swirl cut: a ring opens out of the blob's centre");
        tl.fromTo(rg, { scale: 0.1, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 0.6, ease: "power2.out", immediateRender: false }, t0 - 0.04);
        tl.set(k % 2 ? fieldB : fieldA, { visibility: "visible" }, t0); tl.set(k % 2 ? fieldA : fieldB, { visibility: "hidden" }, t0);
      }
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.02); else tl.set(layer, { visibility: "hidden" }, lastAt);
    });
  }

  G.PulsePsych = { build: build, palette: palette, layout: layout, ripple: ripple, blobPath: blobPath, bulge: bulge, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePsych;
})(typeof window !== "undefined" ? window : globalThis);
