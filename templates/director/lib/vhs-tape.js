/*
 * Pulse Look part "vhs" (Video styles plan section 6.3, photo treatments: "retro VHS"; after the general look of a home
 * video tape played back on a VCR; nothing copied, no real brand, maker or format mark, no dates).
 *
 * data.lookWorld = "vhs" (set by a Look's `world: "vhs"`, e.g. look.vhs-tape). The whole video plays as one home tape:
 * every photo full frame, painted once as a tape picture (soft 240-line luma, colour smeared sideways and shifted right of
 * the luma, lifted blacks, a faint warm cast toward the brand accent, a little line noise), under fixed scanlines, a
 * head-switching tear along the bottom edge and a tracking band that drifts slowly up the picture. The picture jitters a
 * couple of pixels on seeded steps (12 a second). An on-screen display in a blocky mono face: "PLAY ▶" and a running tape
 * counter (the real elapsed time of the video, never a date), the kicker as a third OSD line; the line itself in a
 * camcorder title generator: upper case on a black box, the emphasis in the accent. Every cut is a REWIND: the OSD turns to
 * "◀◀ REW", the picture tears into sliding bands and skews, then the next shot comes in with "PLAY ▶". A words-only beat
 * is the VCR's BLUE SCREEN with the line in OSD type. Deterministic: pictures painted once with a fixed hash; jitter from
 * a fixed hash per step; plain tweens and sets.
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

  /** OSD, title box, blue screen and cast colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k;
    var box = "#060606", osd = "#f4f6ef";
    var emph = a; for (var e = 0; e < 14 && con(emph, box) < 5; e++) emph = mixH(emph, "#ffffff", 0.14);
    // the blue screen: a VCR blue leaned a little toward the brand's darkest tone
    var blue = mixH("#1c34c8", dark, 0.22); for (var q = 0; q < 8 && con(osd, blue) < 7; q++) blue = mixH(blue, "#000040", 0.2);
    var blueEm = emph; for (var m = 0; m < 14 && con(blueEm, blue) < 3.2; m++) blueEm = mixH(blueEm, "#ffffff", 0.15);
    return { box: box, osd: osd, emph: emph, blue: blue, blueEm: blueEm, cast: a };
  }

  /** The tape counter for a time in seconds: H:MM:SS. Pure (tests). */
  function counter(t) { t = Math.max(0, Math.floor(t)); var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); }

  /** Places in pixels. 9:16: the OSD and every word inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.osd = { x: 0.08 * W, y: 0.158 * H, fs: 5.2 * u };
      L.sp = { x: 0.92 * W, y: 0.158 * H };
      L.title = { cx: 0.5 * W, cy: 0.56 * H, w: 0.86 * W, h: 0.15 * H };
      L.blue = { cx: 0.5 * W, cy: 0.43 * H, w: 0.84 * W, h: 0.26 * H };
    } else {
      L.osd = { x: 0.06 * W, y: 0.06 * H, fs: 4.4 * u };
      L.sp = { x: 0.94 * W, y: 0.06 * H };
      L.title = { cx: 0.5 * W, cy: 0.8 * H, w: Math.min(0.86 * W, 1.5 * H), h: 0.2 * H };
      L.blue = { cx: 0.5 * W, cy: 0.52 * H, w: Math.min(0.84 * W, 1.4 * H), h: 0.4 * H };
    }
    return L;
  }

  /** Font size for the title within `lines` lines (mono caps ~0.62 em a character). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.66), (w * n) / (chars * 0.64), h / (n * 1.18)));
    return best;
  }

  /** The seeded jitter offset (x px) of step n. Pure (tests). */
  function jitter(n, u) { var r = hash(n, 41), big = hash(n, 77) > 0.93; return (r - 0.5) * (big ? 1.4 : 0.36) * u; }

  /** Paint one photo once as a tape picture. */
  function tape(img, W, H, fx, fy, P) {
    var lw = 360, lh = Math.round((lw * H) / W);
    var c = document.createElement("canvas"); c.width = lw; c.height = lh; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(lw / iw, lh / ih), sw = lw / k, sh = lh / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, lw, lh);
    var im = x.getImageData(0, 0, lw, lh), d = im.data, N = lw * lh, Y = new Float32Array(N), Cb = new Float32Array(N), Cr = new Float32Array(N);
    for (var p = 0; p < N; p++) { var r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2]; Y[p] = 0.299 * r + 0.587 * g + 0.114 * b; Cb[p] = b - Y[p]; Cr[p] = r - Y[p]; }
    // colour smeared sideways (a long box blur along each row) and shifted right of the luma
    var R = 7, SH = 4, cb2 = new Float32Array(N), cr2 = new Float32Array(N);
    for (var yy = 0; yy < lh; yy++) {
      for (var xx = 0; xx < lw; xx++) {
        var sb = 0, sr = 0, n = 0;
        for (var j = -R; j <= R; j++) { var xs = clamp(xx - SH + j, 0, lw - 1), q = yy * lw + xs; sb += Cb[q]; sr += Cr[q]; n++; }
        cb2[yy * lw + xx] = sb / n; cr2[yy * lw + xx] = sr / n;
      }
    }
    var A = rgb(P.cast);
    for (var q2 = 0; q2 < N; q2++) {
      var row = (q2 / lw) | 0, ln = (hash(row, 3) - 0.5) * 7 + (hash(q2, 9) - 0.5) * 6;
      var Yv = 16 + Y[q2] * 0.86 + ln; // lifted blacks, softer whites, a little noise
      var sat = 0.82;
      var rr = Yv + cr2[q2] * sat, bb = Yv + cb2[q2] * sat, gg = (Yv - 0.299 * rr - 0.114 * bb) / 0.587;
      // a faint warm cast toward the accent, strongest in the shadows
      var sh2 = 0.1 * (1 - Yv / 255);
      d[q2 * 4] = rr + (A[0] - rr) * sh2; d[q2 * 4 + 1] = gg + (A[1] - gg) * sh2; d[q2 * 4 + 2] = bb + (A[2] - bb) * sh2; d[q2 * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    // up to the frame with smoothing: the tape's soft picture
    var o = document.createElement("canvas"); o.width = Math.round(Math.min(1080, W)); o.height = Math.round((o.width * H) / W);
    var ox = o.getContext("2d"); ox.imageSmoothingEnabled = true; ox.drawImage(c, 0, 0, o.width, o.height);
    return o.toDataURL("image/jpeg", 0.86);
  }

  function noiseStrip(w, h, seed) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    try {
      var x = c.getContext("2d"), im = x.createImageData(w, h), d = im.data;
      for (var p = 0; p < w * h; p++) {
        var yy = (p / w) | 0, xx = p % w, streak = hash(yy, seed) > 0.6 ? 1 : 0.35;
        var v = hash(((xx / 6) | 0) + yy * 97, seed) * 255 * streak;
        d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v; d[p * 4 + 3] = Math.round(150 * streak * (0.3 + 0.7 * Math.sin((Math.PI * yy) / h)));
      }
      x.putImageData(im, 0, 0);
    } catch (e) { /* no noise */ }
    return c.toDataURL("image/png");
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "#050505" }, "vhsx");
    host.setAttribute("data-why", "the whole video plays as one home tape: soft smeared picture, scanlines, tracking noise, an on-screen display and a rewind at every cut");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the picture plane that jitters (all beat pictures live in it), and the fixed tape furniture over it
    var plane = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1 });
    plane.setAttribute("data-why", "the tape's time-base wobble: the picture slips a couple of pixels on seeded steps");
    for (var s = 0, n = 0; s < lastAt; s += 1 / 12, n++) tl.set(plane, { x: jitter(n, u) }, s);
    var scan = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, pointerEvents: "none", backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) " + px(Math.max(4, H / 360)) + ")" });
    scan.setAttribute("data-why", "fixed scanlines");
    var tear = div(host, { left: px(-2 * u), top: px(H - 0.028 * H), width: px(W + 4 * u), height: px(0.028 * H), zIndex: 3, backgroundImage: "url(" + noiseStrip(240, 20, 5) + ")", backgroundSize: "100% 100%", opacity: 0.85 });
    tear.setAttribute("data-why", "the head-switching tear along the bottom edge");
    for (var s2 = 0, n2 = 0; s2 < lastAt; s2 += 1 / 6, n2++) tl.set(tear, { x: (hash(n2, 13) - 0.5) * 3 * u }, s2);
    var band = div(host, { left: 0, top: 0, width: px(W), height: px(0.07 * H), zIndex: 3, backgroundImage: "url(" + noiseStrip(240, 24, 11) + ")", backgroundSize: "100% 100%", opacity: 0.42 });
    band.setAttribute("data-why", "a tracking band drifting slowly up the picture");
    tl.fromTo(band, { y: H }, { y: -0.08 * H, duration: Math.max(4, lastAt), ease: "none", immediateRender: true }, 0);
    // the OSD
    var osd = div(host, { left: px(L.osd.x), top: px(L.osd.y), zIndex: 8, color: P.osd, fontSize: px(L.osd.fs), lineHeight: 1.25, textShadow: "0.06em 0.06em 0 #000, -0.03em -0.03em 0 #000" }, "vhsosd");
    // every changing OSD word is its own span, shown by visibility sets (no text tweens)
    var swap = function (par) { var w = div(par, { position: "relative", height: "1.25em" }); return { add: function (txt, css) { var sp = div(w, Object.assign({ left: "-0.2em", top: 0, whiteSpace: "nowrap", visibility: "hidden", background: "rgba(0,0,0,0.5)", padding: "0 0.2em" }, css || {})); sp.textContent = txt; return sp; } }; };
    var modeRow = swap(osd), play = modeRow.add("PLAY \u25B6", { visibility: "visible" }), rew = modeRow.add("\u25C0\u25C0 REW");
    var ctrRow = swap(osd), ctrs = [];
    var kickRow = swap(osd);
    var spEl = div(host, { left: px(L.sp.x - 12 * u), top: px(L.sp.y), width: px(12 * u), textAlign: "right", zIndex: 8, color: P.osd, fontSize: px(L.osd.fs), textShadow: "0.06em 0.06em 0 #000" }, "vhsosd");
    spEl.textContent = "SP"; Object.assign(spEl.style, { width: "auto", left: "auto", right: px(W - L.sp.x), background: "rgba(0,0,0,0.5)", padding: "0 0.2em" });
    for (var c = 0; c < lastAt; c++) { var cs = ctrRow.add(counter(c), c === 0 ? { visibility: "visible" } : {}); ctrs.push(cs); if (c > 0) { tl.set(cs, { visibility: "visible" }, c); tl.set(ctrs[c - 1], { visibility: "hidden" }, c); } }
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(photo ? plane : host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: photo ? 2 + k : 1, visibility: k === 0 ? "visible" : "hidden", overflow: "hidden" });
      layer.setAttribute("data-why", photo ? "the shot played off the tape" : "the VCR's blue screen between shots, the line in OSD type");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.05);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.02);
      else tl.set(layer, { visibility: "hidden" }, lastAt);
      var hold = Math.max(0.8, tEnd - t0);
      if (kick) { var kEl = kickRow.add(kick.toUpperCase(), { color: P.emph, background: "rgba(0,0,0,0.62)", padding: "0 0.25em", marginLeft: "-0.25em", visibility: k === 0 ? "visible" : "hidden" }); if (k > 0) tl.set(kEl, { visibility: "visible" }, t0); tl.set(kEl, { visibility: "hidden" }, tNext != null ? tNext - 0.55 : lastAt); }
      if (photo) {
        var pic = div(layer, { left: 0, top: 0, width: px(W), height: px(H), backgroundSize: "cover", backgroundPosition: "50% 50%", backgroundColor: "#1a1a1a", transformOrigin: "50% 50%" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pic, img, fx, fy) { var go = function () { try { pic.style.backgroundImage = "url(" + tape(img, W, H, fx, fy, P) + ")"; } catch (e) { /* stays grey */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pic, img, fx, fy);
        pic.setAttribute("data-why", "a slow handheld push toward the product, the way a home camera creeps in");
        tl.fromTo(pic, { scale: 1.02, x: 0 }, { scale: 1.09, x: (k % 2 ? 1 : -1) * 1.2 * u, duration: hold, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        if (line) {
          var T = L.title, tb = div(layer, { left: px(T.cx - T.w / 2), top: px(T.cy - T.h / 2), width: px(T.w), height: px(T.h), display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9 });
          var tx = div(tb, { position: "relative", maxWidth: px(T.w), color: P.osd, textAlign: "center", padding: px(0.6 * u) + " " + px(1.4 * u), background: P.box, boxDecorationBreak: "clone" }, "vhstitle");
          var fs = fit(line, T.w - 3 * u, T.h, (L.tall ? 7.4 : 6.2) * u, L.tall ? 3 : 2); tx.style.fontSize = px(fs);
          fill(tx, line, P.emph);
          for (var t2 = 0; t2 < 16 && (tx.offsetHeight > T.h || tx.scrollWidth > T.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
          // the title generator types the line on letter by letter (steps), held while read
          var chars = line.replace(/\*/g, "").length, typeDur = Math.min(1.1, 0.035 * chars);
          if (k > 0) tl.fromTo(tx, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: typeDur, ease: "steps(" + Math.max(4, Math.min(24, chars)) + ")", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.25);
        }
      } else {
        layer.style.background = P.blue;
        var Bl = L.blue, bb = div(layer, { left: px(Bl.cx - Bl.w / 2), top: px(Bl.cy - Bl.h / 2), width: px(Bl.w), height: px(Bl.h), display: "flex", alignItems: "center", justifyContent: "center" });
        var bt = div(bb, { position: "relative", width: px(Bl.w), color: P.osd, textAlign: "center", textShadow: "0.05em 0.05em 0 rgba(0,0,0,0.55)" }, "vhstitle");
        var fs2 = fit(line, Bl.w, Bl.h, 9 * u, 4); bt.style.fontSize = px(fs2);
        fill(bt, line, P.blueEm);
        for (var t3 = 0; t3 < 16 && (bt.offsetHeight > Bl.h || bt.scrollWidth > Bl.w + 1) && fs2 > 3.2 * u; t3++) { fs2 *= 0.92; bt.style.fontSize = px(fs2); }
        // a blinking cursor block keeps the held blue screen alive
        var cur = div(layer, { left: px(Bl.cx - 2 * u), top: px(Bl.cy + Bl.h / 2 + 2 * u), width: px(4 * u), height: px(1.2 * u), background: P.osd });
        for (var s3 = t0, n3 = 0; s3 < tEnd; s3 += 0.5, n3++) tl.set(cur, { opacity: n3 % 2 ? 0 : 1 }, s3);
      }
      if (tNext != null) {
        // the rewind: OSD turns to REW, the picture tears into sliding bands and skews, then PLAY on the next shot
        var rw = tNext - 0.55;
        tl.set(play, { visibility: "hidden" }, rw); tl.set(rew, { visibility: "visible" }, rw);
        tl.set(rew, { visibility: "hidden" }, tNext + 0.02); tl.set(play, { visibility: "visible" }, tNext + 0.02);
        var tears = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 12, pointerEvents: "none", opacity: 0 });
        for (var r = 0; r < 6; r++) {
          var tb2 = div(tears, { left: px(-6 * u), top: px(((r + hash(k, r)) / 6) * H - 0.03 * H), width: px(W + 12 * u), height: px(0.035 * H + hash(r, k) * 0.03 * H), backgroundImage: "url(" + noiseStrip(200, 16, 20 + r) + ")", backgroundSize: "100% 100%", opacity: 0.7 });
          tl.fromTo(tb2, { y: 0 }, { y: -0.4 * H, duration: 0.55, ease: "none", immediateRender: false }, rw);
        }
        tl.to(tears, { opacity: 1, duration: 0.12, ease: "none" }, rw);
        tl.to(layer, { skewX: -9, x: -3 * u, duration: 0.55, ease: "power2.in", immediateRender: false }, rw);
      }
    });
    tl.set([osd, spEl], { visibility: "hidden" }, Number.isFinite(o.endAt) ? o.endAt + 0.1 : lastAt);
  }

  function fill(box, line, em) {
    line.split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return;
      if (/^\*[^*]+\*$/.test(seg)) { var s = document.createElement("span"); s.textContent = seg.slice(1, -1); Object.assign(s.style, { color: em, whiteSpace: "nowrap" }); box.appendChild(s); }
      else box.appendChild(document.createTextNode(seg));
    });
  }

  G.PulseVhs = { build: build, palette: palette, layout: layout, counter: counter, fit: fit, jitter: jitter, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseVhs;
})(typeof window !== "undefined" ? window : globalThis);
