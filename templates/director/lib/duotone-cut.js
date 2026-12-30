/*
 * Pulse Look part "duo" (Video styles plan section 6.3, anime grammars: "duotone opening (two colours, flat shapes,
 * hard cuts, the background colour swaps on every cut, 24 fps)" — the free version as a photo treatment; ideas only,
 * every shape computed by us in canvas from the owner's photo; the two colours are the brand's).
 *
 * data.lookWorld = "duo" (set by a Look's `world: "duo"`, e.g. look.duotone-opening). The whole video uses exactly TWO
 * colours: the brand's accent (A) and its darkest tone (D), pushed apart until they read on each other. Each beat is
 * one flat poster in those two colours: the ground is one of them and EVERY CUT SWAPS IT (A ground, D ground, A, ...),
 * so the figure, the type and the shapes are always the other one. The owner's photo is cut to TWO LEVELS once at
 * build (blurred, thresholded at its own median round the focus, the mask blurred and thresholded again so it breaks
 * into a few big flat shapes — no halftone, no grey), inside a shape that changes every beat (full-bleed band, circle,
 * tall slab, half disc). Everything moves on 24 fps steps: the figure pushes 1 -> 1.05, a big flat disc or bar slams
 * across behind it, the words arrive in three frames. Cuts are HARD: at the beat the whole frame flips at once, plus
 * a two-frame inverse flash of the new shape. The line in heavy upper case in the figure colour, the *emphasis*
 * reversed on a figure-coloured block; the kicker in a reversed tab. Words-only beats: the words fill the poster.
 * 9:16: kicker, figure and line inside 288-1248 px; square/wide: figure left, words right. Deterministic.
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

  /** The two colours: accent A and dark D, at least 4.5:1 apart. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var D = lum(g) <= lum(k) ? g : k, A = a;
    if (lum(A) < lum(D)) { var t = A; A = D; D = t; }
    for (var i = 0; i < 16 && con(A, D) < 4.5; i++) { D = mixH(D, "#000000", 0.18); if (con(A, D) < 4.5) A = mixH(A, "#ffffff", 0.08); }
    return { A: A, D: D };
  }

  /** Which colour is the ground on the k-th shown beat (the other is the figure). Pure (tests). */
  function polarity(k, P) { return k % 2 === 0 ? { ground: P.A, fig: P.D } : { ground: P.D, fig: P.A }; }

  /** The figure's shape for the k-th beat. Pure (tests). */
  var SHAPES = ["band", "circle", "slab", "half"];
  function shapeOf(k) { return SHAPES[k % SHAPES.length]; }

  /** The poster's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.fig = { x: 0, y: 0.19 * H, w: W, h: 0.335 * H };
      L.kick = { x: 0.07 * W, y: 0.152 * H, w: 0.86 * W, h: 0.03 * H };
      L.line = { x: 0.07 * W, y: 0.535 * H, w: 0.86 * W, h: 0.108 * H };
      L.stLine = { x: 0.07 * W, y: 0.26 * H, w: 0.86 * W, h: 0.36 * H };
    } else {
      L.fig = { x: 0, y: 0, w: 0.56 * W, h: H };
      L.kick = { x: 0.6 * W, y: 0.26 * H, w: 0.36 * W, h: 0.055 * H };
      L.line = { x: 0.6 * W, y: 0.34 * H, w: 0.36 * W, h: 0.42 * H };
      L.stLine = { x: 0.08 * W, y: 0.22 * H, w: 0.84 * W, h: 0.56 * H };
    }
    return L;
  }

  /** The clip of the figure's shape inside its box (CSS clip-path). Pure (tests). */
  function clipOf(shape, w, h) {
    var m = Math.min(w, h);
    if (shape === "circle") return "circle(" + px(0.47 * m) + " at 50% 50%)";
    if (shape === "slab") return "inset(0% " + px((w - Math.min(w, 0.62 * h)) / 2) + " 0% " + px((w - Math.min(w, 0.62 * h)) / 2) + ")";
    if (shape === "half") return "ellipse(" + px(0.6 * w) + " " + px(h) + " at 0% 50%)";
    return "inset(4% 0% 4% 0%)";
  }

  /** Font size for heavy upper case (about 0.68 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.74), (w * n) / (chars * 0.7), h / (n * 1.12)));
    return best;
  }

  /** The photo cut to two levels: alpha 1 where the photo is darker than its median, painted in `fig`. */
  function paintTwo(cv, img, fig, fx, fy, invert) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
      if (!ctx || !img.naturalWidth) return false;
      var sw = Math.max(48, Math.round(w / 4)), sh = Math.max(48, Math.round(h / 4));
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(sw / iw, sh / ih), cw = sw / s, ch = sh / s;
      var sx = Math.max(0, Math.min(iw - cw, fx * iw - cw / 2)), sy = Math.max(0, Math.min(ih - ch, fy * ih - ch / 2));
      sc.filter = "blur(" + Math.max(1, sw / 160).toFixed(1) + "px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, sw, sh); sc.filter = "none";
      var d = sc.getImageData(0, 0, sw, sh).data, V = [], N = sw * sh;
      for (var p = 0; p < N; p++) V.push(0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2]);
      // median of the middle (round the focus) so the subject splits into both colours
      var mid = [];
      for (var y = Math.floor(sh * 0.2); y < sh * 0.8; y += 2) for (var x = Math.floor(sw * 0.2); x < sw * 0.8; x += 2) mid.push(V[y * sw + x]);
      mid.sort(function (a, b) { return a - b; });
      var th = mid[Math.floor(mid.length * 0.5)] || 128;
      var m1 = sc.createImageData(sw, sh), M = m1.data;
      for (var q = 0; q < N; q++) { var on = invert ? V[q] > th : V[q] <= th; M[q * 4 + 3] = on ? 255 : 0; }
      // blur the mask and cut it again: a few big flat shapes
      var t1 = document.createElement("canvas"); t1.width = sw; t1.height = sh; t1.getContext("2d").putImageData(m1, 0, 0);
      var big = document.createElement("canvas"); big.width = w; big.height = h; var bc = big.getContext("2d");
      bc.filter = "blur(" + Math.max(2, w / 260).toFixed(1) + "px)"; bc.drawImage(t1, 0, 0, w, h); bc.filter = "none";
      var bd = bc.getImageData(0, 0, w, h), BD = bd.data, F = rgb(fig);
      for (var r = 0; r < w * h; r++) { var o = r * 4, a = BD[o + 3] >= 128 ? 255 : 0; BD[o] = F[0]; BD[o + 1] = F[1]; BD[o + 2] = F[2]; BD[o + 3] = a; }
      ctx.putImageData(bd, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.A }, "duofx");
    host.setAttribute("data-why", "the whole video in two brand colours; each beat a flat two-level poster of the photo; the ground swaps on every hard cut");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var F24 = function (sec) { return "steps(" + Math.max(1, Math.round(sec * 24)) + ")"; };

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), pol = polarity(k, P), shape = shapeOf(k);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var poster = div(host, { left: 0, top: 0, width: px(W), height: px(H), background: pol.ground, zIndex: 2 + (k % 2) });
      poster.setAttribute("data-why", "one flat poster in the brand's two colours; hard cut, the ground swapped from the last");
      if (k > 0) { gsap.set(poster, { visibility: "hidden" }); tl.set(poster, { visibility: "visible" }, t0); }
      if (tNext != null) tl.set(poster, { visibility: "hidden" }, tNext);
      // a big flat shape slammed across behind the figure, on 24 fps steps
      var slamDisc = k % 2 === 0 && photo, FBs = L.fig, sd = slamDisc ? (L.tall ? 0.6 * W : 1.04 * FBs.w) : 0;
      var slam = slamDisc
        ? div(poster, { left: px(L.tall ? 0.66 * W - sd / 2 : FBs.x + FBs.w / 2 - sd / 2), top: px(L.tall ? FBs.y + FBs.h / 2 - sd / 2 : H / 2 - sd / 2), width: px(sd), height: px(sd), borderRadius: "50%", border: px(2.2 * u) + " solid " + pol.fig, boxSizing: "border-box", zIndex: 1 })
        : div(poster, { left: px(-0.1 * W), top: px(L.tall ? 0.665 * H : 0.84 * H), width: px(1.2 * W), height: px(3.2 * u), background: pol.fig, zIndex: 1 });
      gsap.set(slam, { x: slamDisc ? 0.5 * W : -1.2 * W });
      tl.to(slam, { x: 0, duration: 0.25, ease: "steps(6)", immediateRender: false }, t0 + (k === 0 ? 0 : 0.04));
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var FB = L.fig, fw = Math.round(FB.w), fh = Math.round(FB.h);
        var box = div(poster, { left: px(FB.x), top: px(FB.y), width: px(fw), height: px(fh), clipPath: clipOf(shape, fw, fh), zIndex: 2 });
        // the shape's own fill is the ground colour behind a figure-coloured rim, so it reads on its ground
        div(box, { left: 0, top: 0, width: "100%", height: "100%", background: pol.ground });
        var push = div(box, { left: 0, top: 0, width: px(fw), height: px(fh), transformOrigin: "50% 50%" });
        var img = el("bi" + i);
        var fbk = div(push, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(9)", mixBlendMode: k % 2 ? "screen" : "multiply" });
        var cv = document.createElement("canvas"); cv.width = fw; cv.height = fh;
        Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(fw), height: px(fh), display: "none" });
        push.appendChild(cv);
        (function (cv, img, fbk, fig, fx, fy) {
          var go = function () { if (paintTwo(cv, img, fig, fx, fy, false)) { cv.style.display = "block"; fbk.style.display = "none"; } };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, img, fbk, pol.fig, fx, fy);
        var dur = Math.max(0.8, tEnd - t0);
        tl.fromTo(push, { scale: 1 }, { scale: 1.05, duration: dur, ease: F24(dur), immediateRender: false }, t0);
        // the rim: a figure-coloured outline of the shape (a second box, 1.4u larger, under the photo box)
        var rim = div(poster, { left: px(FB.x), top: px(FB.y), width: px(fw), height: px(fh), clipPath: clipOf(shape, fw, fh), background: pol.fig, zIndex: 1 });
        gsap.set(rim, { scale: 1.025, transformOrigin: "50% 50%" });
        // the two-frame inverse flash on the cut
        if (k > 0) {
          var flash = div(poster, { left: px(FB.x), top: px(FB.y), width: px(fw), height: px(fh), clipPath: clipOf(shape, fw, fh), background: pol.fig, zIndex: 3 });
          tl.set(flash, { opacity: 0 }, t0 + 2 / 24);
        }
      }
      if (kick && photo) {
        var kc = div(poster, { left: px(L.kick.x), top: px(L.kick.y), height: px(L.kick.h), display: "flex", alignItems: "center", padding: "0 " + px(1.6 * u), background: pol.fig, color: pol.ground, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.78, 3.8 * u))), zIndex: 4 }, "duokick");
        kc.textContent = kick; for (var kq = 0; kq < 12 && kc.offsetWidth > L.kick.w + 1; kq++) { if (!kq) kc.style.letterSpacing = "0.06em"; else kc.style.fontSize = px(parseFloat(kc.style.fontSize) * 0.93); } // beside the picture there is room for about ten letters
        if (k > 0) { gsap.set(kc, { x: -6 * u, opacity: 0 }); tl.to(kc, { x: 0, opacity: 1, duration: 0.125, ease: "steps(3)", immediateRender: false }, t0 + 0.08); }
      }
      if (line) {
        var LB = photo ? L.line : L.stLine;
        var lb = div(poster, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: L.tall || !photo ? "center" : "flex-start", zIndex: 4 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 8 : 8) : 13) * u, photo ? (L.tall ? 2 : 4) : 4);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: pol.fig, textAlign: L.tall || !photo ? "center" : "left" }, "duoline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.background = pol.fig; c.style.color = pol.ground; c.style.padding = "0 0.14em"; c.style.whiteSpace = "nowrap"; c.style.boxDecorationBreak = "clone"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (k > 0) { gsap.set(tx, { y: 3 * u, opacity: 0 }); tl.to(tx, { y: 0, opacity: 1, duration: 0.125, ease: "steps(3)", immediateRender: false }, t0 + 0.12); }
      }
    });
  }

  G.PulseDuo = { build: build, palette: palette, polarity: polarity, shapeOf: shapeOf, layout: layout, clipOf: clipOf, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseDuo;
})(typeof window !== "undefined" ? window : globalThis);
