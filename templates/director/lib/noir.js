/*
 * Pulse Look part "noir" (Video styles plan section 6.3 / status "Next steps": "graphic noir (b&w + one red, vs
 * engraved-documentary)"; after the general grammar of graphic-novel noir: hard black-and-white, one colour kept on the
 * thing that matters, slatted window light, rain, tilted frames, narration boxes; nothing copied).
 *
 * data.lookWorld = "noir" (set by a Look's `world: "noir"`, e.g. look.graphic-noir). The whole video is ONE night: a black
 * set with a faint grain. Each photo beat the owner's photo is painted once (canvas) as hard black and white (blacks
 * crushed, whites clipped) with ONE region kept in colour: a soft ellipse round the focus point, pushed toward the brand
 * accent, so the product is the only colour on screen. The photo sits in a tilted panel (a Dutch angle that flips side
 * every beat) under a window-blind gobo from one side (dark slats, the key light's reason: one window, one side), rain
 * streaks falling in front, a slow push-in. The line sits in a black narration box (light words, the emphasis in the
 * accent), the kicker on a small pale typed tag. Every cut is a BLIND WIPE: the slats close over the old picture and
 * open on the next. Words-only beats: the narration box large over the dark set with the slats and rain. Deterministic:
 * every choice from fixed seeds; every move a plain seekable tween.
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

  /** Night, box, words, emphasis and tag colours (words >= 12:1 on the box, emphasis >= 4.5:1). Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#c8302a"), g = hexOk(brand && brand.ground, "#101010"), k = hexOk(brand && brand.ink, "#f2f2f2");
    var dark = lum(g) <= lum(k) ? g : k;
    var night = mixH(dark, "#000000", 0.7); for (var q = 0; q < 10 && lum(night) > 0.006; q++) night = mixH(night, "#000000", 0.3);
    var box = mixH(night, "#000000", 0.4);
    var word = "#f1eee6";
    var em = a; for (var f = 0; f < 16 && con(em, box) < 4.5; f++) em = mixH(em, "#ffffff", 0.14);
    var tag = "#e9e4d8", tagInk = "#111111";
    return { night: night, box: box, word: word, em: em, accent: a, tag: tag, tagInk: tagInk, edge: "#f1eee6" };
  }

  /** Panel, tag and box places in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.pic = { x: 0.06 * W, y: 0.08 * H, w: 0.88 * W, h: 0.4 * H };
      L.tag = { x: 0.12 * W, y: 0.5 * H, w: 0.6 * W, h: 0.03 * H };
      L.line = { x: 0.09 * W, y: 0.535 * H, w: 0.82 * W, h: 0.11 * H };
    } else if (W < H * 1.3) {
      L.pic = { x: 0.08 * W, y: 0.05 * H, w: 0.84 * W, h: 0.58 * H };
      L.tag = { x: 0.1 * W, y: 0.655 * H, w: 0.6 * W, h: 0.05 * H };
      L.line = { x: 0.07 * W, y: 0.72 * H, w: 0.86 * W, h: 0.22 * H };
    } else {
      L.pic = { x: 0.05 * W, y: 0.08 * H, w: 0.52 * W, h: 0.84 * H };
      L.tag = { x: 0.61 * W, y: 0.24 * H, w: 0.32 * W, h: 0.06 * H };
      L.line = { x: 0.6 * W, y: 0.33 * H, w: 0.36 * W, h: 0.42 * H };
    }
    L.stLine = tall ? { x: 0.1 * W, y: 0.33 * H, w: 0.8 * W, h: 0.26 * H } : { x: 0.1 * W, y: 0.27 * H, w: 0.8 * W, h: 0.46 * H };
    L.stTag = tall ? { x: 0.1 * W, y: 0.29 * H, w: 0.6 * W, h: 0.03 * H } : { x: 0.12 * W, y: 0.19 * H, w: 0.6 * W, h: 0.05 * H };
    return L;
  }

  /** The Dutch angle of beat k: alternating sides, 2.5-4.5 degrees. Pure (tests). */
  function tilt(k) { return (k % 2 ? 1 : -1) * (2.5 + hash(k, 7) * 2); }

  /** Hard black and white with one soft ellipse of colour (toward the accent) round the focus. Painted once. */
  function noirPaint(img, w, h, fx, fy, accent) {
    var iw = img.naturalWidth, ih = img.naturalHeight, sc = Math.max(w / iw, h / ih) * 1.12;
    var cw = Math.round(Math.min(1300, w * 1.12)), ch = Math.round(cw * h / w), k = cw / (w * 1.12);
    var dw = iw * sc * k, dh = ih * sc * k, dx = (cw - dw) * fx, dy = (ch - dh) * fy;
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    x.drawImage(img, dx, dy, dw, dh);
    var im = x.getImageData(0, 0, cw, ch), d = im.data, A = rgb(accent);
    var ex = cw / 2, ey = ch / 2, rx = cw * 0.3, ry = ch * 0.34;
    for (var y = 0; y < ch; y++) for (var xx = 0; xx < cw; xx++) {
      var q = (y * cw + xx) * 4, r = d[q], g = d[q + 1], b = d[q + 2];
      var l = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
      // hard curve: crushed blacks, clipped whites
      var t = Math.max(0, Math.min(1, (l - 0.22) / 0.5)); t = t * t * (3 - 2 * t); var v = t * 255 + (hash(xx, y) - 0.5) * 14;
      var e = Math.hypot((xx - ex) / rx, (y - ey) / ry), m = Math.max(0, Math.min(1, (1.25 - e) / 0.5));
      // only what has colour of its own keeps it (a white wall behind the product stays black and white)
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0; m *= Math.min(1, sat * 3.2);
      if (m > 0) {
        var cr = r * 0.7 + A[0] * 0.3 * (0.4 + l), cg = g * 0.7 + A[1] * 0.3 * (0.4 + l), cb = b * 0.7 + A[2] * 0.3 * (0.4 + l);
        var s = 1.15; cr = (cr - 128) * s + 128; cg = (cg - 128) * s + 128; cb = (cb - 128) * s + 128;
        d[q] = v + (cr - v) * m; d[q + 1] = v + (cg - v) * m; d[q + 2] = v + (cb - v) * m;
      } else { d[q] = d[q + 1] = d[q + 2] = v; }
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.9);
  }

  function grainSheet(cv) {
    try {
      var c = cv.getContext("2d"), w = cv.width, h = cv.height, im = c.createImageData(w, h), d = im.data;
      for (var i = 0; i < w * h; i++) { var v = hash(i, 31) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 22; }
      c.putImageData(im, 0, 0);
    } catch (e) { /* no grain */ }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.night }, "noirx");
    host.setAttribute("data-why", "one night for the whole video: hard black and white, the product the only colour, one window's slatted light");
    // a faint street-lamp glow from the window side (the key light's source), painted once
    div(host, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse 70% 55% at 85% 20%, rgba(255,250,235,0.09), rgba(0,0,0,0) 70%)", zIndex: 1 });
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // rain in front of everything, falling from one clock (a repeating streak tile moved by y)
    var rainH = Math.round(0.5 * H);
    var rain = div(host, { left: px(-0.1 * W), top: px(-rainH), width: px(1.2 * W), height: px(H + 2 * rainH), zIndex: 60, opacity: 0.55, pointerEvents: "none",
      backgroundImage: "repeating-linear-gradient(100deg, rgba(255,255,255,0) 0 " + px(2.6 * u) + ", rgba(235,240,245,0.16) " + px(2.6 * u) + " " + px(2.75 * u) + ", rgba(255,255,255,0) " + px(2.75 * u) + " " + px(5.3 * u) + "), repeating-linear-gradient(100deg, rgba(255,255,255,0) 0 " + px(4.1 * u) + ", rgba(235,240,245,0.1) " + px(4.1 * u) + " " + px(4.2 * u) + ", rgba(255,255,255,0) " + px(4.2 * u) + " " + px(8.9 * u) + ")",
      maskImage: "linear-gradient(180deg, rgba(0,0,0,0.2), #000 40%, #000 70%, rgba(0,0,0,0.3))", WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0.2), #000 40%, #000 70%, rgba(0,0,0,0.3))" });
    rain.setAttribute("data-why", "rain in front: depth and weather, the noir night");
    tl.fromTo(rain, { y: 0, x: 0 }, { y: rainH, x: -0.09 * rainH, duration: Math.max(1, endT), ease: "none", immediateRender: true }, 0);
    var gcv = document.createElement("canvas"); gcv.width = Math.round(W / 3); gcv.height = Math.round(H / 3);
    Object.assign(gcv.style, { position: "absolute", left: px(-0.05 * W), top: px(-0.05 * H), width: px(1.1 * W), height: px(1.1 * H), zIndex: 61, pointerEvents: "none", imageRendering: "pixelated" });
    host.appendChild(gcv); grainSheet(gcv);
    // the grain steps 12 times a second (film grain, never frozen)
    tl.fromTo(gcv, { x: 0, y: 0 }, { x: 0.05 * W, y: 0.04 * H, duration: Math.max(1, endT), ease: "steps(" + Math.max(12, Math.round(endT * 12)) + ")", immediateRender: true }, 0);

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT, span = Math.max(0.6, tEnd - t0);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "the photo in hard black and white, its subject the only colour, a tilted panel under slatted window light" : "a words-only beat: the narration box in the dark");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.3);
      else tl.set(layer, { visibility: "hidden" }, endT);
      var rot = tilt(k);
      var slatBox = photo ? L.pic : { x: 0, y: 0, w: W, h: H };
      if (photo) {
        var Pc = L.pic, img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var frame = div(layer, { left: px(Pc.x), top: px(Pc.y), width: px(Pc.w), height: px(Pc.h), overflow: "hidden", background: "#000", boxShadow: "0 0 0 " + px(0.5 * u) + " " + P.edge + ", 0 " + px(2 * u) + " " + px(5 * u) + " rgba(0,0,0,0.8)" });
        gsap.set(frame, { rotation: rot });
        var url = null; try { if (img.complete && img.naturalWidth) url = noirPaint(img, Pc.w, Pc.h, fx, fy, P.accent); } catch (e) { url = null; }
        var pic = div(frame, { left: px(-0.06 * Pc.w), top: px(-0.06 * Pc.h), width: px(1.12 * Pc.w), height: px(1.12 * Pc.h), backgroundImage: 'url("' + (url || img.getAttribute("src")) + '")', backgroundSize: url ? "100% 100%" : "cover",
          backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: url ? "none" : "grayscale(1) contrast(1.6)" });
        pic.setAttribute("data-why", "slow push-in: the camera leans toward the one coloured thing");
        tl.fromTo(pic, { scale: 1, x: 0 }, { scale: 1.08, x: (k % 2 ? -1 : 1) * 1.2 * u, duration: span + 0.3, ease: "sine.inOut", immediateRender: k === 0 }, t0 - (k ? 0.2 : 0));
        // window-blind gobo from the lamp side: dark slats across the panel, drifting slowly as if a car passed
        var gob = div(frame, { left: px(-0.3 * Pc.w), top: px(-0.3 * Pc.h), width: px(1.6 * Pc.w), height: px(1.6 * Pc.h), zIndex: 5, pointerEvents: "none",
          backgroundImage: "repeating-linear-gradient(" + (k % 2 ? 62 : 118) + "deg, rgba(0,0,0,0) 0 " + px(4.2 * u) + ", rgba(0,0,0,0.5) " + px(4.6 * u) + " " + px(7.4 * u) + ", rgba(0,0,0,0) " + px(7.8 * u) + " " + px(9.6 * u) + ")",
          maskImage: "radial-gradient(ellipse 60% 60% at 50% 50%, rgba(0,0,0,0.25), #000 85%)", WebkitMaskImage: "radial-gradient(ellipse 60% 60% at 50% 50%, rgba(0,0,0,0.25), #000 85%)" });
        gob.setAttribute("data-why", "one window, one side: the key light comes through blinds, so its shadow is slats");
        tl.fromTo(gob, { x: 0 }, { x: (k % 2 ? 1 : -1) * 3 * u, duration: span + 0.3, ease: "sine.inOut", immediateRender: k === 0 }, t0 - (k ? 0.2 : 0));
        div(frame, { left: 0, top: 0, width: px(Pc.w), height: px(Pc.h), zIndex: 6, background: "radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6))" });
      }
      // blind wipe at the cut: slats close over the old beat (power2.in) and open on the next (power3.out)
      if (tNext != null) {
        var n = 9, wipe = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 50, pointerEvents: "none" });
        gsap.set(wipe, { rotation: 0 });
        var slats = [];
        for (var s = 0; s < n; s++) slats.push(div(wipe, { left: px(-0.1 * W), top: px((s / n) * H - 1), width: px(1.2 * W), height: px(H / n + 2), background: s % 2 ? "#050505" : "#0b0b0b", transformOrigin: "50% 0%" }));
        gsap.set(slats, { scaleY: 0 });
        tl.to(slats, { scaleY: 1, duration: 0.26, ease: "power2.in", stagger: 0.012, immediateRender: false }, tNext - 0.38);
        tl.set(slats, { transformOrigin: "50% 100%" }, tNext + 0.01);
        tl.to(slats, { scaleY: 0, duration: 0.34, ease: "power3.out", stagger: 0.012, immediateRender: false }, tNext + 0.02);
      }
      var TB = photo ? L.tag : L.stTag, LB = photo ? L.line : L.stLine;
      var tIn = k === 0 ? 0 : t0 + 0.2, tOut = tNext != null ? tNext - 0.4 : null;
      if (kick) {
        var tg = div(layer, { left: px(TB.x), top: px(TB.y), height: px(TB.h), padding: "0 " + px(1.4 * u), background: P.tag, color: P.tagInk, display: "flex", alignItems: "center", fontFamily: "'Courier New', monospace", fontWeight: 700,
          letterSpacing: "0.12em", textTransform: "uppercase", fontSize: px(Math.max(30, Math.min(TB.h * 0.7, 3.4 * u))), whiteSpace: "nowrap", maxWidth: px(TB.w), boxShadow: "0 " + px(0.6 * u) + " 0 rgba(0,0,0,0.7)" }, "noirtag");
        tg.textContent = kick;
        gsap.set(tg, { rotation: -rot * 0.5 });
        if (k > 0) tl.fromTo(tg, { opacity: 0, y: -1.2 * u }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", immediateRender: true }, tIn);
        if (tOut != null) tl.to(tg, { opacity: 0, duration: 0.22, ease: "power2.in", immediateRender: false }, tOut);
      }
      if (line) {
        var bx = div(layer, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), background: P.box, boxShadow: "0 0 0 " + px(0.35 * u) + " " + P.edge + ", " + px(1.2 * u) + " " + px(1.2 * u) + " 0 rgba(0,0,0,0.9)", display: "flex", alignItems: "center", justifyContent: "flex-start", padding: "0 " + px(3.2 * u), boxSizing: "border-box" });
        var p2 = document.createElement("div"); p2.className = "noirline"; bx.appendChild(p2);
        var fsz = (photo ? (L.tall ? 6.4 : W < H * 1.3 ? 6.4 : 5.4) : 9) * u, words = [];
        String(line).split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return; var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
          t.split(/(\s+)/).forEach(function (w) {
            if (!w) return; if (/^\s+$/.test(w)) { p2.appendChild(document.createTextNode(" ")); return; }
            var sp = document.createElement("span"); sp.textContent = w; sp.style.display = "inline-block";
            if (em) { sp.style.color = P.em; } p2.appendChild(sp); words.push(sp);
          });
        });
        // punctuation stays on its word
        for (var q = words.length - 1; q > 0; q--) if (/^[.,!?;:…]+$/.test(words[q].textContent)) { words[q - 1].textContent += words[q].textContent; var prev = words[q].previousSibling; if (prev && prev.nodeType === 3) prev.remove(); words[q].remove(); words.splice(q, 1); }
        Object.assign(p2.style, { color: P.word, fontSize: px(fsz) });
        var tooBig = function () { if (p2.offsetHeight > LB.h * 0.84) return true; for (var r = 0; r < words.length; r++) if (words[r].offsetWidth > LB.w - 7 * u) return true; return false; };
        for (var f2 = 0; f2 < 20 && tooBig() && fsz > 3.2 * u; f2++) { fsz *= 0.92; p2.style.fontSize = px(fsz); }
        gsap.set(bx, { rotation: rot * 0.25 });
        if (k > 0) {
          tl.fromTo(bx, { opacity: 0, x: -3 * u }, { opacity: 1, x: 0, duration: 0.32, ease: "power3.out", immediateRender: true }, tIn);
          // typed on, word by word: a narrator's voice
          tl.fromTo(words, { opacity: 0 }, { opacity: 1, duration: 0.08, stagger: 0.07, ease: "none", immediateRender: true }, tIn + 0.12);
        }
        // never frozen: the box settles very slowly while read
        tl.fromTo(bx, { y: 0, scale: 1 }, { y: -0.6 * u, scale: photo ? 1.01 : 1.04, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0 + (k ? 0.5 : 0));
        if (tOut != null) tl.to(bx, { opacity: 0, duration: 0.22, ease: "power2.in", immediateRender: false }, tOut);
      }
      if (!photo) {
        // the words-only beat still has its window: slats across the whole dark set
        var g2 = div(layer, { left: px(-0.2 * W), top: px(-0.2 * H), width: px(1.4 * W), height: px(1.4 * H), zIndex: -1, pointerEvents: "none",
          backgroundImage: "repeating-linear-gradient(118deg, rgba(255,250,235,0) 0 " + px(4.6 * u) + ", rgba(255,250,235,0.06) " + px(5 * u) + " " + px(7.6 * u) + ", rgba(255,250,235,0) " + px(8 * u) + " " + px(9.8 * u) + ")" });
        tl.fromTo(g2, { x: 0 }, { x: -4 * u, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      void slatBox;
    });
  }

  G.PulseNoir = { build: build, palette: palette, layout: layout, tilt: tilt, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseNoir;
})(typeof window !== "undefined" ? window : globalThis);
