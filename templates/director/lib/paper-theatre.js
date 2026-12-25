/*
 * Pulse Look part "toy" (Video styles plan section 6.3, explainer collage: "paper theatre"; after the general grammar of
 * 19th-century toy theatres: a printed paper proscenium, painted flats set in grooves at several depths, cut-out figures
 * pushed on from the wings on sliders, a painted backdrop dropped from the fly; nothing copied, no real theatre, play,
 * publisher or sheet; every part drawn by us from the brand's colours and the owner's photo).
 *
 * data.lookWorld = "toy" (set by a Look's `world: "toy"`, e.g. look.paper-theatre). The whole video is ONE little paper
 * theatre seen square on: a printed proscenium (cream card, ink hairlines, a painted drape in the accent, a cartouche on
 * the top carrying the kicker), a raked stage floor in grooves, and inside it three pairs of cut-paper wing flats at three
 * depths in front of a painted backdrop (one colour wash per half of the video). Each photo is a cut-out print with a
 * pale paper edge standing on a little stand, PUSHED ON from a wing on a wire slider, bobbing as a hand would hold it,
 * and pulled off to the other wing at the cut while the next one slides in and a new backdrop drops from the fly. The
 * line is printed on the apron's title strip. A words-only beat is a printed playbill dropped in as the backdrop.
 * The camera (the whole stage) creeps in; the flats move by depth (parallax). Deterministic: prints painted once.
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

  /** Card, ink, drape, washes, strip and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b"), g = hexOk(brand && brand.ground, "#f6efe4"), k = hexOk(brand && brand.ink, "#33241b");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var ink = mixH(dark, "#1a1410", 0.4); for (var q = 0; q < 10 && lum(ink) > 0.03; q++) ink = mixH(ink, "#000000", 0.25);
    var card = mixH(light, "#efe4cc", 0.55); for (var j = 0; j < 8 && con(card, ink) < 11; j++) card = mixH(card, "#fbf6ea", 0.35);
    var drape = mixH(a, "#7a2a1e", 0.25); for (var e = 0; e < 10 && con(drape, card) < 3.2; e++) drape = mixH(drape, "#000000", 0.18);
    var emph = mixH(a, ink, 0.2); for (var f = 0; f < 12 && con(emph, card) < 4.5; f++) emph = mixH(emph, "#000000", 0.15);
    // two backdrop washes (first half / second half): the accent cooled toward a sky, and the deep tone warmed toward dusk
    var washA = mixH(mixH(a, "#7fa6b8", 0.65), card, 0.35), washB = mixH(mixH(dark, "#c98a4a", 0.45), card, 0.3);
    return { ink: ink, card: card, drape: drape, words: ink, emph: emph, strip: card, washA: washA, washB: washB,
      wing: mixH(ink, washA, 0.25), wing2: mixH(ink, washA, 0.45), wing3: mixH(ink, washA, 0.62), floor: mixH(card, a, 0.22), edge: "#fbf7ee" };
  }

  /** Places in pixels: proscenium opening, cartouche, title strip, stage floor. 9:16 words inside 288-1248 px. Pure. */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.open = { x: 0.1 * W, y: 0.205 * H, w: 0.8 * W, h: 0.33 * H };
      L.kick = { cx: 0.5 * W, cy: 0.172 * H, w: 0.56 * W, h: 0.034 * H };
      L.strip = { cx: 0.5 * W, cy: 0.592 * H, w: 0.86 * W, h: 0.098 * H };
      L.frame = { x: 0.035 * W, y: 0.15 * H, w: 0.93 * W, h: 0.48 * H };
    } else if (!wide) {
      L.open = { x: 0.13 * W, y: 0.135 * H, w: 0.74 * W, h: 0.55 * H };
      L.kick = { cx: 0.5 * W, cy: 0.075 * H, w: 0.5 * W, h: 0.055 * H };
      L.strip = { cx: 0.5 * W, cy: 0.83 * H, w: 0.86 * W, h: 0.15 * H };
      L.frame = { x: 0.04 * W, y: 0.035 * H, w: 0.92 * W, h: 0.73 * H };
    } else {
      L.open = { x: 0.24 * W, y: 0.13 * H, w: 0.52 * W, h: 0.56 * H };
      L.kick = { cx: 0.5 * W, cy: 0.07 * H, w: 0.34 * W, h: 0.06 * H };
      L.strip = { cx: 0.5 * W, cy: 0.84 * H, w: 0.6 * W, h: 0.15 * H };
      L.frame = { x: 0.19 * W, y: 0.035 * H, w: 0.62 * W, h: 0.73 * H };
    }
    var O = L.open;
    L.floorY = O.y + O.h * 0.86;
    // the cut-out print: about two thirds of the opening's height, standing on the floor
    var ph = O.h * 0.66, pw = Math.min(O.w * 0.62, ph * 1.25);
    L.print = { w: pw, h: ph, cx: O.x + O.w / 2, bottom: L.floorY + O.h * 0.02 };
    L.bill = { x: O.w * 0.12, y: O.h * 0.1, w: O.w * 0.76, h: O.h * 0.72 }; // inside the opening
    return L;
  }

  /** A deckled (hand-cut) outline round a rectangle: points with a small seeded wobble. Pure (tests). */
  function deckle(w, h, d, seed) {
    var pts = [], n = 9;
    var side = function (x0, y0, x1, y1, nx, ny, s) { for (var i = 0; i < n; i++) { var t = i / n, j = (hash(seed * 31 + s * 7 + i) - 0.5) * 2 * d; pts.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]); } };
    side(0, 0, w, 0, 0, 1, 1); side(w, 0, w, h, -1, 0, 2); side(w, h, 0, h, 0, -1, 3); side(0, h, 0, 0, 1, 0, 4);
    return pts;
  }

  /** The hand on the slider: a small seeded bob (px) at time t, never more than `amp`. Pure (tests). */
  function bob(t, amp) { return amp * (0.6 * Math.sin(t * 2.1) + 0.4 * Math.sin(t * 3.7 + 1.3)); }

  /** Font size for the strip's words within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.6), h / (n * 1.18)));
    return best;
  }

  function print(img, w, h, fx, fy) {
    var cw = Math.round(Math.min(760, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    // a printed look: slightly lower saturation, warm paper in the highlights, a fine line screen
    var im = x.getImageData(0, 0, cw, ch), d = im.data;
    for (var p = 0, N = cw * ch; p < N; p++) {
      var r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], y = 0.3 * r + 0.59 * g + 0.11 * b, row = Math.floor(p / cw);
      var s = 0.82, ln = row % 3 === 0 ? 0.94 : 1;
      d[p * 4] = (y + (r - y) * s) * ln + 8; d[p * 4 + 1] = (y + (g - y) * s) * ln + 4; d[p * 4 + 2] = (y + (b - y) * s) * ln - 6;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.88);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }
  var ptsStr = function (pts) { return pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); };

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), O = L.open;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.ink }, "toyx");
    host.setAttribute("data-why", "the whole video one little paper theatre: printed proscenium, flats in grooves, prints pushed on from the wings");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    var half = shown.length > 1 ? B[shown[Math.ceil(shown.length / 2)]].start : 1e9;

    // the room behind the theatre: the deep tone with a soft table-lamp glow
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 0, background: "radial-gradient(ellipse at 50% 40%, " + mixH(P.ink, P.drape, 0.25) + " 0%, " + P.ink + " 70%)" });
    // the stage box (everything seen through the opening), creeping in as the camera's dolly
    var stage = div(host, { left: px(O.x), top: px(O.y), width: px(O.w), height: px(O.h), zIndex: 1, overflow: "hidden", background: P.washA });
    stage.setAttribute("data-why", "the camera creeps toward the stage; the flats move by depth so the paper set reads as deep");
    var dl = function (par, z) { return div(par, { left: 0, top: 0, width: px(O.w), height: px(O.h), zIndex: z }); };
    // backdrops: wash A, wash B (dropped from the fly at the half), playbills as they come
    var drop = function (col, z) {
      var d = dl(stage, z); d.style.background = "linear-gradient(180deg, " + mixH(col, "#ffffff", 0.18) + " 0%, " + col + " 62%, " + mixH(col, P.ink, 0.18) + " 100%)";
      var sv = svg(d, O.w, O.h, 1);
      // painted hills and a sun cut in paper on the drop, ink hairline edges
      var hy = O.h * 0.62, pts = [[0, O.h]]; for (var i = 0; i <= 12; i++) pts.push([(O.w * i) / 12, hy - O.h * 0.06 * Math.sin(i * 0.9 + (col === P.washA ? 0 : 2)) - O.h * 0.03 * hash(i + (col === P.washA ? 3 : 9))]); pts.push([O.w, O.h]);
      node(sv, "polygon", { points: ptsStr(pts), fill: mixH(col, P.ink, 0.28), stroke: P.ink, "stroke-width": Math.max(1.5, 0.18 * u), "stroke-opacity": 0.6 });
      node(sv, "circle", { cx: O.w * (col === P.washA ? 0.78 : 0.24), cy: O.h * 0.26, r: O.h * 0.08, fill: mixH(P.card, P.drape, 0.25), stroke: P.ink, "stroke-width": Math.max(1.5, 0.18 * u), "stroke-opacity": 0.6 });
      for (var r = 0; r < 7; r++) node(sv, "line", { x1: 0, y1: O.h * (0.08 + r * 0.07), x2: O.w, y2: O.h * (0.08 + r * 0.07), stroke: P.ink, "stroke-opacity": 0.06, "stroke-width": 1 });
      return d;
    };
    var dropA = drop(P.washA, 1), dropB = drop(P.washB, 2);
    tl.set(dropB, { yPercent: -102 }, 0);
    if (half < 1e8) tl.to(dropB, { yPercent: 0, duration: 0.7, ease: "power2.inOut", immediateRender: false }, half - 0.6);
    // the floor in grooves
    var fl = div(stage, { left: 0, top: px(O.h * 0.8), width: px(O.w), height: px(O.h * 0.2), zIndex: 8, background: "linear-gradient(180deg, " + mixH(P.floor, P.ink, 0.15) + ", " + P.floor + ")" });
    var fsv = svg(fl, O.w, O.h * 0.2, 1);
    for (var gq = 0; gq < 4; gq++) node(fsv, "line", { x1: 0, y1: O.h * 0.2 * (0.18 + gq * 0.22), x2: O.w, y2: O.h * 0.2 * (0.18 + gq * 0.22), stroke: P.ink, "stroke-opacity": 0.45, "stroke-width": Math.max(1.5, 0.16 * u) });
    // three pairs of wing flats at three depths (cut paper, arched columns), parallax with the dolly
    var wings = [];
    [[P.wing3, 0.16, 4], [P.wing2, 0.12, 9], [P.wing, 0.09, 12]].forEach(function (spec, d) {
      var lay = dl(stage, spec[2]); var sv = svg(lay, O.w, O.h, 1), ww = O.w * spec[1], inset = O.w * 0.02 * d;
      [0, 1].forEach(function (side) {
        var x0 = side ? O.w - ww - inset : inset, pts = [];
        // a flat column with a scalloped edge facing the stage
        var edgeX = side ? x0 : x0 + ww;
        pts.push([side ? x0 + ww : x0, -2], [edgeX, -2]);
        for (var s = 0; s <= 8; s++) pts.push([edgeX + (side ? -1 : 1) * Math.sin((s / 8) * Math.PI * 4) * ww * 0.12, (O.h * 0.86 * s) / 8]);
        pts.push([side ? x0 + ww : x0, O.h * 0.86]);
        node(sv, "polygon", { points: ptsStr(pts), fill: spec[0], stroke: P.edge, "stroke-width": Math.max(2, 0.3 * u), "stroke-opacity": 0.85 });
      });
      // a border (top flat) across
      node(sv, "path", { d: "M0 0 H" + O.w + " V" + (O.h * (0.07 + 0.025 * d)) + " Q" + (O.w * 0.75) + " " + (O.h * (0.12 + 0.03 * d)) + " " + (O.w / 2) + " " + (O.h * (0.07 + 0.025 * d)) + " Q" + (O.w * 0.25) + " " + (O.h * (0.12 + 0.03 * d)) + " 0 " + (O.h * (0.07 + 0.025 * d)) + " Z", fill: spec[0], stroke: P.edge, "stroke-width": Math.max(2, 0.3 * u), "stroke-opacity": 0.85 });
      wings.push(lay);
    });
    wings.forEach(function (w, d) { tl.fromTo(w, { scale: 1 }, { scale: 1.02 + 0.025 * d, duration: Math.max(4, lastAt), ease: "sine.inOut", transformOrigin: "50% 60%", immediateRender: true }, 0); });
    tl.fromTo([dropA, dropB], { scale: 1 }, { scale: 1.015, duration: Math.max(4, lastAt), ease: "sine.inOut", transformOrigin: "50% 60%", immediateRender: true }, 0);

    // the printed proscenium on top, fixed: card frame with a cut opening, drape, cartouche, footlight row
    var pro = svg(host, W, H, 3), F = L.frame;
    var path = "M" + F.x + " " + F.y + " H" + (F.x + F.w) + " V" + (F.y + F.h) + " H" + F.x + " Z M" + O.x + " " + (O.y + O.h) + " V" + (O.y + 0.08 * O.h) + " Q" + (O.x + O.w / 2) + " " + (O.y - 0.1 * O.h) + " " + (O.x + O.w) + " " + (O.y + 0.08 * O.h) + " V" + (O.y + O.h) + " Z";
    node(pro, "path", { d: path, fill: P.card, "fill-rule": "evenodd", stroke: P.ink, "stroke-width": Math.max(2, 0.35 * u) });
    for (var hl = 1; hl <= 2; hl++) node(pro, "rect", { x: F.x + hl * 0.9 * u, y: F.y + hl * 0.9 * u, width: F.w - hl * 1.8 * u, height: F.h - hl * 1.8 * u, fill: "none", stroke: P.ink, "stroke-opacity": 0.55, "stroke-width": Math.max(1.2, 0.14 * u) });
    // hatched pilasters left and right (engraved look)
    [O.x - (O.x - F.x) * 0.55, O.x + O.w + (O.x - F.x) * 0.55].forEach(function (cx) {
      var pw = Math.max(1.6 * u, (O.x - F.x) * 0.5);
      node(pro, "rect", { x: cx - pw / 2, y: O.y + 0.05 * O.h, width: pw, height: O.h * 0.95, fill: "none", stroke: P.ink, "stroke-width": Math.max(1.5, 0.18 * u) });
      for (var hh = 0; hh < 26; hh++) node(pro, "line", { x1: cx - pw / 2, y1: O.y + 0.05 * O.h + (O.h * 0.95 * hh) / 26, x2: cx + pw / 2, y2: O.y + 0.05 * O.h + (O.h * 0.95 * (hh + 0.6)) / 26, stroke: P.ink, "stroke-opacity": 0.35, "stroke-width": 1 });
    });
    // the drape: a painted swag along the top of the opening and tied curtains at its sides
    var dr = svg(host, W, H, 4), sw = O.h * 0.1;
    var swag = "M" + (O.x - u) + " " + (O.y - 0.04 * O.h);
    for (var sg = 0; sg < 4; sg++) { var x0 = O.x + (O.w * sg) / 4, x1 = O.x + (O.w * (sg + 1)) / 4; swag += " Q" + ((x0 + x1) / 2) + " " + (O.y + sw) + " " + x1 + " " + (O.y - 0.02 * O.h); }
    swag += " L" + (O.x + O.w + u) + " " + (O.y - 0.1 * O.h) + " L" + (O.x - u) + " " + (O.y - 0.1 * O.h) + " Z";
    node(dr, "path", { d: swag, fill: P.drape, stroke: P.ink, "stroke-width": Math.max(1.5, 0.22 * u) });
    [0, 1].forEach(function (side) {
      var xe = side ? O.x + O.w : O.x, dir = side ? -1 : 1, cw2 = O.w * 0.09;
      node(dr, "path", { d: "M" + xe + " " + (O.y - 0.02 * O.h) + " L" + (xe + dir * cw2) + " " + (O.y - 0.02 * O.h) + " Q" + (xe + dir * cw2 * 0.4) + " " + (O.y + O.h * 0.45) + " " + (xe + dir * cw2 * 0.55) + " " + (O.y + O.h * 0.5) + " Q" + (xe + dir * cw2 * 0.25) + " " + (O.y + O.h * 0.72) + " " + xe + " " + (O.y + O.h) + " Z", fill: P.drape, stroke: P.ink, "stroke-width": Math.max(1.5, 0.22 * u) });
    });
    // the cartouche for the kicker: a little oval on the arch's crown
    var K = L.kick;
    node(dr, "rect", { x: K.cx - K.w / 2, y: K.cy - K.h / 2, width: K.w, height: K.h, rx: K.h / 2, fill: P.card, stroke: P.ink, "stroke-width": Math.max(2, 0.3 * u) });
    node(dr, "rect", { x: K.cx - K.w / 2 + 0.6 * u, y: K.cy - K.h / 2 + 0.6 * u, width: K.w - 1.2 * u, height: K.h - 1.2 * u, rx: K.h / 2 - 0.6 * u, fill: "none", stroke: P.drape, "stroke-width": Math.max(1.5, 0.16 * u) });
    // the apron's title strip, printed on the card
    var Sx = L.strip;
    node(dr, "rect", { x: Sx.cx - Sx.w / 2, y: Sx.cy - Sx.h / 2, width: Sx.w, height: Sx.h, fill: P.strip, stroke: P.ink, "stroke-width": Math.max(2, 0.35 * u) });
    node(dr, "rect", { x: Sx.cx - Sx.w / 2 + 0.8 * u, y: Sx.cy - Sx.h / 2 + 0.8 * u, width: Sx.w - 1.6 * u, height: Sx.h - 1.6 * u, fill: "none", stroke: P.ink, "stroke-opacity": 0.5, "stroke-width": Math.max(1.2, 0.14 * u) });
    // footlights: a row of little paper lamps on the apron's edge, flickering on seeded steps
    var fy = O.y + O.h + 0.6 * u, lamps = [];
    for (var lp = 0; lp < 9; lp++) {
      var lx = O.x + O.w * (0.08 + (0.84 * lp) / 8);
      node(dr, "path", { d: "M" + (lx - 1.1 * u) + " " + (fy + 1.2 * u) + " L" + (lx + 1.1 * u) + " " + (fy + 1.2 * u) + " L" + (lx + 0.6 * u) + " " + fy + " L" + (lx - 0.6 * u) + " " + fy + " Z", fill: P.ink });
      lamps.push(node(dr, "ellipse", { cx: lx, cy: fy - 0.5 * u, rx: 0.7 * u, ry: 0.9 * u, fill: "#ffd98a" }));
    }
    var glow = div(host, { left: px(O.x), top: px(O.y + O.h * 0.55), width: px(O.w), height: px(O.h * 0.45), zIndex: 2, background: "linear-gradient(0deg, rgba(255,214,140,0.28), rgba(255,214,140,0))", pointerEvents: "none" });
    glow.setAttribute("data-why", "footlight glow from below, flickering like little lamps");
    for (var st = 0; st * 0.2 < lastAt; st++) tl.set(glow, { opacity: 0.75 + 0.25 * hash(st) }, st * 0.2);
    if (!L.tall) { /* square and wide: the strip sits on the room under the card; nothing more */ }
    else {
      // 9:16: below the theatre (under the apps' buttons, no words) the table it stands on and the paper sheet it came from
      var tb = svg(host, W, H, 2), ty = F.y + F.h;
      node(tb, "rect", { x: 0, y: ty, width: W, height: H - ty, fill: mixH(P.ink, P.drape, 0.12) });
      for (var gr = 0; gr < 14; gr++) node(tb, "line", { x1: 0, y1: ty + (H - ty) * (gr / 14) + 4, x2: W, y2: ty + (H - ty) * (gr / 14) + 4 + 6 * hash(gr), stroke: P.card, "stroke-opacity": 0.06, "stroke-width": 2 });
      // the theatre's printed base: three hatched niches under the apron
      var by0 = ty + 0.01 * H, bh = 0.1 * H;
      node(tb, "rect", { x: F.x, y: by0, width: F.w, height: bh, fill: P.card, stroke: P.ink, "stroke-width": Math.max(2, 0.35 * u) });
      for (var ni = 0; ni < 3; ni++) {
        var nx = F.x + F.w * (0.08 + ni * 0.3), nw = F.w * 0.24, ny = by0 + bh * 0.18, nh = bh * 0.66;
        node(tb, "path", { d: "M" + nx + " " + (ny + nh) + " V" + (ny + nw * 0.3) + " Q" + (nx + nw / 2) + " " + (ny - nw * 0.15) + " " + (nx + nw) + " " + (ny + nw * 0.3) + " V" + (ny + nh) + " Z", fill: mixH(P.card, P.drape, 0.18), stroke: P.ink, "stroke-width": Math.max(1.5, 0.2 * u) });
        for (var hz = 1; hz < 9; hz++) node(tb, "line", { x1: nx + 0.6 * u, y1: ny + nh * (hz / 9) + nw * 0.08, x2: nx + nw - 0.6 * u, y2: ny + nh * (hz / 9) + nw * 0.08, stroke: P.ink, "stroke-opacity": 0.28, "stroke-width": 1.2 });
      }
      // a row of cut-paper audience heads in front of the stage, in silhouette
      var ay = by0 + bh + 0.065 * H;
      var hs = svg(host, W, H, 2); hs.setAttribute("data-why", "the audience row breathes a little so the held stage never freezes");
      for (var hd = 0; hd < 7; hd++) {
        var hx = W * (0.07 + hd * 0.143) + (hd % 2 ? 0.02 * W : 0), hr = 0.038 * W + 0.006 * W * hash(hd + 4);
        node(hs, "path", { d: "M" + (hx - hr * 2.1) + " " + (ay + hr * 3.2) + " Q" + (hx - hr * 2) + " " + (ay + hr * 1.1) + " " + hx + " " + (ay + hr * 1.05) + " Q" + (hx + hr * 2) + " " + (ay + hr * 1.1) + " " + (hx + hr * 2.1) + " " + (ay + hr * 3.2) + " Z", fill: "#0a0807" });
        node(hs, "circle", { cx: hx, cy: ay, r: hr, fill: "#0a0807" });
      }
      var heads = hs;
      tl.fromTo(heads, { y: 0 }, { y: -0.004 * H, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: Math.max(1, Math.floor(lastAt / 1.3)), immediateRender: true }, 0);
    }
    // the words on the title strip and in the cartouche, one set per beat
    var stripWords = function (par, line) {
      var inner = { w: Sx.w - 4 * u, h: Sx.h - 2.4 * u };
      var box = div(par, { left: px(Sx.cx - inner.w / 2), top: px(Sx.cy - inner.h / 2), width: px(inner.w), height: px(inner.h), display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6 });
      var tx = div(box, { position: "relative", width: px(inner.w), color: P.words, textAlign: "center" }, "toyline");
      var f = fit(line, inner.w, inner.h, (L.tall ? 6.6 : 6.4) * u, 2); tx.style.fontSize = px(f);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        if (/^\*[^*]+\*$/.test(seg)) { var sp = document.createElement("span"); sp.textContent = seg.slice(1, -1); Object.assign(sp.style, { color: P.emph, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(sp); }
        else tx.appendChild(document.createTextNode(seg));
      });
      for (var t2 = 0; t2 < 16 && (tx.offsetHeight > inner.h || tx.scrollWidth > inner.w + 1) && f > 3.2 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      return box;
    };
    var kickWords = function (par, kick) {
      var kb = div(par, { left: px(K.cx - K.w / 2), top: px(K.cy - K.h / 2), width: px(K.w), height: px(K.h), display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6, color: P.ink }, "toykick");
      var kf = Math.max(30, Math.min(K.h * 0.62, 3.4 * u)); kb.style.fontSize = px(kf); kb.textContent = kick;
      for (var n = 0; n < 12 && kb.scrollWidth > K.w - 2.4 * u && kf > 30; n++) { kf *= 0.9; kb.style.fontSize = px(Math.max(30, kf)); kb.style.letterSpacing = "0.12em"; }
      return kb;
    };
    var words = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 7 });
    var Pr = L.print;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var hold = Math.max(0.8, tEnd - t0), side = k % 2 ? 1 : -1;
      // words: in with the slide, out just before the next slide begins
      var wl = div(words, { left: 0, top: 0, width: px(W), height: px(H), visibility: k === 0 ? "visible" : "hidden" });
      if (line) stripWords(wl, line); if (kick) kickWords(wl, kick);
      if (k > 0) { tl.set(wl, { visibility: "visible" }, t0 - 0.25); tl.fromTo(wl, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out", immediateRender: false }, t0 - 0.25); }
      if (tNext != null) tl.set(wl, { visibility: "hidden" }, tNext - 0.25); else tl.set(wl, { visibility: "hidden" }, lastAt);
      if (photo) {
        // the cut-out print on its stand, pushed on from a wing on a wire slider
        var dk = deckle(Pr.w, Pr.h, 0.5 * u, i + 1);
        var fig = div(stage, { left: px(Pr.cx - O.x - Pr.w / 2), top: px(Pr.bottom - O.y - Pr.h), width: px(Pr.w), height: px(Pr.h), zIndex: 10, visibility: k === 0 ? "visible" : "hidden", filter: "drop-shadow(" + px(1.2 * u) + " " + px(1.4 * u) + " 0 rgba(0,0,0,0.35))" });
        fig.setAttribute("data-why", "a cut-out print pushed on from the wing on a slider, bobbing like a hand holds it");
        var edge = div(fig, { left: 0, top: 0, width: px(Pr.w), height: px(Pr.h), background: P.edge, clipPath: "polygon(" + dk.map(function (q) { return px(q[0]) + " " + px(q[1]); }).join(", ") + ")" });
        var e2 = 0.9 * u, imgBox = div(fig, { left: px(e2), top: px(e2), width: px(Pr.w - 2 * e2), height: px(Pr.h - 2 * e2), backgroundSize: "cover", backgroundColor: P.washA, overflow: "hidden" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (box, img, w, h, fx, fy) { var go = function () { try { box.style.backgroundImage = "url(" + print(img, w, h, fx, fy) + ")"; } catch (e) { /* stays wash */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(imgBox, img, Pr.w - 2 * e2, Pr.h - 2 * e2, fx, fy);
        // the little stand under it and the slider wire to the wing
        var stand = div(fig, { left: px(Pr.w * 0.3), top: px(Pr.h - 0.2 * u), width: px(Pr.w * 0.4), height: px(1.6 * u), background: P.ink, borderRadius: px(0.4 * u) });
        var wire = div(fig, { left: px(side < 0 ? -O.w : Pr.w * 0.5), top: px(Pr.h + 0.4 * u), width: px(O.w + Pr.w * 0.5), height: px(Math.max(3, 0.35 * u)), background: P.ink, opacity: 0.85 });
        void stand; void wire;
        var off = (O.w / 2 + Pr.w / 2 + 2 * u) * side, inT = k === 0 ? 0 : t0 - 0.55;
        if (k === 0) tl.set(fig, { x: 0 }, 0);
        else { tl.set(fig, { visibility: "visible", x: off }, inT); tl.to(fig, { x: 0, duration: 0.6, ease: "power2.out", immediateRender: false }, inT); }
        // the hand's bob while held (a proxy: no overlap with the slide)
        var hb = { t: 0 }, b0 = k === 0 ? 0 : t0 + 0.05, bEnd = tNext != null ? tNext - 0.6 : lastAt;
        tl.to(hb, { t: Math.max(0.2, bEnd - b0), duration: Math.max(0.2, bEnd - b0), ease: "none", immediateRender: false, onUpdate: function () { var v = hb.t; fig.style.translate = "0px " + bob(v, 0.5 * u).toFixed(2) + "px"; fig.style.rotate = (0.6 * Math.sin(v * 1.4)).toFixed(3) + "deg"; } }, b0);
        if (tNext != null) { tl.to(fig, { x: off * 1.02, duration: 0.55, ease: "power2.inOut", immediateRender: false }, tNext - 0.6); tl.set(fig, { visibility: "hidden" }, tNext + 0.02); }
      } else if (line) {
        // a printed playbill dropped in from the fly as the backdrop, the line large on it
        var Bl = L.bill, bill = div(stage, { left: px(Bl.x), top: px(Bl.y), width: px(Bl.w), height: px(Bl.h), zIndex: 10, background: P.card, border: px(Math.max(2, 0.35 * u)) + " solid " + P.ink, boxShadow: "0 " + px(1.2 * u) + " 0 rgba(0,0,0,0.3)", visibility: k === 0 ? "visible" : "hidden" });
        bill.setAttribute("data-why", "a words-only beat: a playbill lowered from the fly, the line printed large on it");
        div(bill, { left: px(0.8 * u), top: px(0.8 * u), right: px(0.8 * u), bottom: px(0.8 * u), border: px(Math.max(1.2, 0.16 * u)) + " solid " + P.drape });
        var bw = Bl.w - 6 * u, bh = Bl.h - 6 * u, bb = div(bill, { left: px(3 * u), top: px(3 * u), width: px(bw), height: px(bh), display: "flex", alignItems: "center", justifyContent: "center" });
        var bt = div(bb, { position: "relative", width: px(bw), color: P.words, textAlign: "center" }, "toyline");
        var bf = fit(line, bw, bh, 9 * u, 4); bt.style.fontSize = px(bf);
        line.split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; if (/^\*[^*]+\*$/.test(seg)) { var sp = document.createElement("span"); sp.textContent = seg.slice(1, -1); Object.assign(sp.style, { color: P.emph, fontStyle: "italic" }); bt.appendChild(sp); } else bt.appendChild(document.createTextNode(seg)); });
        for (var t3 = 0; t3 < 16 && (bt.offsetHeight > bh || bt.scrollWidth > bw + 1) && bf > 3.2 * u; t3++) { bf *= 0.92; bt.style.fontSize = px(bf); }
        var inB = k === 0 ? 0 : t0 - 0.55;
        if (k > 0) { tl.set(bill, { visibility: "visible", y: -(Bl.y + Bl.h + 2 * u) }, inB); tl.to(bill, { y: 0, duration: 0.6, ease: "back.out(1.1)", immediateRender: false }, inB); }
        tl.to(bill, { rotation: 0.8, duration: Math.max(0.5, hold * 0.5), ease: "sine.inOut", yoyo: true, repeat: 1, transformOrigin: "50% 0%", immediateRender: false }, t0 + 0.1);
        if (tNext != null) { tl.to(bill, { y: -(Bl.y + Bl.h + 2 * u), duration: 0.5, ease: "power2.in", immediateRender: false }, tNext - 0.6); tl.set(bill, { visibility: "hidden" }, tNext + 0.02); }
        // the words of the strip stay off: the playbill carries the line; keep the strip's own copy hidden
        wl.querySelectorAll(".toyline").forEach(function (n) { n.textContent = "\u2022  \u2022  \u2022"; n.style.color = P.drape; n.style.fontSize = px(4 * u); });
      }
    });
  }

  G.PulseToy = { build: build, palette: palette, layout: layout, deckle: deckle, bob: bob, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseToy;
})(typeof window !== "undefined" ? window : globalThis);
