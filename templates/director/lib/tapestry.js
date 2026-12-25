/*
 * Pulse Look part "weave" (Video styles plan section 6.3, framing devices: "medieval tapestry texture"; after the general
 * grammar of woven wall hangings: a long narrative hanging seen scene after scene, weft picks of a few wool colours with
 * hatched (interlocked) colour edges, patterned woven borders, a lettered band under each scene, a hanging rod and a
 * fringe; nothing copied: no real tapestry, figure, coat of arms or inscription; every part made by us from the brand's
 * colours and the owner's photo).
 *
 * data.lookWorld = "weave" (set by a Look's `world: "weave"`, e.g. look.tapestry). The whole video is ONE long woven
 * hanging on a dark wall, its scenes side by side; the camera holds on a scene, drifting slowly, then PANS along the
 * hanging to the next (every cut). Each photo is woven once: reduced to its own eight wool colours (a small k-means),
 * laid as weft picks on a fixed cell grid, odd rows shifted half a pick so colour edges interlock like hatching, each
 * pick shaded (warp rib, a highlight on top) with a seeded wool irregularity. Between scenes a woven column of diamonds;
 * above and below each scene a checked band in the accent and gold; under each picture a linen band with the line in
 * dark wool colour (the emphasis in the accent). A words-only beat is a millefleur scene (small flowers woven on a dark
 * field) with the line on a linen banderole across it. Deterministic: seeded hash; per frame two translates.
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
  var hash = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /** Wall, wool tones for the borders, linen band, words. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b"), g = hexOk(brand && brand.ground, "#f6efe4"), k = hexOk(brand && brand.ink, "#33241b");
    var dark = lum(g) <= lum(k) ? g : k;
    var wall = mixH(dark, "#2a2622", 0.5); for (var q = 0; q < 6 && lum(wall) > 0.05; q++) wall = mixH(wall, "#000000", 0.2);
    var woolDark = mixH(dark, "#2b211c", 0.45); for (var q1 = 0; q1 < 6 && lum(woolDark) > 0.03; q1++) woolDark = mixH(woolDark, "#000000", 0.2);
    var madder = mixH(a, "#9a3324", 0.2), gold = mixH(a, "#c9a052", 0.62), cream = "#eadfc6", indigo = mixH(dark, "#2c3d5a", 0.55);
    var linen = mixH("#e9dec6", lum(g) > lum(k) ? g : k, 0.15); if (lum(linen) < 0.65) linen = mixH(linen, "#f3ead6", 0.6);
    var words = mixH(woolDark, "#1f1813", 0.3); for (var q2 = 0; q2 < 6 && con(words, linen) < 9; q2++) words = mixH(words, "#000000", 0.3);
    var emph = madder; for (var q3 = 0; q3 < 12 && con(emph, linen) < 4.5; q3++) emph = mixH(emph, words, 0.16);
    var kick = mixH(madder, words, 0.25); for (var q4 = 0; q4 < 12 && con(kick, linen) < 4.5; q4++) kick = mixH(kick, words, 0.2);
    return { wall: wall, woolDark: woolDark, madder: madder, gold: gold, cream: cream, indigo: indigo, linen: linen, words: words, emph: emph, kick: kick, rod: "#5a3b22" };
  }

  /** Places in pixels (one scene at rest). 9:16: the lettered band inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    L.sep = 3.6 * u; L.bd = 2.6 * u; L.cw = W - L.sep;
    if (tall) {
      L.rod = 0.07 * H; L.top = 0.08 * H; L.bottom = 0.93 * H;
      L.pic = { y: 0.11 * H, h: 0.38 * H };
      L.band = { y: 0.505 * H, h: 0.13 * H };
    } else if (!wide) {
      L.rod = 0.055 * H; L.top = 0.065 * H; L.bottom = 0.9 * H;
      L.pic = { y: 0.105 * H, h: 0.53 * H };
      L.band = { y: 0.655 * H, h: 0.2 * H };
    } else {
      L.rod = 0.055 * H; L.top = 0.065 * H; L.bottom = 0.9 * H;
      L.pic = { y: 0.105 * H, h: 0.52 * H };
      L.band = { y: 0.645 * H, h: 0.21 * H };
    }
    L.pic.x = L.sep + 2.2 * u; L.pic.w = L.cw - L.sep - 4.4 * u;
    L.band.x = L.pic.x; L.band.w = L.pic.w;
    return L;
  }

  /** The strip's x (as a translate) at time t: hold k drifts 1.6 u left; at each cut a 0.9 s pan to the next scene. Pure. */
  function panX(t, cuts, cw, u) {
    // cuts: start times of scenes 1..n-1; scene k holds from (k ? cuts[k-1] + 0.45 : 0) to cuts[k] - 0.45
    var ease = function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
    var holdX = function (k, tt) { var a = k ? cuts[k - 1] + 0.45 : 0, b = k < cuts.length ? cuts[k] - 0.45 : a + 6; return -k * cw - 1.6 * u * clamp((tt - a) / Math.max(0.5, b - a), 0, 1); };
    for (var k = 0; k <= cuts.length; k++) {
      if (k < cuts.length && t >= cuts[k] - 0.45 && t < cuts[k] + 0.45) { var p = ease((t - (cuts[k] - 0.45)) / 0.9); return holdX(k, cuts[k] - 0.45) * (1 - p) + holdX(k + 1, cuts[k] + 0.45) * p; }
      if (k === cuts.length || t < cuts[k] - 0.45) return holdX(k, t);
    }
    return 0;
  }

  /** Eight wool colours from a list of [r,g,b] samples (seeded k-means, 8 rounds). Pure (tests). */
  function wools(samples, n) {
    n = n || 8;
    if (!samples.length) return [[120, 90, 60]];
    var sorted = samples.slice().sort(function (a, b) { return (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]); });
    var C = []; for (var i = 0; i < n; i++) C.push(sorted[Math.floor(((i + 0.5) / n) * sorted.length)].slice());
    for (var r = 0; r < 8; r++) {
      var acc = C.map(function () { return [0, 0, 0, 0]; });
      for (var s = 0; s < samples.length; s++) {
        var p = samples[s], bi = 0, bd = 1e12;
        for (var c = 0; c < C.length; c++) { var d = (p[0] - C[c][0]) * (p[0] - C[c][0]) + (p[1] - C[c][1]) * (p[1] - C[c][1]) + (p[2] - C[c][2]) * (p[2] - C[c][2]); if (d < bd) { bd = d; bi = c; } }
        acc[bi][0] += p[0]; acc[bi][1] += p[1]; acc[bi][2] += p[2]; acc[bi][3]++;
      }
      for (var c2 = 0; c2 < C.length; c2++) if (acc[c2][3]) C[c2] = [acc[c2][0] / acc[c2][3], acc[c2][1] / acc[c2][3], acc[c2][2] / acc[c2][3]];
    }
    return C;
  }

  /** Weave a source (image or canvas) into a canvas of w×h: picks of `cell` px, eight wool colours. */
  function weave(src, sw0, sh0, w, h, fx, fy, seed, cell) {
    cell = cell || 7; var rh = Math.round(cell * 0.72);
    var cols = Math.ceil(w / cell), rows = Math.ceil(h / rh);
    var sm = document.createElement("canvas"); sm.width = cols * 2; sm.height = rows; var sx = sm.getContext("2d");
    var k = Math.max(w / sw0, h / sh0), cw = w / k, ch = h / k;
    sx.filter = "saturate(1.15) contrast(1.08)";
    sx.drawImage(src, clamp(fx * sw0 - cw / 2, 0, sw0 - cw), clamp(fy * sh0 - ch / 2, 0, sh0 - ch), cw, ch, 0, 0, cols * 2, rows);
    var d = sx.getImageData(0, 0, cols * 2, rows).data, samples = [];
    for (var i = 0; i < cols * 2 * rows; i += 3) samples.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    var C = wools(samples, 8).map(function (c) { var m = (c[0] + c[1] + c[2]) / 3; return [m + (c[0] - m) * 0.9 + 6, m + (c[1] - m) * 0.9 + 2, m + (c[2] - m) * 0.9 - 6]; });
    var out = document.createElement("canvas"); out.width = w; out.height = h; var x = out.getContext("2d");
    for (var r = 0; r < rows; r++) {
      var off = r % 2; // odd rows sample half a pick to the right: colour edges interlock
      for (var c = 0; c < cols; c++) {
        var si = (r * cols * 2 + Math.min(cols * 2 - 1, c * 2 + off)) * 4, p = [d[si], d[si + 1], d[si + 2]], bi = 0, bd = 1e12;
        for (var q = 0; q < C.length; q++) { var dd = (p[0] - C[q][0]) * (p[0] - C[q][0]) + (p[1] - C[q][1]) * (p[1] - C[q][1]) + (p[2] - C[q][2]) * (p[2] - C[q][2]); if (dd < bd) { bd = dd; bi = q; } }
        var j = 0.93 + hash(seed + r * 917 + c * 31) * 0.14, col = C[bi];
        x.fillStyle = "rgb(" + Math.round(col[0] * j) + "," + Math.round(col[1] * j) + "," + Math.round(col[2] * j) + ")";
        x.fillRect(c * cell - (off ? cell / 2 : 0), r * rh, cell + 1, rh + 1);
      }
    }
    // pick shading: a highlight along the top of each pick, a shadow under it, a warp rib between picks
    var tile = document.createElement("canvas"); tile.width = cell; tile.height = rh * 2; var tx = tile.getContext("2d");
    for (var half = 0; half < 2; half++) {
      var y0 = half * rh, xo = half ? cell / 2 : 0;
      var gr = tx.createLinearGradient(0, y0, 0, y0 + rh); gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(0.45, "rgba(255,255,255,0)"); gr.addColorStop(0.8, "rgba(0,0,0,0.08)"); gr.addColorStop(1, "rgba(0,0,0,0.34)");
      tx.fillStyle = gr; tx.fillRect(0, y0, cell, rh);
      tx.fillStyle = "rgba(0,0,0,0.22)"; tx.fillRect((xo + cell - 1) % cell, y0, 1, rh);
    }
    x.fillStyle = x.createPattern(tile, "repeat"); x.fillRect(0, 0, w, h);
    return out;
  }

  /** A checked woven band pattern (for the borders), as a canvas tile of height h. */
  function bandTile(h, P, kind) {
    var c = document.createElement("canvas"), n = 8; c.width = Math.round(h * 2); c.height = Math.round(h); var x = c.getContext("2d");
    x.fillStyle = P.woolDark; x.fillRect(0, 0, c.width, c.height);
    if (kind === "col") { // diamonds stacked: the column between scenes
      c.width = Math.round(h); c.height = Math.round(h * 1.4); x = c.getContext("2d"); x.fillStyle = P.woolDark; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = P.gold; x.beginPath(); x.moveTo(c.width / 2, c.height * 0.12); x.lineTo(c.width * 0.86, c.height / 2); x.lineTo(c.width / 2, c.height * 0.88); x.lineTo(c.width * 0.14, c.height / 2); x.closePath(); x.fill();
      x.fillStyle = P.madder; x.beginPath(); x.moveTo(c.width / 2, c.height * 0.32); x.lineTo(c.width * 0.68, c.height / 2); x.lineTo(c.width / 2, c.height * 0.68); x.lineTo(c.width * 0.32, c.height / 2); x.closePath(); x.fill();
      return c;
    }
    var s = c.width / n;
    for (var i = 0; i < n; i++) { x.fillStyle = i % 2 ? P.gold : P.madder; x.fillRect(i * s + s * 0.15, h * 0.25, s * 0.7, h * 0.5); }
    x.fillStyle = P.cream; x.fillRect(0, h * 0.08, c.width, h * 0.06); x.fillRect(0, h * 0.86, c.width, h * 0.06);
    return c;
  }

  /** Font size for the line within `lines` lines (~0.56 em a character). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.56), h / (n * 1.2)));
    return best;
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.wall }, "weaveworld");
    host.setAttribute("data-why", "the whole video one long woven hanging on a dark wall; the camera pans along it scene by scene");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    var dur = lastAt + 1, n = Math.max(1, shown.length), CW = L.cw, SW = n * CW + L.sep;
    // the wall: a warm lamp from above, the hanging's shadow
    div(host, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse at 50% 30%, " + mixH(P.wall, "#8a6a48", 0.18) + " 0%, " + P.wall + " 70%)" });
    div(host, { left: 0, top: px(L.top + 1.2 * u), width: px(W), height: px(L.bottom - L.top + 3 * u), background: "rgba(0,0,0,0.35)", filter: "blur(" + px(1.6 * u) + ")" });
    var sway = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, transformOrigin: "50% " + px(L.rod) });
    var strip = div(sway, { left: 0, top: 0, width: px(SW), height: px(H), willChange: "transform" });
    strip.setAttribute("data-why", "the hanging's scenes side by side; it slides by as the camera pans along it");
    // the cloth: dark woollen field with ribs, checked bands above and below every scene
    var cloth = div(strip, { left: 0, top: px(L.top), width: px(SW), height: px(L.bottom - L.top), background: P.woolDark, backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0 1px, rgba(0,0,0,0) 1px " + px(Math.max(4, 0.65 * u)) + ")" });
    var bandH = L.pic.y - L.top - 1.2 * u;
    try {
      var bt = bandTile(bandH, P, "band"), ct = bandTile(L.sep, P, "col");
      var bTop = div(strip, { left: 0, top: px(L.top + 0.6 * u), width: px(SW), height: px(bandH), backgroundImage: "url(" + bt.toDataURL() + ")", backgroundSize: px(bt.width) + " " + px(bt.height) });
      var by = L.band.y + L.band.h + 1.2 * u, bh2 = Math.min(bandH, L.bottom - by - 0.6 * u);
      if (bh2 > 1.5 * u) div(strip, { left: 0, top: px(by), width: px(SW), height: px(bh2), backgroundImage: "url(" + bt.toDataURL() + ")", backgroundSize: px(bt.width * bh2 / bandH) + " " + px(bh2) });
      for (var s = 0; s <= n; s++) div(strip, { left: px(s * CW), top: px(L.top), width: px(L.sep), height: px(L.bottom - L.top), backgroundImage: "url(" + ct.toDataURL() + ")", backgroundSize: px(ct.width) + " " + px(ct.height), boxShadow: "inset 0 0 0 " + px(0.3 * u) + " " + P.woolDark });
      // 9:16: a lower register under the scenes: a millefleur field woven once, running the whole hanging
      var lowY = by + bh2 + 0.8 * u, lowH = L.bottom - 1.2 * u - lowY;
      if (L.tall && lowH > 6 * u) {
        var mfw = Math.round(W / 2), mfh = Math.round(lowH / 2), lc = document.createElement("canvas"); lc.width = mfw; lc.height = mfh; var lx = lc.getContext("2d");
        lx.fillStyle = P.woolDark; lx.fillRect(0, 0, mfw, mfh);
        var lcols = [P.cream, P.gold, P.madder, mixH(P.gold, "#5f7a3a", 0.6)];
        for (var lf = 0; lf < 46; lf++) {
          var lfx = hash(lf * 5.3 + 1) * mfw, lfy = hash(lf * 2.9 + 4) * mfh, lr = (1.8 + hash(lf + 2) * 1.6) * u / 2;
          lx.strokeStyle = mixH(P.gold, "#4d6b2e", 0.7); lx.lineWidth = lr * 0.35; [-mfw, 0, mfw].forEach(function (wx) { lx.beginPath(); lx.moveTo(lfx + wx, lfy); lx.lineTo(lfx + wx - lr * 0.3, lfy + lr * 2); lx.stroke(); });
          lx.fillStyle = lcols[lf % 4]; [-mfw, 0, mfw].forEach(function (wx) { for (var lp = 0; lp < 5; lp++) { var la = lp / 5 * Math.PI * 2; lx.beginPath(); lx.arc(lfx + wx + Math.cos(la) * lr * 0.6, lfy + Math.sin(la) * lr * 0.6, lr * 0.45, 0, Math.PI * 2); lx.fill(); } });
        }
        var lw2 = weave(lc, mfw, mfh, W, Math.round(lowH), 0.5, 0.5, 4242, Math.max(6, Math.round(0.68 * u)));
        var low = div(strip, { left: 0, top: px(lowY), width: px(SW), height: px(lowH), backgroundImage: "url(" + lw2.toDataURL("image/jpeg", 0.88) + ")", backgroundSize: px(W) + " " + px(lowH), backgroundRepeat: "repeat-x" });
        low.setAttribute("data-why", "the hanging's lower register: small flowers woven on a dark field, running under every scene");
        div(strip, { left: 0, top: px(L.bottom - 1.2 * u - (bandH * 0.5)), width: px(SW), height: px(bandH * 0.5), backgroundImage: "url(" + bt.toDataURL() + ")", backgroundSize: px(bt.width * 0.5) + " " + px(bandH * 0.5) });
      }
      bTop.setAttribute("data-why", "a checked woven border in the accent and gold above every scene");
    } catch (e) { /* plain cloth */ }
    // the rod with tabs, the fringe
    div(strip, { left: px(-2 * u), top: px(L.rod - 1.1 * u), width: px(SW + 4 * u), height: px(2.2 * u), borderRadius: px(1.1 * u), background: "linear-gradient(" + mixH(P.rod, "#ffffff", 0.25) + ", " + P.rod + " 55%, " + mixH(P.rod, "#000000", 0.45) + ")", zIndex: 3 });
    for (var tb = 0; tb * 9 * u < SW; tb++) div(strip, { left: px(tb * 9 * u + 2 * u), top: px(L.rod - 1.6 * u), width: px(3 * u), height: px(L.top - L.rod + 2.4 * u), background: P.woolDark, borderRadius: px(0.6 * u), zIndex: 2 });
    div(strip, { left: 0, top: px(L.bottom), width: px(SW), height: px(2.4 * u), backgroundImage: "repeating-linear-gradient(90deg, " + P.cream + " 0 " + px(0.35 * u) + ", rgba(0,0,0,0) " + px(0.35 * u) + " " + px(0.9 * u) + ")", opacity: 0.8 });

    var cuts = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), X = k * CW;
      if (k > 0) cuts.push(b.start);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var Pc = L.pic, pic = div(strip, { left: px(X + Pc.x), top: px(Pc.y), width: px(Pc.w), height: px(Pc.h), background: P.woolDark, boxShadow: "0 0 0 " + px(0.5 * u) + " " + P.cream + ", 0 0 0 " + px(0.9 * u) + " " + P.woolDark, overflow: "hidden" });
      pic.setAttribute("data-why", photo ? "the photo woven once in its own eight wool colours, picks interlocking at the colour edges" : "a words-only beat: a millefleur scene woven on a dark field, the line on a linen banderole");
      var can = null;
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var holder = document.createElement("img"); pic.appendChild(holder); Object.assign(holder.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" });
        (function (holder, img, k) { var go = function () { try { holder.src = weave(img, img.naturalWidth, img.naturalHeight, Math.round(Pc.w), Math.round(Pc.h), fx, fy, k * 1000 + 7, Math.max(6, Math.round(0.68 * u))).toDataURL("image/jpeg", 0.9); } catch (e) { holder.src = img.src; } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(holder, img, k);
      } else {
        try {
          var mf = document.createElement("canvas"); mf.width = Math.round(Pc.w / 2); mf.height = Math.round(Pc.h / 2); var mx = mf.getContext("2d");
          mx.fillStyle = P.indigo; mx.fillRect(0, 0, mf.width, mf.height);
          var cols2 = [P.cream, P.gold, P.madder, mixH(P.gold, "#5f7a3a", 0.6)];
          for (var f = 0; f < 70; f++) {
            var cx = hash(f * 3.1 + k) * mf.width, cy = hash(f * 7.7 + k) * mf.height, rr = (2.2 + hash(f) * 2) * u / 2;
            mx.strokeStyle = mixH(P.gold, "#4d6b2e", 0.7); mx.lineWidth = rr * 0.35; mx.beginPath(); mx.moveTo(cx, cy); mx.lineTo(cx + rr * 0.3, cy + rr * 2.2); mx.stroke();
            mx.fillStyle = cols2[f % 4];
            for (var pe = 0; pe < 5; pe++) { var aa = pe / 5 * Math.PI * 2; mx.beginPath(); mx.arc(cx + Math.cos(aa) * rr * 0.6, cy + Math.sin(aa) * rr * 0.6, rr * 0.45, 0, Math.PI * 2); mx.fill(); }
            mx.fillStyle = P.cream; mx.beginPath(); mx.arc(cx, cy, rr * 0.25, 0, Math.PI * 2); mx.fill();
          }
          var wv = weave(mf, mf.width, mf.height, Math.round(Pc.w), Math.round(Pc.h), 0.5, 0.5, k * 1000 + 3, Math.max(6, Math.round(0.68 * u)));
          var mi = document.createElement("img"); mi.src = wv.toDataURL("image/jpeg", 0.9); pic.appendChild(mi); Object.assign(mi.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" });
        } catch (e) { pic.style.background = P.indigo; }
      }
      // the lettered band (linen) under the picture
      var Bd = L.band;
      var band = div(strip, { left: px(X + Bd.x), top: px(Bd.y), width: px(Bd.w), height: px(Bd.h), background: P.linen, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.045) 0 1px, rgba(0,0,0,0) 1px 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.03) 0 1px, rgba(0,0,0,0) 1px 5px)", boxShadow: "0 0 0 " + px(0.5 * u) + " " + P.woolDark + ", inset 0 0 0 " + px(0.7 * u) + " " + P.linen + ", inset 0 0 0 " + px(1 * u) + " " + P.madder });
      band.setAttribute("data-why", photo ? "the scene's line lettered on the linen band, the key word in the accent wool" : "the kicker on the linen band");
      if (!photo && !kick) band.style.display = "none"; // nothing to letter on it: no empty band under the scene (audit 32)
      var words = function (par, R, text, kickT, base, lines) {
        var box = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" });
        var kh = 0;
        if (kickT) { var kt = div(box, { position: "relative", color: P.kick, fontSize: px(Math.max(28, text ? 2.9 * u : 4.4 * u)), marginBottom: px(0.5 * u) }, "wvkick"); kt.textContent = "\u2726 " + kickT + " \u2726"; for (var q = 0; q < 12 && kt.scrollWidth > R.w; q++) kt.style.fontSize = px(Math.max(28, parseFloat(kt.style.fontSize) * 0.9)); kh = kt.offsetHeight + 0.5 * u; }
        if (!text) return box;
        var tx = div(box, { position: "relative", width: px(R.w), color: P.words }, "wvline");
        var f = fit(text, R.w, R.h - kh, base, lines); tx.style.fontSize = px(f);
        text.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(s2); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 16 && (box.scrollHeight > R.h + 1 || tx.scrollWidth > R.w + 1) && f > 3 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
        return box;
      };
      var pad = 2.4 * u;
      if (photo) words(band, { x: pad, y: pad * 0.6, w: Bd.w - 2 * pad, h: Bd.h - 1.2 * pad }, line, kick, (L.tall ? 5.8 : 6) * u, L.tall ? 3 : 3);
      else {
        // a linen banderole across the millefleur scene with the line large; the kicker on the band
        var bh = Math.min(Pc.h * 0.56, (L.tall ? 20 : 24) * u), bnd = div(strip, { left: px(X + Pc.x + 3 * u), top: px(Pc.y + (Pc.h - bh) / 2), width: px(Pc.w - 6 * u), height: px(bh), background: P.linen, borderRadius: px(1 * u), boxShadow: "0 0 0 " + px(0.5 * u) + " " + P.woolDark + ", " + px(0.8 * u) + " " + px(0.8 * u) + " 0 rgba(0,0,0,0.35)" });
        words(bnd, { x: pad, y: pad * 0.5, w: Pc.w - 6 * u - 2 * pad, h: bh - pad }, line, "", (L.tall ? 7.4 : 6.6) * u, 3);
        if (kick) words(band, { x: pad, y: pad * 0.6, w: Bd.w - 2 * pad, h: Bd.h - 1.2 * pad }, "", kick, 4 * u, 1);
      }
    });
    // the camera: hold with a slow drift, then pan to the next scene; the hanging lifts and settles a little in the room's air
    var drv = { t: 0 };
    tl.fromTo(drv, { t: 0 }, { t: dur, duration: dur, ease: "none", immediateRender: true, onUpdate: function () {
      var t = drv.t;
      strip.style.transform = "translateX(" + panX(t, cuts, CW, u).toFixed(2) + "px)";
      sway.style.transform = "translateY(" + (Math.sin(t * 0.8) * 0.3 * u).toFixed(2) + "px)";
    } }, 0);
  }

  G.PulseWeave = { build: build, palette: palette, layout: layout, panX: panX, wools: wools, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseWeave;
})(typeof window !== "undefined" ? window : globalThis);
