/*
 * Pulse Look part "cloison" (Video styles plan section 6.3, photo treatments: "cloisonné" [PPPP], ideas only; after the
 * general craft of cloisonné enamel: thin gold wires soldered on copper make little walled cells, each filled with one
 * colour of glass enamel, fired and polished; nothing copied, every part computed by us from the owner's photo).
 *
 * data.lookWorld = "cloison" (set by a Look's `world: "cloison"`, e.g. look.cloisonne). The whole video is ONE dark velvet
 * ground with a round enamel medallion in a gold rim. Each photo beat the owner's photo (cover crop at the focus) is
 * painted once into enamel: its colours sorted into six enamels (a fixed k-means, the brand accent seeded as one of
 * them), the cells smoothed so they read as shapes, and every border between two cells raised as a rounded gold wire.
 * The beat builds the way the piece is made: the bare wires on copper first, then the enamels poured in colour by colour
 * (four steps), then one polish sheen sweeps across the glass. Every cut the medallion turns away like a coin and the
 * next turns in with its wires already set. The line on a gold-ruled cartouche below, the kicker in spaced gold
 * capitals. Words-only beats: the line large inside a gold double ring. Deterministic: the enamel is painted once per
 * photo with fixed seeds; all motion is plain seekable tweens.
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

  /** Velvet ground, gold, copper and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var velvet = mixH(dark, "#0d0b10", 0.45); for (var q = 0; q < 10 && lum(velvet) > 0.018; q++) velvet = mixH(velvet, "#000000", 0.25);
    var gold = mixH("#d4ab52", a, 0.12); for (var j = 0; j < 8 && con(gold, velvet) < 7; j++) gold = mixH(gold, "#ffe7a6", 0.25);
    var words = mixH(light, "#f6f1e4", 0.4); for (var w = 0; w < 8 && con(words, velvet) < 12; w++) words = mixH(words, "#ffffff", 0.3);
    var em = a; for (var e = 0; e < 14 && con(em, velvet) < 4.5; e++) em = mixH(em, "#ffffff", 0.14);
    return { velvet: velvet, gold: gold, goldHi: mixH(gold, "#fff6d8", 0.55), goldLo: mixH(gold, "#3a2608", 0.5), copper: "#7a4a2c", words: words, em: em, kick: gold, accent: a };
  }

  /** Medallion, cartouche and word boxes in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u }, d;
    if (tall) {
      d = 0.8 * W; L.disc = { x: (W - d) / 2, y: 0.075 * H, w: d, h: d };
      L.kick = { x: 0.1 * W, y: 0.535 * H, w: 0.8 * W, h: 0.026 * H };
      L.line = { x: 0.08 * W, y: 0.566 * H, w: 0.84 * W, h: 0.075 * H };
    } else if (W < H * 1.3) {
      d = 0.58 * H; L.disc = { x: (W - d) / 2, y: 0.05 * H, w: d, h: d };
      L.kick = { x: 0.1 * W, y: 0.665 * H, w: 0.8 * W, h: 0.045 * H };
      L.line = { x: 0.07 * W, y: 0.72 * H, w: 0.86 * W, h: 0.21 * H };
    } else {
      d = 0.8 * H; L.disc = { x: 0.06 * W, y: 0.1 * H, w: d, h: d };
      L.kick = { x: 0.56 * W, y: 0.3 * H, w: 0.38 * W, h: 0.06 * H };
      L.line = { x: 0.56 * W, y: 0.38 * H, w: 0.38 * W, h: 0.34 * H };
    }
    L.rule = { x: L.line.x + 0.1 * L.line.w, y: L.line.y + L.line.h + 0.8 * u, w: 0.8 * L.line.w, h: Math.max(2, 0.3 * u) };
    var r = tall ? 0.78 * W : W < H * 1.3 ? 0.7 * H : 0.7 * H;
    L.ring = { x: (W - r) / 2, y: tall ? 0.16 * H : (H - r) / 2, w: r, h: r };
    var ins = r * 0.17; L.stLine = { x: L.ring.x + ins, y: L.ring.y + r * 0.3, w: r - 2 * ins, h: r * 0.42 };
    L.stKick = { x: L.ring.x + ins, y: L.ring.y + r * 0.2, w: r - 2 * ins, h: r * 0.07 };
    return L;
  }

  /** Six enamel colours from sampled pixels [[r,g,b],…], seeded with the accent; fixed k-means. Pure (tests). */
  function enamels(samples, accent, k) {
    k = k || 6;
    var n = samples.length, cs = [];
    var sorted = samples.slice().sort(function (p, q) { return (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2]); });
    for (var i = 0; i < k - 1; i++) cs.push(sorted[Math.min(n - 1, Math.floor(((i + 0.5) / (k - 1)) * n))].slice());
    cs.push(rgb(accent));
    var lab = new Int8Array(n);
    for (var it = 0; it < 7; it++) {
      var sum = cs.map(function () { return [0, 0, 0, 0]; });
      for (var s = 0; s < n; s++) {
        var p = samples[s], best = 0, bd = 1e12;
        for (var c = 0; c < k; c++) { var dr = p[0] - cs[c][0], dg = p[1] - cs[c][1], db = p[2] - cs[c][2], dd = 2 * dr * dr + 4 * dg * dg + 3 * db * db; if (dd < bd) { bd = dd; best = c; } }
        lab[s] = best; sum[best][0] += p[0]; sum[best][1] += p[1]; sum[best][2] += p[2]; sum[best][3]++;
      }
      for (var c2 = 0; c2 < k - 1; c2++) if (sum[c2][3]) cs[c2] = [sum[c2][0] / sum[c2][3], sum[c2][1] / sum[c2][3], sum[c2][2] / sum[c2][3]];
    }
    // enamel is glass: richer and a little brighter than the photo
    return cs.map(function (c) {
      var m = (c[0] + c[1] + c[2]) / 3;
      return toHex(m + (c[0] - m) * 1.7 + 10, m + (c[1] - m) * 1.7 + 10, m + (c[2] - m) * 1.7 + 10);
    });
  }

  /** Is (x, y) on a wire: the label differs within `r` cells. Pure (tests). */
  function onWire(lab, w, h, x, y, r) {
    var c = lab[y * w + x];
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      if (lab[yy * w + xx] !== c) return true;
    }
    return false;
  }

  /** A 3x3 box blur of a square float mask. Pure (tests). */
  function soften(a, n) {
    var o = new Float32Array(a.length);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var s = 0, c = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue; s += a[yy * n + xx]; c++; }
      o[y * n + x] = s / c;
    }
    return o;
  }
  /** The wire's height from the soft border mask: 0 in the glass, 1 on the crest. Pure (tests). */
  function wireOf(v) { var t = clamp((v - 0.12) / 0.3, 0, 1); return t * t * (3 - 2 * t); }

  /** Paint one photo into enamel layers. Returns { wires, cells: [canvas per enamel], order } or null. */
  function paint(img, P, size, fx, fy) {
    try {
      var iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return null;
      var S2 = Math.round(size / 3), base = document.createElement("canvas"); base.width = S2; base.height = S2;
      var bc = base.getContext("2d"), side = Math.min(iw, ih);
      var sx = clamp(fx * iw - side / 2, 0, iw - side), sy = clamp(fy * ih - side / 2, 0, ih - side);
      bc.drawImage(img, sx, sy, side, side, 0, 0, S2, S2);
      var d = bc.getImageData(0, 0, S2, S2).data, N = S2 * S2, smp = [];
      for (var p = 0; p < N; p += 7) smp.push([d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]);
      var E = enamels(smp, P.accent, 6), Er = E.map(rgb);
      var lab = new Uint8Array(N);
      for (var q = 0; q < N; q++) {
        var best = 0, bd = 1e12;
        for (var c = 0; c < 6; c++) { var dr = d[q * 4] - Er[c][0], dg = d[q * 4 + 1] - Er[c][1], db = d[q * 4 + 2] - Er[c][2], dd = 2 * dr * dr + 4 * dg * dg + 3 * db * db; if (dd < bd) { bd = dd; best = c; } }
        lab[q] = best;
      }
      // smooth the cells (two 5x5 majority passes) so they read as shapes, not noise
      for (var pass = 0; pass < 2; pass++) {
        var nl = new Uint8Array(N), cnt = new Int16Array(6);
        for (var y = 0; y < S2; y++) for (var x = 0; x < S2; x++) {
          cnt.fill(0);
          for (var yy = Math.max(0, y - 2); yy <= Math.min(S2 - 1, y + 2); yy++) for (var xx = Math.max(0, x - 2); xx <= Math.min(S2 - 1, x + 2); xx++) cnt[lab[yy * S2 + xx]]++;
          var bi = lab[y * S2 + x]; for (var c3 = 0; c3 < 6; c3++) if (cnt[c3] > cnt[bi]) bi = c3;
          nl[y * S2 + x] = bi;
        }
        lab = nl;
      }
      // full-size layers: label by nearest cell; wires where a neighbour differs; enamel speckle and a soft dome of light
      var Z = size, mk = function () { var cv = document.createElement("canvas"); cv.width = Z; cv.height = Z; return cv; };
      var wires = mk(), wc = wires.getContext("2d"), wi = wc.createImageData(Z, Z), wd = wi.data;
      var cells = [0, 1, 2, 3, 4, 5].map(function () { var cv = mk(); return { cv: cv, ctx: cv.getContext("2d"), im: null }; });
      cells.forEach(function (o) { o.im = o.ctx.createImageData(Z, Z); });
      // the wires: a soft mask of every cell border (two box blurs at cell size), read back bilinearly at full size
      var bm = new Float32Array(N);
      for (var by = 0; by < S2; by++) for (var bx = 0; bx < S2; bx++) {
        var c0 = lab[by * S2 + bx];
        if ((bx + 1 < S2 && lab[by * S2 + bx + 1] !== c0) || (by + 1 < S2 && lab[(by + 1) * S2 + bx] !== c0)) bm[by * S2 + bx] = 1;
      }
      bm = soften(soften(bm, S2), S2);
      var sc = S2 / Z, Gh = rgb(P.goldHi), Gm = rgb(P.gold), Gl = rgb(P.goldLo), R = Z / 2;
      for (var Y = 0; Y < Z; Y++) for (var X = 0; X < Z; X++) {
        var ix = (Y * Z + X) * 4, dx0 = X - R + 0.5, dy0 = Y - R + 0.5, rr = Math.sqrt(dx0 * dx0 + dy0 * dy0);
        if (rr > R) continue;
        var fxp = clamp(X * sc - 0.5, 0, S2 - 1.001), fyp = clamp(Y * sc - 0.5, 0, S2 - 1.001), x0 = Math.floor(fxp), y0 = Math.floor(fyp), ax = fxp - x0, ay = fyp - y0;
        var cx = Math.min(S2 - 1, Math.floor(X * sc)), cy = Math.min(S2 - 1, Math.floor(Y * sc)), L0 = lab[cy * S2 + cx];
        var v = (bm[y0 * S2 + x0] * (1 - ax) + bm[y0 * S2 + x0 + 1] * ax) * (1 - ay) + (bm[(y0 + 1) * S2 + x0] * (1 - ax) + bm[(y0 + 1) * S2 + x0 + 1] * ax) * ay;
        var wire = wireOf(v);
        if (wire > 0.02) {
          // a rounded gold wire: bright on its crest, darker at its foot, lit a touch more from the top left
          var lit = clamp(wire * (0.9 + 0.2 * clamp(-(dx0 + dy0) / (2 * R) + 0.5, 0, 1)), 0, 1);
          var col = lit > 0.6 ? Gh.map(function (g, z) { return Gm[z] + (g - Gm[z]) * (lit - 0.6) / 0.4; }) : Gl.map(function (g, z) { return g + (Gm[z] - g) * lit / 0.6; });
          wd[ix] = col[0]; wd[ix + 1] = col[1]; wd[ix + 2] = col[2]; wd[ix + 3] = Math.round(255 * clamp(wire * 2.2, 0, 1));
        }
        var cc = cells[L0].im.data, e = Er[L0], dome = 1.1 - 0.24 * (rr / R) * (rr / R), sp = (hash(X >> 1, Y >> 1) - 0.5) * 14;
        // the glass pools a little darker against its wires (v rises toward a border)
        var pool = 1 - 0.18 * clamp(v * 1.6, 0, 1);
        cc[ix] = e[0] * dome * pool + sp; cc[ix + 1] = e[1] * dome * pool + sp; cc[ix + 2] = e[2] * dome * pool + sp; cc[ix + 3] = 255;
      }
      wc.putImageData(wi, 0, 0);
      cells.forEach(function (o) { o.ctx.putImageData(o.im, 0, 0); });
      // the copper plate under it all (seen before the enamel is poured)
      var plate = mk(), pc = plate.getContext("2d"), grd = pc.createRadialGradient(R * 0.7, R * 0.6, R * 0.1, R, R, R);
      grd.addColorStop(0, mixH(P.copper, "#e8b48a", 0.45)); grd.addColorStop(1, mixH(P.copper, "#000000", 0.35));
      pc.fillStyle = grd; pc.beginPath(); pc.arc(R, R, R, 0, Math.PI * 2); pc.fill();
      // pour order: the lightest enamels first, the darkest last (as a ground colour is laid before the shadows)
      var order = [0, 1, 2, 3, 4, 5].sort(function (p1, p2) { return lum(E[p2]) - lum(E[p1]); });
      return { plate: plate, wires: wires, cells: cells.map(function (o) { return o.cv; }), order: order };
    } catch (err) { return null; }
  }

  /** Font size for the serif line within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.58), (w * n) / (chars * 0.54), h / (n * 1.16)));
    return best;
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", perspective: px(4 * Math.max(W, H)),
      background: "radial-gradient(ellipse at 50% 32%, " + mixH(P.velvet, P.gold, 0.08) + " 0%, " + P.velvet + " 62%)" }, "cloisonx");
    host.setAttribute("data-why", "the whole video one enamel medallion on velvet: each photo fired into cloisonné, wires first, then the enamels");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var D = L.disc, rim = Math.max(8, 1.6 * u);
    var addWords = function (layer, b, kB, lB, big, t0, k) {
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var words = div(layer, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 5 });
      // the next beat's words wait until its medallion has turned in (the layer is up 0.3 s before the cut)
      if (k > 0) tl.fromTo(words, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out", immediateRender: true }, t0 + 0.28);
      if (kick) {
        var kt = div(words, { left: px(kB.x), top: px(kB.y), width: px(kB.w), height: px(kB.h), color: P.kick, fontSize: px(Math.max(28, Math.min(kB.h * 0.82, 3.1 * u))), textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center" }, "cloikick");
        kt.textContent = kick;
        for (var t1 = 0; t1 < 8 && kt.scrollWidth > kB.w + 1; t1++) kt.style.fontSize = px(parseFloat(kt.style.fontSize) * 0.9);
      }
      if (line) {
        var lb = div(words, { left: px(lB.x), top: px(lB.y), width: px(lB.w), height: px(lB.h), display: "flex", alignItems: "center", justifyContent: "center" });
        var fs = fit(line, lB.w, lB.h, (big ? 11 : L.tall ? 7.2 : 6.6) * u, big ? 4 : L.tall ? 2 : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.words, textAlign: "center" }, "cloiline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.em, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(s2); }
          else tx.appendChild(document.createTextNode(seg));
        });
        if (window.PulseSheetFit && window.PulseSheetFit.words) { try { window.PulseSheetFit.words(tx, null, lB.w); } catch (e) {} }
        for (var t2 = 0; t2 < 14 && (tx.offsetHeight > lB.h || tx.scrollWidth > lB.w + 1) && fs > 3 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        if (k > 0) tl.fromTo(tx, { y: 1.2 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", immediateRender: true }, t0 + 0.35);
      }
      if (!big) {
        var rl = div(words, { left: px(L.rule.x), top: px(L.rule.y), width: px(L.rule.w), height: px(L.rule.h), background: "linear-gradient(90deg, rgba(0,0,0,0), " + P.gold + " 18%, " + P.goldHi + " 50%, " + P.gold + " 82%, rgba(0,0,0,0))" });
        if (k > 0) tl.fromTo(rl, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power3.out", immediateRender: true }, t0 + 0.3);
      }
      return words;
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a medallion: the photo fired into cloisonné enamel, the line on a gold-ruled cartouche" : "a words-only beat: the line inside a gold double ring");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.3);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.05);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var coin = div(layer, { left: 0, top: 0, width: px(W), height: px(H), transformOrigin: px((photo ? D.x + D.w / 2 : W / 2)) + " " + px(photo ? D.y + D.h / 2 : L.ring.y + L.ring.h / 2) });
      if (photo) {
        div(coin, { left: px(D.x - rim), top: px(D.y - rim), width: px(D.w + 2 * rim), height: px(D.h + 2 * rim), borderRadius: "50%",
          background: "conic-gradient(from 210deg, " + P.goldHi + ", " + P.gold + " 25%, " + P.goldLo + " 50%, " + P.gold + " 75%, " + P.goldHi + ")", boxShadow: "0 " + px(1.6 * u) + " " + px(4 * u) + " rgba(0,0,0,0.55)" });
        var disc = div(coin, { left: px(D.x), top: px(D.y), width: px(D.w), height: px(D.h), borderRadius: "50%", overflow: "hidden", background: P.copper });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var Z = Math.round(Math.min(900, D.w * 0.8));
        var mount = function (cv, z) { Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(D.w), height: px(D.h), zIndex: z }); disc.appendChild(cv); return cv; };
        // the canvases exist at build so the timeline can address them; they are filled when the photo is in
        var made = null, slots = { plate: document.createElement("canvas"), wires: document.createElement("canvas"), cells: [0, 1, 2, 3, 4, 5].map(function () { return document.createElement("canvas"); }) };
        mount(slots.plate, 1); slots.cells.forEach(function (cv, j) { mount(cv, 2 + j); }); mount(slots.wires, 10);
        var fill = function () {
          made = paint(img, P, Z, fx, fy); if (!made) return;
          var cp = function (dst, src) { dst.width = src.width; dst.height = src.height; dst.getContext("2d").drawImage(src, 0, 0); };
          cp(slots.plate, made.plate); cp(slots.wires, made.wires);
          made.order.forEach(function (c, j) { cp(slots.cells[j], made.cells[c]); });
        };
        if (img.complete && img.naturalWidth) fill(); else img.addEventListener("load", fill, { once: true });
        // the polish sheen: one soft bright band sweeps across the glass after the enamel is in
        var sheen = div(disc, { left: px(-D.w), top: 0, width: px(D.w * 0.6), height: px(D.h), zIndex: 12, background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,250,235,0.34) 50%, rgba(255,255,255,0) 100%)", mixBlendMode: "screen" });
        var tPour = k === 0 ? -1 : t0 + 0.25;
        // pour: four steps (the two lightest together, then one by one; the last two darkest together)
        var groups = [[0, 1], [2], [3], [4, 5]];
        groups.forEach(function (gr, j) {
          gr.forEach(function (c) {
            var cv = slots.cells[c];
            if (k === 0) return;
            tl.fromTo(cv, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: "steps(3)", immediateRender: true }, tPour + 0.3 + j * 0.28);
          });
        });
        tl.fromTo(sheen, { x: 0 }, { x: 2.6 * D.w, duration: 1.1, ease: "power1.inOut", immediateRender: false }, k === 0 ? 0.5 : tPour + 1.6);
        tl.fromTo(disc, { scale: 1 }, { scale: 1.035, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        var wl = addWords(layer, b, L.kick, L.line, false, t0, k);
      } else {
        var Rg = L.ring, bw = Math.max(4, 0.6 * u);
        div(coin, { left: px(Rg.x), top: px(Rg.y), width: px(Rg.w), height: px(Rg.h), borderRadius: "50%", border: px(bw) + " solid " + P.gold, boxSizing: "border-box" });
        div(coin, { left: px(Rg.x + 2.4 * u), top: px(Rg.y + 2.4 * u), width: px(Rg.w - 4.8 * u), height: px(Rg.h - 4.8 * u), borderRadius: "50%", border: px(bw * 0.5) + " solid " + P.goldLo, boxSizing: "border-box" });
        wl = addWords(layer, b, L.stKick, L.stLine, true, t0, k);
        // never frozen: a small gold bead travels the inner ring and the words settle closer (1 -> 1.05) while read
        var orbit = div(coin, { left: px(Rg.x + 2.4 * u), top: px(Rg.y + 2.4 * u), width: px(Rg.w - 4.8 * u), height: px(Rg.h - 4.8 * u), transformOrigin: "50% 50%" });
        div(orbit, { left: px((Rg.w - 4.8 * u) / 2 - 1.1 * u), top: px(-1.1 * u + bw * 0.25), width: px(2.2 * u), height: px(2.2 * u), borderRadius: "50%", background: "radial-gradient(circle at 35% 35%, " + P.goldHi + ", " + P.gold + " 55%, " + P.goldLo + ")" });
        var span = Math.max(0.6, tEnd - t0);
        tl.fromTo(orbit, { rotation: -40 }, { rotation: -40 + 26 * span, duration: span, ease: "none", immediateRender: k === 0 }, t0);
        Object.assign(wl.style, { transformOrigin: px(Rg.x + Rg.w / 2) + " " + px(Rg.y + Rg.h / 2) });
        tl.fromTo(wl, { scale: 1 }, { scale: 1.05, duration: span, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      // the words leave just before the coin turns, so two lines never stand together
      if (tNext != null) tl.to(wl, { opacity: 0, duration: 0.25, ease: "power1.in", immediateRender: false }, tNext - 0.5);
      // the coin turn: in from -90 degrees (k > 0), out to 90 degrees before the next beat
      if (k > 0) tl.fromTo(coin, { rotationY: -90, scale: 0.94 }, { rotationY: 0, scale: 1, duration: 0.42, ease: "power3.out", immediateRender: true }, t0 - 0.12);
      if (tNext != null) tl.to(coin, { rotationY: 90, scale: 0.94, duration: 0.3, ease: "power2.in", immediateRender: false }, tNext - 0.42);
    });
  }

  G.PulseCloison = { build: build, palette: palette, layout: layout, enamels: enamels, onWire: onWire, soften: soften, wireOf: wireOf, fit: fit, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseCloison;
})(typeof window !== "undefined" ? window : globalThis);
