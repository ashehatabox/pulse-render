/*
 * Pulse Look part "sand" (Video styles plan section 6.3, photo treatments: "sand animation" [B]; after the general craft
 * of sand animation on a lightbox, ideas only; every grain computed by us in canvas from the owner's photo).
 *
 * data.lookWorld = "sand" (set by a Look's `world: "sand"`, e.g. look.sand-animation). The whole video is ONE lightbox:
 * a sheet of frosted glass lit from below in a warm light (pulled a little towards the brand's accent, brighter in the
 * middle), covered in dark sand. Each photo beat the owner's photo (cover crop at the focus) is turned once at build into
 * the sand's THICKNESS: dark parts of the photo are thick sand (no light through), light parts thin sand that glows,
 * every pixel a grain decision from a fixed hash (stipple, clumps), and outside the picture the sand lies thick with a
 * ragged edge. Every cut is a SWEEP: a hand pushes the sand across the glass, a wavy front with a ridge of piled grains
 * travelling from one side (alternating), the next picture left behind it; no dissolve. The line is CARVED into the thick
 * sand by a finger, left to right on stepped wipes, in the lightbox's own light (>= 7:1 on the sand), the *emphasis* in the
 * accent light; the kicker carved small above the picture. 9:16: kicker, picture and line inside 288-1248 px; square:
 * picture on top, words under it; wide: picture left, words right. Deterministic: a fixed hash for every grain; plain
 * seekable tweens.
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

  /** Light, sand and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k;
    var light = mixH("#ffd596", a, 0.22); for (var i = 0; i < 8 && lum(light) < 0.6; i++) light = mixH(light, "#fff4dc", 0.3);
    var sand = mixH(mixH(dark, "#22160c", 0.55), "#000000", 0.2); for (var j = 0; j < 8 && lum(sand) > 0.03; j++) sand = mixH(sand, "#000000", 0.3);
    var word = mixH(light, "#ffffff", 0.25); for (var q = 0; q < 8 && con(word, sand) < 7; q++) word = mixH(word, "#ffffff", 0.3);
    var emph = mixH(a, "#ffffff", 0.15); for (var e = 0; e < 14 && con(emph, sand) < 4.5; e++) emph = mixH(emph, "#ffffff", 0.15);
    return { light: light, sand: sand, word: word, emph: emph, frame: mixH(dark, "#000000", 0.5) };
  }

  /** The lightbox's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      // the picture runs up past the safe band (no words there); kicker and line carved under it, inside 288-1248 px
      L.pic = { x: 0.03 * W, y: 0.07 * H, w: 0.94 * W, h: 0.465 * H };
      L.kick = { x: 0.2 * W, y: 0.542 * H, w: 0.6 * W, h: 0.03 * H };
      L.line = { x: 0.06 * W, y: 0.574 * H, w: 0.88 * W, h: 0.074 * H };
      L.stLine = { x: 0.1 * W, y: 0.3 * H, w: 0.8 * W, h: 0.3 * H };
    } else if (W < H * 1.3) {
      L.kick = { x: 0.2 * W, y: 0.035 * H, w: 0.6 * W, h: 0.05 * H };
      L.pic = { x: 0.05 * W, y: 0.1 * H, w: 0.9 * W, h: 0.56 * H };
      L.line = { x: 0.07 * W, y: 0.68 * H, w: 0.86 * W, h: 0.25 * H };
      L.stLine = { x: 0.1 * W, y: 0.22 * H, w: 0.8 * W, h: 0.56 * H };
      L.stack = true;
    } else {
      L.pic = { x: 0.04 * W, y: 0.07 * H, w: 0.54 * W, h: 0.86 * H };
      L.kick = { x: 0.61 * W, y: 0.26 * H, w: 0.34 * W, h: 0.06 * H };
      L.line = { x: 0.61 * W, y: 0.35 * H, w: 0.34 * W, h: 0.4 * H };
      L.stLine = { x: 0.12 * W, y: 0.22 * H, w: 0.76 * W, h: 0.56 * H };
    }
    return L;
  }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y, s) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** Light levels of a photo (0..1) to sand thickness (0..1): dark = thick; stretched between its 3rd and 97th percentiles. Pure (tests). */
  function thickness(vals) {
    var s = Array.from(vals).sort(function (a, b) { return a - b; }), lo = s[Math.floor(s.length * 0.03)], hi = s[Math.floor(s.length * 0.97)];
    var span = Math.max(1e-6, hi - lo);
    return Array.from(vals).map(function (v) { var t = clamp((v - lo) / span, 0, 1); return clamp(1 - Math.pow(t, 0.85), 0, 1); });
  }

  /** How much light one pixel lets through: thickness, grains and clumps. Pure (tests). */
  function through(d, grain, clump) {
    var t = clamp(d + 0.22 * (clump - 0.5), 0, 1);
    var base = Math.pow(1 - t, 1.5);
    return grain < t * 0.92 ? base * 0.35 : Math.min(1, base * 1.08 + 0.02);
  }

  /** The sweep's front at progress p (0..1) for a row at height y: x in pixels, from the left or the right. Pure (tests). */
  function front(p, y, W, H, fromLeft, u) {
    var amp = 2.2 * u, x = -amp * 2 + p * (W + amp * 4) + amp * Math.sin(y / H * 7.3 + 1.1) + 0.6 * amp * Math.sin(y / H * 17.9);
    return fromLeft ? x : W - x;
  }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.18)));
    return best;
  }

  /** A grain mask (data URL) for carved words: sand edges, painted once. */
  function grainMask(size) {
    var c = document.createElement("canvas"); c.width = size; c.height = size;
    var x = c.getContext("2d"), im = x.createImageData(size, size), D = im.data;
    for (var y = 0; y < size; y++) for (var xx = 0; xx < size; xx++) { var o = (y * size + xx) * 4; D[o] = D[o + 1] = D[o + 2] = 0; D[o + 3] = hash(xx, y, 5) < 0.2 ? 90 : 255; }
    x.putImageData(im, 0, 0);
    return c.toDataURL();
  }

  /** One lightbox picture painted into a full-frame canvas: photo thickness inside `box`, thick sand outside. */
  function paintSand(cv, img, P, box, fx, fy, seed, emptyPic) {
    try {
      var W = cv.width, H = cv.height, ctx = cv.getContext("2d");
      var sw = 120, sh = Math.max(40, Math.round(sw * box.h / box.w)), D = null;
      if (img && img.naturalWidth && !emptyPic) {
        var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
        var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(sw / iw, sh / ih), cw = sw / s, ch = sh / s;
        var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
        sc.filter = "blur(0.8px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, sw, sh); sc.filter = "none";
        var d = sc.getImageData(0, 0, sw, sh).data, V = new Float32Array(sw * sh);
        for (var p = 0; p < sw * sh; p++) V[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
        D = thickness(V);
      }
      var L = rgb(P.light), Sd = rgb(P.sand), im = ctx.createImageData(W, H), O = im.data, feather = Math.min(box.w, box.h) * 0.12;
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          // how far inside the picture box (ragged by noise)
          var inX = Math.min(x - box.x, box.x + box.w - x), inY = Math.min(y - box.y, box.y + box.h - y), inside = Math.min(inX, inY) + (noise(x * 0.02, y * 0.02, seed) - 0.5) * feather;
          var wIn = clamp(inside / feather, 0, 1), th = 0.9;
          if (wIn > 0) {
            var pic;
            if (D) {
              var gx = clamp((x - box.x) / box.w * sw - 0.5, 0, sw - 1.001), gy = clamp((y - box.y) / box.h * sh - 0.5, 0, sh - 1.001), ix = Math.floor(gx), iy = Math.floor(gy), tx = gx - ix, ty = gy - iy;
              var a0 = D[iy * sw + ix], a1 = D[iy * sw + ix + 1], a2 = D[(iy + 1) * sw + ix], a3 = D[(iy + 1) * sw + ix + 1];
              pic = (a0 * (1 - tx) + a1 * tx) * (1 - ty) + (a2 * (1 - tx) + a3 * tx) * ty;
            } else pic = 0.62 + 0.18 * noise(x * 0.006, y * 0.006, seed + 3);
            th = th * (1 - wIn) + pic * wIn;
          }
          var cx = (x / W - 0.5), cy = (y / H - 0.45), glow = 0.84 + 0.24 * clamp(1 - (cx * cx + cy * cy) * 2.2, 0, 1);
          var t = through(th, hash(x, y, seed), noise(x * 0.09, y * 0.09, seed + 1));
          var o = (y * W + x) * 4, k = t * glow;
          O[o] = Sd[0] + (L[0] - Sd[0]) * k; O[o + 1] = Sd[1] + (L[1] - Sd[1]) * k; O[o + 2] = Sd[2] + (L[2] - Sd[2]) * k; O[o + 3] = 255;
        }
      }
      ctx.putImageData(im, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** The ridge of piled sand along the sweep's front, painted once into a strip canvas. */
  function paintRidge(cv, P, H, u, seed) {
    var w = cv.width, ctx = cv.getContext("2d"), im = ctx.createImageData(w, H), O = im.data, Sd = rgb(P.sand), L = rgb(P.light), mid = w / 2;
    for (var y = 0; y < H; y++) for (var x = 0; x < w; x++) {
      var off = 2.2 * u * Math.sin(y / H * 7.3 + 1.1) + 1.32 * u * Math.sin(y / H * 17.9), dx = Math.abs(x - mid - off) / (w * 0.32);
      var dens = clamp(1 - dx * dx, 0, 1), o = (y * w + x) * 4, grain = hash(x, y, seed);
      if (dens <= 0) { O[o + 3] = 0; continue; }
      var lit = grain < 0.12 ? 0.25 : 0;
      O[o] = Sd[0] + (L[0] - Sd[0]) * lit; O[o + 1] = Sd[1] + (L[1] - Sd[1]) * lit; O[o + 2] = Sd[2] + (L[2] - Sd[2]) * lit;
      O[o + 3] = Math.round(255 * clamp(dens * 1.4 - (grain < 0.3 ? 0.5 : 0), 0, 1));
    }
    ctx.putImageData(im, 0, 0);
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.sand }, "sandfx");
    host.setAttribute("data-why", "the whole video on one lightbox; each photo laid in sand by thickness, every cut a hand sweeping the sand into the next picture");
    var mask = null; try { mask = grainMask(128); } catch (e) { mask = null; }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var ridgeW = Math.round(9 * u);
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 + k, overflow: "hidden" });
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.25);
      layer.setAttribute("data-why", "one picture in the sand; a hand sweeps it in from the side at its cut");
      var cv = document.createElement("canvas"); cv.width = W; cv.height = H; Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H), transformOrigin: "50% 45%" }); layer.appendChild(cv);
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var img = photo ? el("bi" + i) : null, box = photo ? L.pic : { x: 0.06 * W, y: 0.08 * H, w: 0.88 * W, h: 0.84 * H };
      (function (cv, img, fx, fy, seed, box, empty) {
        var go = function () { paintSand(cv, img, P, box, fx, fy, seed, empty); };
        if (!img || (img.complete && img.naturalWidth)) go(); else img.addEventListener("load", go, { once: true });
      })(cv, img, fx, fy, 11 + k * 7, box, !photo);
      // the sand settles slowly closer while it is looked at (a words-only beat is never a frozen frame)
      tl.fromTo(cv, { scale: 1 }, { scale: photo ? 1.035 : 1.05, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      if (k > 0) {
        // the sweep: the layer's clip follows a wavy front; a ridge of piled sand rides on it
        var fromLeft = k % 2 === 1, st = { p: 0 }, ridge = document.createElement("canvas"); ridge.width = ridgeW; ridge.height = H;
        Object.assign(ridge.style, { position: "absolute", left: "0", top: "0", width: px(ridgeW), height: px(H), zIndex: 40 + k, visibility: "hidden" });
        host.appendChild(ridge); paintRidge(ridge, P, H, u, 31 + k);
        var rows = 28, clip = function (p) {
          var pts = [], ys = [];
          for (var r = 0; r <= rows; r++) ys.push(r / rows * H);
          if (fromLeft) { pts.push("0px 0px"); ys.forEach(function (y) { pts.push(px(front(p, y, W, H, true, u)) + " " + px(y)); }); pts.push("0px " + px(H)); }
          else { pts.push(px(W) + " 0px"); ys.forEach(function (y) { pts.push(px(front(p, y, W, H, false, u)) + " " + px(y)); }); pts.push(px(W) + " " + px(H)); }
          return "polygon(" + pts.join(",") + ")";
        };
        layer.style.clipPath = clip(0);
        var at = t0 - 0.55, dur = 0.75;
        tl.to(st, { p: 1, duration: dur, ease: "power1.inOut", immediateRender: false, onUpdate: function () {
          layer.style.clipPath = st.p >= 1 ? "none" : clip(st.p);
          var xf = front(st.p, 0, W, H, fromLeft, u) - 2.2 * u * Math.sin(1.1) * (fromLeft ? 1 : -1);
          ridge.style.visibility = st.p > 0 && st.p < 1 ? "visible" : "hidden";
          ridge.style.transform = "translateX(" + px(xf - ridgeW / 2) + ")" + (fromLeft ? "" : " scaleX(-1)");
        } }, at);
      }
      var grainOn = function (node, sz) { if (!mask) return; node.style.webkitMaskImage = "url(" + mask + ")"; node.style.maskImage = "url(" + mask + ")"; node.style.webkitMaskSize = sz + "px " + sz + "px"; node.style.maskSize = sz + "px " + sz + "px"; };
      // carved words: a finger writes them left to right in stepped wipes (12 a second)
      var carve = function (node, at, d) {
        var c = { r: 100 }; node.style.clipPath = "inset(-20% 100% -20% 0)";
        tl.to(c, { r: 0, duration: d, ease: "steps(" + Math.max(2, Math.round(d * 12)) + ")", immediateRender: false, onUpdate: function () { node.style.clipPath = "inset(-20% " + c.r.toFixed(1) + "% -20% 0)"; } }, at);
      };
      if (kick && photo) {
        var KB = L.kick, kc = div(layer, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start", zIndex: 5 });
        var kt = div(kc, { position: "relative", color: P.word, fontSize: px(Math.max(28, Math.min(KB.h * 0.7, 3.2 * u))), textShadow: "0 0 " + px(1.2 * u) + " " + P.light }, "sandkick");
        kt.textContent = kick; grainOn(kt, 96);
        if (k === 0) kt.style.clipPath = "none"; else carve(kt, t0 + 0.15, 0.35);
      }
      if (line) {
        var LB = photo ? L.line : L.stLine, al = L.tall || L.stack || !photo ? "center" : "left";
        var lb = div(layer, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 5 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall || L.stack ? 7.2 : 6.2) : 11) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.word, textAlign: al, textShadow: "0 0 " + px(0.25 * fs) + " " + P.light }, "sandline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.emph; c.style.whiteSpace = "nowrap"; c.style.textShadow = "0 0 " + px(0.3 * fs) + " " + P.emph; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        grainOn(tx, 140);
        if (k === 0) { var c0 = { r: 35 }; tx.style.clipPath = "inset(-20% 35% -20% 0)"; tl.to(c0, { r: 0, duration: 0.3, ease: "steps(4)", immediateRender: false, onUpdate: function () { tx.style.clipPath = "inset(-20% " + c0.r.toFixed(1) + "% -20% 0)"; } }, 0.02); }
        else carve(tx, t0 + 0.3, Math.min(0.8, 0.25 + 0.03 * line.length));
        tl.fromTo(lb, { scale: 1 }, { scale: photo ? 1.02 : 1.05, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
    // the lightbox's frame: a thin dark bezel round the glass
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 90, boxShadow: "inset 0 0 0 " + px(1.1 * u) + " " + P.frame + ", inset 0 0 " + px(4 * u) + " rgba(0,0,0,0.55)", pointerEvents: "none" });
  }

  G.PulseSand = { build: build, palette: palette, layout: layout, hash: hash, thickness: thickness, through: through, front: front, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSand;
})(typeof window !== "undefined" ? window : globalThis);
