/*
 * Pulse Look part "groove" (Video styles plan section 6.3, photo treatments: minimal line art, the "spiral groove"
 * variant from the engine scout 2026-12-24 run 44; after the general craft of single-line spiral drawings and pen
 * plotters, ideas only; every line computed by us in canvas from the owner's photo).
 *
 * data.lookWorld = "groove" (set by a Look's `world: "groove"`, e.g. look.spiral-groove). The whole video is ONE sheet of
 * paper. Each photo beat the owner's photo (cover crop with the focus point at the centre) is drawn by ONE continuous
 * spiral wound out from that point, like a record groove: the line's width follows the photo's darkness (thick where it is
 * dark, a hairline where it is light), so up close it is only rings of line and from further back the picture. A pen
 * (an accent dot) winds the spiral out from the centre; the new drawing grows OVER the last one, so every cut is the next
 * spiral wound out from the next focus point; no dissolve. While it is read the camera pushes slowly into the spiral, so
 * the lines open up toward abstraction. A thin accent ring closes the disc. The line is set under the disc in the head
 * font in ink (>= 7:1), the *emphasis* in the accent pulled to read on the paper (>= 4.5:1), the kicker in spaced
 * capitals above. Words-only beats: the line set big over a plain, even spiral drawn behind it at low contrast.
 * 9:16: disc and words inside the safe band for the words (288-1248 px); square: disc on top, words under it; wide: disc
 * left, words right. Deterministic: the spiral is a closed form; plain seekable tweens.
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

  /** Paper, ink, accent and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(mixH(light, "#f4efe6", 0.55), "#ffffff", 0.1); for (var j = 0; j < 8 && lum(paper) < 0.78; j++) paper = mixH(paper, "#fbf8f2", 0.3);
    var ink = mixH(dark, "#16171a", 0.6); for (var q = 0; q < 10 && con(ink, paper) < 9; q++) ink = mixH(ink, "#000000", 0.3);
    // the accent for the pen, the ring and the emphasis word: pulled darker until it reads on the paper
    var acc = a; for (var e = 0; e < 14 && con(acc, paper) < 4.5; e++) acc = mixH(acc, ink, 0.12);
    var faint = mixH(paper, ink, 0.32);
    return { paper: paper, ink: ink, accent: acc, faint: faint, soft: mixH(paper, ink, 0.07) };
  }

  /** The disc and the words in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      var D = 0.78 * W; L.disc = { x: (W - D) / 2, y: 0.075 * H, w: D, h: D };
      L.kick = { x: 0.1 * W, y: 0.53 * H, w: 0.8 * W, h: 0.024 * H };
      L.line = { x: 0.08 * W, y: 0.558 * H, w: 0.84 * W, h: 0.09 * H };
      L.stBox = { x: 0.1 * W, y: 0.2 * H, w: 0.8 * W, h: 0.36 * H };
    } else if (W < H * 1.3) {
      var D2 = 0.6 * H; L.disc = { x: (W - D2) / 2, y: 0.04 * H, w: D2, h: D2 };
      L.kick = { x: 0.12 * W, y: 0.67 * H, w: 0.76 * W, h: 0.045 * H };
      L.line = { x: 0.08 * W, y: 0.725 * H, w: 0.84 * W, h: 0.22 * H };
      L.stBox = { x: 0.12 * W, y: 0.18 * H, w: 0.76 * W, h: 0.64 * H };
      L.stack = true;
    } else {
      var D3 = 0.84 * H; L.disc = { x: 0.06 * W, y: 0.08 * H, w: D3, h: D3 };
      L.kick = { x: 0.58 * W, y: 0.27 * H, w: 0.36 * W, h: 0.06 * H };
      L.line = { x: 0.58 * W, y: 0.35 * H, w: 0.36 * W, h: 0.4 * H };
      L.stBox = { x: 0.16 * W, y: 0.18 * H, w: 0.68 * W, h: 0.64 * H };
    }
    return L;
  }

  /** Distance (in px) from a point at radius r and angle th to the nearest turn of the spiral r = s * phi / (2 pi). Pure. */
  function grooveDist(r, th, s) {
    var n = r / s - th / (2 * Math.PI), f = n - Math.round(n);
    return Math.abs(f) * s;
  }

  /** Half the line's width where the photo's tone is t (0 dark .. 1 light). Pure (tests). */
  function halfWidth(t, s) { var v = 1 - clamp(t, 0, 1); return 0.5 * s * (0.06 + 0.9 * Math.pow(v, 1.15)); }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.2)));
    return best;
  }

  function blurBox(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) { var acc = 0, n = 0; for (var x = -r; x < w + r; x++) { if (x + r < w) { acc += src[y * w + x + r]; n++; } if (x - r - 1 >= 0) { acc -= src[y * w + x - r - 1]; n--; } if (x >= 0 && x < w) tmp[y * w + x] = acc / Math.max(1, n); } }
    for (var x2 = 0; x2 < w; x2++) { var a2 = 0, m = 0; for (var y2 = -r; y2 < h + r; y2++) { if (y2 + r < h) { a2 += tmp[(y2 + r) * w + x2]; m++; } if (y2 - r - 1 >= 0) { a2 -= tmp[(y2 - r - 1) * w + x2]; m--; } if (y2 >= 0 && y2 < h) out[y2 * w + x2] = a2 / Math.max(1, m); } }
    return out;
  }

  /** The spiral drawing painted into a square canvas (transparent outside the line). `img` null = an even groove. */
  function paint(cv, img, P, fx, fy, s, even) {
    try {
      var w = cv.width, h = cv.height, N = w * h, Y = new Float32Array(N), lo = 0, span = 255;
      if (img && img.naturalWidth) {
        var sm = document.createElement("canvas"); sm.width = w; sm.height = h;
        var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(w / iw, h / ih), cw = w / k, ch = h / k;
        var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
        sc.drawImage(img, sx, sy, cw, ch, 0, 0, w, h);
        var d = sc.getImageData(0, 0, w, h).data;
        for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
        var sample = Array.from(Y.filter(function (v, ix) { return ix % 7 === 0; })).sort(function (a, b) { return a - b; });
        lo = sample[Math.floor(sample.length * 0.03)]; span = Math.max(24, sample[Math.floor(sample.length * 0.97)] - lo);
        // a little unsharp so edges survive the rings
        var Ys = blurBox(Y, w, h, 1), Yb = blurBox(Y, w, h, Math.max(3, Math.round(s * 1.2)));
        for (var q = 0; q < N; q++) Y[q] = Ys[q] + 0.7 * (Ys[q] - Yb[q]);
      } else if (!even) return false;
      var ctx = cv.getContext("2d"), im = ctx.createImageData(w, h), O = im.data, Ik = rgb(even ? P.faint : P.ink);
      var cx = w / 2, cy = h / 2, R = w / 2, r0 = 1.5 * s;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.sqrt(dx * dx + dy * dy), o = (y * w + x) * 4;
        if (r > R - 0.5 || r < r0) { O[o + 3] = 0; continue; }
        var t = even ? 0.82 : clamp((Y[y * w + x] - lo) / span, 0, 1);
        var hw = halfWidth(t, s), dist = grooveDist(r, Math.atan2(dy, dx), s);
        var al = clamp(hw - dist + 0.5, 0, 1);
        O[o] = Ik[0]; O[o + 1] = Ik[1]; O[o + 2] = Ik[2]; O[o + 3] = Math.round(al * 255);
      }
      ctx.putImageData(im, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** Words-only: the text box inside the round paper label. Pure (tests). */
  function label(sb) { var D = Math.min(sb.w, sb.h * 1.25), cx = sb.x + sb.w / 2, cy = sb.y + sb.h / 2; return { x: cx - 0.37 * D, y: cy - 0.28 * D, w: 0.74 * D, h: 0.56 * D, r: D / 2, cx: cx, cy: cy }; }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "groovex");
    host.setAttribute("data-why", "the whole video one sheet of paper; each photo drawn by one continuous spiral wound out from its focus point, its width the photo's darkness");
    // a faint fixed paper tooth so the sheet is not a flat screen colour
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, background: "radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 60%), radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, " + P.soft + " 100%)" });
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var Dk = L.disc, s = Math.max(5, Dk.w / 100);
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one continuous spiral of the photo wound out from its focus point" : "a words-only beat: the line set big over an even spiral");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0);
      // the next drawing grows over this one: hide this layer once the next is fully wound out
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 1.3);
      // a words-only beat's even groove fills the frame: let it fade under the next disc instead of popping off
      if (!photo && tNext != null) tl.to(layer, { opacity: 0, duration: 0.4, ease: "power1.in", immediateRender: false }, tNext + 0.85);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var R = Dk.w / 2, ccx = Dk.x + R, ccy = Dk.y + R;
      // words-only beats spiral out from the frame centre behind the words, as wide as the frame
      var dBox = photo ? Dk : { x: W / 2 - 0.62 * Math.max(W, H), y: H / 2 - 0.62 * Math.max(W, H), w: 1.24 * Math.max(W, H), h: 1.24 * Math.max(W, H) };
      var Rd = dBox.w / 2, dcx = dBox.x + Rd, dcy = dBox.y + Rd;
      var disc = div(layer, { left: px(dBox.x), top: px(dBox.y), width: px(dBox.w), height: px(dBox.h), zIndex: 2, borderRadius: "50%", background: P.paper, overflow: "hidden" });
      var cv = document.createElement("canvas"); var res = photo ? 1 : 0.5;
      cv.width = Math.round(dBox.w * res); cv.height = cv.width;
      Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(dBox.w), height: px(dBox.h), transformOrigin: "50% 50%" });
      disc.appendChild(cv);
      if (photo) {
        var img = el("bi" + i);
        (function (cv, img, fx, fy) {
          var go = function () { paint(cv, img, P, fx, fy, s, false); };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, img, fx, fy);
      } else paint(cv, null, P, 0.5, 0.5, s * res * 1.6, true);
      // the accent ring closing the disc, and the pen winding the spiral out
      var ring = photo ? div(layer, { left: px(Dk.x - 0.5 * u), top: px(Dk.y - 0.5 * u), width: px(Dk.w + u), height: px(Dk.w + u), zIndex: 3, borderRadius: "50%", boxShadow: "inset 0 0 0 " + px(Math.max(2, 0.28 * u)) + " " + P.accent, opacity: 0 }) : null;
      var pen = div(layer, { left: px(-0.9 * u), top: px(-0.9 * u), width: px(1.8 * u), height: px(1.8 * u), zIndex: 4, borderRadius: "50%", background: P.accent, boxShadow: "0 0 0 " + px(0.35 * u) + " " + P.paper });
      var turns = Rd / s, st = { p: k === 0 ? 0.85 : 0 };
      var setP = function () {
        var p = st.p, phi = 2 * Math.PI * turns * Math.sqrt(p), rr = (s * phi) / (2 * Math.PI);
        disc.style.clipPath = p >= 1 ? "none" : "circle(" + px(Math.min(Rd, rr + s)) + " at 50% 50%)";
        var on = p > 0.001 && p < 0.999 && rr < Rd;
        pen.style.visibility = on ? "inherit" : "hidden";
        pen.style.transform = "translate(" + px(dcx + rr * Math.cos(phi)) + "," + px(dcy + rr * Math.sin(phi)) + ")";
      };
      setP();
      // equal line length a moment: the radius grows as the square root of time, as a pen at an even speed draws
      tl.to(st, { p: 1, duration: k === 0 ? 0.45 : 1.25, ease: "none", immediateRender: false, onUpdate: setP }, k === 0 ? 0 : t0);
      if (ring) { if (k === 0) ring.style.opacity = "1"; else tl.to(ring, { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, t0 + 1.05); }
      // the push into the spiral while it is read: the rings open up toward abstraction
      tl.fromTo(cv, { scale: 1 }, { scale: photo ? 1.12 : 1.05, duration: Math.max(0.6, tEnd + (tNext != null ? 1.3 : 0) - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      // words: shown from just after the pen starts until the next beat starts
      var words = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 5, opacity: k === 0 ? 1 : 0 });
      if (k > 0) tl.to(words, { opacity: 1, duration: 0.35, ease: "power2.out", immediateRender: false }, t0 + 0.3);
      if (tNext != null) tl.set(words, { opacity: 0 }, tNext);
      if (kick && photo) {
        var KB = L.kick, kc = div(words, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start" });
        var kt = div(kc, { position: "relative", color: P.accent, fontSize: px(Math.max(28, Math.min(KB.h * 0.8, 3 * u))) }, "groovekick");
        kt.textContent = kick;
      }
      if (!photo && line) {
        var lr = 0.5 * Math.min(L.stBox.w, L.stBox.h * 1.25), lx = L.stBox.x + L.stBox.w / 2, ly = L.stBox.y + L.stBox.h / 2;
        div(words, { left: px(lx - lr), top: px(ly - lr), width: px(2 * lr), height: px(2 * lr), borderRadius: "50%", background: P.paper, boxShadow: "0 0 0 " + px(Math.max(2, 0.28 * u)) + " " + P.accent + ", 0 0 0 " + px(1.6 * u) + " " + P.paper });
      }
      if (line) {
        var TB = photo ? L.line : label(L.stBox), al = L.tall || L.stack || !photo ? "center" : "left";
        var lb = div(words, { left: px(TB.x), top: px(TB.y), width: px(TB.w), height: px(TB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start" });
        var fs = fit(line, TB.w, TB.h, (photo ? (L.tall || L.stack ? 7.2 : 6.4) : 12) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: al, padding: "0" }, "grooveline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); Object.assign(c.style, { color: P.accent, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > TB.h || tx.scrollWidth > TB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (!photo) tl.fromTo(lb, { scale: 1 }, { scale: 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
  }

  G.PulseGroove = { build: build, label: label, palette: palette, layout: layout, grooveDist: grooveDist, halfWidth: halfWidth, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseGroove;
})(typeof window !== "undefined" ? window : globalThis);
