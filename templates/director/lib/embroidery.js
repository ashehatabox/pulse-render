/*
 * Pulse Look part "hoop" (Video styles plan section 6.3, photo treatments: "embroidery (stitches on linen, hoop)"
 * [PPPP]; ideas only, every stitch drawn by us in canvas, colours from the owner's photo and the brand).
 *
 * data.lookWorld = "hoop" (set by a Look's `world: "hoop"`, e.g. look.embroidery). The whole video is ONE piece of
 * linen (a fine plain weave in a light tone from the brand, painted once into a canvas). Each beat a round wooden
 * EMBROIDERY HOOP (two rings, grain, a brass screw at the top, a soft shadow on the cloth) holds the owner's photo
 * worked in CROSS-STITCH: painted once into a canvas as a regular grid of X stitches (each cell the photo's own colour,
 * posterised to 7 levels a channel like a thread chart, two crossing strokes with a light sheen on the top stroke and
 * the linen showing between the arms). The stitching is SEWN row by row from the top (stepped bands, a needle with its
 * thread running back and forth along the working row), then the hoop holds with a slow breath. The CUT: the hoop is
 * slid off to the left with a little turn and the next one slides in from the right onto fresh linen; its rows are sewn
 * once it lands. The line is sewn onto a cotton TAPE label below the hoop (dark thread serif >= 9:1, a running-stitch
 * border in the accent thread, the *emphasis* in accent thread with a satin bar under it); the kicker on a small woven
 * tag. Words-only beats: a large tape label in the middle of the cloth. Square/wide: the hoop left, words right.
 * 9:16: kicker, hoop and tape inside 288-1248 px. Deterministic: seeded weave, the timeline only.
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

  /** Linen, wood, tape, threads from the brand. The cloth is always light. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c06a3a");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var linen = mixH(light, "#e6dcc8", 0.6);
    for (var z = 0; z < 8 && lum(linen) < 0.62; z++) linen = mixH(linen, "#efe7d6", 0.5);
    var tape = mixH(linen, "#fbf8f1", 0.7);
    var thread = mixH(dark, "#1d1a16", 0.4);
    for (var i = 0; i < 10 && con(thread, tape) < 9; i++) thread = mixH(thread, "#000000", 0.25);
    var em = a;
    for (var j = 0; j < 16 && con(em, tape) < 4.5; j++) em = mixH(em, "#000000", 0.12);
    var tag = a;
    var tagInk = con("#111111", tag) >= con("#fafafa", tag) ? mixH(dark, "#000000", 0.7) : "#fbf8f2";
    for (var q = 0; q < 10 && con(tagInk, tag) < 4.5; q++) tag = tagInk === "#fbf8f2" ? mixH(tag, "#000000", 0.12) : mixH(tag, "#ffffff", 0.12);
    return { linen: linen, weave: mixH(linen, "#7b6f5a", 0.22), slub: mixH(linen, "#fffaf0", 0.5), wood: "#c99a62", woodDark: "#9a6c3d", brass: "#c8a64a", tape: tape, thread: thread, em: em, tag: tag, tagInk: tagInk, shadow: "rgba(60,45,25,0.28)" };
  }

  /** The cloth's parts in pixels. 9:16: kicker, hoop and tape inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      var d = 0.62 * W;
      L.hoop = { x: (W - d) / 2, y: 0.19 * H, w: d, h: d };
      L.tape = { x: 0.07 * W, y: 0.562 * H, w: 0.86 * W, h: 0.086 * H };
      L.stTape = { x: 0.08 * W, y: 0.3 * H, w: 0.84 * W, h: 0.28 * H };
    } else if (W < 1.3 * H) {
      var ds = 0.6 * H;
      L.hoop = { x: (W - ds) / 2, y: 0.075 * H, w: ds, h: ds };
      L.tape = { x: 0.08 * W, y: 0.745 * H, w: 0.84 * W, h: 0.17 * H };
      L.stTape = { x: 0.1 * W, y: 0.26 * H, w: 0.8 * W, h: 0.48 * H };
    } else {
      var dd = 0.82 * H;
      L.hoop = { x: 0.05 * W, y: (H - dd) / 2, w: dd, h: dd };
      var rx = 0.05 * W + dd + 0.05 * W, rw = W - rx - 0.05 * W;
      L.tape = { x: rx, y: 0.33 * H, w: rw, h: 0.4 * H };
      L.stTape = { x: 0.12 * W, y: 0.26 * H, w: 0.76 * W, h: 0.48 * H };
    }
    // the kicker tag is sewn onto the tape's top edge, at its left
    var kh = Math.max(0.026 * H, 4.6 * u);
    L.kick = { x: L.tape.x + 2.2 * u, y: L.tape.y - 0.62 * kh, w: L.tape.w - 4.4 * u, h: kh };
    L.cell = Math.max(8, Math.round(L.hoop.w / 62));
    return L;
  }

  /** The stitch grid inside a circle of diameter D: cells {i, j} whose centre is inside the stitched round. Pure. */
  function cells(D, c) {
    var n = Math.floor(D / c), r = D / 2 - c * 1.6, out = [], off = (D - n * c) / 2;
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var cx = off + (i + 0.5) * c - D / 2, cy = off + (j + 0.5) * c - D / 2;
      if (cx * cx + cy * cy <= r * r) out.push({ i: i, j: j, x: off + i * c, y: off + j * c });
    }
    return out;
  }

  /** Where the needle is while rows are sewn: progress p in [0, 1] over `bands` rows across width w (a zigzag along
   * each row, the row's edge stepping down). Pure (tests). */
  function needleAt(p, bands, w, h) {
    var q = Math.max(0, Math.min(1, p)) * bands, row = Math.min(bands - 1, Math.floor(q)), f = q - row;
    var x = row % 2 === 0 ? f * w : (1 - f) * w;
    return { x: x, y: ((row + 1) / bands) * h, row: row };
  }

  /** Font size for the sewn line (serif, about 0.56 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.57), h / (n * 1.24)));
    return best;
  }

  /** The cloth: a plain weave painted once (warp and weft lines with seeded thickness, a few slubs). */
  function paintLinen(cv, P, seed, pitch) {
    try {
      var ctx = cv.getContext("2d"); if (!ctx) return false;
      var w = cv.width, h = cv.height, R = rng(seed), p = pitch || 4;
      ctx.fillStyle = P.linen; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = P.weave;
      for (var x = 0; x < w; x += p) { ctx.globalAlpha = 0.18 + R() * 0.2; ctx.lineWidth = 0.6 + R() * 0.9; ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke(); }
      for (var y = 0; y < h; y += p) { ctx.globalAlpha = 0.18 + R() * 0.2; ctx.lineWidth = 0.6 + R() * 0.9; ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke(); }
      ctx.strokeStyle = P.slub; ctx.lineCap = "round";
      for (var s = 0; s < (w * h) / 9000; s++) {
        ctx.globalAlpha = 0.35 + R() * 0.3; ctx.lineWidth = 1.4 + R() * 1.6;
        var sx = R() * w, sy = Math.round(R() * h / p) * p + 0.5, len = 8 + R() * 30;
        ctx.beginPath(); if (R() < 0.5) { ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy); } else { ctx.moveTo(Math.round(sx / p) * p + 0.5, sy); ctx.lineTo(Math.round(sx / p) * p + 0.5, sy + len); } ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return true;
    } catch (e) { return false; }
  }

  /** The stitched picture: linen inside the round, then one X per cell in the photo's own (charted) colour. */
  function paintStitches(cv, img, P, c, fx, fy, seed) {
    try {
      var D = cv.width, ctx = cv.getContext("2d");
      if (!ctx || !img.naturalWidth) return false;
      paintLinen(cv, P, seed + 3, Math.max(3, Math.round(c / 3)));
      var n = Math.floor(D / c), sm = document.createElement("canvas"); sm.width = n; sm.height = n;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(D / iw, D / ih), sw = D / s, sh = D / s;
      var sx = Math.max(0, Math.min(iw - sw, fx * iw - sw / 2)), sy = Math.max(0, Math.min(ih - sh, fy * ih - sh / 2));
      sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = "high";
      sc.filter = "saturate(1.4) contrast(1.15)"; sc.drawImage(img, sx, sy, sw, sh, 0, 0, n, n); sc.filter = "none";
      var d = sc.getImageData(0, 0, n, n).data, R = rng(seed), lv = 7, st = 255 / (lv - 1), qz = function (v) { return Math.round(v / st) * st; };
      ctx.lineCap = "round";
      var lw = c * 0.38, m = c * 0.14;
      cells(D, c).forEach(function (q) {
        var o = (q.j * n + q.i) * 4, col = [qz(d[o]), qz(d[o + 1]), qz(d[o + 2])];
        var v = (R() - 0.5) * 10, f = function (k) { return "rgb(" + Math.round(Math.max(0, Math.min(255, col[0] * k + v))) + "," + Math.round(Math.max(0, Math.min(255, col[1] * k + v))) + "," + Math.round(Math.max(0, Math.min(255, col[2] * k + v))) + ")"; };
        var x0 = q.x + m, y0 = q.y + m, x1 = q.x + c - m, y1 = q.y + c - m;
        // under stroke (/), a little darker
        ctx.lineWidth = lw; ctx.strokeStyle = f(0.82); ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x1, y0); ctx.stroke();
        // top stroke (\) with its sheen and a shade line under it
        ctx.lineWidth = lw * 1.05; ctx.strokeStyle = "rgba(40,28,15,0.28)"; ctx.beginPath(); ctx.moveTo(x0 + 0.6, y0 + 1.2); ctx.lineTo(x1 + 0.6, y1 + 1.2); ctx.stroke();
        ctx.lineWidth = lw; ctx.strokeStyle = f(1); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.lineWidth = lw * 0.32; ctx.strokeStyle = "rgba(255,255,255,0.2)"; ctx.beginPath(); ctx.moveTo(x0 + lw * 0.15, y0 - lw * 0.15); ctx.lineTo(x1 - lw * 0.1, y1 - lw * 0.35); ctx.stroke();
      });
      return true;
    } catch (e) { return false; }
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), C = L.cell;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.linen }, "hoopfx");
    host.setAttribute("data-why", "the whole video is one piece of linen; each beat the photo worked in cross-stitch in a wooden hoop, sewn row by row");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var cloth = document.createElement("canvas"); cloth.width = Math.round(W); cloth.height = Math.round(H);
    Object.assign(cloth.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) });
    host.appendChild(cloth); paintLinen(cloth, P, 5, 4);
    // one soft window light from the upper left (a radial pool)
    div(host, { left: px(-0.25 * W), top: px(-0.2 * H), width: px(1.0 * W), height: px(0.8 * H), borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,250,235,0.35), rgba(255,250,235,0))", zIndex: 1 });
    var HP = L.hoop, D = HP.w, ring = Math.max(10, 0.045 * D);

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var prevPhoto = k > 0 && isPhoto(shown[k - 1]);
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4 });
      grp.setAttribute("data-why", "one hoop: slid in onto fresh linen, the photo sewn in cross-stitch row by row, slid off at the cut");
      var inAt = k === 0 ? 0 : t0 - 0.3;
      if (k > 0) { gsap.set(grp, { opacity: 0 }); tl.set(grp, { opacity: 1 }, inAt); }
      if (tNext != null) tl.set(grp, { opacity: 0 }, tNext + 0.2);

      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var hoop = div(grp, { left: px(HP.x), top: px(HP.y), width: px(D), height: px(D), zIndex: 3 });
        // shadow of the hoop on the cloth
        div(hoop, { left: px(-0.01 * D), top: px(0.02 * D), width: px(1.04 * D), height: px(1.04 * D), borderRadius: "50%", boxShadow: "0 " + px(0.012 * D) + " " + px(0.04 * D) + " " + P.shadow });
        // the taut cloth inside with the stitched picture
        var disc = div(hoop, { left: 0, top: 0, width: px(D), height: px(D), borderRadius: "50%", overflow: "hidden", background: P.linen });
        var breath = div(disc, { left: 0, top: 0, width: px(D), height: px(D), transformOrigin: "50% 50%" });
        var bare = document.createElement("canvas"); bare.width = Math.round(D); bare.height = Math.round(D);
        Object.assign(bare.style, { position: "absolute", left: "0", top: "0", width: px(D), height: px(D) });
        breath.appendChild(bare); paintLinen(bare, P, 13 + i, Math.max(3, Math.round(C / 3)));
        var sew = div(breath, { left: 0, top: 0, width: px(D), height: px(D) });
        var img = el("bi" + i), src = img.getAttribute("src");
        var fb = div(sew, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.2) contrast(1.05)" });
        var cv = document.createElement("canvas"); cv.width = Math.round(D); cv.height = Math.round(D);
        Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(D), height: px(D), display: "none" });
        sew.appendChild(cv);
        (function (cv, img, fb, fx, fy, seed) {
          var go = function () { if (paintStitches(cv, img, P, C, fx, fy, seed)) { cv.style.display = "block"; fb.style.display = "none"; } };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, img, fb, fx, fy, 41 + i * 5);
        // the inner and outer wooden rings and the brass screw
        div(hoop, { left: px(-ring * 0.15), top: px(-ring * 0.15), width: px(D + ring * 0.3), height: px(D + ring * 0.3), borderRadius: "50%", boxSizing: "border-box", border: px(ring * 0.55) + " solid " + P.woodDark, opacity: 0.85 });
        div(hoop, { left: px(-ring), top: px(-ring), width: px(D + 2 * ring), height: px(D + 2 * ring), borderRadius: "50%", boxSizing: "border-box", border: px(ring) + " solid " + P.wood, background: "transparent", boxShadow: "inset 0 0 0 " + px(ring * 0.18) + " rgba(255,235,200,0.35), 0 0 0 " + px(ring * 0.12) + " " + P.woodDark + ", inset 0 " + px(ring * 0.3) + " " + px(ring * 0.5) + " rgba(0,0,0,0.18)" });
        div(hoop, { left: px(-ring), top: px(-ring), width: px(D + 2 * ring), height: px(D + 2 * ring), borderRadius: "50%", background: "repeating-conic-gradient(from 7deg, rgba(110,70,30,0.0) 0deg 5deg, rgba(110,70,30,0.22) 5deg 6deg, rgba(110,70,30,0.0) 6deg 13deg)", WebkitMask: "radial-gradient(closest-side, transparent " + px(D / 2 - 0.5) + ", #000 " + px(D / 2) + ")", mask: "radial-gradient(closest-side, transparent " + px(D / 2 - 0.5) + ", #000 " + px(D / 2) + ")" });
        var screw = div(hoop, { left: px(D / 2 - 0.07 * D), top: px(-ring * 2.1), width: px(0.14 * D), height: px(ring * 1.5), borderRadius: px(ring * 0.35), background: "linear-gradient(180deg, " + mixH(P.brass, "#ffffff", 0.35) + ", " + P.brass + " 45%, " + mixH(P.brass, "#000000", 0.35) + ")", boxShadow: "0 " + px(ring * 0.15) + " " + px(ring * 0.3) + " " + P.shadow });
        div(screw, { left: px(0.14 * D * 0.42), top: px(-ring * 0.9), width: px(0.14 * D * 0.16), height: px(ring * 1.1), borderRadius: px(ring * 0.2), background: "linear-gradient(90deg, " + mixH(P.brass, "#000000", 0.25) + ", " + mixH(P.brass, "#ffffff", 0.3) + ", " + mixH(P.brass, "#000000", 0.25) + ")" });
        // the needle and its thread over the working row
        var needle = div(hoop, { left: 0, top: 0, width: px(0.13 * D), height: px(0.05 * D), zIndex: 6 });
        needle.innerHTML = '<svg width="100%" height="100%" viewBox="0 0 130 50" style="overflow:visible"><path d="M 2 25 C 40 40, 80 0, 128 22" stroke="' + P.em + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M 0 25 L 70 21 Q 78 25 70 29 Z" fill="#cfd3d6" stroke="#6b7075" stroke-width="1.2"/><ellipse cx="62" cy="25" rx="5" ry="1.4" fill="#5a5f63"/></svg>';
        var bands = 14, sewIn = k === 0 ? 0.05 : t0 - 0.05, sewDur = k === 0 ? 0.75 : 0.85, p0 = k === 0 ? 0.55 : 0;
        var npos = function (p) { var q = needleAt(p, bands, D * 0.84, D); return { x: q.x + D * 0.08 - 0.06 * D, y: q.y - 0.025 * D }; };
        var start = npos(p0);
        gsap.set(sew, { clipPath: "inset(0% 0% " + ((1 - p0) * 100).toFixed(2) + "% 0%)" });
        tl.to(sew, { clipPath: "inset(0% 0% 0% 0%)", duration: sewDur, ease: "steps(" + Math.round(bands * (1 - p0)) + ")", immediateRender: false }, sewIn);
        gsap.set(needle, { x: start.x, y: start.y, opacity: 1 });
        var prox = { p: p0 };
        tl.to(prox, { p: 1, duration: sewDur, ease: "none", immediateRender: false, onUpdate: function () { var q = npos(prox.p); gsap.set(needle, { x: q.x, y: q.y, rotation: -12 + 24 * ((Math.floor(prox.p * bands) % 2)) }); } }, sewIn);
        tl.to(needle, { opacity: 0, x: "+=" + px(0.1 * D), y: "-=" + px(0.12 * D), duration: 0.35, ease: "power2.in" }, sewIn + sewDur + 0.05);
        // a slow breath of the hoop while it is read
        tl.fromTo(breath, { scale: 1 }, { scale: 1.025, duration: Math.max(0.8, tEnd - t0 + 0.4), ease: "none", immediateRender: false }, t0);
        // the slide: in from the right onto fresh linen, off to the left at the cut
        if (k > 0) {
          gsap.set(hoop, { x: prevPhoto ? 1.15 * W : 0, rotation: prevPhoto ? 7 : 0, opacity: prevPhoto ? 1 : 0 });
          if (prevPhoto) tl.to(hoop, { x: 0, rotation: 0, duration: 0.55, ease: "power3.out", immediateRender: false }, t0 - 0.3);
          else tl.to(hoop, { opacity: 1, duration: 0.4, ease: "power1.out", immediateRender: false }, t0 - 0.3);
        }
        if (tNext != null) {
          if (isPhoto(shown[k + 1])) tl.to(hoop, { x: -1.15 * W, rotation: -8, duration: 0.42, ease: "power2.in" }, tNext - 0.36);
          else tl.to(hoop, { opacity: 0, duration: 0.3, ease: "power2.in" }, tNext - 0.3);
        }
      }

      // the kicker on a small woven tag with stitched ends
      if (kick && photo) {
        var kc = div(grp, { left: px(L.kick.x), top: px(L.kick.y), height: px(L.kick.h), display: "flex", alignItems: "center", padding: "0 " + px(2 * u), background: P.tag, color: P.tagInk, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.58, 3 * u))), outline: px(Math.max(2, 0.28 * u)) + " dashed " + P.tagInk, outlineOffset: px(-0.6 * u), boxShadow: "0 " + px(0.3 * u) + " " + px(0.6 * u) + " " + P.shadow, zIndex: 7 }, "hoopkick");
        kc.textContent = kick;
        if (k > 0) { gsap.set(kc, { opacity: 0, y: -0.6 * u }); tl.to(kc, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", immediateRender: false }, t0 + 0.05); }
        if (tNext != null) tl.to(kc, { opacity: 0, duration: 0.22, ease: "power2.in" }, tNext - 0.36);
      }
      // the cotton tape with the line sewn on it
      var LB = photo ? L.tape : L.stTape;
      if (line) {
        var tape = div(grp, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), background: P.tape, display: "flex", alignItems: "center", justifyContent: "center", outline: px(Math.max(2.5, 0.32 * u)) + " dashed " + P.em, outlineOffset: px(-1.3 * u), boxShadow: "0 " + px(0.35 * u) + " " + px(0.9 * u) + " " + P.shadow + ", inset 0 0 0 " + px(0.25 * u) + " rgba(0,0,0,0.04)", zIndex: 5 });
        gsap.set(tape, { rotation: k % 2 ? 0.6 : -0.6 });
        var pad = 2.6 * u;
        var fs = fit(line, LB.w - 2 * pad, LB.h - 2 * pad * 0.5, (photo ? (L.tall ? 7.2 : 6.6) : 9) * u, photo ? (L.tall ? 2 : 4) : 4);
        var tx = div(tape, { position: "relative", fontSize: px(fs), color: P.thread, textAlign: "center", padding: "0 " + px(pad) }, "hoopline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.em; c.style.fontStyle = "italic"; c.style.whiteSpace = "nowrap"; c.style.backgroundImage = "linear-gradient(" + P.em + ", " + P.em + ")"; c.style.backgroundSize = "100% 0.12em"; c.style.backgroundRepeat = "no-repeat"; c.style.backgroundPosition = "0 96%"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h - pad || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (k > 0) {
          gsap.set(tape, { opacity: 0, y: 0.8 * u });
          tl.to(tape, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", immediateRender: false }, t0 - 0.05);
        }
        if (tNext != null) tl.to(tape, { opacity: 0, duration: 0.25, ease: "power2.in" }, tNext - 0.36);
      }
    });
  }

  G.PulseHoop = { build: build, palette: palette, layout: layout, cells: cells, needleAt: needleAt, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseHoop;
})(typeof window !== "undefined" ? window : globalThis);
