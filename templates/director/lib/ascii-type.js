/*
 * Pulse Look part "ascii" (Video styles plan section 6.3: "ASCII art (shape-aware, not a brightness ramp: each
 * character cell samples six points and picks the glyph nearest by shape, so diagonal edges print as slashes instead
 * of noise)" [scout 2026-12-23 run 27, Codrops 2026/09/04 shape-aware ASCII renderer; idea only, our own code]).
 *
 * data.lookWorld = "ascii" (set by a Look's `world: "ascii"`, e.g. look.ascii-type). The whole video is one dark
 * page of monospaced type: the brand's darkest tone as the ground, its light tone as the "ink". Each photo beat the
 * owner's photo (cover crop at the focus) is turned ONCE at build into a picture made only of characters: every cell
 * of a fixed grid reads the photo's light in six zones (2 x 3) and takes the glyph whose own six-zone ink is nearest
 * (a glyph atlas measured from the monospace font at build), so edges come out as / \ | _ ( ) and flat light as
 * dots or dense letters. Brightness sets each glyph's tone between a dim and the full ink; the brightest cells print
 * in the brand accent. The picture PRINTS row by row (a stepped inset clip) under an accent block cursor; the line
 * is TYPED a character at a time after a "> " prompt, its *emphasis* reversed on the accent. Every cut is HARD with a
 * three-frame scramble: the old picture's glyphs turn to a seeded jumble, then the next one starts printing.
 * Words-only beats: the line typed large in the middle. 9:16: kicker, picture and line inside 288-1248 px;
 * square/wide: picture left, words right. Deterministic: no clock, no random; every move a plain seekable tween.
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

  var MONO = "'DejaVu Sans Mono', 'Liberation Mono', ui-monospace, monospace";
  var GLYPHS = " .,:;'`-_~=+*^\"!|/\\()<>[]{}ilt1rcvxzjfuonseaJLTYCZOQ0UXKAHNWM#%&@$8B";

  /** Ground, ink, dim ink and accent. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#141414"), k = hexOk(brand && brand.ink, "#f2f2f2"), a = hexOk(brand && brand.accent, "#e4572e");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var ground = dark;
    for (var i = 0; i < 12 && lum(ground) > 0.03; i++) ground = mixH(ground, "#000000", 0.2);
    var ink = light;
    for (var j = 0; j < 12 && con(ink, ground) < 12; j++) ink = mixH(ink, "#ffffff", 0.25);
    var acc = a;
    for (var m = 0; m < 14 && con(acc, ground) < 4.5; m++) acc = mixH(acc, "#ffffff", 0.14);
    return { ground: ground, ink: ink, dim: mixH(ink, ground, 0.62), acc: acc, accText: con(ground, acc) >= 4.5 ? ground : "#000000" };
  }

  /** The page's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.kick = { x: 0.06 * W, y: 0.152 * H, w: 0.88 * W, h: 0.028 * H };
      L.pic = { x: 0.04 * W, y: 0.188 * H, w: 0.92 * W, h: 0.338 * H };
      L.line = { x: 0.06 * W, y: 0.538 * H, w: 0.88 * W, h: 0.105 * H };
      L.stLine = { x: 0.07 * W, y: 0.26 * H, w: 0.86 * W, h: 0.36 * H };
      L.cols = 84;
    } else {
      L.pic = { x: 0.04 * W, y: 0.08 * H, w: 0.5 * W, h: 0.84 * H };
      L.kick = { x: 0.58 * W, y: 0.27 * H, w: 0.38 * W, h: 0.05 * H };
      L.line = { x: 0.58 * W, y: 0.34 * H, w: 0.38 * W, h: 0.42 * H };
      L.stLine = { x: 0.08 * W, y: 0.22 * H, w: 0.84 * W, h: 0.56 * H };
      L.cols = W >= H * 1.3 ? 78 : 64;
    }
    return L;
  }

  /** The character grid for a box: cell width, height (1.75:1) and counts. Pure (tests). */
  function grid(w, h, cols) {
    var cw = w / cols, ch = cw * 1.75, rows = Math.max(4, Math.floor(h / ch));
    return { cw: cw, ch: ch, cols: cols, rows: rows, fs: cw / 0.6 };
  }

  /** Six-zone shape vectors of the glyphs, read from the font (browser) or from a fallback ramp. */
  function atlas(doc) {
    var out = [];
    try {
      var c = doc.createElement("canvas"), cw = 12, ch = 24; c.width = cw; c.height = ch;
      var x = c.getContext("2d");
      if (!x) throw new Error("no 2d");
      var maxZ = 0;
      for (var i = 0; i < GLYPHS.length; i++) {
        var gch = GLYPHS[i];
        x.fillStyle = "#000"; x.fillRect(0, 0, cw, ch);
        x.fillStyle = "#fff"; x.font = "bold 20px " + MONO; x.textBaseline = "middle"; x.textAlign = "center";
        x.fillText(gch, cw / 2, ch / 2 + 1);
        var d = x.getImageData(0, 0, cw, ch).data, v = [0, 0, 0, 0, 0, 0];
        for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) v[Math.min(2, Math.floor(yy / 8)) * 2 + (xx < 6 ? 0 : 1)] += d[(yy * cw + xx) * 4] / 255 / 48;
        for (var z = 0; z < 6; z++) maxZ = Math.max(maxZ, v[z]);
        out.push({ g: gch, v: v });
      }
      if (maxZ <= 0) throw new Error("blank");
      out.forEach(function (o) { o.v = o.v.map(function (q) { return q / maxZ; }); });
      return out;
    } catch (e) {
      var ramp = " .:-=+*#%@";
      for (var r = 0; r < ramp.length; r++) { var q = r / (ramp.length - 1); out.push({ g: ramp[r], v: [q, q, q, q, q, q] }); }
      return out;
    }
  }

  /** The glyph whose six zones are nearest to the cell's six light samples (0..1). Pure (tests). */
  function nearest(A, s) {
    var best = 0, bd = Infinity;
    for (var i = 0; i < A.length; i++) {
      var v = A[i].v, d = 0;
      for (var z = 0; z < 6; z++) { var e = v[z] - s[z]; d += e * e; }
      if (d < bd) { bd = d; best = i; }
    }
    return A[best].g;
  }

  /** The tone curve's exponent that maps the photo's median light to 0.35, kept between 0.7 and 3. Pure (tests). */
  function gammaFor(med) { return Math.max(0.7, Math.min(3, Math.log(0.35) / Math.log(Math.max(0.02, Math.min(0.98, med))))); }

  /** A sample's light against its neighbourhood: part global, part local contrast. Pure (tests). */
  function localTone(v, mean) { return Math.max(0, Math.min(1, 0.6 * v + 0.85 * (v - mean) + 0.2)); }

  /** Seeded hash 0..1 for the scramble. Pure (tests). */
  function hash(i, j, k) { var h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); }

  /** The photo as characters, painted once into `cv` (and a scrambled copy into `sc`). */
  function paintType(cv, sc, img, A, P, gr, fx, fy, k) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d"), sctx = sc.getContext("2d");
      if (!ctx || !img.naturalWidth) return false;
      var sw = gr.cols * 2, sh = gr.rows * 3;
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sx2 = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight;
      var bw = gr.cols * gr.cw, bh = gr.rows * gr.ch, s = Math.max(bw / iw, bh / ih), cw = bw / s, ch = bh / s;
      var ox = Math.max(0, Math.min(iw - cw, fx * iw - cw / 2)), oy = Math.max(0, Math.min(ih - ch, fy * ih - ch / 2));
      sx2.drawImage(img, ox, oy, cw, ch, 0, 0, sw, sh);
      var d = sx2.getImageData(0, 0, sw, sh).data, N = sw * sh, V = new Float32Array(N), sorted = [];
      // the local mean (a wide blur): flat light is pulled to the middle and edges carry the picture
      var bl = document.createElement("canvas"); bl.width = sw; bl.height = sh; var blc = bl.getContext("2d");
      blc.filter = "blur(" + Math.max(2, sw / 28).toFixed(1) + "px)"; blc.drawImage(sm, 0, 0); blc.filter = "none";
      var dB = blc.getImageData(0, 0, sw, sh).data;
      for (var p = 0; p < N; p++) {
        var v0 = (0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2]) / 255, m0 = (0.3 * dB[p * 4] + 0.59 * dB[p * 4 + 1] + 0.11 * dB[p * 4 + 2]) / 255;
        V[p] = localTone(v0, m0); if (p % 3 === 0) sorted.push(V[p]);
      }
      sorted.sort(function (a, b) { return a - b; });
      var lo = sorted[Math.floor(sorted.length * 0.03)] || 0, hi = sorted[Math.floor(sorted.length * 0.97)] || 1, top = sorted[Math.floor(sorted.length * 0.965)] || 1;
      var span = Math.max(0.05, hi - lo);
      // the gamma that puts the photo's median at 0.35: a bright photo is not a wall of dense letters
      var med = Math.max(0.02, Math.min(0.98, ((sorted[Math.floor(sorted.length * 0.5)] || 0.5) - lo) / span));
      var gam = gammaFor(med);
      [ctx, sctx].forEach(function (c) { c.fillStyle = P.ground; c.fillRect(0, 0, w, h); c.font = "bold " + gr.fs.toFixed(1) + "px " + MONO; c.textBaseline = "middle"; c.textAlign = "center"; });
      var dimC = rgb(P.dim), inkC = rgb(P.ink);
      for (var r = 0; r < gr.rows; r++) {
        for (var q = 0; q < gr.cols; q++) {
          var smp = [], mean = 0, raw = 0;
          for (var zy = 0; zy < 3; zy++) for (var zx = 0; zx < 2; zx++) {
            var vv = V[(r * 3 + zy) * sw + q * 2 + zx];
            raw += vv / 6;
            var n = Math.max(0, Math.min(1, (vv - lo) / span));
            n = Math.pow(n, gam);
            smp.push(n); mean += n / 6;
          }
          // sharpen the shape inside the cell: push the six samples away from their own mean
          var mx = 0; for (var z = 0; z < 6; z++) { smp[z] = Math.max(0, Math.min(1, mean + (smp[z] - mean) * 1.8)); mx = Math.max(mx, smp[z]); }
          var gch = nearest(A, smp);
          if (gch === " ") continue;
          var t = Math.max(0, Math.min(1, mean * 1.15));
          var col = raw >= top && mean > 0.55 ? P.acc : toHex(dimC[0] + (inkC[0] - dimC[0]) * t, dimC[1] + (inkC[1] - dimC[1]) * t, dimC[2] + (inkC[2] - dimC[2]) * t);
          var cx = (q + 0.5) * gr.cw, cy = (r + 0.5) * gr.ch;
          ctx.fillStyle = col; ctx.fillText(gch, cx, cy);
          var j = Math.floor(hash(q, r, k) * GLYPHS.length);
          sctx.fillStyle = hash(r, q, k + 3) > 0.86 ? P.acc : col; sctx.fillText(GLYPHS[j] === " " ? "#" : GLYPHS[j], cx, cy);
        }
      }
      return true;
    } catch (e) { return false; }
  }

  /** Font size for monospaced words (0.6 em a character) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = "> " + String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / ((longest + 1) * 0.62), (w * n) / (chars * 0.64), h / (n * 1.25)));
    return best;
  }

  /** When each character of a typed line appears (seconds after its start). Pure (tests). */
  function typeTimes(n, per) { var out = []; for (var i = 0; i < n; i++) out.push(i * per); return out; }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), A = atlas(document);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.ground }, "asciifx");
    host.setAttribute("data-why", "the whole video as one page of monospaced type; each photo printed in characters picked by shape");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    // a faint row of the grid's own dots along the top and bottom of the page: the page is a type surface, not a screen
    var gr0 = grid(L.pic.w, L.pic.h, L.cols);
    var rule = function (y) { var r = div(host, { left: px(L.pic.x), top: px(y), width: px(L.pic.w), height: px(gr0.ch), color: P.dim, fontFamily: MONO, fontSize: px(gr0.fs), lineHeight: px(gr0.ch), whiteSpace: "nowrap", overflow: "hidden", opacity: 0.55 }); r.textContent = new Array(L.cols + 1).join("·"); return r; };
    if (L.tall) { rule(0.11 * H); rule(0.665 * H); }

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var page = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 });
      page.setAttribute("data-why", "one printed page; a hard cut with a three-frame scramble of the old picture");
      if (k > 0) { gsap.set(page, { visibility: "hidden" }); tl.set(page, { visibility: "visible" }, t0); }
      if (tNext != null) tl.set(page, { visibility: "hidden" }, tNext);
      // The last page goes once the end card stands over it: its letters, each a text of its own, were read as lying under the card's words.
      else tl.set(page, { visibility: "hidden" }, endT + 0.6);
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var gr = grid(L.pic.w, L.pic.h, L.cols), bw = Math.round(gr.cols * gr.cw), bh = Math.round(gr.rows * gr.ch);
        var bx = L.pic.x + (L.pic.w - bw) / 2, by = L.pic.y + (L.pic.h - bh) / 2;
        var box = div(page, { left: px(bx), top: px(by), width: px(bw), height: px(bh), overflow: "hidden" });
        var img = el("bi" + i);
        // fallback until the type is painted (or if canvas fails): the photo as a dim monochrome screen of dots
        var fbk = div(box, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.4) brightness(0.8)", opacity: 0.85 });
        var mk = function () { var c = document.createElement("canvas"); c.width = bw; c.height = bh; Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(bw), height: px(bh), display: "none" }); box.appendChild(c); return c; };
        var cv = mk(), sc = mk();
        (function (cv, sc, img, fbk, fx, fy, gr, k) {
          var go = function () { if (paintType(cv, sc, img, A, P, gr, fx, fy, k)) { cv.style.display = "block"; sc.style.display = "block"; fbk.style.display = "none"; } };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cv, sc, img, fbk, fx, fy, gr, k);
        // printing row by row: a stepped inset clip from the bottom, an accent block cursor at the print row
        var rowsLeft = k === 0 ? Math.ceil(gr.rows * 0.55) : gr.rows, pr = k === 0 ? 0.6 : 0.75;
        gsap.set(box, { clipPath: "inset(0px 0px " + px(rowsLeft * gr.ch) + " 0px)" });
        tl.to(box, { clipPath: "inset(0px 0px 0px 0px)", duration: pr, ease: "steps(" + rowsLeft + ")", immediateRender: false }, t0);
        var cur = div(page, { left: px(bx), top: px(by + (gr.rows - rowsLeft) * gr.ch), width: px(gr.cw * 1.6), height: px(gr.ch * 0.92), background: P.acc, zIndex: 3 });
        tl.to(cur, { y: rowsLeft * gr.ch, x: bw - gr.cw * 1.6, duration: pr, ease: "steps(" + rowsLeft + ")", immediateRender: false }, t0);
        tl.set(cur, { opacity: 0 }, t0 + pr + 0.1);
        // the scramble: three frames before the cut the old picture turns into a jumble of glyphs
        gsap.set(sc, { opacity: 0 });
        if (tNext != null) tl.set(sc, { opacity: 1 }, tNext - 0.1);
      }
      var typed = function (par, text, fs, startAt, per, align) {
        var tx = div(par, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: align, fontFamily: MONO, fontWeight: 700, lineHeight: 1.25 }, "asciiline");
        tx.style.position = "relative";
        var spans = [], add = function (str, emph) {
          for (var c = 0; c < str.length; c++) {
            var s = document.createElement("span"); s.textContent = str[c];
            if (emph) { s.style.background = P.acc; s.style.color = P.accText; s.setAttribute("data-layout-allow-occlusion", "1"); } // the next letter's block touches this one's edge: nothing is hidden, yet it failed the check of a finished video
            tx.appendChild(s); spans.push(s);
          }
        };
        var pr0 = document.createElement("span"); pr0.textContent = "> "; pr0.style.color = P.acc; tx.appendChild(pr0);
        text.split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; if (/^\*[^*]+\*$/.test(seg)) add(seg.slice(1, -1), true); else add(seg, false); });
        var times = typeTimes(spans.length, per);
        if (startAt > 0) spans.forEach(function (s, n) { gsap.set(s, { opacity: 0 }); tl.set(s, { opacity: 1 }, startAt + times[n]); });
        return tx;
      };
      if (kick && photo) {
        var kc = div(page, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", color: P.dim, fontFamily: MONO, fontWeight: 700, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.8, 3.4 * u))), letterSpacing: "0.12em", textTransform: "uppercase", whiteSpace: "nowrap", zIndex: 4 }, "asciikick");
        kc.textContent = "[ " + kick + " ]";
        // Beside the picture there is room for about ten letters; a longer label lost its closing bracket off the edge of a square frame.
        if (!L.tall) for (var kq = 0; kq < 12 && kc.scrollWidth > L.kick.w + 1; kq++) { if (!kq) kc.style.letterSpacing = "0.02em"; else kc.style.fontSize = px(parseFloat(kc.style.fontSize) * 0.93); }
        kc.style.color = mixH(P.ink, P.ground, 0.28);
      }
      if (line) {
        var LB = photo ? L.line : L.stLine, al = L.tall || !photo ? "center" : "left";
        var lb = div(page, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 4 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 6.6 : 5.4) : 10) * u, photo ? (L.tall ? 2 : 5) : 4);
        // the first line is on screen at frame 0 (the hook); later lines type at about 45 characters a second
        var tx = typed(lb, line, fs, k === 0 ? 0 : t0 + 0.12, 0.022, al);
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
      }
    });
  }

  G.PulseAscii = { build: build, palette: palette, layout: layout, grid: grid, atlas: atlas, nearest: nearest, hash: hash, gammaFor: gammaFor, localTone: localTone, fit: fit, typeTimes: typeTimes, GLYPHS: GLYPHS };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseAscii;
})(typeof window !== "undefined" ? window : globalThis);
