/*
 * Pulse Look part "hazard" (Video styles plan section 6.3: "industrial poster (yellow and black, heavy grotesque title)",
 * framelab_aistudio Dc2gjukOvVh, ideas only; after the general craft of industrial safety signage and screen-printed
 * work posters; nothing copied, every part drawn by us from the brand's colours and the owner's photo).
 *
 * data.lookWorld = "hazard" (set by a Look's `world: "hazard"`, e.g. look.industrial-poster). The whole video is a run of
 * work posters in TWO colours only: the brand accent as the signal ground and the brand's darkest tone as the ink. Each
 * photo beat the owner's photo (cover crop at the focus) is printed once as a hard black-and-white plate (tones stretched,
 * a steep contrast curve, a fixed print grain) in a flat ink frame; the line is the title in the head font, upper case,
 * heavy and tight, reversed out of a solid ink block, the *emphasis* in the signal colour; the kicker on a small ink tag.
 * Diagonal hazard bands run along the top and bottom edges and creep sideways the whole time like a belt. Every cut is a
 * ROLLER SHUTTER: a ribbed ink shutter with a hazard edge drops over the poster, the next poster is behind it when it rolls
 * back up. Words-only beats: the title alone, big, on a full ink panel inside a hazard frame. Deterministic: the plate is
 * painted once per photo with a fixed hash; the bands, shutter and words are plain seekable tweens.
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

  /** Signal, ink, paper and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var ink = mixH(dark, "#121212", 0.5); for (var q = 0; q < 10 && lum(ink) > 0.02; q++) ink = mixH(ink, "#000000", 0.25);
    // the signal ground: the accent pushed bright enough that ink on it reads like a sign (>= 7:1)
    var sig = a; for (var e = 0; e < 16 && con(sig, ink) < 7; e++) sig = mixH(sig, "#fff4c2", 0.14);
    var paper = mixH(light, "#f3f1ea", 0.5); for (var j = 0; j < 8 && con(paper, ink) < 12; j++) paper = mixH(paper, "#ffffff", 0.3);
    // the emphasis on the ink block in the signal colour (it reads, since the signal reads on ink)
    return { sig: sig, ink: ink, paper: paper, title: paper, emph: sig, kick: sig, rib: mixH(ink, sig, 0.1) };
  }

  /** Plate, tag, title block and hazard bands in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.bandT = { x: 0, y: 0, w: W, h: 0.026 * H }; L.bandB = { x: 0, y: 0.955 * H, w: W, h: 0.045 * H };
      L.plate = { x: 0.06 * W, y: 0.058 * H, w: 0.88 * W, h: 0.405 * H };
      L.tag = { x: 0.06 * W, y: 0.468 * H, w: 0.6 * W, h: 0.03 * H };
      L.block = { x: 0.06 * W, y: 0.502 * H, w: 0.88 * W, h: 0.143 * H };
    } else if (W < H * 1.3) {
      L.bandT = { x: 0, y: 0, w: W, h: 0.032 * H }; L.bandB = { x: 0, y: 0.968 * H, w: W, h: 0.032 * H };
      L.plate = { x: 0.06 * W, y: 0.065 * H, w: 0.88 * W, h: 0.5 * H };
      L.tag = { x: 0.06 * W, y: 0.578 * H, w: 0.5 * W, h: 0.045 * H };
      L.block = { x: 0.06 * W, y: 0.632 * H, w: 0.88 * W, h: 0.3 * H };
      L.stack = true;
    } else {
      L.bandT = { x: 0, y: 0, w: W, h: 0.04 * H }; L.bandB = { x: 0, y: 0.96 * H, w: W, h: 0.04 * H };
      L.plate = { x: 0.04 * W, y: 0.09 * H, w: 0.52 * W, h: 0.82 * H };
      L.tag = { x: 0.59 * W, y: 0.2 * H, w: 0.3 * W, h: 0.06 * H };
      L.block = { x: 0.59 * W, y: 0.28 * H, w: 0.37 * W, h: 0.52 * H };
    }
    var bl = L.block, pd = 2.6 * u;
    L.line = { x: bl.x + pd, y: bl.y + pd * 0.8, w: bl.w - 2 * pd, h: bl.h - 1.6 * pd };
    L.panel = { x: 0.06 * W, y: tall ? 0.2 * H : 0.12 * H, w: 0.88 * W, h: tall ? 0.42 * H : 0.76 * H };
    L.stLine = { x: L.panel.x + 4 * u, y: L.panel.y + 9 * u, w: L.panel.w - 8 * u, h: L.panel.h - 13 * u };
    L.stTag = { x: L.panel.x + 4 * u, y: L.panel.y + 3 * u, w: L.panel.w - 8 * u, h: 5 * u };
    return L;
  }

  /** The plate's tone curve: a steep S that leaves few greys, like a screen print. Pure (tests). */
  function tone(t) { t = clamp(t, 0, 1); var s = t * t * (3 - 2 * t); return clamp(0.5 + (s - 0.5) * 1.5, 0, 1); }

  /** Font size for the heavy title within `lines` lines (wide upper-case letters). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.78), (w * n) / (chars * 0.74), h / (n * 1.0)));
    return best;
  }

  /** The hazard stripes as a CSS background (45 degree bands of ink and signal, `s` px each). Pure (tests). */
  function stripes(P, s) { return "repeating-linear-gradient(-45deg, " + P.ink + " 0 " + px(s) + ", " + P.sig + " " + px(s) + " " + px(2 * s) + ")"; }

  function paint(cv, img, P, fx, fy) {
    try {
      var w = cv.width, h = cv.height, iw = img.naturalWidth, ih = img.naturalHeight;
      if (!iw) return false;
      var ctx = cv.getContext("2d"), k = Math.max(w / iw, h / ih), cw = w / k, ch = h / k;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      ctx.drawImage(img, sx, sy, cw, ch, 0, 0, w, h);
      var im = ctx.getImageData(0, 0, w, h), d = im.data, N = w * h, Y = new Float32Array(N);
      for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      var smp = Array.from(Y.filter(function (v, ix) { return ix % 11 === 0; })).sort(function (a, b) { return a - b; });
      var lo = smp[Math.floor(smp.length * 0.04)], span = Math.max(24, smp[Math.floor(smp.length * 0.96)] - lo);
      var Ik = rgb(P.ink), Pp = rgb(P.paper);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var q = y * w + x, g = (hash(x >> 1, y >> 1) - 0.5) * 0.09, t = tone((Y[q] - lo) / span + g);
        d[q * 4] = Ik[0] + (Pp[0] - Ik[0]) * t; d[q * 4 + 1] = Ik[1] + (Pp[1] - Ik[1]) * t; d[q * 4 + 2] = Ik[2] + (Pp[2] - Ik[2]) * t; d[q * 4 + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.sig }, "hazardx");
    host.setAttribute("data-why", "the whole video a run of two-colour work posters; every cut a roller shutter");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the hazard bands along the edges creep sideways like a belt, the whole video
    var st = Math.max(10, 1.6 * u), tile = 2 * st * Math.SQRT2, run = Math.ceil((endT * 0.9 * u) / tile + 1) * tile;
    [L.bandT, L.bandB].forEach(function (bd, j) {
      var clip = div(host, { left: px(bd.x), top: px(bd.y), width: px(bd.w), height: px(bd.h), overflow: "hidden", zIndex: 40 });
      var belt = div(clip, { left: px(-run), top: 0, width: px(bd.w + 2 * run), height: px(bd.h), background: stripes(P, st) });
      tl.fromTo(belt, { x: j ? 0 : run }, { x: j ? run : 0, duration: endT, ease: "none", immediateRender: true }, 0);
    });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a work poster: the photo printed as a hard black-and-white plate, the title reversed out of an ink block" : "a words-only beat: the title alone on a full ink panel");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var tagB = photo ? L.tag : L.stTag, lineB = photo ? L.line : L.stLine;
      if (photo) {
        var Pl = L.plate, fr = Math.max(6, 1.1 * u);
        div(layer, { left: px(Pl.x - fr), top: px(Pl.y - fr), width: px(Pl.w + 2 * fr), height: px(Pl.h + 2 * fr), background: P.ink });
        var win = div(layer, { left: px(Pl.x), top: px(Pl.y), width: px(Pl.w), height: px(Pl.h), overflow: "hidden", background: P.paper });
        var cv = document.createElement("canvas"); cv.width = Math.round(Pl.w * 0.8); cv.height = Math.round(Pl.h * 0.8);
        Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(Pl.w), height: px(Pl.h), transformOrigin: "50% 50%" });
        win.appendChild(cv);
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (cv, img, fx, fy) { var go = function () { paint(cv, img, P, fx, fy); }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(cv, img, fx, fy);
        tl.fromTo(cv, { scale: 1.0 }, { scale: 1.05, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        div(layer, { left: px(L.block.x), top: px(L.block.y), width: px(L.block.w), height: px(L.block.h), background: P.ink });
      } else {
        var Pn = L.panel, bw = Math.max(12, 2.2 * u);
        div(layer, { left: px(Pn.x - bw), top: px(Pn.y - bw), width: px(Pn.w + 2 * bw), height: px(Pn.h + 2 * bw), background: stripes(P, st) });
        div(layer, { left: px(Pn.x), top: px(Pn.y), width: px(Pn.w), height: px(Pn.h), background: P.ink });
      }
      var words = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 5 });
      if (kick) {
        var kw = Math.min(tagB.w, (kick.length * 0.92 + 3) * Math.min(tagB.h * 0.6, 3 * u));
        var tg = div(words, { left: px(tagB.x), top: px(tagB.y), width: px(kw), height: px(tagB.h), background: photo ? P.ink : "transparent", display: "flex", alignItems: "center", justifyContent: "center" });
        var kt = div(tg, { position: "relative", color: P.kick, fontSize: px(Math.max(28, Math.min(tagB.h * 0.6, 3 * u))) }, "hazkick"); kt.textContent = kick;
        for (var t1 = 0; t1 < 8 && kt.scrollWidth > kw - 2 * u && kw < tagB.w; t1++) { kw = Math.min(tagB.w, kw * 1.12); tg.style.width = px(kw); }
      }
      if (line) {
        var lb = div(words, { left: px(lineB.x), top: px(lineB.y), width: px(lineB.w), height: px(lineB.h), display: "flex", alignItems: "center" });
        var fs = fit(line, lineB.w, lineB.h, (photo ? (L.tall ? 9 : 8.4) : 14) * u, photo ? (L.tall ? 2 : 4) : 4);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.title, textAlign: "left" }, "hazline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(s2); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 14 && (tx.offsetHeight > lineB.h || tx.scrollWidth > lineB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        // the title stamps in once the shutter is up: a short drop with no bounce
        if (k > 0) tl.fromTo(tx, { y: -2.2 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "power4.out", immediateRender: false }, t0 + 0.42);
      }
    });
    // the roller shutter at every cut: ribbed ink, a hazard edge at its foot; drops in 0.34 s, rolls up in 0.5 s
    shown.forEach(function (i, k) {
      if (k === 0) return;
      var t = B[i].start, edge = Math.max(18, 3.2 * u);
      var sh = div(host, { left: 0, top: 0, width: px(W), height: px(H + edge), zIndex: 30, background: "repeating-linear-gradient(0deg, " + P.ink + " 0 " + px(3.4 * u) + ", " + P.rib + " " + px(3.4 * u) + " " + px(3.9 * u) + ")", visibility: "hidden" });
      sh.setAttribute("data-why", "the cut: a roller shutter drops over the poster and rolls up on the next");
      div(sh, { left: 0, top: px(H), width: px(W), height: px(edge), background: stripes(P, st) });
      tl.set(sh, { y: -(H + edge), visibility: "inherit" }, t - 0.36);
      tl.to(sh, { y: 0, duration: 0.34, ease: "power2.in", immediateRender: false }, t - 0.36);
      tl.to(sh, { y: -(H + edge), duration: 0.5, ease: "power3.out", immediateRender: false }, t + 0.06);
      tl.set(sh, { visibility: "hidden" }, t + 0.6);
    });
  }

  G.PulseHazard = { build: build, palette: palette, layout: layout, tone: tone, fit: fit, stripes: stripes, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseHazard;
})(typeof window !== "undefined" ? window : globalThis);
