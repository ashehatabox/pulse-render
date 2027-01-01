/*
 * Pulse Look part "torn" (Video styles plan §6.3 explainer-collage variant "sepia photo collage with a torn-paper window onto
 * the next scene"; after the general grammar of old sepia-toned prints and paper collage: every scene a plate printed in one
 * brown tone on old paper, every cut a ragged hole torn through the plate that widens until the next plate is all there is;
 * nothing copied: no real print, archive, photograph or typeface; every part drawn by us from the brand's colours, fonts, the
 * owner's photos and words).
 *
 * data.lookWorld = "torn" (set by a Look's `world: "torn"`, e.g. look.torn-window). The whole video is a stack of sepia PLATES
 * (#fx z 6): each photo beat the owner's photo printed once in a sepia ramp (deep brown shadows, cream paper lights, grain,
 * foxing toward the edges) on a sheet that fills the frame; the line on a torn paper SLIP pasted across the plate (head
 * font, brown ink, the emphasis word in the brand colour deepened to read), the kicker on a small brand-colour tab. Every cut
 * a ragged HOLE opens in the plate at the next photo's focus point and tears outward (a white torn-fibre edge and a soft
 * shadow round it) until the next plate fills the frame. A words-only beat is a bare paper plate with the line printed on
 * it, large. Deterministic: timeline-driven only, seeded rag.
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
  var hash = function (a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  /** Paper, sepia ramp, slip, ink, emphasis and tab colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b");
    var paper = "#efe2c6", slip = "#f7efdc", ink = "#2a1a10", dark = "#2b1a0f";
    var em = a; for (var q = 0; q < 16 && con(em, slip) < 4.6; q++) em = mixH(em, "#1c0f08", 0.12);
    var tab = a, tabInk = "#fbf5e8";
    for (var q2 = 0; q2 < 16 && con(tabInk, tab) < 4.6; q2++) tab = mixH(tab, "#1c0f08", 0.12);
    return { paper: paper, slip: slip, ink: ink, dark: dark, light: "#f1e3c4", em: em, tab: tab, tabInk: tabInk, fibre: "#fbf6ea", shadow: "rgba(40,22,8,0.42)" };
  }

  /** The ragged hole: n points round (cx, cy) at radius R with a torn edge. Pure (tests): same seed, same rag. */
  function rag(cx, cy, R, seed, n, u) {
    n = n || 56; var pts = [], amp = Math.min(R * 0.28, 7 * (u || 10));
    for (var i = 0; i < n; i++) {
      var th = (i / n) * Math.PI * 2;
      var j = (hash(i, seed) - 0.5) * 0.9 + (hash(Math.floor(i / 4), seed + 7) - 0.5) * 1.1 + Math.sin(th * 3 + seed) * 0.35;
      var r = Math.max(0, R + amp * j);
      pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
    }
    return pts;
  }
  var poly = function (pts) { return "polygon(" + pts.map(function (p) { return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px"; }).join(",") + ")"; };

  /** Where the slip, tab and words-only text sit; 9:16 words inside 288-1248 px. `caps`: the voice's captions play, and in square and wide they start at 71% of the height, so the slip ends above them. Pure (tests). */
  function layout(W, H, caps) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9) return { tall: true, u: u, slip: { x: 0.07 * W, y: 0.19 * H, w: 0.86 * W, h: 0.17 * H }, tab: { x: 0.1 * W, y: 0.158 * H, h: 0.03 * H }, words: { x: 0.1 * W, y: 0.2 * H, w: 0.8 * W, h: 0.42 * H } };
    var wide = W > H * 1.3;
    var top = caps ? 0.425 : 0.62;
    return { tall: false, u: u, slip: { x: (wide ? 0.08 : 0.06) * W, y: top * H, w: (wide ? 0.55 : 0.88) * W, h: 0.27 * H }, tab: { x: (wide ? 0.1 : 0.08) * W, y: (top - 0.055) * H, h: 0.05 * H }, words: { x: 0.12 * W, y: 0.18 * H, w: 0.76 * W, h: 0.64 * H } };
  }

  /** The photo as a sepia plate (cover-fitted to W×H with its focus), painted once. */
  function sepiaPaint(img, W, H, fx, fy, P) {
    var s = Math.min(1, 1100 / Math.max(W, H)), cw = Math.round(W * s), ch = Math.round(H * s);
    var iw = img.naturalWidth, ih = img.naturalHeight, sc = Math.max(cw / iw, ch / ih), dw = iw * sc, dh = ih * sc;
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    x.drawImage(img, (cw - dw) * fx, (ch - dh) * fy, dw, dh);
    var im = x.getImageData(0, 0, cw, ch), d = im.data, D = rgb(P.dark), L = rgb(P.light), M = [138, 96, 58];
    for (var y = 0; y < ch; y++) for (var xx = 0; xx < cw; xx++) {
      var q = (y * cw + xx) * 4, l = (0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]) / 255;
      l = Math.min(1, Math.max(0, (l - 0.04) / 0.9)); l = l * l * (3 - 2 * l) * 0.75 + l * 0.25;
      l += (hash(xx * 0.9, y * 1.7) - 0.5) * 0.06;
      var r, g, b;
      if (l < 0.5) { var t = l / 0.5; r = D[0] + (M[0] - D[0]) * t; g = D[1] + (M[1] - D[1]) * t; b = D[2] + (M[2] - D[2]) * t; }
      else { var t2 = (l - 0.5) / 0.5; r = M[0] + (L[0] - M[0]) * t2; g = M[1] + (L[1] - M[1]) * t2; b = M[2] + (L[2] - M[2]) * t2; }
      d[q] = r; d[q + 1] = g; d[q + 2] = b;
    }
    x.putImageData(im, 0, 0);
    // foxing and a darker edge, like an old print
    var gr = x.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.38, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.6);
    gr.addColorStop(0, "rgba(70,40,15,0)"); gr.addColorStop(1, "rgba(70,40,15,0.42)"); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
    for (var f = 0; f < 22; f++) { var fxp = hash(f, 2) * cw, fyp = hash(f, 5) * ch, fr = (0.004 + hash(f, 8) * 0.01) * cw; var fg = x.createRadialGradient(fxp, fyp, 0, fxp, fyp, fr); fg.addColorStop(0, "rgba(120,70,25," + (0.05 + hash(f, 11) * 0.08).toFixed(2) + ")"); fg.addColorStop(1, "rgba(120,70,25,0)"); x.fillStyle = fg; x.fillRect(fxp - fr, fyp - fr, 2 * fr, 2 * fr); }
    return c.toDataURL("image/jpeg", 0.9);
  }

  /** A bare old paper plate (words-only beats), painted once. */
  function paperPaint(W, H, P) {
    var c = document.createElement("canvas"), s = 0.5; c.width = Math.round(W * s); c.height = Math.round(H * s); var x = c.getContext("2d");
    x.fillStyle = P.paper; x.fillRect(0, 0, c.width, c.height);
    var im = x.getImageData(0, 0, c.width, c.height), d = im.data;
    for (var y = 0; y < c.height; y++) for (var xx = 0; xx < c.width; xx++) { var q = (y * c.width + xx) * 4, n = (hash(xx, y) - 0.5) * 12 + (hash(Math.floor(xx / 7), Math.floor(y / 5)) - 0.5) * 8; d[q] += n; d[q + 1] += n; d[q + 2] += n * 0.8; }
    x.putImageData(im, 0, 0);
    var gr = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.3, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) * 0.62);
    gr.addColorStop(0, "rgba(120,75,25,0)"); gr.addColorStop(1, "rgba(120,75,25,0.32)"); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = "rgba(60,35,15,0.55)"; x.lineWidth = Math.max(1, c.width * 0.003); x.strokeRect(c.width * 0.05, c.height * 0.05, c.width * 0.9, c.height * 0.9);
    x.lineWidth = Math.max(1, c.width * 0.0012); x.strokeRect(c.width * 0.062, c.height * 0.062 * (c.width / c.height > 1 ? 1.6 : 0.6), c.width * 0.876, c.height * (1 - 2 * 0.062 * (c.width / c.height > 1 ? 1.6 : 0.6)));
    return c.toDataURL("image/jpeg", 0.88);
  }

  /** The words with *emphasis* as spans. */
  function setWords(node, line, P) {
    String(line || "").split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return;
      var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span"); sp.textContent = em ? seg.slice(1, -1) : seg;
      if (em) { sp.style.color = P.em; sp.style.fontStyle = "italic"; }
      node.appendChild(sp);
    });
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), caps = (!o.data || o.data.captions !== false) && !!(S.audio && S.audio.groups && S.audio.groups.length), L = layout(W, H, caps), u = L.u;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "tornx");
    host.setAttribute("data-why", "the whole video a stack of sepia plates; every cut a hole torn through the plate onto the next one");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    var paperUrl = null; try { paperUrl = paperPaint(W, H, P); } catch (e) { paperUrl = null; }
    var focusOf = function (i) {
      if (!isPhoto(i)) return [0.5 * W, 0.55 * H];
      var b = B[i], img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var iw = img.naturalWidth || W, ih = img.naturalHeight || H, sc = Math.max(W / iw, H / ih), dw = iw * sc, dh = ih * sc;
      var x = (W - dw) * fx + fx * dw, y = (H - dh) * fy + fy * dh;
      // keep the hole's start off the words' band
      var cy = Math.min(Math.max(y, L.tall ? 0.48 * H : 0.2 * H), L.tall ? 0.8 * H : L.tab.y - 0.015 * H);
      return [Math.min(Math.max(x, 0.2 * W), 0.8 * W), cy];
    };
    var plates = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      // the plate's own group: the fibre edge and shadow under it are drawn as it opens
      var shadowR = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + 3 * k, background: P.shadow, filter: "blur(" + px(0.9 * u) + ")", visibility: "hidden" });
      var fibre = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 11 + 3 * k, background: P.fibre, visibility: "hidden" });
      var pl = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 12 + 3 * k, overflow: "hidden", background: P.paper, visibility: k === 0 ? "visible" : "hidden" });
      plates.push(pl);
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, url = null;
        try { if (img.complete && img.naturalWidth) url = sepiaPaint(img, W, H, fx, fy, P); } catch (e) { url = null; }
        var ph = div(pl, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + (url || img.getAttribute("src")) + '")', backgroundSize: "cover", backgroundPosition: url ? "50% 50%" : (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (!url) ph.style.filter = "sepia(0.9) contrast(0.95) brightness(0.98)";
        ph.setAttribute("data-why", "the owner's photo printed once as an old sepia plate: one brown tone, cream lights, foxing");
        // a slow push toward the focus: the plate is looked at closely
        gsap.set(ph, { transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%" });
        tl.fromTo(ph, { scale: 1.0 }, { scale: 1.06, duration: tEnd - t0 + 1, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else {
        var pp = div(pl, { left: 0, top: 0, width: "100%", height: "100%", backgroundSize: "100% 100%", background: paperUrl ? 'url("' + paperUrl + '") 0 0 / 100% 100%' : P.paper });
        pp.setAttribute("data-why", "a words-only beat: a bare paper plate with the line printed on it");
      }
      // the words
      if (line) {
        if (photo) {
          var rot = (k % 2 ? 1 : -1) * (0.8 + hash(k, 3) * 1.2);
          var slip = div(pl, { left: px(L.slip.x), top: px(L.slip.y), width: px(L.slip.w), height: px(L.slip.h), zIndex: 3 });
          // the slip's ragged ends: torn left and right, cut top and bottom
          var sp = [];
          for (var e = 0; e <= 10; e++) sp.push([(hash(e, k + 1) * 1.6).toFixed(1) + "%", (e * 10) + "%"]);
          var sp2 = []; for (var e2 = 10; e2 >= 0; e2--) sp2.push([(100 - hash(e2, k + 9) * 1.6).toFixed(1) + "%", (e2 * 10) + "%"]);
          var slipBg = div(slip, { left: 0, top: 0, width: "100%", height: "100%", background: P.slip, clipPath: "polygon(" + sp.concat(sp2).map(function (p) { return p[0] + " " + p[1]; }).join(",") + ")", boxShadow: "0 0 0 transparent" });
          slipBg.style.backgroundImage = "linear-gradient(180deg, rgba(255,255,255,0.35), rgba(120,80,30,0.08))";
          var sh = div(slip, { left: px(0.6 * u), top: px(0.8 * u), width: "100%", height: "100%", background: "rgba(40,22,8,0.35)", filter: "blur(" + px(0.6 * u) + ")", zIndex: -1, clipPath: slipBg.style.clipPath });
          var tx = div(slip, { left: px(3.2 * u), top: px(1.6 * u), width: px(L.slip.w - 6.4 * u), height: px(L.slip.h - 3.2 * u), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", textAlign: L.tall ? "center" : "left", color: P.ink, fontSize: px((L.tall ? 8 : 6.4) * u), lineHeight: "1.12" }, "tornline");
          var ti = document.createElement("div"); tx.appendChild(ti); setWords(ti, line, P);
          for (var z = 0; z < 24 && (ti.offsetHeight > parseFloat(tx.style.height) + 1 || ti.scrollWidth > parseFloat(tx.style.width) + 1); z++) tx.style.fontSize = px(parseFloat(tx.style.fontSize) * 0.94);
          slip.setAttribute("data-why", "the line on a torn paper slip pasted across the plate; the emphasis word in the brand colour");
          gsap.set(slip, { rotation: rot });
          if (k > 0) tl.fromTo(slip, { opacity: 0, scale: 1.08, y: -1.5 * u }, { opacity: 1, scale: 1, y: 0, duration: 0.38, ease: "power3.out", immediateRender: true }, t0 + 0.12);
          tl.fromTo(slip, { y: 0 }, { y: -0.8 * u, duration: tEnd - t0, ease: "sine.inOut", immediateRender: false }, t0 + (k > 0 ? 0.5 : 0));
        } else {
          var wb = div(pl, { left: px(L.words.x), top: px(L.words.y), width: px(L.words.w), height: px(L.words.h), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: P.ink, fontSize: px((L.tall ? 9.5 : 8) * u), lineHeight: "1.1", zIndex: 3 }, "tornline");
          var wi = document.createElement("div"); wb.appendChild(wi); setWords(wi, line, P);
          for (var z2 = 0; z2 < 24 && (wi.offsetHeight > L.words.h + 1 || wi.scrollWidth > L.words.w + 1); z2++) wb.style.fontSize = px(parseFloat(wb.style.fontSize) * 0.94);
          var rule = div(pl, { left: px(0.35 * W), width: px(0.3 * W), top: px(L.words.y + L.words.h + 1.5 * u), height: px(0.35 * u), background: P.em, zIndex: 3, transformOrigin: "50% 50%" });
          if (k > 0) {
            tl.fromTo(wi.children, { opacity: 0, y: 1.2 * u }, { opacity: 1, y: 0, duration: 0.32, ease: "power2.out", stagger: 0.07, immediateRender: true }, t0 + 0.15);
            tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power2.out", immediateRender: true }, t0 + 0.35);
          }
          tl.fromTo(wb, { scale: 1 }, { scale: 1.03, duration: tEnd - t0, ease: "sine.inOut", immediateRender: false }, t0);
        }
      }
      if (kick && photo) {
        var tb = div(pl, { left: px(L.tab.x), top: px(L.tab.y), height: px(L.tab.h), padding: "0 " + px(1.6 * u), display: "flex", alignItems: "center", background: P.tab, color: P.tabInk, fontSize: px(L.tall ? 2.9 * u : 2.6 * u), whiteSpace: "nowrap", zIndex: 4, boxShadow: "0 " + px(0.3 * u) + " " + px(0.8 * u) + " rgba(40,22,8,0.35)" }, "tornkick");
        tb.textContent = kick;
        for (var z3 = 0; z3 < 10 && tb.offsetWidth > 0.8 * W; z3++) tb.style.fontSize = px(parseFloat(tb.style.fontSize) * 0.92);
        gsap.set(tb, { rotation: (k % 2 ? -1.5 : 1.2) });
        tb.setAttribute("data-why", "the kicker on a small brand-colour tab pasted over the slip's corner");
        if (k > 0) tl.fromTo(tb, { opacity: 0, x: -2 * u }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out", immediateRender: true }, t0 + 0.3);
      }
      // the tear: from k > 0 this plate opens through the one before as a ragged hole that widens from its focus point
      if (k > 0) {
        var c = focusOf(i), Rmax = Math.hypot(Math.max(c[0], W - c[0]), Math.max(c[1], H - c[1])) * 1.35, seed = 17 + k * 5;
        var ts = t0 - 0.72, td = 0.8, pr = { r: 0 };
        var paint = function () {
          var r = pr.r, g = Math.min(1, r / (8 * u));
          pl.style.clipPath = poly(rag(c[0], c[1], r, seed, 56, u));
          fibre.style.clipPath = poly(rag(c[0], c[1], r + g * (1.4 * u + r * 0.025), seed, 56, u));
          shadowR.style.clipPath = poly(rag(c[0], c[1], r + g * (2.4 * u + r * 0.035), seed, 56, u));
        };
        pl.style.clipPath = poly(rag(c[0], c[1], 0, seed, 56, u));
        tl.set([pl, fibre, shadowR], { visibility: "visible" }, ts);
        tl.to(pr, { r: Rmax, duration: td, ease: "power2.in", onUpdate: paint }, ts);
        tl.call(function () { pl.style.clipPath = "none"; }, null, ts + td + 0.01);
        tl.set([fibre, shadowR], { visibility: "hidden" }, ts + td + 0.02);
        // the first tug: the hole starts small and stalls a moment, as paper resists
        var plb = plates[k - 1];
        tl.fromTo(plb, { x: 0, y: 0 }, { x: (k % 2 ? 0.4 : -0.4) * u, y: 0.3 * u, duration: 0.12, ease: "power1.inOut", yoyo: true, repeat: 1, immediateRender: false }, ts);
        tl.set(plb, { visibility: "hidden" }, ts + td + 0.1);
        pl.setAttribute("data-why", "every cut a ragged hole torn through the last plate at the next photo's focus, widening onto the next plate");
      }
      if (tNext == null) tl.set(pl, { visibility: "hidden" }, lastAt);
    });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseTorn = { build: build, palette: palette, rag: rag, layout: layout };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseTorn;
})(typeof window !== "undefined" ? window : globalThis);
