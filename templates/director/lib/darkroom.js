/*
 * Pulse Look part "darkroom" (after the general grammar of a photographic darkroom under a red safelight: a blank sheet slid
 * into a developing tray, the picture coming up out of the white, shadows first, while the tray is rocked; the finished
 * print lifted out and pegged on a drying line; nothing copied: no real darkroom, paper, brand or typeface; every part drawn
 * by us from the brand's colours, fonts, the owner's photos and words).
 *
 * data.lookWorld = "darkroom" (set by a Look's `world: "darkroom"`, e.g. look.darkroom-print). The whole video is ONE darkroom
 * (#fx z 6): a dark wall lit by one red safelight, a developing tray in the brand colour sunk toward the red dark, its
 * liquid catching a sheen that slides as the tray is rocked. Each photo beat a WHITE SHEET slides into the tray and the
 * owner's photo DEVELOPS on it (painted once as a warm black-and-white print seen under the safelight; it comes up from the
 * white, darks first, over about a second), turning a little with the rocking; the line is written on the wall above it in
 * the brand's head font (pale, the emphasis word in the brand colour lifted to read on the dark), the kicker on a strip of
 * white tape. Every cut the print is lifted out and goes up to the DRYING LINE across the top, where the earlier prints
 * hang on pegs (the last three). A words-only beat develops a TYPE PRINT: the line itself comes up on the sheet.
 * Deterministic: timeline-driven only (the rocking is a pure function of timeline time).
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

  /** Wall, words, emphasis, tray, print tones. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b");
    var wall = "#1a0806", words = "#f7dfd2", tape = "#efe4da", tapeInk = "#24100c";
    var em = mixH(a, "#ff5a3c", 0.15); for (var q = 0; q < 16 && con(em, wall) < 4.6; q++) em = mixH(em, "#ffe6da", 0.14);
    var typeEm = mixH(a, "#2a0d09", 0.25); for (var q2 = 0; q2 < 16 && con(typeEm, "#f1d2c4") < 4.6; q2++) typeEm = mixH(typeEm, "#2a0d09", 0.14);
    var tray = mixH(a, "#2a0a07", 0.5), rim = mixH(a, "#5a1d14", 0.35);
    return { wall: wall, words: words, em: em, tape: tape, tapeInk: tapeInk, tray: tray, rim: rim, liquid: "#200706", paper: "#f1d2c4", dark: "#1c0705", typeInk: "#2a0d09", typeEm: typeEm, line: "#7a3a2c", peg: mixH(a, "#e8c2b0", 0.35) };
  }

  /** The tray's rocking (degrees) at timeline time t: a slow, uneven agitation. Pure (tests). */
  function rock(t) { return 0.9 * Math.sin(t * 2.1) + 0.35 * Math.sin(t * 3.7 + 1.3); }

  /** How far a print has come up s seconds after it went in (0..1). Pure (tests). */
  function develop(s, dur) { var x = Math.max(0, Math.min(1, s / (dur || 1.1))); return 1 - Math.pow(1 - x, 2.2); }

  /** Tray, sheet, words, tape and drying line places; 9:16 words inside 288-1248 px. `caps`: the voice's captions play, and in square and wide they start at 71% of the height, so the words end above them. Pure (tests). */
  function layout(W, H, caps) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9) return { tall: true, u: u, line: 0.075 * H, hang: { h: 0.085 * H }, words: { x: 0.08 * W, y: 0.215 * H, w: 0.84 * W, h: 0.2 * H }, tape: { x: 0.08 * W, y: 0.172 * H, h: 0.03 * H }, tray: { x: 0.05 * W, y: 0.445 * H, w: 0.9 * W, h: 0.47 * H }, sheet: { x: 0.11 * W, y: 0.475 * H, w: 0.78 * W, h: 0.41 * H } };
    var wide = W > H * 1.3;
    return { tall: false, u: u, line: 0.07 * H, hang: { h: 0.12 * H }, words: { x: (wide ? 0.56 : 0.57) * W, y: 0.34 * H, w: (wide ? 0.38 : 0.39) * W, h: (caps ? 0.36 : 0.5) * H }, tape: { x: (wide ? 0.56 : 0.57) * W, y: 0.26 * H, h: 0.05 * H }, tray: { x: 0.04 * W, y: 0.24 * H, w: (wide ? 0.48 : 0.5) * W, h: 0.72 * H }, sheet: { x: 0.075 * W, y: 0.29 * H, w: (wide ? 0.41 : 0.43) * W, h: 0.62 * H } };
  }

  /** The photo as a warm black-and-white print seen under the safelight, cover-fitted, painted once. */
  function printPaint(img, w, h, fx, fy, P) {
    var cw = Math.round(Math.min(1000, w)), ch = Math.round(cw * h / w);
    var iw = img.naturalWidth, ih = img.naturalHeight, sc = Math.max(cw / iw, ch / ih), dw = iw * sc, dh = ih * sc;
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    x.drawImage(img, (cw - dw) * fx, (ch - dh) * fy, dw, dh);
    var im = x.getImageData(0, 0, cw, ch), d = im.data, D = rgb(P.dark), L = rgb(P.paper);
    for (var y = 0; y < ch; y++) for (var xx = 0; xx < cw; xx++) {
      var q = (y * cw + xx) * 4, l = (0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]) / 255;
      l = Math.min(1, Math.max(0, (l - 0.05) / 0.88)); l = Math.pow(l, 1.15); l = l * l * (3 - 2 * l) * 0.6 + l * 0.4;
      l += (hash(xx * 0.8, y * 1.9) - 0.5) * 0.035;
      d[q] = D[0] + (L[0] - D[0]) * l; d[q + 1] = D[1] + (L[1] - D[1]) * l; d[q + 2] = D[2] + (L[2] - D[2]) * l;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.9);
  }

  function setWords(node, line, col) {
    String(line || "").split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return;
      var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span"); sp.textContent = em ? seg.slice(1, -1) : seg;
      if (em) sp.style.color = col;
      node.appendChild(sp);
    });
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), caps = (!o.data || o.data.captions !== false) && !!(S.audio && S.audio.groups && S.audio.groups.length), L = layout(W, H, caps), u = L.u;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.wall }, "darkx");
    host.setAttribute("data-why", "the whole video one darkroom under a red safelight: each print develops in the tray, then hangs on the line");
    // the wall and the safelight glow (breathing very slightly)
    div(host, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(180deg, #2a0c09 0%, " + P.wall + " 55%, #120403 100%)" });
    var glow = div(host, { left: px(-0.3 * W), top: px(-0.35 * H), width: px(1.2 * W), height: px(1.1 * H), background: "radial-gradient(closest-side, rgba(255,60,40,0.30), rgba(255,40,30,0.10) 55%, rgba(0,0,0,0) 100%)" });
    glow.setAttribute("data-why", "one red safelight from the upper left: the only light in the room");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    tl.fromTo(glow, { opacity: 0.85 }, { opacity: 1, duration: lastAt, ease: "sine.inOut", immediateRender: true }, 0);
    // drying line across the top
    var ln = div(host, { left: 0, top: px(L.line), width: "100%", height: px(0.32 * u), background: P.line, zIndex: 2, boxShadow: "0 " + px(0.5 * u) + " " + px(0.6 * u) + " rgba(0,0,0,0.5)" });
    ln.setAttribute("data-why", "the drying line: every developed print goes up here and stays, the earlier ones moving along");
    // the tray, rocked through the whole video
    var tray = div(host, { left: px(L.tray.x), top: px(L.tray.y), width: px(L.tray.w), height: px(L.tray.h), zIndex: 3, background: P.rim, borderRadius: px(2.2 * u), boxShadow: "0 " + px(1.6 * u) + " " + px(3 * u) + " rgba(0,0,0,0.6), inset 0 " + px(0.4 * u) + " 0 rgba(255,180,160,0.18)" });
    var liq = div(tray, { left: px(1.6 * u), top: px(1.6 * u), right: px(1.6 * u), bottom: px(1.6 * u), background: P.liquid, borderRadius: px(1.4 * u), overflow: "hidden", boxShadow: "inset 0 0 " + px(2 * u) + " rgba(0,0,0,0.8)" });
    var tint = div(liq, { left: 0, top: 0, width: "100%", height: "100%", background: P.tray, opacity: 0.35 });
    void tint;
    tray.setAttribute("data-why", "the developing tray in the brand colour sunk toward the red dark, rocked as prints develop");
    var sheen = div(liq, { left: "-60%", top: "-20%", width: "60%", height: "140%", zIndex: 50, background: "linear-gradient(100deg, rgba(255,120,100,0) 0%, rgba(255,150,130,0.16) 45%, rgba(255,150,130,0) 100%)" });
    var rk = { t: 0 };
    var applyRock = function () { var a = rock(rk.t); tray.style.transform = "rotate(" + (a * 0.55).toFixed(3) + "deg)"; sheen.style.transform = "translateX(" + ((0.5 + 0.5 * Math.sin(rk.t * 2.1)) * 260).toFixed(1) + "%) rotate(4deg)"; };
    tl.fromTo(rk, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: applyRock }, 0);
    applyRock();
    var hung = [], sh = L.sheet, hangH = L.hang.h;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      // the sheet in the tray (relative to the host, kept above the tray)
      var sheet = div(host, { left: px(sh.x), top: px(sh.y), width: px(sh.w), height: px(sh.h), zIndex: 10 + k, background: "#fbe9df", boxShadow: "0 " + px(0.4 * u) + " " + px(1 * u) + " rgba(0,0,0,0.55)", visibility: k === 0 ? "visible" : "hidden", overflow: "hidden" });
      var pic = div(sheet, { left: px(1.4 * u), top: px(1.4 * u), width: px(sh.w - 2.8 * u), height: px(sh.h - 2.8 * u), overflow: "hidden" });
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, url = null;
        try { if (img.complete && img.naturalWidth) url = printPaint(img, sh.w - 2.8 * u, sh.h - 2.8 * u, fx, fy, P); } catch (e) { url = null; }
        var ph = div(pic, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + (url || img.getAttribute("src")) + '")', backgroundSize: "cover", backgroundPosition: url ? "50% 50%" : (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (!url) ph.style.filter = "grayscale(1) sepia(0.5) hue-rotate(-20deg)";
        ph.setAttribute("data-why", "the owner's photo as a black-and-white print seen under the safelight, developing out of the white");
      } else {
        var tp = div(pic, { left: 0, top: 0, width: "100%", height: "100%", background: P.paper, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: P.typeInk, fontSize: px((L.tall ? 7.4 : 5.4) * u), lineHeight: "1.12", padding: px(3 * u), boxSizing: "border-box" }, "darkline");
        var ti = document.createElement("div"); tp.appendChild(ti); setWords(ti, line, P.typeEm);
        for (var z = 0; z < 24 && (ti.offsetHeight > sh.h - 8.8 * u || ti.scrollWidth > sh.w - 8.8 * u); z++) tp.style.fontSize = px(parseFloat(tp.style.fontSize) * 0.94);
        tp.setAttribute("data-why", "a words-only beat: a type print, the line itself developing on the sheet");
      }
      // developing: the picture comes up out of the white, darks first (brightness down, contrast up)
      var devDur = 1.05, dv = { p: k === 0 ? 0.55 : 0 }, start = k === 0 ? 0 : t0 + 0.2;
      var devPaint = function () { var p = dv.p; pic.style.filter = "contrast(" + (0.25 + 0.75 * p).toFixed(3) + ") brightness(" + (1 + 1.6 * (1 - p)).toFixed(3) + ")"; };
      devPaint();
      tl.to(dv, { p: 1, duration: k === 0 ? 0.5 : devDur, ease: "power1.out", onUpdate: devPaint, immediateRender: false }, start);
      // in: the blank sheet slides into the tray
      if (k > 0) {
        tl.set(sheet, { visibility: "visible" }, t0 - 0.35);
        tl.fromTo(sheet, { x: (L.tall ? 0.9 : -0.8) * W * (k % 2 ? 1 : -1) * (L.tall ? 1 : 1), rotation: (k % 2 ? 7 : -7) }, { x: 0, rotation: 0, duration: 0.5, ease: "power3.out", immediateRender: false }, t0 - 0.35);
      }
      // agitation: the sheet turns a little with the liquid while it develops and while it's read
      var ag = { t: 0 }, agPaint = function () { sheet.style.rotate = (rock(ag.t + k) * 0.8).toFixed(3) + "deg"; };
      tl.fromTo(ag, { t: t0 }, { t: tEnd, duration: Math.max(0.1, tEnd - t0), ease: "none", immediateRender: k === 0, onUpdate: agPaint }, t0);
      // out: lifted from the tray up to the drying line, where it hangs (photo prints only)
      if (tNext != null) {
        var tOut = tNext - 0.7;
        var hw = hangH * sh.w / sh.h, slot = hung.length, hx = (L.tall ? 0.06 : 0.05) * W + (slot % 4) * (hw + 2.4 * u);
        if (photo) {
          var sc = hangH / sh.h;
          tl.to(sheet, { x: hx - sh.x - (sh.w - hw) / 2, y: L.line + 1.2 * u - sh.y - (sh.h - hangH) / 2, scale: sc, rotation: (hash(k, 4) - 0.5) * 6, duration: 0.55, ease: "power2.inOut" }, tOut);
          var peg = div(host, { left: px(hx + hw / 2 - 0.8 * u), top: px(L.line - 1.2 * u), width: px(1.6 * u), height: px(3.6 * u), background: P.peg, borderRadius: px(0.4 * u), zIndex: 40, visibility: "hidden" });
          tl.set(peg, { visibility: "visible" }, tOut + 0.55);
          hung.push({ s: sheet, p: peg });
          if (hung.length > 4) { var old = hung[hung.length - 5]; tl.to([old.s, old.p], { opacity: 0, duration: 0.3 }, tOut + 0.3); }
        } else tl.to(sheet, { y: -0.4 * H, opacity: 0, duration: 0.45, ease: "power2.in" }, tOut);
      }
      // the line on the wall, the kicker on a strip of tape (photo beats)
      if (line && photo) {
        var wb = div(host, { left: px(L.words.x), top: px(L.words.y), width: px(L.words.w), height: px(L.words.h), zIndex: 30, display: "flex", alignItems: L.tall ? "center" : "flex-start", justifyContent: L.tall ? "center" : "flex-start", textAlign: L.tall ? "center" : "left", color: P.words, fontSize: px((L.tall ? 8.6 : 7) * u), lineHeight: "1.08", visibility: k === 0 ? "visible" : "hidden", textShadow: "0 0 " + px(1.4 * u) + " rgba(255,70,50,0.25)" }, "darkline");
        var wi = document.createElement("div"); wb.appendChild(wi); setWords(wi, line, P.em);
        for (var z2 = 0; z2 < 24 && (wi.offsetHeight > L.words.h + 1 || wi.scrollWidth > L.words.w + 1); z2++) wb.style.fontSize = px(parseFloat(wb.style.fontSize) * 0.94);
        wb.setAttribute("data-why", "the line on the wall above the tray, pale in the safelight; the emphasis word in the brand colour");
        if (k > 0) { tl.set(wb, { visibility: "visible" }, t0 + 0.1); tl.fromTo(wi.children, { opacity: 0, y: 1.2 * u }, { opacity: 1, y: 0, duration: 0.34, ease: "power2.out", stagger: 0.08, immediateRender: true }, t0 + 0.1); }
        if (tNext != null) { tl.to(wb, { opacity: 0, duration: 0.26, ease: "power2.in" }, tNext - 0.82); tl.set(wb, { visibility: "hidden" }, tNext - 0.5); }
        else tl.to(wb, { opacity: 0, duration: 0.3, ease: "power2.in" }, lastAt - 0.6);
      }
      if (kick) {
        var tb = div(host, { left: px(L.tape.x), top: px(L.tape.y), height: px(L.tape.h), padding: "0 " + px(1.4 * u), display: "flex", alignItems: "center", background: P.tape, color: P.tapeInk, fontSize: px(L.tall ? 3.4 * u : 2.9 * u), whiteSpace: "nowrap", zIndex: 31, visibility: k === 0 ? "visible" : "hidden", boxShadow: "0 " + px(0.3 * u) + " " + px(0.6 * u) + " rgba(0,0,0,0.5)" }, "darkkick");
        tb.textContent = kick; gsap.set(tb, { rotation: k % 2 ? 1.2 : -1.4 });
        for (var z3 = 0; z3 < 10 && tb.offsetWidth > 0.84 * W; z3++) tb.style.fontSize = px(parseFloat(tb.style.fontSize) * 0.92);
        if (!line || !photo) { tb.style.left = px(sh.x + 2 * u); tb.style.top = px(sh.y - L.tape.h - 1.5 * u); }
        tb.setAttribute("data-why", "the kicker written on a strip of white tape stuck to the wall");
        if (k > 0) { tl.set(tb, { visibility: "visible" }, t0 + 0.05); tl.fromTo(tb, { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: true }, t0 + 0.05); }
        if (tNext != null) tl.set(tb, { visibility: "hidden" }, tNext - 0.6);
      }
      if (tNext == null) tl.set(sheet, { visibility: "hidden" }, lastAt);
    });
    hung.forEach(function (h) { tl.set([h.s, h.p], { visibility: "hidden" }, lastAt); });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseDarkroom = { build: build, palette: palette, rock: rock, develop: develop, layout: layout };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseDarkroom;
})(typeof window !== "undefined" ? window : globalThis);
