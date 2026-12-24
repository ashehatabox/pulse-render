/*
 * Pulse Look part "sumi" (Video styles plan section 6.3, anime grammars: "dry ink print (rough black brush on bare
 * paper + one red, 12 fps; one take, the ink breaks into fine strokes at the edges)" [andyhan.ai, grafikcem], run free
 * as a photo treatment; after the general craft of ink-brush painting on a hanging scroll, ideas only; every stroke
 * computed by us in canvas from the owner's photo).
 *
 * data.lookWorld = "sumi" (set by a Look's `world: "sumi"`, e.g. look.dry-ink). The whole video is ONE hanging scroll on
 * the brand's dark wall: a silk mount (the brand's darkest tone), a bare sheet of paper (its light tone, fibres), wooden
 * rollers top and bottom. Each photo beat the owner's photo (cover crop at the focus) is painted once at build in black
 * ink only: thick ink where it is dark, a grey wash in the middle tones, bare paper where it is light, and where the ink
 * thins the brush runs DRY: the edges break into fine streaks along one brush direction (long anisotropic noise). It goes
 * on in four broad brush strokes, one after another (stepped at 12 a second). The one red: a square seal stamped beside
 * the painting with the brand's initial, and the *emphasis* word. Every cut a new sheet UNROLLS from the top roller over
 * the last one (a roller travelling down with the edge); no dissolve. Words-only beats: the line in ink inside one grey
 * brush circle. 9:16: kicker, painting and line inside 288-1248 px; square: painting on top, words under it; wide:
 * painting left, words right. Deterministic: a fixed hash for every streak and fibre; plain seekable tweens.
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

  /** Paper, ink, red, mount and wall colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) > lum(k) ? g : k;
    var paper = mixH(light, "#efe6d2", 0.6); for (var p = 0; p < 6 && lum(paper) < 0.68; p++) paper = mixH(paper, "#fffaf0", 0.3);
    var ink = mixH("#15120f", dark, 0.12); for (var i = 0; i < 6 && con(ink, paper) < 10; i++) ink = mixH(ink, "#000000", 0.3);
    var red = mixH("#c0321c", a, 0.25); for (var j = 0; j < 12 && con(red, paper) < 4.5; j++) red = mixH(red, "#5a0a00", 0.15);
    var mount = mixH(mixH(dark, "#2b2a26", 0.35), "#000000", 0.1);
    return { paper: paper, fibre: mixH(paper, "#8a7a60", 0.25), ink: ink, wash: mixH(ink, paper, 0.55), red: red, mount: mount, mountHi: mixH(mount, "#ffffff", 0.08), wall: mixH(dark, "#000000", 0.35), wood: mixH("#4a2e1a", dark, 0.3), kick: mixH(ink, paper, 0.3) };
  }

  /** The scroll's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.scroll = { x: 0.05 * W, y: 0.095 * H, w: 0.9 * W, h: 0.71 * H };
      L.kick = { x: 0.2 * W, y: 0.152 * H, w: 0.6 * W, h: 0.03 * H };
      L.pic = { x: 0.1 * W, y: 0.19 * H, w: 0.8 * W, h: 0.34 * H };
      L.line = { x: 0.09 * W, y: 0.545 * H, w: 0.82 * W, h: 0.1 * H };
      L.stLine = { x: 0.12 * W, y: 0.3 * H, w: 0.76 * W, h: 0.3 * H };
    } else if (W < H * 1.3) {
      L.scroll = { x: 0.06 * W, y: 0.035 * H, w: 0.88 * W, h: 0.93 * H };
      L.kick = { x: 0.2 * W, y: 0.1 * H, w: 0.6 * W, h: 0.045 * H };
      L.pic = { x: 0.12 * W, y: 0.155 * H, w: 0.76 * W, h: 0.48 * H };
      L.line = { x: 0.1 * W, y: 0.655 * H, w: 0.8 * W, h: 0.24 * H };
      L.stLine = { x: 0.14 * W, y: 0.22 * H, w: 0.72 * W, h: 0.56 * H };
      L.stack = true;
    } else {
      L.scroll = { x: 0.04 * W, y: 0.05 * H, w: 0.92 * W, h: 0.9 * H };
      L.pic = { x: 0.08 * W, y: 0.13 * H, w: 0.48 * W, h: 0.74 * H };
      L.kick = { x: 0.61 * W, y: 0.27 * H, w: 0.3 * W, h: 0.06 * H };
      L.line = { x: 0.61 * W, y: 0.35 * H, w: 0.31 * W, h: 0.4 * H };
      L.stLine = { x: 0.14 * W, y: 0.22 * H, w: 0.72 * W, h: 0.56 * H };
    }
    var m = (tall ? 0.035 : 0.04) * Math.min(L.scroll.w, L.scroll.h);
    L.sheet = { x: L.scroll.x + m, y: L.scroll.y + m * 1.6, w: L.scroll.w - 2 * m, h: L.scroll.h - 3.2 * m };
    return L;
  }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y, s) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  /** The dry brush's streaks at a pixel: long along the brush direction `a`, fine across it. Pure (tests). */
  function streak(x, y, a, s) {
    var ca = Math.cos(a), sa = Math.sin(a), along = x * ca + y * sa, across = -x * sa + y * ca;
    return 0.65 * noise(along * 0.012, across * 0.45, s) + 0.35 * noise(along * 0.03, across * 1.1, s + 1);
  }
  /** Ink cover (0..1) from the ink's darkness d (0..1) and the streak: solid, dry-broken, wash or bare. Pure (tests). */
  function ink(d, st, fine) {
    var f = d + 0.42 * (st - 0.5) + 0.06 * (fine - 0.5);
    if (f > 0.66) return 0.96;
    if (f > 0.56) return 0.96 * (st > 0.52 ? 1 : 0.18);
    if (f > 0.34) return 0.3 + 0.08 * (fine - 0.5);
    return 0;
  }
  /** Light levels (0..1) to ink darkness, stretched between the 3rd and 97th percentiles. Pure (tests). */
  function darkness(vals) {
    var s = Array.from(vals).sort(function (a, b) { return a - b; }), lo = s[Math.floor(s.length * 0.03)], hi = s[Math.floor(s.length * 0.97)], span = Math.max(1e-6, hi - lo);
    return Array.from(vals).map(function (v) { return clamp(1 - (v - lo) / span, 0, 1); });
  }
  /** The four brush strokes: when each starts and how long it takes after the sheet is up. Pure (tests). */
  function strokes(first) { return first ? [-0.6, -0.45, -0.3, 0.02].map(function (t, i) { return { at: t, dur: i === 3 ? 0.25 : 0.2 }; }) : [-1.0, -0.82, 0.0, 0.18].map(function (t) { return { at: t, dur: 0.2 }; }); }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.18)));
    return best;
  }

  /** The bare paper with fibres, painted once. */
  function paintPaper(cv, P, seed) {
    var ctx = cv.getContext("2d"), w = cv.width, h = cv.height;
    ctx.fillStyle = P.paper; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = P.fibre; ctx.lineCap = "round";
    var n = Math.round(w * h / 900);
    for (var i = 0; i < n; i++) {
      var x = hash(i, 1, seed) * w, y = hash(i, 2, seed) * h, a = hash(i, 3, seed) * Math.PI, l = 4 + 14 * hash(i, 4, seed);
      ctx.globalAlpha = 0.12 + 0.22 * hash(i, 5, seed); ctx.lineWidth = 0.6 + 0.8 * hash(i, 6, seed);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5 - 2, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** The photo in ink into four stroke bands (each band its own canvas). */
  function paintInk(bands, img, P, fx, fy, seed, ang) {
    try {
      var w = bands[0].width, h = bands[0].height;
      if (!img.naturalWidth) return false;
      var sw = 150, sh = Math.max(40, Math.round(sw * h / w));
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(sw / iw, sh / ih), cw = sw / s, ch = sh / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      sc.filter = "blur(1.1px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, sw, sh); sc.filter = "none";
      var d = sc.getImageData(0, 0, sw, sh).data, V = new Float32Array(sw * sh);
      for (var p = 0; p < sw * sh; p++) V[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      var D = darkness(V), K = rgb(P.ink), ims = bands.map(function (c) { return c.getContext("2d").createImageData(w, h); });
      var ca = Math.cos(ang), sa = Math.sin(ang), acrossMin = Math.min(0, -w * sa) + Math.min(0, h * ca), acrossMax = Math.max(0, -w * sa) + Math.max(0, h * ca), span = acrossMax - acrossMin;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var gx = clamp(x / w * sw - 0.5, 0, sw - 1.001), gy = clamp(y / h * sh - 0.5, 0, sh - 1.001), ix = Math.floor(gx), iy = Math.floor(gy), tx = gx - ix, ty = gy - iy;
        var dv = (D[iy * sw + ix] * (1 - tx) + D[iy * sw + ix + 1] * tx) * (1 - ty) + (D[(iy + 1) * sw + ix] * (1 - tx) + D[(iy + 1) * sw + ix + 1] * tx) * ty;
        // a soft bare border: the painting fades into the paper towards its edges (ragged by the streaks)
        var ex = Math.min(x, w - x) / (0.1 * w), ey = Math.min(y, h - y) / (0.1 * h), st = streak(x, y, ang, seed), edge = clamp(Math.min(ex, ey) + 0.6 * (st - 0.5), 0, 1);
        var cover = ink(dv * (0.35 + 0.65 * edge), st, hash(x, y, seed));
        if (cover <= 0) continue;
        var across = -x * sa + y * ca, band = clamp(Math.floor((across - acrossMin) / span * 4), 0, 3), o = (y * w + x) * 4, O = ims[band].data;
        O[o] = K[0]; O[o + 1] = K[1]; O[o + 2] = K[2]; O[o + 3] = Math.round(255 * cover);
      }
      bands.forEach(function (c, q) { c.getContext("2d").putImageData(ims[q], 0, 0); });
      return { acrossMin: acrossMin, span: span };
    } catch (e) { return false; }
  }

  /** Clip for band q of 4 at brush progress p: a rotated strip filled along the brush direction. Pure (tests). */
  function bandClip(q, p, w, h, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang), acrossMin = Math.min(0, -w * sa) + Math.min(0, h * ca), acrossMax = Math.max(0, -w * sa) + Math.max(0, h * ca), span = acrossMax - acrossMin;
    var alongMin = Math.min(0, w * ca) + Math.min(0, h * sa), alongMax = Math.max(0, w * ca) + Math.max(0, h * sa);
    var v0 = acrossMin + span * q / 4 - 2, v1 = acrossMin + span * (q + 1) / 4 + 2, a0 = alongMin - 2, a1 = alongMin + (alongMax - alongMin + 4) * p;
    var pt = function (al, ac) { return [al * ca - ac * sa, al * sa + ac * ca]; };
    return [pt(a0, v0), pt(a1, v0), pt(a1, v1), pt(a0, v1)];
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), SC = L.scroll, SH = L.sheet;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "radial-gradient(120% 90% at 50% 35%, " + mixH(P.wall, "#ffffff", 0.07) + ", " + P.wall + ")" }, "sumifx");
    host.setAttribute("data-why", "the whole video on one hanging scroll; each photo painted in black ink with a dry brush, one red seal, and every cut a new sheet unrolling from the top");
    // the silk mount and its shadow on the wall
    var mount = div(host, { left: px(SC.x), top: px(SC.y), width: px(SC.w), height: px(SC.h), background: "linear-gradient(90deg, " + P.mount + ", " + P.mountHi + " 50%, " + P.mount + ")", boxShadow: "0 " + px(1.2 * u) + " " + px(3 * u) + " rgba(0,0,0,0.5)", zIndex: 1 });
    mount.setAttribute("data-why", "the scroll's silk mount in the brand's darkest tone");
    var roller = function (y, z) {
      var r = div(host, { left: px(SC.x - 1.6 * u), top: px(y - 1.1 * u), width: px(SC.w + 3.2 * u), height: px(2.2 * u), borderRadius: px(1.1 * u), zIndex: z, background: "linear-gradient(180deg, " + mixH(P.wood, "#ffffff", 0.25) + ", " + P.wood + " 55%, " + mixH(P.wood, "#000000", 0.4) + ")", boxShadow: "0 " + px(0.4 * u) + " " + px(0.8 * u) + " rgba(0,0,0,0.45)" });
      [0, 1].forEach(function (s) { div(r, { left: s ? "auto" : px(-0.6 * u), right: s ? px(-0.6 * u) : "auto", top: px(-0.3 * u), width: px(1.6 * u), height: px(2.8 * u), borderRadius: px(0.5 * u), background: mixH(P.wood, "#000000", 0.35) }); });
      return r;
    };
    roller(SC.y, 80); roller(SC.y + SC.h, 80);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var initial = String((S.brand && S.brand.name) || "").replace(/^the\s+/i, "").trim().charAt(0).toUpperCase();
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var sheet = div(host, { left: px(SH.x), top: px(SH.y), width: px(SH.w), height: px(SH.h), zIndex: 2 + k, overflow: "hidden" });
      sheet.setAttribute("data-why", "one sheet of the scroll; it unrolls from the top at its cut");
      var pc = document.createElement("canvas"); pc.width = Math.round(SH.w); pc.height = Math.round(SH.h); Object.assign(pc.style, { position: "absolute", left: "0", top: "0", width: px(SH.w), height: px(SH.h) }); sheet.appendChild(pc);
      paintPaper(pc, P, 5 + k);
      var rx = function (b2) { return { x: b2.x - SH.x, y: b2.y - SH.y, w: b2.w, h: b2.h }; };
      if (tNext != null) tl.set(sheet, { visibility: "hidden" }, tNext + 0.03);
      if (k > 0) {
        // unroll: the sheet is revealed downward from the top roller; a roller travels down with its edge
        var st = { p: 0 }, mover = roller(SH.y, 70 + k); mover.style.visibility = "hidden";
        sheet.style.clipPath = "inset(0 0 100% 0)";
        tl.to(st, { p: 1, duration: 0.62, ease: "power2.inOut", immediateRender: false, onUpdate: function () {
          sheet.style.clipPath = st.p >= 1 ? "none" : "inset(0 0 " + ((1 - st.p) * 100).toFixed(2) + "% 0)";
          mover.style.visibility = st.p > 0 && st.p < 1 ? "visible" : "hidden";
          mover.style.transform = "translateY(" + px(st.p * SH.h) + ")";
        } }, t0 - 0.62);
      }
      var a0 = k === 0 ? 0.02 : t0;
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var FB = rx(L.pic), fw = Math.round(FB.w), fh = Math.round(FB.h), ang = (k % 2 ? 0.42 : -0.36);
        var box = div(sheet, { left: px(FB.x), top: px(FB.y), width: px(fw), height: px(fh), zIndex: 3, transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
        var bands = [0, 1, 2, 3].map(function () { var c = document.createElement("canvas"); c.width = fw; c.height = fh; Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(fw), height: px(fh) }); box.appendChild(c); return c; });
        var img = el("bi" + i);
        (function (bands, img, fx, fy, seed, ang) {
          var go = function () { paintInk(bands, img, P, fx, fy, seed, ang); };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(bands, img, fx, fy, 7 + k * 13, ang);
        // four brush strokes, each filled along the brush direction on 12 steps a second
        strokes(k === 0).forEach(function (S2, q) {
          var c = bands[q], pr = { p: 0 }, poly = function (p) { return "polygon(" + bandClip(q, p, fw, fh, ang).map(function (v) { return px(v[0]) + " " + px(v[1]); }).join(",") + ")"; };
          var at = (k === 0 ? 0 : t0) + S2.at;
          if (at + S2.dur <= 0 && k === 0) { c.style.clipPath = "none"; return; }
          c.style.clipPath = poly(0);
          tl.to(pr, { p: 1, duration: S2.dur, ease: "steps(" + Math.max(2, Math.round(S2.dur * 12)) + ")", immediateRender: false, onUpdate: function () { c.style.clipPath = pr.p >= 1 ? "none" : poly(pr.p); } }, k === 0 ? Math.max(0, at) : at);
          if (at < 0) { pr.p = clamp(-at / S2.dur, 0, 1); c.style.clipPath = poly(pr.p); }
        });
        // the ink is looked at closer (a slow push about the focus)
        tl.fromTo(box, { scale: 1 }, { scale: 1.04, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        // the one red: a square seal with the brand's initial, stamped beside the painting
        if (initial) {
          var sz = Math.max(6.4 * u, 0.11 * Math.min(fw, fh)), seal = div(sheet, { left: px(FB.x + FB.w - sz * 0.9), top: px(FB.y + FB.h - sz * 0.75), width: px(sz), height: px(sz), zIndex: 6, background: P.red, borderRadius: px(0.12 * sz), display: "flex", alignItems: "center", justifyContent: "center", color: P.paper, fontSize: px(sz * 0.62), boxShadow: "inset 0 0 0 " + px(0.07 * sz) + " " + P.red + ", inset 0 0 0 " + px(0.11 * sz) + " " + P.paper, transform: "rotate(" + (k % 2 ? 3 : -2) + "deg)" }, "sumiseal");
          seal.textContent = initial; seal.setAttribute("data-why", "the one red: the brand's initial on a square seal");
          if (k > 0) { gsap.set(seal, { opacity: 0 }); tl.fromTo(seal, { opacity: 1, scale: 1.25 }, { scale: 1, duration: 0.16, ease: "steps(2)", immediateRender: false }, t0 + 0.45); }
        }
      } else {
        // words only: one grey brush circle (an open ring) drawn behind the line
        var SB = rx(L.stLine), r = Math.min(SB.w, SB.h) * 0.62, sv = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        sv.setAttribute("viewBox", "0 0 200 200"); Object.assign(sv.style, { position: "absolute", left: px(SB.x + SB.w / 2 - r), top: px(SB.y + SB.h / 2 - r), width: px(2 * r), height: px(2 * r), zIndex: 3, overflow: "visible" });
        var pa = document.createElementNS("http://www.w3.org/2000/svg", "path"); pa.setAttribute("d", "M 150 40 A 72 72 0 1 0 172 92");
        pa.setAttribute("fill", "none"); pa.setAttribute("stroke", P.wash); pa.setAttribute("stroke-width", "15"); pa.setAttribute("stroke-linecap", "round"); pa.setAttribute("opacity", "0.55");
        sv.appendChild(pa); sheet.appendChild(sv);
        pa.setAttribute("stroke-dasharray", "420"); pa.setAttribute("stroke-dashoffset", k === 0 ? "0" : "420");
        if (k > 0) tl.to(pa, { attr: { "stroke-dashoffset": 0 }, duration: 0.5, ease: "steps(6)", immediateRender: false }, t0 + 0.05);
        tl.fromTo(sv, { rotation: 0 }, { rotation: 6, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0, transformOrigin: "50% 50%" }, t0);
      }
      if (kick && photo) {
        var KB = rx(L.kick), kc = div(sheet, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start", zIndex: 5 });
        var kt = div(kc, { color: P.kick, fontSize: px(Math.max(28, Math.min(KB.h * 0.72, 3.1 * u))) }, "sumikick");
        kt.textContent = kick;
              }
      if (line) {
        var LB = rx(photo ? L.line : L.stLine), al = L.tall || L.stack || !photo ? "center" : "left";
        var lb = div(sheet, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 5 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall || L.stack ? 7 : 6) : 10.5) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: al }, "sumiline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.red; c.style.whiteSpace = "nowrap"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
                tl.fromTo(lb, { scale: 1 }, { scale: photo ? 1.02 : 1.05, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
    });
  }

  G.PulseSumi = { build: build, palette: palette, layout: layout, hash: hash, streak: streak, ink: ink, darkness: darkness, strokes: strokes, bandClip: bandClip, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSumi;
})(typeof window !== "undefined" ? window : globalThis);
