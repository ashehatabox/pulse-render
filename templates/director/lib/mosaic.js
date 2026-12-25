/*
 * Pulse Look part "mosaic" (Video styles plan section 6.3, photo treatments: "mosaic (Voronoi tiles)" [PPPP]; ideas only,
 * every tile drawn by us in canvas, colours from the owner's photo and the brand).
 *
 * data.lookWorld = "mosaic" (set by a Look's `world: "mosaic"`, e.g. look.mosaic). The whole video is ONE tiled wall:
 * a field of small irregular stone tiles in the brand's darkest tone, laid in courses on a grout bed (painted ONCE into
 * a canvas at build). Each beat is one picture SET INTO the wall: the owner's photo painted once as a mosaic of
 * irregular four-sided tesserae (each tile one colour, the photo's own colour under it, softly posterised, with a bevel
 * light on its upper-left edges), framed by two rows of tiles in the brand's accent and light tones. The tiles are SET
 * in small clusters outward from the focus point (the setting bed shows first, cluster by cluster the picture appears);
 * at the cut the clusters are LIFTED again in a sweep from the left, leaving the bed for the next picture. The line is
 * cut into a smooth marble plaque (light stone, dark serif, the *emphasis* in the accent darkened to read), the kicker on
 * a small accent tile chip. Slow push on the picture while it is read. Words-only beats: a large plaque in the middle.
 * 9:16: kicker, picture-top words and plaque inside the 288-1248 px band. Deterministic: seeded tiles, the timeline only.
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

  /** Wall, grout, frame tiles, plaque and words from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c06a3a");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var field = mixH(dark, "#141210", 0.35);
    var grout = mixH(field, "#a39d92", 0.42);
    var plaque = mixH(light, "#efe8dc", 0.5);
    var ink = mixH(dark, "#000000", 0.55);
    for (var i = 0; i < 8 && con(ink, plaque) < 9; i++) ink = mixH(ink, "#000000", 0.3);
    var em = a;
    for (var j = 0; j < 14 && con(em, plaque) < 4.5; j++) em = mixH(em, "#000000", 0.12);
    var tile = a;
    for (var q = 0; q < 10 && con(tile, field) < 3; q++) tile = mixH(tile, "#fff4e0", 0.15);
    var chipInk = con("#111111", tile) >= con("#fafafa", tile) ? mixH(dark, "#000000", 0.7) : "#fbf8f2";
    return { field: field, grout: grout, bed: mixH(grout, field, 0.35), frameA: tile, frameB: mixH(light, "#d8d0c0", 0.4), plaque: plaque, vein: mixH(plaque, grout, 0.22), ink: ink, em: em, chip: tile, chipInk: chipInk };
  }

  /** The wall's parts in pixels. 9:16: kicker and plaque inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100;
    var L = { tall: tall, u: u, tile: Math.max(9, Math.round(Math.min(W, H) / 66)) };
    if (tall) {
      L.kick = { x: 0.08 * W, y: 0.158 * H, w: 0.84 * W, h: 0.032 * H };
      L.panel = { x: 0.08 * W, y: 0.2 * H, w: 0.84 * W, h: 0.33 * H };
      L.plaque = { x: 0.08 * W, y: 0.55 * H, w: 0.84 * W, h: 0.095 * H };
      L.stPlaque = { x: 0.08 * W, y: 0.3 * H, w: 0.84 * W, h: 0.28 * H };
    } else {
      var pw = 0.46 * W;
      L.panel = { x: 0.06 * W, y: 0.09 * H, w: pw, h: 0.82 * H };
      L.kick = { x: 0.06 * W + pw + 0.04 * W, y: 0.24 * H, w: W - 0.16 * W - pw, h: 0.06 * H };
      L.plaque = { x: 0.06 * W + pw + 0.04 * W, y: 0.33 * H, w: W - 0.16 * W - pw, h: 0.42 * H };
      L.stPlaque = { x: 0.12 * W, y: 0.24 * H, w: 0.76 * W, h: 0.52 * H };
    }
    return L;
  }

  /** Irregular tesserae over a w x h area: a jittered grid, each tile its four corners pulled in by the grout. Each tile
   * {c: [cx, cy], p: [[x, y] x4], i, j}. Pure (tests). */
  function tiles(w, h, t, seed, groutShare) {
    var R = rng(seed), cols = Math.ceil(w / t) + 1, rows = Math.ceil(h / t) + 1, jit = 0.22 * t, pts = [], out = [];
    var gs = groutShare == null ? 0.13 : groutShare;
    for (var j = 0; j <= rows; j++) { pts.push([]); for (var i = 0; i <= cols; i++) { var edge = i === 0 || j === 0 || i === cols || j === rows; pts[j].push([i * t + (edge ? 0 : (R() - 0.5) * 2 * jit), j * t + (edge ? 0 : (R() - 0.5) * 2 * jit)]); } }
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var q = [pts[y][x], pts[y][x + 1], pts[y + 1][x + 1], pts[y + 1][x]];
      var cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      if (cx > w + t * 0.5 || cy > h + t * 0.5) continue;
      out.push({ c: [cx, cy], i: x, j: y, p: q.map(function (v) { return [v[0] + (cx - v[0]) * gs * 2, v[1] + (cy - v[1]) * gs * 2]; }) });
    }
    return out;
  }

  /** The setting order of the clusters (cx, cy in cluster cells): outward from the focus, with a seeded wobble. Returns
   * an array of delays in [0, 1]. Pure (tests). */
  function setOrder(cols, rows, fx, fy, seed) {
    var R = rng(seed), d = [], mx = 0;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) { var v = Math.hypot((x + 0.5) / cols - fx, ((y + 0.5) / rows - fy) * rows / cols) + R() * 0.12; d.push(v); mx = Math.max(mx, v); }
    return d.map(function (v) { return mx ? v / mx : 0; });
  }

  /** Font size for the plaque line (serif, about 0.56 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.57), h / (n * 1.2)));
    return best;
  }

  function polyPath(ctx, p, ox, oy) { ctx.beginPath(); ctx.moveTo(p[0][0] + ox, p[0][1] + oy); for (var k = 1; k < 4; k++) ctx.lineTo(p[k][0] + ox, p[k][1] + oy); ctx.closePath(); }
  function bevel(ctx, p, ox, oy, lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.beginPath(); ctx.moveTo(p[3][0] + ox, p[3][1] + oy); ctx.lineTo(p[0][0] + ox, p[0][1] + oy); ctx.lineTo(p[1][0] + ox, p[1][1] + oy); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.moveTo(p[1][0] + ox, p[1][1] + oy); ctx.lineTo(p[2][0] + ox, p[2][1] + oy); ctx.lineTo(p[3][0] + ox, p[3][1] + oy); ctx.stroke();
  }

  /** The field: the whole wall painted once (no picture needed). */
  function paintField(cv, P, t, seed) {
    try {
      var ctx = cv.getContext("2d"); if (!ctx) return false;
      var w = cv.width, h = cv.height, R = rng(seed), base = rgb(P.field);
      ctx.fillStyle = P.grout; ctx.fillRect(0, 0, w, h);
      tiles(w, h, t * 1.9, seed, 0.09).forEach(function (tt) {
        var v = (R() - 0.5) * 30, warm = R() * 8;
        ctx.fillStyle = "rgb(" + Math.round(base[0] + v + warm) + "," + Math.round(base[1] + v) + "," + Math.round(base[2] + v - warm) + ")";
        polyPath(ctx, tt.p, 0, 0); ctx.fill(); bevel(ctx, tt.p, 0, 0, Math.max(1.5, t * 0.12));
      });
      return true;
    } catch (e) { return false; }
  }

  /** The picture: the photo (cover-cropped at the focus) painted ONCE as tesserae, inside two frame rows. */
  function paintPicture(cv, img, P, t, fx, fy, seed) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
      if (!ctx || !img.naturalWidth) return false;
      var cols = Math.ceil(w / t) + 1, rows = Math.ceil(h / t) + 1;
      var sm = document.createElement("canvas"); sm.width = cols * 2; sm.height = rows * 2;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight;
      var s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
      var sx = Math.max(0, Math.min(iw - sw, fx * iw - sw / 2)), sy = Math.max(0, Math.min(ih - sh, fy * ih - sh / 2));
      sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = "high";
      sc.drawImage(img, sx, sy, sw, sh, 0, 0, (w / t) * 2, (h / t) * 2);
      var d = sc.getImageData(0, 0, sm.width, sm.height).data, R = rng(seed);
      var A = rgb(P.frameA), Bf = rgb(P.frameB);
      ctx.fillStyle = P.grout; ctx.fillRect(0, 0, w, h);
      var lv = 14, qz = function (v) { return Math.round(v / (255 / lv)) * (255 / lv); };
      tiles(w, h, t, seed).forEach(function (tt) {
        var ring = Math.min(tt.i, tt.j, Math.ceil(w / t) - 1 - tt.i, Math.ceil(h / t) - 1 - tt.j), c;
        if (ring <= 0) c = A; else if (ring === 1) c = Bf;
        else {
          var X = Math.max(0, Math.min(sm.width - 1, Math.floor(tt.c[0] / t * 2))), Y = Math.max(0, Math.min(sm.height - 1, Math.floor(tt.c[1] / t * 2))), o = (Y * sm.width + X) * 4;
          var v = (R() - 0.5) * 16;
          // a little more colour than the photo, like glass and stone
          var r = d[o], g = d[o + 1], b = d[o + 2], m = (r + g + b) / 3;
          c = [qz(m + (r - m) * 1.25) + v, qz(m + (g - m) * 1.25) + v, qz(m + (b - m) * 1.25) + v];
        }
        ctx.fillStyle = "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")";
        polyPath(ctx, tt.p, 0, 0); ctx.fill(); bevel(ctx, tt.p, 0, 0, Math.max(1, t * 0.08));
      });
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), T = L.tile;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.field }, "mosaicfx");
    host.setAttribute("data-why", "the whole video is one tiled wall; each beat a picture set into it tile by tile");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);

    // the wall: one canvas, painted once
    var fc = document.createElement("canvas"); fc.width = Math.round(W); fc.height = Math.round(H);
    Object.assign(fc.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) });
    host.appendChild(fc); paintField(fc, P, T, 5);
    // one fixed soft light from the upper left over the wall (a radial pool, no full-frame linear gradient)
    div(host, { left: px(-0.2 * W), top: px(-0.15 * H), width: px(0.9 * W), height: px(0.7 * H), borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,240,215,0.16), rgba(0,0,0,0))", zIndex: 1 });

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4 });
      grp.setAttribute("data-why", "one picture set into the wall; its tiles are set outward from the focus and lifted at the cut");
      if (k > 0) gsap.set(grp, { opacity: 0 });
      if (k > 0) tl.set(grp, { opacity: 1 }, t0 - 0.36);
      if (tNext != null) tl.set(grp, { opacity: 0 }, tNext);
      var inAt = k === 0 ? 0 : t0 - 0.36;
      var revealEnd = inAt + 0.95;

      if (photo) {
        var PN = L.panel, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var img = el("bi" + i), src = img.getAttribute("src");
        var pane = div(grp, { left: px(PN.x), top: px(PN.y), width: px(PN.w), height: px(PN.h), overflow: "hidden", background: P.bed, boxShadow: "0 0 0 " + px(0.25 * T) + " " + P.grout });
        var inner = div(pane, { left: 0, top: 0, width: px(PN.w), height: px(PN.h), transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
        var fb = div(inner, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.2) contrast(1.1)" });
        var cv = document.createElement("canvas"); cv.width = Math.round(PN.w); cv.height = Math.round(PN.h);
        Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(PN.w), height: px(PN.h), display: "none" });
        inner.appendChild(cv);
        (function (cv, img, fb, fx, fy, seed) {
          var go = function () { if (paintPicture(cv, img, P, T, fx, fy, seed)) { cv.style.display = "block"; fb.style.display = "none"; } };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, img, fb, fx, fy, 31 + i * 7);
        tl.fromTo(inner, { scale: 1 }, { scale: 1.035, duration: Math.max(0.8, tEnd - t0 + 0.5), ease: "none", immediateRender: false }, t0);
        // the setting bed: clusters of 3 x 3 tiles, set outward from the focus, lifted in a sweep from the left
        var bedBg = "repeating-linear-gradient(0deg, " + P.grout + " 0 " + px(0.14 * T) + ", transparent " + px(0.14 * T) + " " + px(T) + "), repeating-linear-gradient(90deg, " + P.grout + " 0 " + px(0.14 * T) + ", " + P.bed + " " + px(0.14 * T) + " " + px(T) + ")";
        var cs = T * 3, cc = Math.ceil(PN.w / cs), cr = Math.ceil(PN.h / cs), ord = setOrder(cc, cr, fx, fy, 50 + i);
        for (var y = 0; y < cr; y++) for (var x = 0; x < cc; x++) {
          var cl = div(pane, { left: px(x * cs), top: px(y * cs), width: px(cs + 0.5), height: px(cs + 0.5), background: bedBg, zIndex: 2 });
          var at = inAt + 0.03 + Math.pow(ord[y * cc + x], 0.55) * 0.62;
          if (k === 0) gsap.set(cl, { visibility: "hidden" }); else tl.set(cl, { visibility: "hidden" }, Math.round(at * 15) / 15);
          if (tNext != null) tl.set(cl, { visibility: "visible" }, Math.round((tNext - 0.68 + (x / cc) * 0.3 + (y % 2) * 0.03) * 15) / 15);
        }
      }

      // the kicker on an accent tile chip
      if (kick && photo) {
        var kc = div(grp, { left: px(L.kick.x), top: px(L.kick.y), height: px(L.kick.h), display: "flex", alignItems: "center", padding: "0 " + px(1.6 * u), background: P.chip, color: P.chipInk, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.6, 3 * u))), boxShadow: "0 0 0 " + px(0.2 * T) + " " + P.grout + ", inset 0 " + px(0.25 * u) + " 0 rgba(255,255,255,0.25)" }, "mosaickick");
        kc.textContent = kick;
        if (k > 0) { gsap.set(kc, { opacity: 0 }); tl.to(kc, { opacity: 1, duration: 0.3, ease: "power1.out", immediateRender: false }, revealEnd - 0.4); }
        if (tNext != null) tl.to(kc, { opacity: 0, duration: 0.25, ease: "power2.in" }, tNext - 0.62);
      }
      // the plaque: smooth light stone with fine veins, the line cut into it in dark serif
      var LB = photo ? L.plaque : L.stPlaque;
      if (line) {
        var pl = div(grp, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), background: P.plaque, boxShadow: "0 0 0 " + px(0.3 * T) + " " + P.grout + ", 0 0 0 " + px(1.3 * T) + " " + P.frameA + ", 0 0 0 " + px(1.55 * T) + " " + P.grout + ", inset 0 " + px(0.4 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.18)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" });
        div(pl, { left: px(-0.1 * LB.w), top: px(0.3 * LB.h), width: px(1.2 * LB.w), height: px(Math.max(1.5, 0.18 * u)), background: P.vein, transform: "rotate(-4deg)", opacity: 0.7 });
        div(pl, { left: px(0.2 * LB.w), top: px(0.75 * LB.h), width: px(0.9 * LB.w), height: px(Math.max(1, 0.12 * u)), background: P.vein, transform: "rotate(3deg)", opacity: 0.5 });
        var pad = 0.05 * Math.min(LB.w, LB.h * 3);
        var fs = fit(line, LB.w - 2 * pad, LB.h - 2 * pad * 0.6, (photo ? (L.tall ? 6.4 : 6.6) : 9) * u, photo ? (L.tall ? 2 : 4) : 4);
        var tx = div(pl, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: "center", padding: "0 " + px(pad), textShadow: "0 1px 0 rgba(255,255,255,0.45)" }, "mosaicline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.em; c.style.fontStyle = "italic"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h - pad || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (k > 0) {
          gsap.set(tx, { opacity: 0, y: 0.6 * u });
          tl.to(tx, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, inAt + 0.06);
          gsap.set(pl, { opacity: 0 });
          tl.to(pl, { opacity: 1, duration: 0.25, ease: "power1.out", immediateRender: false }, inAt);
        }
        if (tNext != null) tl.to(tx, { opacity: 0, duration: 0.25, ease: "power2.in" }, tNext - 0.62);
          if (!(shown[k + 1] !== undefined && line && (isPhoto(shown[k + 1]) === photo))) tl.to(pl, { opacity: 0, duration: 0.3, ease: "power2.in" }, tNext - 0.6);
      }
    });
  }

  G.PulseMosaic = { build: build, palette: palette, layout: layout, tiles: tiles, setOrder: setOrder, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseMosaic;
})(typeof window !== "undefined" ? window : globalThis);
