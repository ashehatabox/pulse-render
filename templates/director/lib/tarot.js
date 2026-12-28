/*
 * Pulse Look part "tarot" (Video styles plan section 6.3, framing devices: "tarot card"; after the general grammar of
 * printed fortune-card decks: a tall card with rounded corners and a double border, an arched picture window, a cartouche
 * at the top and a lettered title panel at the foot, flat block-printed tones with ink contours, a patterned card back,
 * cards dealt on a cloth and turned face up; nothing copied: no real deck, card name, figure, symbol or numbering;
 * every part drawn by us from the brand's colours, the owner's photo and the owner's words).
 *
 * data.lookWorld = "tarot" (set by a Look's `world: "tarot"`, e.g. look.tarot-card). The whole video is ONE dark cloth
 * table under a lamp. Each beat is ONE tall card: the photo printed once in four flat block tones (ink, accent, sand,
 * card stock) with ink contours where the tones meet, inside an arched window; the brand's initial in the top
 * cartouche (never a number); the kicker in spaced capitals and the line on the title panel at the foot. Every cut is a
 * DEAL AND TURN: the next card slides in face down from the deck (its back a gold lattice round the initial), lands on
 * the last one and is turned face up by a 2-D squash. While read, the card breathes, a glint runs once along its gilt
 * border and the lamp flickers on seeded steps. A words-only beat is a card with a drawn sun emblem in the window.
 * Deterministic: prints painted once; the lamp flicker is a seeded step function of time.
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

  /** Cloth, card stock, ink, gold, print tones and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k;
    var cloth = mixH(dark, "#0d0b12", 0.55); for (var q = 0; q < 8 && lum(cloth) > 0.03; q++) cloth = mixH(cloth, "#000000", 0.25);
    var stock = mixH("#f1e4c6", lum(g) > lum(k) ? g : k, 0.15); if (lum(stock) < 0.65) stock = mixH(stock, "#fbf3df", 0.6);
    var ink = "#1d1712";
    var gold = mixH("#c9a24a", a, 0.25); for (var q2 = 0; q2 < 6 && con(gold, cloth) < 4; q2++) gold = mixH(gold, "#f5dc8e", 0.25);
    var tone = a; for (var q3 = 0; q3 < 8 && con(tone, stock) < 2.2; q3++) tone = mixH(tone, ink, 0.15);
    for (var q4 = 0; q4 < 6 && con(tone, ink) < 1.9; q4++) tone = mixH(tone, stock, 0.12);
    var sand = mixH(stock, tone, 0.3);
    var panel = mixH(stock, "#ffffff", 0.25);
    var emph = a; for (var q5 = 0; q5 < 12 && con(emph, panel) < 4.5; q5++) emph = mixH(emph, ink, 0.14);
    var back = mixH(a, "#000000", 0.55); for (var q6 = 0; q6 < 6 && con(gold, back) < 3; q6++) back = mixH(back, "#000000", 0.3);
    return { cloth: cloth, stock: stock, ink: ink, gold: gold, tone: tone, sand: sand, panel: panel, words: ink, emph: emph, kick: emph, back: back };
  }

  /** Places in pixels: the card, and inside it the cartouche, window, kicker and title panel. 9:16: every word inside
   *  288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u }, card;
    if (tall) card = { w: 0.6 * W, h: 0.52 * H, y: 0.142 * H };
    else card = { h: 0.9 * H, w: 0.9 * H * 0.62, y: 0.05 * H };
    card.x = (W - card.w) / 2; L.card = card;
    var cw = card.w, ch = card.h;
    L.cart = { x: 0.36 * cw, y: 0.035 * ch, w: 0.28 * cw, h: 0.07 * ch };
    L.win = { x: 0.1 * cw, y: 0.12 * ch, w: 0.8 * cw, h: 0.52 * ch };
    L.kick = { x: 0.08 * cw, y: 0.655 * ch, w: 0.84 * cw, h: 0.055 * ch };
    L.panel = { x: 0.08 * cw, y: 0.72 * ch, w: 0.84 * cw, h: 0.24 * ch };
    return L;
  }

  /** Lamp brightness at time t: a seeded step function, 8 steps a second, in [0.82, 1]. Pure (tests). */
  function flicker(t) { var n = Math.floor(t * 8); var s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; s -= Math.floor(s); return 0.82 + 0.18 * s; }

  /** Font size for the title within `lines` lines (~0.55 em a character). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.6), (w * n) / (chars * 0.56), h / (n * 1.18)));
    return best;
  }

  /** The brand's initial for the cartouche and the card back. Pure (tests). */
  function initial(brand) { var m = String((brand && brand.name) || "").replace(/^the\s+/i, "").match(/[A-Za-z0-9\u00C0-\u024F]/); return m ? m[0].toUpperCase() : "\u2726"; }

  function printPaint(img, w, h, fx, fy, P) {
    var cw = Math.round(Math.min(720, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.filter = "blur(2.2px)";
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    x.filter = "none";
    var im = x.getImageData(0, 0, cw, ch), d = im.data, N = cw * ch, Y = new Float32Array(N);
    for (var p = 0; p < N; p++) Y[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
    var smp = Array.from(Y.filter(function (v, ix) { return ix % 11 === 0; })).sort(function (a, b) { return a - b; });
    var q = function (f) { return smp[Math.floor(smp.length * f)]; }, t1 = q(0.22), t2 = q(0.5), t3 = q(0.78);
    var lv = new Uint8Array(N); for (var p2 = 0; p2 < N; p2++) { var v = Y[p2]; lv[p2] = v < t1 ? 0 : v < t2 ? 1 : v < t3 ? 2 : 3; }
    var cols = [P.ink, P.tone, P.sand, P.stock].map(rgb), ink = rgb(P.ink);
    for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) {
      var i = yy * cw + xx, l = lv[i], c3 = cols[l];
      var edge = (xx + 1 < cw && lv[i + 1] !== l) || (yy + 1 < ch && lv[i + cw] !== l);
      // a light diagonal hatch in the accent tone, like a block print's cut lines
      if (!edge && l === 1 && (xx + yy) % 7 === 0) c3 = ink;
      if (edge) c3 = ink;
      d[i * 4] = c3[0]; d[i * 4 + 1] = c3[1]; d[i * 4 + 2] = c3[2]; d[i * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.9);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), C = L.card, ini = initial(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.cloth }, "tarotx");
    host.setAttribute("data-why", "the whole video one cloth table: each line a card dealt face down and turned face up");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    // the cloth: a fine woven texture and one lamp pool over the card
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 0, backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 7px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 7px)" });
    var lamp = div(host, { left: px(C.x + C.w / 2 - 0.9 * Math.max(W, H)), top: px(C.y + C.h * 0.45 - 0.9 * Math.max(W, H)), width: px(1.8 * Math.max(W, H)), height: px(1.8 * Math.max(W, H)), zIndex: 1, background: "radial-gradient(closest-side, " + mixH(P.gold, P.cloth, 0.62) + " 0%, " + mixH(P.gold, P.cloth, 0.85) + " 30%, rgba(0,0,0,0) 62%)" });
    lamp.setAttribute("data-why", "one warm lamp over the table, flickering on seeded steps");
    var lp = { t: 0 }, setLamp = function () { lamp.style.opacity = flicker(lp.t).toFixed(3); };
    tl.fromTo(lp, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: setLamp }, 0);
    var cardBack = function (par, w, h) {
      var bk = div(par, { left: 0, top: 0, width: px(w), height: px(h), borderRadius: px(0.06 * w), background: P.back, border: px(Math.max(4, 0.012 * w)) + " solid " + P.gold, boxSizing: "border-box", overflow: "hidden" });
      div(bk, { left: px(0.06 * w), top: px(0.04 * h), width: px(0.88 * w - 0.024 * w), height: px(0.92 * h - 0.024 * w), border: px(Math.max(2, 0.005 * w)) + " solid " + P.gold, borderRadius: px(0.04 * w), backgroundImage: "repeating-linear-gradient(45deg, " + P.gold + " 0 1.5px, transparent 1.5px " + px(0.07 * w) + "), repeating-linear-gradient(-45deg, " + P.gold + " 0 1.5px, transparent 1.5px " + px(0.07 * w) + ")", opacity: 0.8 });
      var med = div(bk, { left: px(0.3 * w), top: px(h / 2 - 0.2 * w), width: px(0.4 * w), height: px(0.4 * w), borderRadius: "50%", background: P.back, border: px(Math.max(3, 0.01 * w)) + " solid " + P.gold, display: "flex", alignItems: "center", justifyContent: "center", color: P.gold, fontSize: px(0.2 * w) }, "tarotini");
      med.textContent = ini;
      return bk;
    };
    // the deck: face-down cards on the cloth (9:16 fanned under the card; square and wide a stack at the side)
    var dk = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 });
    var dw = L.tall ? 0.24 * W : 0.42 * C.w, dh = dw / 0.62;
    if (L.tall) {
      for (var f = 0; f < 7; f++) { var a = -27 + f * 9, c0 = div(dk, { left: px(W / 2 - dw / 2), top: px(0.73 * H), width: px(dw), height: px(dh), transformOrigin: "50% 160%", transform: "rotate(" + a + "deg)", boxShadow: "0 " + px(0.6 * u) + " " + px(1.4 * u) + " rgba(0,0,0,0.5)", borderRadius: px(0.06 * dw) }); cardBack(c0, dw, dh); }
    } else {
      var sx = L.wide ? C.x + C.w + 0.08 * W : C.x + C.w + 0.035 * W;
      for (var f2 = 0; f2 < 5; f2++) { var c1 = div(dk, { left: px(sx + f2 * 0.25 * u), top: px(0.5 * H - dh / 2 - f2 * 0.35 * u), width: px(dw), height: px(dh), transform: "rotate(" + (4 + f2 * 0.8) + "deg)", boxShadow: "0 " + px(0.5 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.45)", borderRadius: px(0.06 * dw) }); cardBack(c1, dw, dh); }
      var lx = C.x - 0.035 * W - dw;
      if (lx > 0) for (var f3 = 0; f3 < 3; f3++) { var c2 = div(dk, { left: px(lx - f3 * 2.2 * u), top: px(0.5 * H - dh / 2 + f3 * 1.2 * u), width: px(dw), height: px(dh), transform: "rotate(" + (-8 - f3 * 5) + "deg)", boxShadow: "0 " + px(0.5 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.45)", borderRadius: px(0.06 * dw) }); cardBack(c2, dw, dh); }
    }
    var title = function (par, R, line, base, lines) {
      var bx = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), background: P.panel, border: px(Math.max(2, 0.4 * u)) + " solid " + P.ink, borderRadius: px(1.2 * u), boxShadow: "inset 0 0 0 " + px(Math.max(3, 0.7 * u)) + " " + P.panel + ", inset 0 0 0 " + px(Math.max(4, 0.9 * u)) + " " + P.gold, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" });
      var iw = R.w - 4 * u, ih = R.h - 2.6 * u;
      var tx = div(bx, { position: "relative", width: px(iw), color: P.words, textAlign: "center" }, "tarotline");
      var f = fit(line, iw, ih, base, lines); tx.style.fontSize = px(f);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(s2); }
        else tx.appendChild(document.createTextNode(seg));
      });
      for (var t2 = 0; t2 < 18 && (tx.offsetHeight > ih || tx.scrollWidth > iw + 1) && f > 2.8 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return bx;
    };
    var emblem = function (par, R) {
      var s = svg(par, R.w, R.h, 1), cx = R.w / 2, cy = R.h / 2, r = Math.min(R.w, R.h) * 0.22, rays = [];
      for (var j = 0; j < 24; j++) { var an = (Math.PI * 2 * j) / 24, rr = j % 2 ? r * 1.45 : r * 1.9; rays.push("M" + (cx + Math.cos(an) * r * 1.1).toFixed(1) + "," + (cy + Math.sin(an) * r * 1.1).toFixed(1) + " L" + (cx + Math.cos(an) * rr).toFixed(1) + "," + (cy + Math.sin(an) * rr).toFixed(1)); }
      node(s, "path", { d: rays.join(" "), stroke: P.ink, "stroke-width": Math.max(3, 0.5 * u), "stroke-linecap": "round", fill: "none" });
      node(s, "circle", { cx: cx, cy: cy, r: r, fill: P.tone, stroke: P.ink, "stroke-width": Math.max(3, 0.5 * u) });
      node(s, "circle", { cx: cx, cy: cy, r: r * 0.62, fill: "none", stroke: P.gold, "stroke-width": Math.max(3, 0.45 * u) });
      var st = []; for (var j2 = 0; j2 < 8; j2++) { var a2 = (Math.PI * 2 * j2) / 8 - Math.PI / 2, rr2 = j2 % 2 ? r * 0.18 : r * 0.42; st.push((cx + Math.cos(a2) * rr2).toFixed(1) + "," + (cy + Math.sin(a2) * rr2).toFixed(1)); }
      node(s, "polygon", { points: st.join(" "), fill: P.stock, stroke: P.ink, "stroke-width": Math.max(2, 0.3 * u) });
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var hold = Math.max(0.8, tEnd - t0);
      // mover (slides in from the deck) > flip (2-D squash) > face / back
      var mover = div(host, { left: px(C.x), top: px(C.y), width: px(C.w), height: px(C.h), zIndex: 10 + k, transformOrigin: "50% 50%", visibility: k === 0 ? "visible" : "hidden" });
      mover.setAttribute("data-why", photo ? "one card: the photo block-printed in an arched window, the line on its title panel" : "a words-only card: a drawn sun in the window, the line on its title panel");
      var flip = div(mover, { left: 0, top: 0, width: px(C.w), height: px(C.h), transformOrigin: "50% 50%" });
      var shadow = div(flip, { left: 0, top: 0, width: px(C.w), height: px(C.h), borderRadius: px(0.06 * C.w), boxShadow: "0 " + px(1.4 * u) + " " + px(3 * u) + " rgba(0,0,0,0.55)" });
      var face = div(flip, { left: 0, top: 0, width: px(C.w), height: px(C.h), borderRadius: px(0.06 * C.w), background: P.stock, border: px(Math.max(4, 0.012 * C.w)) + " solid " + P.ink, boxSizing: "border-box", overflow: "hidden" });
      div(face, { left: px(0.025 * C.w), top: px(0.018 * C.h), width: px(0.95 * C.w - 0.024 * C.w), height: px(0.964 * C.h - 0.024 * C.w), border: px(Math.max(3, 0.008 * C.w)) + " solid " + P.gold, borderRadius: px(0.04 * C.w), boxSizing: "border-box" });
      // corner stars, the cartouche with the brand's initial
      [[0.07, 0.045], [0.93, 0.045], [0.07, 0.955], [0.93, 0.955]].forEach(function (q) { var s0 = div(face, { left: px(q[0] * C.w - 1.2 * u), top: px(q[1] * C.h - 1.2 * u), width: px(2.4 * u), height: px(2.4 * u), background: P.gold, clipPath: "polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)" }); s0.className = "tarotstar"; });
      var ca = L.cart, cart = div(face, { left: px(ca.x), top: px(ca.y), width: px(ca.w), height: px(ca.h), borderRadius: px(ca.h / 2), background: P.panel, border: px(Math.max(2, 0.35 * u)) + " solid " + P.ink, display: "flex", alignItems: "center", justifyContent: "center", color: P.ink, fontSize: px(ca.h * 0.62), boxSizing: "border-box" }, "tarotini");
      cart.textContent = ini;
      var Wn = L.win, arch = px(Wn.w / 2) + " " + px(Wn.w / 2) + " " + px(1 * u) + " " + px(1 * u) + " / " + px(Wn.w * 0.42) + " " + px(Wn.w * 0.42) + " " + px(1 * u) + " " + px(1 * u);
      var win = div(face, { left: px(Wn.x), top: px(Wn.y), width: px(Wn.w), height: px(Wn.h), borderRadius: arch, overflow: "hidden", background: P.sand, border: px(Math.max(3, 0.6 * u)) + " solid " + P.ink, boxSizing: "border-box", boxShadow: "0 0 0 " + px(Math.max(3, 0.55 * u)) + " " + P.gold });
      if (photo) {
        var pim = div(win, { left: 0, top: 0, width: "100%", height: "100%", backgroundSize: "cover", transformOrigin: "50% 55%" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pim, img, w, h, fx, fy) { var go = function () { try { pim.style.backgroundImage = "url(" + printPaint(img, w, h, fx, fy, P) + ")"; } catch (e) { /* stays sand */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pim, img, Wn.w, Wn.h, fx, fy);
        pim.setAttribute("data-why", "a slow push into the print toward the product, so the card is never frozen");
        tl.fromTo(pim, { scale: 1.0 }, { scale: 1.06, duration: hold + 0.4, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else emblem(win, { w: Wn.w, h: Wn.h });
      if (kick) { var kr = L.kick, kb = div(face, { left: px(kr.x), top: px(kr.y), width: px(kr.w), height: px(kr.h), display: "flex", alignItems: "center", justifyContent: "center", color: P.kick, fontSize: px(Math.max(28, Math.min(kr.h * 0.62, 3.3 * u))) }, "tarotkick"); kb.textContent = "\u2726 " + kick + " \u2726"; for (var n2 = 0; n2 < 12 && kb.scrollWidth > kr.w + 1; n2++) kb.style.fontSize = px(Math.max(28, parseFloat(kb.style.fontSize) * 0.9)); }
      if (line) title(face, L.panel, line, (L.tall ? 5.6 : 5.4) * u, 3);
      // the glint along the gilt border, once per card
      var gl = div(face, { left: px(-0.5 * C.w), top: px(-0.2 * C.h), width: px(0.22 * C.w), height: px(1.4 * C.h), background: "linear-gradient(90deg, rgba(255,240,200,0) 0%, rgba(255,240,200,0.34) 50%, rgba(255,240,200,0) 100%)", transform: "rotate(18deg)", zIndex: 20 });
      gl.setAttribute("data-why", "one glint runs over the card while it is read");
      tl.fromTo(gl, { x: 0 }, { x: 1.6 * C.w, duration: 1.3, ease: "sine.inOut", immediateRender: false }, t0 + (k === 0 ? 0.6 : 0.5));
      tl.fromTo(flip, { scale: 1 }, { scale: 1.018, duration: Math.max(0.6, hold / 2), ease: "sine.inOut", yoyo: true, repeat: 1, immediateRender: false }, t0 + (k === 0 ? 0 : 0.25));
      var back = div(flip, { left: 0, top: 0, width: px(C.w), height: px(C.h), visibility: "hidden" }); cardBack(back, C.w, C.h);
      if (k > 0) {
        // deal and turn: face down from the deck, lands on the last card, turned face up by a 2-D squash
        var dx = L.tall ? 0.05 * W : 0.42 * W, dy = L.tall ? 0.62 * H : 0.02 * H;
        tl.set(mover, { visibility: "visible", x: dx, y: dy, rotation: L.tall ? -14 : 12 }, t0 - 0.75);
        tl.set(back, { visibility: "visible" }, t0 - 0.75); tl.set(face, { visibility: "hidden" }, t0 - 0.75);
        tl.to(mover, { x: 0, y: 0, rotation: 0, duration: 0.45, ease: "power3.out", immediateRender: false }, t0 - 0.75);
        tl.to(flip, { scaleX: 0.03, duration: 0.24, ease: "power2.in", immediateRender: false }, t0 - 0.28);
        tl.set(back, { visibility: "hidden" }, t0 - 0.04); tl.set(face, { visibility: "visible" }, t0 - 0.04);
        tl.to(flip, { scaleX: 1, duration: 0.26, ease: "power2.out", immediateRender: false }, t0 - 0.04);
      }
      if (tNext != null) tl.set(mover, { visibility: "hidden" }, tNext + 0.3); else tl.set(mover, { visibility: "hidden" }, lastAt);
    });
  }

  G.PulseTarot = { build: build, palette: palette, layout: layout, flicker: flicker, fit: fit, initial: initial };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseTarot;
})(typeof window !== "undefined" ? window : globalThis);
