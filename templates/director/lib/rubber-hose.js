/*
 * Pulse Look part "hose" (Video styles plan section 6.3: "Rubber hose / limited animation": 1930s black-and-white
 * bounce; after the general grammar of early sound cartoons: everything on screen bouncing in one shared rhythm, noodle
 * limbs and trunks without joints, thick ink outlines on white cels, grey tones, squash and stretch, film grain;
 * nothing copied: no character, mascot, studio card or title design; no faces on anything; every part drawn by us).
 *
 * data.lookWorld = "hose" (set by a Look's `world: "hose"`, e.g. look.rubber-hose). The whole video is ONE inked
 * cartoon meadow in black, white and greys: rolling hills, two noodle-trunk trees, puffy clouds and flower tufts, all
 * BOUNCING IN UNISON on one beat (a hop every 0.5 s, stepped on twos = 12 drawings a second): trees squash and their
 * trunks swing, clouds and tufts bob, the photo's frame squashes on every down-beat over a breathing shadow. Each photo
 * is printed once in black and white inside a thick round-cornered ink frame; the line rides a ribbon banner with its
 * letters hopping one after another; the ONLY colour is the brand accent on the emphasis word and the kicker. Every cut
 * is a SQUASH-POP: the old frame squashes flat into a dust puff, the new one springs up out of the ground (stretch,
 * overshoot, settle) with three smear lines. A words-only beat springs up a signboard on a post with the line large.
 * Deterministic: a seeded hash; every motion from the timeline's time.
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

  var BEAT = 0.5, STEP = 12;

  /** Cel paper, ink, three greys, banner; the accent the only colour (the emphasis ≥ 4.5:1 on the banner). Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b"), g = hexOk(brand && brand.ground, "#f6efe4");
    var paper = mixH("#f2eee4", g, 0.06); if (lum(paper) < 0.78) paper = mixH(paper, "#ffffff", 0.5);
    var ink = "#151311";
    var banner = mixH(paper, "#ffffff", 0.55);
    var emph = a; for (var q = 0; q < 12 && con(emph, banner) < 4.5; q++) emph = mixH(emph, ink, 0.16);
    var kick = emph;
    return { paper: paper, ink: ink, g1: mixH(paper, ink, 0.16), g2: mixH(paper, ink, 0.36), g3: mixH(paper, ink, 0.58), banner: banner, words: ink, emph: emph, kick: kick, sign: mixH(paper, ink, 0.2) };
  }

  /** Places in pixels. 9:16: kicker and banner inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.frame = { x: 0.11 * W, y: 0.125 * H, w: 0.78 * W, h: 0.355 * H };
      L.kick = { x: 0.1 * W, y: 0.495 * H, w: 0.8 * W, h: 0.035 * H };
      L.banner = { x: 0.04 * W, y: 0.535 * H, w: 0.92 * W, h: 0.105 * H };
      L.hill = 0.665 * H;
      L.trees = [{ x: 0.17 * W, base: 0.92 * H, h: 0.19 * H }, { x: 0.82 * W, base: 0.9 * H, h: 0.16 * H }];
      L.clouds = [{ x: 0.2 * W, y: 0.055 * H, r: 4.6 * u }, { x: 0.78 * W, y: 0.07 * H, r: 3.8 * u }];
    } else if (!wide) {
      L.frame = { x: 0.05 * W, y: 0.1 * H, w: 0.5 * W, h: 0.62 * H };
      L.kick = { x: 0.58 * W, y: 0.22 * H, w: 0.38 * W, h: 0.06 * H };
      L.banner = { x: 0.56 * W, y: 0.29 * H, w: 0.42 * W, h: 0.3 * H };
      L.hill = 0.79 * H;
      L.trees = [{ x: 0.68 * W, base: 0.97 * H, h: 0.25 * H }, { x: 0.9 * W, base: 0.96 * H, h: 0.21 * H }];
      L.clouds = [{ x: 0.66 * W, y: 0.1 * H, r: 4.2 * u }, { x: 0.88 * W, y: 0.16 * H, r: 3.4 * u }];
    } else {
      L.frame = { x: 0.06 * W, y: 0.1 * H, w: 0.4 * W, h: 0.66 * H };
      L.kick = { x: 0.5 * W, y: 0.22 * H, w: 0.44 * W, h: 0.06 * H };
      L.banner = { x: 0.49 * W, y: 0.29 * H, w: 0.47 * W, h: 0.26 * H };
      L.hill = 0.8 * H;
      L.trees = [{ x: 0.56 * W, base: 0.98 * H, h: 0.27 * H }, { x: 0.93 * W, base: 0.97 * H, h: 0.23 * H }];
      L.clouds = [{ x: 0.6 * W, y: 0.1 * H, r: 4.2 * u }, { x: 0.86 * W, y: 0.15 * H, r: 3.6 * u }];
    }
    return L;
  }

  /** The shared bounce at time t: stepped on twos; 0 on the down-beat (squash), 1 at the top of the hop. Pure (tests). */
  function hop(t) {
    var ts = Math.floor(t * STEP + 1e-6) / STEP;
    return Math.abs(Math.sin((Math.PI * ts) / BEAT));
  }

  /** A noodle trunk from the ground (x, base) up h, bent by `bend` (-1..1): one smooth S, no joints. Pure (tests). */
  function noodle(x, base, h, bend) {
    var top = base - h, b = bend * h * 0.22;
    return "M" + x.toFixed(1) + "," + base.toFixed(1) + " C" + (x - b * 0.6).toFixed(1) + "," + (base - h * 0.35).toFixed(1) + " " + (x + b).toFixed(1) + "," + (base - h * 0.7).toFixed(1) + " " + (x + b * 0.5).toFixed(1) + "," + top.toFixed(1);
  }

  /** Font size for the line within `lines` lines (~0.6 em a character, bold). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.66), (w * n) / (chars * 0.6), h / (n * 1.2)));
    return best;
  }

  /** Ribbon banner path: a box with two folded tails. Pure. */
  function ribbon(x, y, w, h) {
    var t = Math.min(h * 0.55, w * 0.08), d = h * 0.22;
    return {
      body: "M" + (x + t) + "," + y + " L" + (x + w - t) + "," + y + " Q" + (x + w - t + 6) + "," + (y + h / 2) + " " + (x + w - t) + "," + (y + h) + " L" + (x + t) + "," + (y + h) + " Q" + (x + t - 6) + "," + (y + h / 2) + " " + (x + t) + "," + y + " Z",
      left: "M" + (x + t) + "," + (y + d) + " L" + x + "," + (y + d) + " L" + (x + t * 0.55) + "," + (y + d + (h - d) / 2) + " L" + x + "," + (y + h + d) + " L" + (x + t * 1.6) + "," + (y + h + d) + " L" + (x + t * 1.6) + "," + (y + h) + " Z",
      right: "M" + (x + w - t) + "," + (y + d) + " L" + (x + w) + "," + (y + d) + " L" + (x + w - t * 0.55) + "," + (y + d + (h - d) / 2) + " L" + (x + w) + "," + (y + h + d) + " L" + (x + w - t * 1.6) + "," + (y + h + d) + " L" + (x + w - t * 1.6) + "," + (y + h) + " Z",
    };
  }

  function print(img, w, h, fx, fy) {
    var cw = Math.round(Math.min(900, w)), ch = Math.round((cw * h) / w);
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.filter = "grayscale(1) contrast(1.22) brightness(1.04) sepia(0.08)";
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    x.filter = "none";
    return c.toDataURL("image/jpeg", 0.9);
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }
  var puff = function (cx, cy, r) { // a puffy cloud: five arcs
    return "M" + (cx - r * 1.6) + "," + (cy + r * 0.5) + " a" + r * 0.6 + "," + r * 0.6 + " 0 0 1 " + r * 0.3 + "," + -r * 1.1 + " a" + r * 0.8 + "," + r * 0.8 + " 0 0 1 " + r * 1.2 + "," + -r * 0.5 + " a" + r * 0.8 + "," + r * 0.8 + " 0 0 1 " + r * 1.3 + "," + r * 0.2 + " a" + r * 0.6 + "," + r * 0.6 + " 0 0 1 " + r * 0.4 + "," + r * 1.4 + " Z";
  };

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "hoseworld");
    host.setAttribute("data-why", "the whole video one inked black-and-white cartoon meadow, everything bouncing in one shared rhythm");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    var dur = lastAt + 1, lw = Math.max(3, 0.55 * u);
    var bouncers = []; // {el, kind, ph}

    // sky: a soft vignette of the cel
    div(host, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse at 50% 40%, " + mixH(P.paper, "#ffffff", 0.35) + " 0%, " + P.paper + " 55%, " + P.g1 + " 100%)" });
    // clouds bob
    L.clouds.forEach(function (c, j) {
      var w = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, transformOrigin: px(c.x) + " " + px(c.y + c.r) });
      var s = svg(w, W, H, 0); node(s, "path", { d: puff(c.x, c.y, c.r), fill: mixH(P.paper, "#ffffff", 0.6), stroke: P.ink, "stroke-width": lw, "stroke-linejoin": "round" });
      bouncers.push({ el: w, kind: "cloud", ph: j * 0.5 });
    });
    // hills: three rolling ranges in greys with ink outlines
    var hs = svg(host, W, H, 2);
    hs.setAttribute("data-why", "rolling cartoon hills in greys under thick ink outlines");
    [[L.hill, P.g1, 0.0], [L.hill + 0.06 * Math.min(W, H) + (L.tall ? 0.04 * H : 0), P.g2, 1.3], [L.hill + (L.tall ? 0.16 * H : 0.13 * H), P.g1, 2.1]].forEach(function (h, j) {
      var y = h[0], d = "M-20," + (H + 20) + " L-20," + y.toFixed(1);
      for (var x = 0; x <= W + 40; x += W / 3) d += " Q" + (x + W / 6).toFixed(1) + "," + (y - (j % 2 ? 1 : -1) * 4 * u - 3 * u * Math.sin(x / W * 4 + h[2])).toFixed(1) + " " + (x + W / 3).toFixed(1) + "," + y.toFixed(1);
      d += " L" + (W + 20) + "," + (H + 20) + " Z";
      node(hs, "path", { d: d, fill: h[1], stroke: P.ink, "stroke-width": lw });
    });
    // flower tufts along the near hill: a stalk and a round head, bobbing
    var tufts = L.tall ? 6 : 5;
    for (var f = 0; f < tufts; f++) {
      var fx = W * (0.08 + (0.84 * f) / (tufts - 1)) + (hash(f) - 0.5) * 4 * u, fb = (L.tall ? L.hill + 0.2 * H : H - 3 * u) - hash(f + 9) * 2 * u, fh = (4 + hash(f + 3) * 3) * u;
      if (!L.tall && fx < L.frame.x + L.frame.w + 2 * u) continue;
      var tw = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3, transformOrigin: px(fx) + " " + px(fb) });
      var ts = svg(tw, W, H, 0);
      node(ts, "path", { d: "M" + fx + "," + fb + " q" + 1.2 * u + "," + -fh * 0.5 + " 0," + -fh, fill: "none", stroke: P.ink, "stroke-width": lw * 0.8, "stroke-linecap": "round" });
      node(ts, "circle", { cx: fx, cy: fb - fh - 1.2 * u, r: 1.4 * u, fill: f % 2 ? P.paper : P.g2, stroke: P.ink, "stroke-width": lw * 0.8 });
      bouncers.push({ el: tw, kind: "tuft", ph: f * 0.25 });
    }
    // two noodle-trunk trees: trunks re-drawn each step, crowns squash on the beat
    var trees = L.trees.map(function (t, j) {
      var w = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3, transformOrigin: px(t.x) + " " + px(t.base) });
      w.setAttribute("data-why", "a noodle-trunk tree swinging and squashing on the shared beat");
      var s = svg(w, W, H, 0);
      var trunkO = node(s, "path", { d: noodle(t.x, t.base, t.h, 0), fill: "none", stroke: P.ink, "stroke-width": 3.4 * u, "stroke-linecap": "round" });
      var trunk = node(s, "path", { d: noodle(t.x, t.base, t.h, 0), fill: "none", stroke: P.g3, "stroke-width": 3.4 * u - 2 * lw, "stroke-linecap": "round" });
      var crown = node(s, "g", {});
      var cr = t.h * 0.26;
      [[-0.7, 0.1, 0.85], [0.7, 0.05, 0.8], [0, -0.45, 1]].forEach(function (q) { node(crown, "circle", { cx: q[0] * cr, cy: q[1] * cr, r: cr * q[2], fill: P.g2, stroke: P.ink, "stroke-width": lw }); });
      [[-0.7, 0.1, 0.85], [0.7, 0.05, 0.8], [0, -0.45, 1]].forEach(function (q) { node(crown, "circle", { cx: q[0] * cr, cy: q[1] * cr, r: cr * q[2] - lw * 0.6, fill: P.g2 }); });
      node(crown, "path", { d: "M" + -cr * 0.5 + "," + -cr * 0.3 + " q" + cr * 0.2 + "," + -cr * 0.25 + " " + cr * 0.45 + ",0", fill: "none", stroke: P.paper, "stroke-width": lw * 0.9, "stroke-linecap": "round" });
      return { t: t, w: w, trunk: trunk, trunkO: trunkO, crown: crown, ph: j * 0.5 };
    });
    // grain and flicker: a noise sheet jumped 12 times a second, a faint exposure flicker
    var grain = div(host, { left: px(-W * 0.1), top: px(-H * 0.1), width: px(W * 1.2), height: px(H * 1.2), zIndex: 20, opacity: 0.09, pointerEvents: "none", mixBlendMode: "multiply" });
    try {
      var gc = document.createElement("canvas"); gc.width = 256; gc.height = 256; var gx = gc.getContext("2d"), gd = gx.createImageData(256, 256);
      for (var p = 0; p < 256 * 256; p++) { var v = 150 + hash(p * 0.37 + 5) * 105; gd.data[p * 4] = gd.data[p * 4 + 1] = gd.data[p * 4 + 2] = v; gd.data[p * 4 + 3] = 255; }
      gx.putImageData(gd, 0, 0); grain.style.backgroundImage = "url(" + gc.toDataURL("image/png") + ")"; grain.style.backgroundSize = "256px 256px";
    } catch (e) { grain.style.display = "none"; }
    var vig = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 19, pointerEvents: "none", background: "radial-gradient(ellipse 72% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(20,18,16,0.28) 86%, rgba(20,18,16,0.55) 100%)" });
    vig.setAttribute("data-why", "the dark rounded corners of an old cartoon print");
    var flick = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 21, background: "#ffffff", opacity: 0, pointerEvents: "none" });

    // the beats
    var F = L.frame, Bn = L.banner, rib = ribbon(Bn.x, Bn.y, Bn.w, Bn.h);
    var beats = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tOut = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      // the frame (or the signboard) springs out of the ground: outer = cut tweens, inner = the shared bounce
      var outer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 8, transformOrigin: px(F.x + F.w / 2) + " " + px(F.y + F.h), visibility: k === 0 ? "visible" : "hidden" });
      outer.setAttribute("data-why", photo ? "the photo printed in black and white in a thick ink frame, squashing on every down-beat" : "a words-only beat: a signboard on a post springs up with the line large");
      var inner = div(outer, { left: 0, top: 0, width: px(W), height: px(H), transformOrigin: px(F.x + F.w / 2) + " " + px(F.y + F.h) });
      var shadow = div(host, { left: px(F.x + F.w * 0.1), top: px(F.y + F.h + 0.6 * u), width: px(F.w * 0.8), height: px(2.4 * u), zIndex: 7, borderRadius: "50%", background: P.g3, opacity: 0.55, visibility: k === 0 ? "visible" : "hidden" });
      var rr = 4.2 * u;
      if (photo) {
        var card = div(inner, { left: px(F.x), top: px(F.y), width: px(F.w), height: px(F.h), borderRadius: px(rr), background: P.paper, border: px(lw * 1.9) + " solid " + P.ink, overflow: "hidden", boxShadow: px(1.2 * u) + " " + px(1.2 * u) + " 0 " + P.ink, boxSizing: "border-box" });
        var im = document.createElement("img"); card.appendChild(im);
        Object.assign(im.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover" });
        var img = el("bi" + i), fxp = Number.isFinite(b.focusX) ? b.focusX : 0.5, fyp = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (im, img) { var go = function () { try { im.src = print(img, F.w, F.h, fxp, fyp); } catch (e) { im.src = img.src; } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(im, img);
        im.style.transformOrigin = (fxp * 100).toFixed(0) + "% " + (fyp * 100).toFixed(0) + "%";
        im.setAttribute("data-why", "a slow push into the photo so a held shot never freezes");
        tl.fromTo(im, { scale: 1.0 }, { scale: 1.08, duration: Math.max(1, tOut - t0 + 0.6), ease: "sine.inOut", immediateRender: k === 0 }, t0);
        // a white inner rule, like an inked cel border
        div(card, { left: px(1.1 * u), top: px(1.1 * u), right: px(1.1 * u), bottom: px(1.1 * u), border: px(lw * 0.7) + " solid " + mixH(P.paper, "#ffffff", 0.5), borderRadius: px(rr * 0.7), opacity: 0.85 });
      } else {
        var sg = svg(inner, W, H, 0), postX = F.x + F.w / 2;
        node(sg, "rect", { x: postX - 2 * u, y: F.y + F.h * 0.6, width: 4 * u, height: F.h * 0.42, fill: P.g3, stroke: P.ink, "stroke-width": lw });
        node(sg, "rect", { x: F.x + 2 * u, y: F.y + 2 * u, width: F.w - 4 * u, height: F.h * 0.7, rx: 2.2 * u, fill: P.sign, stroke: P.ink, "stroke-width": lw * 1.9 });
        node(sg, "rect", { x: F.x + 4 * u, y: F.y + 4 * u, width: F.w - 8 * u, height: F.h * 0.7 - 4 * u, rx: 1.4 * u, fill: mixH(P.sign, "#ffffff", 0.55), stroke: P.ink, "stroke-width": lw * 0.6 });
        [0.22, 0.78].forEach(function (q) { node(sg, "circle", { cx: F.x + F.w * q, cy: F.y + 3 * u, r: 0.9 * u, fill: P.ink }); });
      }
      // the words: kicker, the ribbon with hopping letters
      var lay = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10, visibility: k === 0 ? "visible" : "hidden" });
      lay.setAttribute("data-why", photo ? "this photo's line on a ribbon banner, its letters hopping one after another; the kicker in the accent" : "the line large on the signboard, the kicker on the ribbon");
      var letters = [];
      var setWords = function (par, R, text, base, lines, color) {
        var box = div(par, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" });
        var tx = div(box, { position: "relative", width: px(R.w), color: color, lineHeight: "1.12" }, "hoseline");
        var f = fit(text, R.w, R.h, base, lines); tx.style.fontSize = px(f);
        var n = 0;
        text.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), s2 = em ? seg.slice(1, -1) : seg;
          s2.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { tx.appendChild(document.createTextNode(" ")); return; }
            var ws = document.createElement("span"); Object.assign(ws.style, { display: "inline-block", whiteSpace: "nowrap" }); tx.appendChild(ws);
            Array.from(w).forEach(function (ch) {
              var o1 = document.createElement("span"); Object.assign(o1.style, { display: "inline-block" }); ws.appendChild(o1);
              var o2 = document.createElement("span"); o2.textContent = ch; Object.assign(o2.style, { display: "inline-block", color: em ? P.emph : color }); o1.appendChild(o2);
              letters.push({ o1: o1, o2: o2, n: n++ });
            });
          });
        });
        for (var t2 = 0; t2 < 16 && (tx.scrollHeight > R.h + 1 || tx.scrollWidth > R.w + 1) && f > 3 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
        return box;
      };
      // a words-only beat without a kicker draws no ribbon (it stood empty beside the signboard: audit 32)
      var rs = svg(lay, W, H, 0);
      if (photo || kick) node(rs, "path", { d: rib.left, fill: P.g2, stroke: P.ink, "stroke-width": lw, "stroke-linejoin": "round" });
      if (photo || kick) node(rs, "path", { d: rib.right, fill: P.g2, stroke: P.ink, "stroke-width": lw, "stroke-linejoin": "round" });
      if (photo || kick) node(rs, "path", { d: rib.body, fill: P.banner, stroke: P.ink, "stroke-width": lw * 1.3, "stroke-linejoin": "round" });
      var tPad = Math.min(Bn.h * 0.55, Bn.w * 0.08) + 1.6 * u, inR = { x: Bn.x + tPad, y: Bn.y + 0.8 * u, w: Bn.w - 2 * tPad, h: Bn.h - 1.6 * u };
      if (photo) {
        if (kick) { var kt = div(lay, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", justifyContent: "center", color: P.kick, fontSize: px(Math.max(28, 3.4 * u)) }, "hosekick"); kt.textContent = kick; kt.style.textShadow = "0 0 " + px(0.6 * u) + " " + P.paper + ", 0 0 " + px(0.6 * u) + " " + P.paper; }
        if (line) setWords(lay, inR, line, (L.tall ? 6.4 : 6) * u, L.tall ? 2 : 4, P.words);
      } else {
        var sR = { x: F.x + 6 * u, y: F.y + 5.5 * u, w: F.w - 12 * u, h: F.h * 0.7 - 7 * u };
        if (line) setWords(lay, sR, line, (L.tall ? 8.4 : 7) * u, 4, P.words);
        if (kick) { var k2 = div(lay, { left: px(inR.x), top: px(inR.y), width: px(inR.w), height: px(inR.h), display: "flex", alignItems: "center", justifyContent: "center", color: P.kick, fontSize: px(Math.max(28, 4.4 * u)) }, "hosekick"); k2.textContent = kick; for (var kq = 0; kq < 12 && k2.scrollWidth > inR.w + 1; kq++) { if (!kq) k2.style.letterSpacing = "0.06em"; else k2.style.fontSize = px(parseFloat(k2.style.fontSize) * 0.93); } }
      }
      beats.push({ inner: inner, shadow: shadow, letters: letters });
      // the cut: squash-pop
      if (k > 0) {
        tl.set([outer, shadow, lay], { visibility: "visible" }, t0);
        tl.fromTo(outer, { scaleY: 0.05, scaleX: 0.7 }, { keyframes: [{ scaleY: 1.24, scaleX: 0.86, duration: 0.16, ease: "power2.out" }, { scaleY: 0.9, scaleX: 1.08, duration: 0.11, ease: "power1.inOut" }, { scaleY: 1, scaleX: 1, duration: 0.16, ease: "power1.out" }], immediateRender: false }, t0);
        // three smear lines above the springing frame
        var sm = svg(host, W, H, 9); sm.style.visibility = "hidden";
        [-0.25, 0, 0.25].forEach(function (q) { node(sm, "line", { x1: F.x + F.w / 2 + q * F.w, y1: F.y - 1 * u, x2: F.x + F.w / 2 + q * F.w, y2: F.y - 6 * u, stroke: P.ink, "stroke-width": lw, "stroke-linecap": "round" }); });
        tl.set(sm, { visibility: "visible" }, t0 + 0.1); tl.set(sm, { visibility: "hidden" }, t0 + 0.32);
        // letters pop in one after another
        var outs = letters.map(function (x) { return x.o1; });
        if (outs.length) tl.fromTo(outs, { scale: 0, y: 1.5 * u }, { scale: 1, y: 0, duration: 0.24, ease: "back.out(2.2)", stagger: Math.min(0.025, 0.5 / outs.length), immediateRender: false }, t0 + 0.12);
        tl.fromTo(lay, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none", immediateRender: false }, t0 + 0.08);
      }
      if (tNext != null) {
        // the old frame squashes flat into a dust puff
        tl.to(outer, { scaleY: 0.06, scaleX: 1.28, duration: 0.22, ease: "power2.in", immediateRender: false }, tNext - 0.22);
        tl.to(lay, { opacity: 0, duration: 0.16, ease: "power1.in", immediateRender: false }, tNext - 0.2);
        tl.set([outer, shadow, lay], { visibility: "hidden" }, tNext);
        var ds = svg(host, W, H, 9); ds.style.visibility = "hidden";
        var dg = node(ds, "g", {});
        for (var dp = 0; dp < 5; dp++) node(dg, "circle", { cx: F.x + F.w * (0.15 + dp * 0.175), cy: F.y + F.h - 0.5 * u - (dp % 2) * 1.5 * u, r: (2 + (dp % 3)) * u, fill: P.paper, stroke: P.ink, "stroke-width": lw * 0.8 });
        dg.style.transformBox = "fill-box"; dg.style.transformOrigin = "50% 100%";
        tl.set(ds, { visibility: "visible" }, tNext - 0.04);
        tl.fromTo(dg, { scale: 0.5, opacity: 1 }, { scale: 1.3, opacity: 0, duration: 0.42, ease: "power1.out", immediateRender: false }, tNext - 0.04);
        tl.set(ds, { visibility: "hidden" }, tNext + 0.4);
      } else tl.set([outer, shadow, lay], { visibility: "hidden" }, lastAt);
    });

    // the shared beat: one driver steps everything on twos
    var drv = { t: 0 };
    tl.fromTo(drv, { t: 0 }, { t: dur, duration: dur, ease: "none", immediateRender: true, onUpdate: function () {
      var t = drv.t, ts = Math.floor(t * STEP + 1e-6) / STEP, h = hop(t);
      var sq = 1 - 0.05 * (1 - h), st = 1 + 0.04 * (1 - h);
      for (var j = 0; j < bouncers.length; j++) {
        var bb = bouncers[j], hh = hop(t + bb.ph * BEAT);
        if (bb.kind === "cloud") bb.el.style.transform = "translateY(" + (-hh * 0.9 * u).toFixed(2) + "px) scale(" + (1 + 0.03 * hh).toFixed(4) + "," + (1 - 0.03 * hh).toFixed(4) + ")";
        else bb.el.style.transform = "translateY(" + (-hh * 1.1 * u).toFixed(2) + "px) scaleY(" + (1 + 0.06 * hh).toFixed(4) + ")";
      }
      for (var q = 0; q < trees.length; q++) {
        var tr = trees[q], th = hop(t + tr.ph * BEAT), sw = Math.sin((Math.PI * ts) / BEAT + tr.ph * Math.PI) * 0.7;
        var tdH = tr.t.h * (0.92 + 0.08 * th), d = noodle(tr.t.x, tr.t.base, tdH, sw);
        tr.trunk.setAttribute("d", d); tr.trunkO.setAttribute("d", d);
        var topX = tr.t.x + sw * tr.t.h * 0.22 * 0.5, topY = tr.t.base - tdH;
        tr.crown.setAttribute("transform", "translate(" + topX.toFixed(1) + "," + topY.toFixed(1) + ") scale(" + (1 + 0.05 * (1 - th)).toFixed(3) + "," + (1 - 0.05 * (1 - th)).toFixed(3) + ")");
      }
      for (var k = 0; k < beats.length; k++) {
        var bt = beats[k];
        bt.inner.style.transform = "scale(" + st.toFixed(4) + "," + sq.toFixed(4) + ") translateY(" + (-h * 0.8 * u).toFixed(2) + "px)";
        bt.shadow.style.transform = "scaleX(" + (1.05 - 0.18 * h).toFixed(3) + ")";
        for (var m = 0; m < bt.letters.length; m++) {
          var lt = bt.letters[m], lh = hop(t - lt.n * 0.06);
          lt.o2.style.transform = "translateY(" + (-lh * 0.45 * u).toFixed(2) + "px)";
        }
      }
      grain.style.transform = "translate(" + ((hash(ts * 7.3) - 0.5) * 60).toFixed(0) + "px," + ((hash(ts * 3.1 + 2) - 0.5) * 60).toFixed(0) + "px)";
      flick.style.opacity = (hash(ts * 11.7) * 0.05).toFixed(3);
    } }, 0);
  }

  G.PulseHose = { build: build, palette: palette, layout: layout, hop: hop, noodle: noodle, fit: fit, ribbon: ribbon };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseHose;
})(typeof window !== "undefined" ? window : globalThis);
