/*
 * Pulse Look part "inlay" (Video styles plan section 6.3, photo treatments: "marquetry" [PPPP]; after the general
 * craft of wood inlay pictures, ideas only; every grain and seam computed by us in canvas from the owner's photo).
 *
 * data.lookWorld = "inlay" (set by a Look's `world: "inlay"`, e.g. look.marquetry). The whole video is one lacquered
 * wooden panel. Each photo beat the owner's photo (cover crop at the focus) is cut ONCE at build into four pieces by
 * its own light (the photo's 30/55/78 percentiles, smoothed so the pieces are big and cuttable) and each piece is
 * filled with a different veneer, its grain running its own way: dark walnut, a veneer dyed in the brand accent,
 * oak, and pale maple for the lightest part. Thin dark seams follow every edge between pieces; a light maple stringing
 * line frames the picture. The pieces are LAID IN one after another (darkest first, each settling from 1.035 with a
 * soft shadow), then a lacquer gleam crosses once. Every cut slides a new panel in from the right, pushing the old one
 * off to the left (a drawer of panels). The line is set in the head font in maple on the walnut (>= 7:1), the
 * *emphasis* in the dyed veneer's colour, the kicker in spaced oak capitals on a stringing rule. Words-only beats: the
 * words large on the panel. 9:16: kicker, picture and line inside 288-1248 px; square/wide: picture left, words right.
 * Deterministic: value noise from a fixed hash, no clock, no random; plain seekable tweens.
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

  /** The veneers (each a dark and a light tone of its grain), the panel and the word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5553a"), g = hexOk(brand && brand.ground, "#2b1d14"), k = hexOk(brand && brand.ink, "#f3ead8");
    var dark = lum(g) <= lum(k) ? g : k;
    var walnut = mixH("#4a2e1b", dark, 0.18), maple = mixH("#e9d3a6", lum(g) > lum(k) ? g : k, 0.15);
    var dye = mixH(a, "#6a3a1e", 0.22);
    var panel = mixH(walnut, "#000000", 0.32);
    var word = maple; for (var i = 0; i < 8 && con(word, panel) < 7; i++) word = mixH(word, "#ffffff", 0.2);
    var emph = mixH(a, "#ffffff", 0.05); for (var j = 0; j < 14 && con(emph, panel) < 4.5; j++) emph = mixH(emph, "#ffffff", 0.12);
    return {
      woods: [
        { name: "walnut", lo: mixH(walnut, "#000000", 0.35), hi: mixH(walnut, "#a0704a", 0.35), angle: 0.12 },
        { name: "dyed", lo: mixH(dye, "#000000", 0.3), hi: mixH(dye, "#ffffff", 0.18), angle: 1.35 },
        { name: "oak", lo: "#9c7140", hi: "#d2aa6c", angle: -0.55 },
        { name: "maple", lo: mixH(maple, "#b08a5a", 0.35), hi: mixH(maple, "#ffffff", 0.25), angle: 0.9 },
      ],
      panelLo: mixH(panel, "#000000", 0.25), panelHi: mixH(panel, "#8a5a36", 0.22), panel: panel,
      word: word, emph: emph, kick: mixH("#d2aa6c", word, 0.2), seam: "#1a0f08", string: mixH(maple, "#ffffff", 0.2),
    };
  }

  /** The panel's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.kick = { x: 0.08 * W, y: 0.152 * H, w: 0.84 * W, h: 0.028 * H };
      L.pic = { x: 0.07 * W, y: 0.192 * H, w: 0.86 * W, h: 0.33 * H };
      L.line = { x: 0.07 * W, y: 0.54 * H, w: 0.86 * W, h: 0.104 * H };
      L.stLine = { x: 0.08 * W, y: 0.26 * H, w: 0.84 * W, h: 0.36 * H };
    } else {
      L.pic = { x: 0.05 * W, y: 0.09 * H, w: 0.5 * W, h: 0.82 * H };
      L.kick = { x: 0.6 * W, y: 0.27 * H, w: 0.36 * W, h: 0.05 * H };
      L.line = { x: 0.6 * W, y: 0.34 * H, w: 0.36 * W, h: 0.42 * H };
      L.stLine = { x: 0.08 * W, y: 0.22 * H, w: 0.84 * W, h: 0.56 * H };
    }
    return L;
  }

  /** Smooth value noise from a fixed hash. Pure (tests). */
  function hash2(i, j) { var h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** Grain strength 0..1 at a point for a veneer running at `angle` (bands bent by noise, with fine streaks). Pure. */
  function grain(x, y, angle, seed) {
    var c = Math.cos(angle), s = Math.sin(angle), uu = x * c + y * s, vv = -x * s + y * c;
    var bend = noise(uu * 0.006 + seed, vv * 0.012) * 26 + noise(uu * 0.02, vv * 0.03 + seed) * 6;
    var ring = 0.5 + 0.5 * Math.sin((vv + bend) * 0.16);
    var streak = noise(uu * 0.004 + seed * 3, vv * 0.45);
    return Math.max(0, Math.min(1, 0.55 * Math.pow(ring, 2.2) + 0.45 * streak));
  }

  /** The four light levels of a photo: thresholds at its own percentiles. Pure (tests). */
  function levels(values) {
    var s = values.slice().sort(function (a, b) { return a - b; });
    var q = function (f) { return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
    return [q(0.3), q(0.55), q(0.78)];
  }
  function levelOf(v, th) { return v <= th[0] ? 0 : v <= th[1] ? 1 : v <= th[2] ? 2 : 3; }

  /** A veneer tile (grain painted once) as a canvas. */
  function veneerTile(wood, size, seed) {
    var c = document.createElement("canvas"); c.width = size; c.height = size;
    var x = c.getContext("2d"), im = x.createImageData(size, size), D = im.data, lo = rgb(wood.lo), hi = rgb(wood.hi);
    for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) {
      var g = grain(xx, yy, wood.angle, seed), o = (yy * size + xx) * 4;
      D[o] = lo[0] + (hi[0] - lo[0]) * g; D[o + 1] = lo[1] + (hi[1] - lo[1]) * g; D[o + 2] = lo[2] + (hi[2] - lo[2]) * g; D[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c;
  }

  /** The panel's walnut sheet at half size, painted once without a repeat (no tile seams). */
  function panelSheet(P, w, h) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"), im = x.createImageData(w, h), D = im.data, lo = rgb(P.panelLo), hi = rgb(P.panelHi);
    for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
      var g = grain(xx * 1.6, yy * 1.6, 0.04, 3), o = (yy * w + xx) * 4;
      D[o] = lo[0] + (hi[0] - lo[0]) * g; D[o + 1] = lo[1] + (hi[1] - lo[1]) * g; D[o + 2] = lo[2] + (hi[2] - lo[2]) * g; D[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c;
  }

  /** The photo cut into four veneer pieces (one canvas each) and their seams (one more canvas). */
  function paintInlay(cvs, seam, img, P, tiles, fx, fy) {
    try {
      var w = cvs[0].width, h = cvs[0].height;
      if (!img.naturalWidth) return false;
      var sw = Math.max(64, Math.round(w / 3)), sh = Math.max(64, Math.round(h / 3));
      var sm = document.createElement("canvas"); sm.width = sw; sm.height = sh;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(sw / iw, sh / ih), cw = sw / s, ch = sh / s;
      var sx = Math.max(0, Math.min(iw - cw, fx * iw - cw / 2)), sy = Math.max(0, Math.min(ih - ch, fy * ih - ch / 2));
      sc.filter = "blur(" + Math.max(1.5, sw / 110).toFixed(1) + "px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, sw, sh); sc.filter = "none";
      var d = sc.getImageData(0, 0, sw, sh).data, N = sw * sh, V = [];
      for (var p = 0; p < N; p++) V.push(0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2]);
      var th = levels(V);
      // the level map at full size: each level's mask blurred and cut again, so the pieces have smooth, cuttable edges
      var Lmap = new Uint8Array(w * h);
      for (var lv = 1; lv < 4; lv++) {
        var mk = sc.createImageData(sw, sh), M = mk.data;
        for (var q = 0; q < N; q++) M[q * 4 + 3] = levelOf(V[q], th) >= lv ? 255 : 0;
        var t1 = document.createElement("canvas"); t1.width = sw; t1.height = sh; t1.getContext("2d").putImageData(mk, 0, 0);
        var big = document.createElement("canvas"); big.width = w; big.height = h; var bc = big.getContext("2d");
        bc.filter = "blur(" + Math.max(2, w / 220).toFixed(1) + "px)"; bc.drawImage(t1, 0, 0, w, h); bc.filter = "none";
        var bd = bc.getImageData(0, 0, w, h).data;
        for (var r = 0; r < w * h; r++) if (bd[r * 4 + 3] >= 128) Lmap[r] = lv;
      }
      for (var k = 0; k < 4; k++) {
        var ctx = cvs[k].getContext("2d");
        ctx.fillStyle = ctx.createPattern(tiles[k], "repeat"); ctx.fillRect(0, 0, w, h);
        var id = ctx.getImageData(0, 0, w, h), Dd = id.data;
        for (var z = 0; z < w * h; z++) if (Lmap[z] !== k) Dd[z * 4 + 3] = 0;
        ctx.putImageData(id, 0, 0);
      }
      // seams: a dark line wherever the level changes (and a faint light edge just inside the lighter piece)
      var sx2 = seam.getContext("2d"), si = sx2.createImageData(w, h), SD = si.data, sc2 = rgb(P.seam);
      for (var yy = 1; yy < h - 1; yy++) for (var xx = 1; xx < w - 1; xx++) {
        var o = yy * w + xx, me = Lmap[o];
        if (Lmap[o + 1] !== me || Lmap[o + w] !== me || Lmap[o - 1] !== me || Lmap[o - w] !== me) { var a = o * 4; SD[a] = sc2[0]; SD[a + 1] = sc2[1]; SD[a + 2] = sc2[2]; SD[a + 3] = 230; }
      }
      sx2.putImageData(si, 0, 0);
      return true;
    } catch (e) { return false; }
  }

  /** Font size for the head font (about 0.56 em a letter) within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.58), h / (n * 1.18)));
    return best;
  }

  /** When the four pieces are laid in, after the panel arrives. Pure (tests). */
  function layTimes(first) { return first ? [0, 0, 0.12, 0.3] : [0, 0.18, 0.36, 0.54]; }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.panel }, "inlayfx");
    host.setAttribute("data-why", "the whole video on lacquered wooden panels; each photo cut into four veneers by its light and laid in piece by piece");
    var tiles = null, panelTile = null;
    try {
      tiles = P.woods.map(function (wd, n) { return veneerTile(wd, 1024, 11 + n * 7); });
      panelTile = panelSheet(P, Math.ceil(W / 2), Math.ceil(H / 2));
    } catch (e) { tiles = null; }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var SL = 0.36; // half the slide between panels

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var page = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 + k, overflow: "hidden", background: P.panel, boxShadow: "-1.2vmin 0 2.4vmin rgba(0,0,0,0.5)" });
      page.setAttribute("data-why", "one lacquered panel; the next one slides in from the right and pushes it off");
      if (panelTile) { var pcv = document.createElement("canvas"); pcv.width = panelTile.width; pcv.height = panelTile.height; pcv.getContext("2d").drawImage(panelTile, 0, 0); Object.assign(pcv.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) }); page.appendChild(pcv); }
      // the lacquer: a soft light from the upper left over the whole panel
      div(page, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(135deg, rgba(255,240,215,0.16), rgba(255,240,215,0) 45%, rgba(0,0,0,0.22))", zIndex: 1 });
      if (k > 0) {
        gsap.set(page, { x: W });
        tl.to(page, { x: 0, duration: 2 * SL, ease: "power3.inOut", immediateRender: false }, t0 - SL);
      }
      // the outgoing panel is pushed off to the left and falls into the shadow of the incoming one
      var shade = div(page, { left: 0, top: 0, width: "100%", height: "100%", background: "#000", opacity: 0, zIndex: 9 });
      if (tNext != null) { tl.to(page, { x: -0.38 * W, duration: 2 * SL, ease: "power3.inOut", immediateRender: false }, tNext - SL); tl.to(shade, { opacity: 0.45, duration: 2 * SL, ease: "power2.in", immediateRender: false }, tNext - SL); }
      if (tNext != null) tl.set(page, { visibility: "hidden" }, tNext + SL + 0.05);
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var FB = L.pic, fw = Math.round(FB.w), fh = Math.round(FB.h), sw0 = Math.max(3, 0.7 * u);
        // the stringing: a thin maple line and a dark line framing the picture
        div(page, { left: px(FB.x - 2.2 * sw0), top: px(FB.y - 2.2 * sw0), width: px(fw + 4.4 * sw0), height: px(fh + 4.4 * sw0), border: px(sw0) + " solid " + P.string, outline: px(sw0 * 0.6) + " solid " + P.seam, boxSizing: "border-box", zIndex: 2 });
        var box = div(page, { left: px(FB.x), top: px(FB.y), width: px(fw), height: px(fh), overflow: "hidden", background: P.woods[0].lo, zIndex: 3 });
        var img = el("bi" + i);
        var fbk = div(box, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "sepia(0.9) contrast(1.3) saturate(1.4)" });
        var cvs = [0, 1, 2, 3].map(function (n) { var c = document.createElement("canvas"); c.width = fw; c.height = fh; Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(fw), height: px(fh), display: "none", transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" }); box.appendChild(c); return c; });
        var seam = document.createElement("canvas"); seam.width = fw; seam.height = fh; Object.assign(seam.style, { position: "absolute", left: "0", top: "0", width: px(fw), height: px(fh), display: "none" }); box.appendChild(seam);
        if (tiles) {
          (function (cvs, seam, img, fbk, fx, fy) {
            var go = function () { if (paintInlay(cvs, seam, img, P, tiles, fx, fy)) { cvs.forEach(function (c) { c.style.display = "block"; }); seam.style.display = "block"; fbk.style.display = "none"; } };
            if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
          })(cvs, seam, img, fbk, fx, fy);
        }
        // the pieces laid in one after another: each settles from 1.035 (the seams come with the last)
        var lay = layTimes(k === 0), tIn = k === 0 ? 0 : t0 + 0.05;
        cvs.forEach(function (c, n) {
          if ((k === 0 && n < 2) || n === 0) return; // the walnut ground piece comes with the panel
          gsap.set(c, { opacity: 0, scale: 1.035 });
          tl.to(c, { opacity: 1, scale: 1, duration: 0.32, ease: "power2.out", immediateRender: false }, tIn + lay[n]);
        });
        gsap.set(seam, { opacity: k === 0 ? 0.5 : 0 });
        tl.to(seam, { opacity: 1, duration: 0.3, ease: "power1.out", immediateRender: false }, tIn + lay[3] + 0.1);
        // one lacquer gleam across the finished picture
        var gl = div(box, { left: 0, top: 0, width: px(0.5 * fw), height: px(fh), background: "linear-gradient(100deg, rgba(255,245,225,0), rgba(255,245,225,0.28), rgba(255,245,225,0))", zIndex: 5 });
        gsap.set(gl, { x: -0.6 * fw });
        tl.to(gl, { x: 1.2 * fw, duration: 0.9, ease: "power1.inOut", immediateRender: false }, tIn + lay[3] + 0.35);
      }
      var fadeIn = function (node) { if (k === 0) return; gsap.set(node, { opacity: 0 }); tl.to(node, { opacity: 1, duration: 0.3, ease: "power1.out", immediateRender: false }, t0 + 0.2); };
      if (kick && photo) {
        var kc = div(page, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", gap: px(1.4 * u), color: P.kick, fontSize: px(Math.max(28, Math.min(L.kick.h * 0.74, 3.2 * u))), zIndex: 4 }, "inlaykick");
        var rl = function () { return div(kc, { position: "relative", width: px(5 * u), height: px(Math.max(2, 0.35 * u)), background: P.string, flex: "0 0 auto" }); };
        if (L.tall) rl();
        var kt = document.createElement("span"); kt.textContent = kick; kc.appendChild(kt);
        for (var kq = 0; kq < 12 && kt.offsetWidth > (L.tall ? 0.66 * W : L.kick.w) + 1; kq++) { if (!kq) kt.style.letterSpacing = "0.1em"; else kt.style.fontSize = px(parseFloat(kt.style.fontSize || kc.style.fontSize) * 0.93); } // a long label ran out of a square frame
        if (L.tall) rl();
        fadeIn(kc);
      }
      if (line) {
        var LB = photo ? L.line : L.stLine, al = L.tall || !photo ? "center" : "left";
        var lb = div(page, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 4 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 7.4 : 6.2) : 11) * u, photo ? (L.tall ? 2 : 5) : 4);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.word, textAlign: al, textShadow: "0 -1px 0 rgba(0,0,0,0.65), 0 1px 0 rgba(255,235,200,0.18)" }, "inlayline");
        tx.style.position = "relative";
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.emph; c.style.fontStyle = "italic"; c.style.whiteSpace = "nowrap"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        fadeIn(tx);
      }
    });
  }

  G.PulseInlay = { build: build, palette: palette, layout: layout, noise: noise, grain: grain, levels: levels, levelOf: levelOf, fit: fit, layTimes: layTimes };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseInlay;
})(typeof window !== "undefined" ? window : globalThis);
