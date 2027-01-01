/*
 * Pulse Look part "cave" (Video styles plan section 6.3: "Cave painting ... ochre on rock with firelight" [QQQQ]; ideas
 * only, every stroke computed by us in canvas from the owner's photo; colours from the photo's values and the brand).
 *
 * data.lookWorld = "cave" (set by a Look's `world: "cave"`, e.g. look.cave-painting). The whole video is ONE long
 * limestone wall (a seamless tile painted once: fractal stone, cracks, bumps lit from the fire side, the brand's
 * light tone pulled toward warm stone) that the camera TRUCKS along: each beat's painting sits one frame further down
 * the wall, so at every cut the camera slides on to the next one and the old paintings stay where they were made.
 * Each photo beat the owner's photo is painted ONCE into two canvases: a charcoal OUTLINE (Sobel of the photo's light,
 * thick and broken by stone noise) and the PIGMENT (value only, posterised into yellow ochre, red ochre and charcoal,
 * the lightest parts left as bare rock; pigment density patchy from the stone; an irregular, fading edge — never a
 * frame). Both multiply onto the rock. Laid in the order it is made: the outline is drawn on left to right (stepped
 * inset clip, 0.45 s), then the pigment is BLOWN on from the focus point (a stepped circle clip, 0.5 s). One FIRE
 * lights the whole wall: a warm pool and a dark falloff whose strength flickers on seeded steps 12 times a second
 * (one stepped clock, so a seek gives the same frame). The line is drawn in charcoal on the lit stone (>= 7:1), the
 * *emphasis* over a red-ochre smear (charcoal on it >= 4.5:1); the kicker in spaced red-ochre-dark capitals.
 * Words-only beats: large charcoal lettering with three ochre dabs. 9:16: kicker, painting and line inside 288-1248 px;
 * square/wide: painting left, words right. Deterministic: seeded noise, the timeline only.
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
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function hash(n) { var s = (Math.imul(n | 0, 2654435761) ^ 0x9e3779b9) >>> 0; s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0; return ((s ^ (s >>> 16)) >>> 0) / 4294967296; }

  /** Value noise, periodic in x with period `px` cells (so the wall tile repeats without a seam). Pure (tests). */
  function noise(period, rows, seed) {
    var g = [], R = rng(seed);
    for (var j = 0; j <= rows; j++) { g.push([]); for (var i = 0; i < period; i++) g[j].push(R()); }
    var at = function (i, j) { return g[Math.max(0, Math.min(rows, j))][((i % period) + period) % period]; };
    var sm = function (t) { return t * t * (3 - 2 * t); };
    return function (x, y) { // x, y in cells
      var i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
      var a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  }

  /** The fire's strength at time t (0.82-1.0), on steps of 1/12 s, the same for the same t. Pure (tests). */
  function fireAt(t) {
    var k = Math.floor(Math.max(0, t) * 12), a = hash(k + 7), b = hash(Math.floor(k / 3) + 101);
    return 0.82 + 0.1 * a + 0.08 * b;
  }

  /** Stone, pigments, words from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c06a3a");
    var light = lum(g) >= lum(k) ? g : k;
    var stone = mixH(light, "#c9ab84", 0.72);
    for (var z = 0; z < 10 && lum(stone) < 0.36; z++) stone = mixH(stone, "#e2cfae", 0.3);
    for (var y = 0; y < 10 && lum(stone) > 0.5; y++) stone = mixH(stone, "#8a6a48", 0.15);
    var red = mixH(a, "#9c3b22", 0.62), yellow = mixH(a, "#c98a2e", 0.55);
    var coal = "#1c1410";
    var kick = mixH(red, "#000000", 0.25);
    for (var q = 0; q < 12 && con(kick, stone) < 6.5; q++) kick = mixH(kick, "#000000", 0.15); // the stone behind it is darker than `stone` away from the fire: 4.5 here came out under 3 in a wide frame
    var smear = mixH(red, stone, 0.2);
    for (var s = 0; s < 12 && con(coal, smear) < 4.5; s++) smear = mixH(smear, "#e8c9a0", 0.15);
    return { stone: stone, stoneDark: mixH(stone, "#3a2a1c", 0.55), stoneLit: mixH(stone, "#fff1d8", 0.45), red: red, yellow: yellow, coal: coal, kick: kick, smear: smear, glow: "rgba(255,170,80,0.32)", dark: "rgba(22,12,6,0.82)" };
  }

  /** The wall's parts in pixels (one frame of wall per beat). Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.paint = { x: 0.03 * W, y: 0.19 * H, w: 0.94 * W, h: 0.37 * H };
      L.kick = { x: 0.08 * W, y: 0.153 * H, w: 0.84 * W, h: 0.034 * H };
      L.line = { x: 0.06 * W, y: 0.565 * H, w: 0.88 * W, h: 0.082 * H };
      L.stLine = { x: 0.08 * W, y: 0.3 * H, w: 0.84 * W, h: 0.26 * H };
    } else {
      L.paint = { x: 0.04 * W, y: 0.1 * H, w: 0.54 * W, h: 0.8 * H };
      L.kick = { x: 0.61 * W, y: 0.3 * H, w: 0.35 * W, h: 0.05 * H };
      L.line = { x: 0.61 * W, y: 0.37 * H, w: 0.35 * W, h: 0.36 * H };
      L.stLine = { x: 0.12 * W, y: 0.28 * H, w: 0.76 * W, h: 0.44 * H };
    }
    L.fire = tall ? { x: 0.42 * W, y: 0.45 * H } : { x: 0.62 * W, y: 0.55 * H };
    return L;
  }

  /** Font size (head font about 0.6 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.66), (w * n) / (chars * 0.6), h / (n * 1.2)));
    return best;
  }

  /** The wall tile: stone painted once at half size and scaled up (it repeats along x). */
  function paintWall(cv, P, seed) {
    try {
      var ctx = cv.getContext("2d"); if (!ctx) return false;
      var w = cv.width, h = cv.height, per = 9, rows = Math.max(4, Math.round(per * h / w));
      var n1 = noise(per, rows, seed), n2 = noise(per * 3, rows * 3, seed + 1), n3 = noise(per * 9, rows * 9, seed + 2), n4 = noise(per * 27, rows * 27, seed + 4), nc = noise(per * 2, rows * 2, seed + 3);
      var im = ctx.createImageData(w, h), d = im.data, base = rgb(P.stone), dk = rgb(P.stoneDark), lt = rgb(P.stoneLit);
      var R = rng(seed + 9);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var fx = x / w, fy = y / h;
        var v = 0.34 * n1(fx * per, fy * rows) + 0.3 * n2(fx * per * 3, fy * rows * 3) + 0.22 * n3(fx * per * 9, fy * rows * 9) + 0.14 * n4(fx * per * 27, fy * rows * 27);
        var vx = 0.34 * n1(fx * per + 0.05, fy * rows) + 0.3 * n2(fx * per * 3 + 0.15, fy * rows * 3) + 0.22 * n3(fx * per * 9 + 0.45, fy * rows * 9);
        var shade = (vx - v) * 6; // bumps lit from the right-ish
        var cv0 = Math.abs(nc(fx * per * 2, fy * rows * 2) - 0.5), crack = cv0 < 0.006 && n2(fx * per * 3 + 3, fy * rows * 3) > 0.55 ? 0.3 * (1 - cv0 / 0.006) : 0;
        var t = Math.max(-1, Math.min(1, (v - 0.5) * 1.6 + shade)) , o = (y * w + x) * 4, gr = (R() - 0.5) * 14;
        var c = t >= 0 ? [base[0] + (lt[0] - base[0]) * t, base[1] + (lt[1] - base[1]) * t, base[2] + (lt[2] - base[2]) * t] : [base[0] + (dk[0] - base[0]) * -t, base[1] + (dk[1] - base[1]) * -t, base[2] + (dk[2] - base[2]) * -t];
        var cr = 1 - crack;
        d[o] = c[0] * cr + gr; d[o + 1] = c[1] * cr + gr; d[o + 2] = c[2] * cr + gr; d[o + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** The painting: outline canvas and pigment canvas from the photo (cover crop at the focus). */
  function paintRock(line, fill, img, P, fx, fy, seed) {
    try {
      var w = fill.width, h = fill.height, lc = line.getContext("2d"), fc = fill.getContext("2d");
      if (!lc || !fc || !img.naturalWidth) return false;
      var sw = Math.max(64, Math.round(w / 3)), sh = Math.max(64, Math.round(h / 3));
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(sw / iw, sh / ih), cw = sw / s, ch = sh / s;
      var sx = Math.max(0, Math.min(iw - cw, fx * iw - cw / 2)), sy = Math.max(0, Math.min(ih - ch, fy * ih - ch / 2));
      sc.filter = "blur(1.2px) contrast(1.15)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, sw, sh); sc.filter = "none";
      var src = sc.getImageData(0, 0, sw, sh).data, V = new Float32Array(sw * sh), hist = [];
      for (var p = 0; p < sw * sh; p++) { V[p] = (0.3 * src[p * 4] + 0.59 * src[p * 4 + 1] + 0.11 * src[p * 4 + 2]) / 255; if (p % 7 === 0) hist.push(V[p]); }
      hist.sort(function (a, b) { return a - b; });
      var q = function (f) { return hist[Math.min(hist.length - 1, Math.floor(f * hist.length))]; };
      var t1 = q(0.16), t2 = q(0.42), t3 = q(0.7); // charcoal | red | yellow | bare rock
      var nz = noise(16, Math.max(4, Math.round(16 * sh / sw)), seed), ne = noise(5, Math.max(2, Math.round(5 * sh / sw)), seed + 5);
      var fl = sc.createImageData(sw, sh), ld = sc.createImageData(sw, sh), F = fl.data, LD = ld.data;
      var cR = rgb(P.red), cY = rgb(P.yellow), cC = rgb(P.coal);
      for (var y = 1; y < sh - 1; y++) for (var x = 1; x < sw - 1; x++) {
        var i = y * sw + x, v = V[i], u = x / sw, vv = y / sh;
        // the painting fades out at an irregular edge, never a frame
        var ex = Math.min(u, 1 - u), ey = Math.min(vv, 1 - vv), e = Math.min(ex * 1.25, ey) + (ne(u * 5, vv * 5 * sh / sw) - 0.5) * 0.12;
        var edge = Math.max(0, Math.min(1, (e - 0.02) / 0.14));
        var dens = (0.62 + 0.38 * nz(u * 16, vv * 16 * sh / sw)) * edge, o = i * 4, c = null, a = 0;
        if (v < t1) { c = cC; a = 0.92; } else if (v < t2) { c = cR; a = 0.88; } else if (v < t3) { c = cY; a = 0.72; }
        if (c) { F[o] = c[0]; F[o + 1] = c[1]; F[o + 2] = c[2]; F[o + 3] = Math.round(255 * a * dens); }
        var gx = V[i + 1] - V[i - 1] + 0.5 * (V[i + 1 - sw] - V[i - 1 - sw] + V[i + 1 + sw] - V[i - 1 + sw]);
        var gy = V[i + sw] - V[i - sw] + 0.5 * (V[i + sw - 1] - V[i - sw - 1] + V[i + sw + 1] - V[i - sw + 1]);
        var mag = Math.sqrt(gx * gx + gy * gy);
        if (mag > 0.32 && nz(u * 40, vv * 40) > 0.28) { LD[o] = cC[0]; LD[o + 1] = cC[1]; LD[o + 2] = cC[2]; LD[o + 3] = Math.round(255 * Math.min(1, (mag - 0.32) * 4 + 0.6) * edge); }
      }
      var tmp = document.createElement("canvas"); tmp.width = sw; tmp.height = sh; var tc = tmp.getContext("2d");
      tc.putImageData(fl, 0, 0); fc.imageSmoothingEnabled = true; fc.filter = "blur(" + Math.max(1, w / 500).toFixed(1) + "px)"; fc.drawImage(tmp, 0, 0, w, h); fc.filter = "none";
      tc.clearRect(0, 0, sw, sh); tc.putImageData(ld, 0, 0); lc.imageSmoothingEnabled = true; lc.filter = "blur(" + Math.max(0.8, w / 900).toFixed(1) + "px)"; lc.drawImage(tmp, 0, 0, w, h); lc.filter = "none";
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.stone }, "cavefx");
    host.setAttribute("data-why", "the whole video is one firelit limestone wall the camera trucks along; each beat the photo painted on it in ochre and charcoal");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    // the wall strip: one frame of wall per shown beat, a repeating tile painted once
    var strip = div(host, { left: 0, top: 0, width: px(W * Math.max(1, shown.length)), height: px(H), zIndex: 1 });
    var tile = document.createElement("canvas"); tile.width = Math.round(W / 2); tile.height = Math.round(H / 2);
    if (paintWall(tile, P, 17)) { try { strip.style.backgroundImage = "url(" + tile.toDataURL("image/jpeg", 0.9) + ")"; strip.style.backgroundSize = px(W) + " " + px(H); strip.style.backgroundRepeat = "repeat-x"; } catch (e) { /* plain stone */ } }
    // the fire: a warm pool and a dark falloff, flickering on steps (one clock)
    var glow = div(host, { left: px(L.fire.x - 1.1 * Math.max(W, H)), top: px(L.fire.y - 1.1 * Math.max(W, H)), width: px(2.2 * Math.max(W, H)), height: px(2.2 * Math.max(W, H)), borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,176,92,0.34), rgba(255,140,60,0.12) 45%, rgba(255,120,40,0) 70%)", mixBlendMode: "soft-light", zIndex: 5 });
    var dark = div(host, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse " + px(1.05 * W) + " " + px(0.95 * H) + " at " + px(L.fire.x) + " " + px(L.fire.y) + ", rgba(22,12,6,0) 30%, rgba(22,12,6,0.5) 66%, rgba(16,8,4,0.9) 100%)", zIndex: 6 });
    var fire = { t: 0 }, setFire = function () { var f = fireAt(fire.t); gsap.set(glow, { opacity: 0.7 + (f - 0.82) * 1.6 }); gsap.set(dark, { opacity: 1.55 - f }); };
    setFire();
    tl.to(fire, { t: endT + 3, duration: endT + 3, ease: "none", immediateRender: false, onUpdate: setFire }, 0);

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var ox = k * W; // this beat's frame of wall
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var PB = L.paint, pw = Math.round(PB.w), ph = Math.round(PB.h);
        var art = div(strip, { left: px(ox + PB.x), top: px(PB.y), width: px(pw), height: px(ph), zIndex: 2 });
        art.setAttribute("data-why", "the photo painted on the rock: charcoal outline first, then ochre pigment blown on from the focus point");
        var mkc = function () { var c = document.createElement("canvas"); c.width = pw; c.height = ph; Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(pw), height: px(ph), mixBlendMode: "multiply" }); return c; };
        var fillWrap = div(art, { left: 0, top: 0, width: px(pw), height: px(ph) }), lineWrap = div(art, { left: 0, top: 0, width: px(pw), height: px(ph) });
        var fc = mkc(), lc = mkc(); fillWrap.appendChild(fc); lineWrap.appendChild(lc);
        var img = el("bi" + i);
        // fallback until (or if) the painting can't be made: a sepia ghost of the photo, multiplied
        var fb = div(fillWrap, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) sepia(0.9) contrast(1.4)", mixBlendMode: "multiply", opacity: 0.7, borderRadius: "18%" });
        (function (lc, fc, img, fb, fx, fy, seed) {
          var go = function () { if (paintRock(lc, fc, img, P, fx, fy, seed)) fb.style.display = "none"; };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(lc, fc, img, fb, fx, fy, 31 + i * 7);
        var cxp = (0.5 + (fx - 0.5) * 0.4) * 100, cyp = (0.5 + (fy - 0.5) * 0.4) * 100, Rm = 1.05 * Math.hypot(pw, ph);
        var lIn = k === 0 ? 0 : t0 - 0.2, fIn = k === 0 ? 0.05 : t0 + 0.1, p0 = k === 0 ? 0.45 : 0;
        gsap.set(lineWrap, { clipPath: "inset(0% " + ((1 - p0) * 100).toFixed(1) + "% 0% 0%)" });
        tl.to(lineWrap, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "steps(10)", immediateRender: false }, lIn);
        var blow = { r: k === 0 ? 0.35 * Rm : 0 }, setBlow = function () { fillWrap.style.clipPath = "circle(" + blow.r.toFixed(1) + "px at " + cxp.toFixed(1) + "% " + cyp.toFixed(1) + "%)"; };
        setBlow();
        tl.to(blow, { r: Rm, duration: 0.5, ease: "steps(8)", immediateRender: false, onUpdate: setBlow }, fIn);
      }
      // words: on the lit stone of this beat's frame of wall (fixed to the frame, not the strip)
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 7 });
      if (k > 0) { gsap.set(grp, { opacity: 0 }); tl.to(grp, { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, t0 - 0.05); }
      if (tNext != null) tl.to(grp, { opacity: 0, duration: 0.25, ease: "power2.in" }, tNext - 0.42);
      if (kick && photo) {
        var kc = div(grp, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", color: P.kick, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.8, 4 * u))) }, "cavekick");
        kc.textContent = kick; for (var kq = 0; kq < 12 && kc.scrollWidth > L.kick.w + 1; kq++) { if (!kq) kc.style.letterSpacing = "0.06em"; else kc.style.fontSize = px(parseFloat(kc.style.fontSize) * 0.93); } // beside the picture there is room for about ten letters
      }
      if (line) {
        var LB = photo ? L.line : L.stLine;
        var box = div(grp, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: L.tall || !photo ? "center" : "flex-start" });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 7 : 7.4) : 11) * u, photo ? (L.tall ? 2 : 4) : 3);
        if (photo && L.tall) fs = Math.max(fs, Math.min(6.4 * u, LB.w / (String(line).replace(/\*/g, "").length * 0.33)));
        var tx = div(box, { position: "relative", fontSize: px(fs), color: P.coal, textAlign: L.tall || !photo ? "center" : "left", textShadow: "0 0 " + px(0.6 * u) + " rgba(255,236,205,0.35)" }, "caveline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) {
            var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.whiteSpace = "nowrap"; c.style.padding = "0 0.18em"; c.style.margin = "0 -0.06em"; c.style.borderRadius = "0.5em 0.3em 0.55em 0.25em";
            c.style.background = "radial-gradient(ellipse 60% 70% at 50% 55%, " + P.smear + " 62%, rgba(0,0,0,0) 100%)"; c.style.boxDecorationBreak = "clone";
            tx.appendChild(c);
          } else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (!photo) {
          [-1, 0, 1].forEach(function (d, j) { div(grp, { left: px(W / 2 + d * 7 * u - 1.6 * u), top: px(LB.y + LB.h + 2 * u + (j % 2) * u), width: px(3.2 * u), height: px(2.6 * u), borderRadius: "45% 55% 50% 40%", background: j === 1 ? P.yellow : P.red, mixBlendMode: "multiply", opacity: 0.85 }); });
        }
      }
      // the camera trucks along the wall to the next painting (centred on the cut)
      if (tNext != null) tl.to(strip, { x: -(k + 1) * W, duration: 0.7, ease: "power2.inOut" }, tNext - 0.45);
    });
  }

  G.PulseCave = { build: build, palette: palette, layout: layout, fit: fit, noise: noise, fireAt: fireAt };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseCave;
})(typeof window !== "undefined" ? window : globalThis);
