/*
 * Pulse Look part "dusk" (Video styles plan section 6.3, drawn-scene list: "folk horror: flat black silhouettes, one
 * warm light" and the queue's "dusk silhouette"; after the general grammar of golden-hour backlit photography: one low
 * sun behind the subject as the only light, a sky running from deep blue-violet down to amber at the horizon, the
 * subject warm and rim-lit with its shadows falling toward the viewer, haze in the light, a dark foreground of grass
 * blades in silhouette; nothing copied: no real film, photo or place; every part drawn by us from the brand's colours,
 * the owner's photo and the owner's words).
 *
 * data.lookWorld = "dusk" (set by a Look's `world: "dusk"`, e.g. look.golden-hour). The whole video is ONE evening:
 * a painted sky (deep top, amber horizon) with the brand accent warming the low light; the photo under the horizon,
 * graded ONCE as a backlit picture (warm lights, shadows pulled to the sky's deep tone, a bloom of sun on the side the
 * light comes from, haze at its top edge fading into the sky); a low sun disc on the horizon behind it; a strip of grass
 * blades in silhouette at the foot, swaying on seeded steps. The line sits in the dark upper sky in light lettering, the
 * kicker in spaced amber capitals. The light FALLS as the video goes on: the sun sinks a little at every line, the sky
 * deepens and the first stars come out (the reason for the light: the day is ending as the story ends). Every cut is a
 * DIP INTO THE GRASS: the grass rises and fills the frame like a camera tilting down into it, the photo is changed behind
 * it, and the grass falls back to show the next one. A words-only beat: open sky over the far hill line, the line larger.
 * Deterministic: grades painted once, blades from a seeded random, sway on stepped time.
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
  function rng(seed) { var s = (seed * 2654435761 + 1013904223) >>> 0; return function () { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /** Sky stops, sun, grass, word colours. The words are tested on the LIGHTEST point of the sky they sit on. Pure. */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d9822b");
    var top = mixH("#141a3a", a, 0.08), mid = mixH("#4a2f5c", a, 0.2);
    var amber = mixH("#f0a04a", a, 0.3); for (var q = 0; q < 6 && lum(amber) < 0.35; q++) amber = mixH(amber, "#ffd08a", 0.3);
    var glow = mixH(amber, "#fff1cf", 0.55);
    var grass = mixH("#0d0a12", a, 0.06);
    // the words sit between the top stop and 60% of the way to the middle stop
    var under = mixH(top, mid, 0.6);
    var words = "#fbf3e6";
    var emph = mixH(amber, "#ffe2b0", 0.35); for (var q2 = 0; q2 < 6 && con(emph, under) < 6; q2++) emph = mixH(emph, "#fff6e4", 0.3);
    var kick = emph;
    return { top: top, mid: mid, amber: amber, glow: glow, grass: grass, under: under, words: words, emph: emph, kick: kick, sun: mixH(glow, "#ffffff", 0.35), deep: mixH(top, "#000000", 0.3) };
  }

  /** Horizon, sun, sky box and grass strip, in pixels. 9:16: every word inside 288-1248 px and above the sun's bloom.
   *  Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    L.horizon = (tall ? 0.45 : 0.4) * H;
    L.sun = { cx: (tall ? 0.64 : 0.7) * W, cy: L.horizon - 0.02 * H, r: (tall ? 0.085 : 0.06) * W };
    L.bloom = 2.1 * L.sun.r;
    if (tall) { L.kick = { x: 0.08 * W, y: 0.152 * H, w: 0.84 * W, h: 0.028 * H }; L.box = { x: 0.08 * W, y: 0.186 * H, w: 0.84 * W, h: 0.13 * H }; L.textBox = { x: 0.08 * W, y: 0.186 * H, w: 0.84 * W, h: 0.13 * H }; }
    else { L.kick = { x: 0.07 * W, y: 0.06 * H, w: 0.6 * W, h: 0.05 * H }; L.box = { x: 0.07 * W, y: 0.12 * H, w: 0.5 * W, h: 0.22 * H }; L.textBox = { x: 0.07 * W, y: 0.12 * H, w: 0.5 * W, h: 0.24 * H }; }
    L.photoTop = L.horizon - 0.06 * H;
    L.grassH = (tall ? 0.085 : 0.11) * H;
    return L;
  }

  /** How far the day has gone at beat k of n: 0 at the first line, 1 at the last. Pure (tests). */
  function dusk(k, n) { return n <= 1 ? 0 : clamp(k / (n - 1), 0, 1); }

  /** Sway of a grass layer at time t: stepped (12 a second), in degrees. Pure (tests). */
  function sway(t, layer) { var s = Math.floor(t * 12) / 12; return 2.2 * Math.sin(s * (1.3 + 0.4 * layer) + layer * 1.7) + 0.8 * Math.sin(s * 3.1 + layer); }

  /** Font size for the line within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.6), (w * n) / (chars * 0.56), h / (n * 1.18)));
    return best;
  }

  /** The backlit grade, painted once: warm lights, shadows toward the sky's deep tone, a sun bloom from the side the
   *  light comes from, haze along the top edge fading out (so the photo melts into the sky). */
  function gradePaint(img, w, h, fx, fy, P, sunX) {
    var cw = Math.round(Math.min(900, w)), ch = Math.round((cw * h) / w), sc = cw / w;
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(cw / iw, ch / ih), sw = cw / k, sh = ch / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, cw, ch);
    var im = x.getImageData(0, 0, cw, ch), d = im.data;
    var deep = rgb(P.deep), am = rgb(P.amber), gw = rgb(P.glow), sx = sunX * sc, fade = 0.16 * ch;
    for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) {
      var i = (yy * cw + xx) * 4, r = d[i] / 255, g = d[i + 1] / 255, bl = d[i + 2] / 255;
      var Y = 0.3 * r + 0.59 * g + 0.11 * bl;
      // split tone: shadows toward the deep sky, lights toward amber, keeping some of the photo's own colour
      var sh2 = 1 - clamp(Y * 1.6, 0, 1), li = clamp((Y - 0.35) * 1.5, 0, 1);
      var hl = 1 - 0.22 * li;
      var nr = r * 0.62 * hl + (deep[0] / 255) * sh2 * 0.5 + (am[0] / 255) * li * 0.38;
      var ng = g * 0.6 * hl + (deep[1] / 255) * sh2 * 0.5 + (am[1] / 255) * li * 0.3;
      var nb = bl * 0.55 * hl + (deep[2] / 255) * sh2 * 0.55 + (am[2] / 255) * li * 0.16;
      // the sun's bloom: strongest near the top on the sun's side
      var dx = (xx - sx) / cw, dy = yy / ch, bloom = Math.exp(-(dx * dx * 5 + dy * dy * 8)) * 0.42 * (1 - 0.7 * li);
      nr += (gw[0] / 255) * bloom; ng += (gw[1] / 255) * bloom * 0.9; nb += (gw[2] / 255) * bloom * 0.7;
      // a falling-off vignette at the foot
      var vg = 1 - 0.32 * Math.pow(dy, 2.2); nr *= vg; ng *= vg; nb *= vg;
      d[i] = clamp(nr, 0, 1) * 255; d[i + 1] = clamp(ng, 0, 1) * 255; d[i + 2] = clamp(nb, 0, 1) * 255;
      d[i + 3] = yy < fade ? 255 * Math.pow(yy / fade, 1.4) : 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/png");
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(par, W, H, z) { var s = document.createElementNS(SVGNS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H); Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" }); par.appendChild(s); return s; }
  function node(par, tag, at) { var n = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); par.appendChild(n); return n; }

  /** A strip of grass blades as one path, width W, blades rising from y = h. */
  function bladesPath(W, h, R, n, tallness) {
    var p = "M0," + h.toFixed(1);
    for (var j = 0; j <= n; j++) {
      var x0 = (j / n) * W, bw = (W / n) * (0.7 + R() * 0.8), bh = h * tallness * (0.45 + R() * 0.55), lean = (R() - 0.5) * bw * 2.2;
      p += " L" + (x0 - bw / 2).toFixed(1) + "," + h.toFixed(1) + " Q" + (x0 + lean * 0.3).toFixed(1) + "," + (h - bh * 0.6).toFixed(1) + " " + (x0 + lean).toFixed(1) + "," + (h - bh).toFixed(1) + " Q" + (x0 + lean * 0.2 + bw * 0.2).toFixed(1) + "," + (h - bh * 0.5).toFixed(1) + " " + (x0 + bw / 2).toFixed(1) + "," + h.toFixed(1);
    }
    return p + " L" + W.toFixed(1) + "," + h.toFixed(1) + " Z";
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), R = rng(String((S.brand && S.brand.name) || "x").length * 53 + 7);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.top }, "duskx");
    host.setAttribute("data-why", "the whole video one evening: one low sun behind every photo is the only light, and it sinks as the story goes on");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var n = shown.length;
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // the sky: two gradients; the deeper one fades in over the whole video (the evening going on)
    var hz = (L.horizon / H) * 100;
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 0, background: "linear-gradient(180deg, " + P.top + " 0%, " + P.mid + " " + (hz * 0.62).toFixed(1) + "%, " + P.amber + " " + hz.toFixed(1) + "%, " + P.glow + " " + (hz + 3).toFixed(1) + "%, " + P.amber + " 70%)" });
    var night = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, opacity: 0, background: "linear-gradient(180deg, " + P.deep + " 0%, " + mixH(P.top, P.mid, 0.5) + " " + (hz * 0.75).toFixed(1) + "%, " + mixH(P.amber, P.mid, 0.45) + " " + hz.toFixed(1) + "%, rgba(0,0,0,0) " + (hz + 8).toFixed(1) + "%)" });
    night.setAttribute("data-why", "the sky deepens over the whole video: the day ends as the story ends");
    tl.fromTo(night, { opacity: 0 }, { opacity: 0.8, duration: lastAt, ease: "none", immediateRender: true }, 0);
    // stars come out in the upper sky as it deepens (kept off the words' box)
    var stars = svg(host, W, H, 2), Rs = rng(91), bx = L.tall ? L.textBox : L.textBox;
    for (var s = 0; s < 34; s++) {
      var sx = Rs() * W, sy = Rs() * L.horizon * 0.7, inside = sx > bx.x - 2 * u && sx < bx.x + bx.w + 2 * u && sy > bx.y - 6 * u && sy < bx.y + bx.h + 2 * u;
      if (inside) continue;
      var st = node(stars, "circle", { cx: sx.toFixed(1), cy: sy.toFixed(1), r: (0.12 + Rs() * 0.2) * u, fill: "#fff6e0", opacity: 0 });
      tl.to(st, { opacity: 0.4 + Rs() * 0.5, duration: 1.2, ease: "sine.out", immediateRender: false }, (0.35 + Rs() * 0.6) * lastAt);
    }
    // the far hill line on the horizon (seen whole on a words-only beat)
    var hills = svg(host, W, H, 3), Rh = rng(23), hp = "M0," + (L.horizon + 0.004 * H).toFixed(1), hx = 0;
    while (hx < W) { var step = (0.12 + Rh() * 0.22) * W, nx = Math.min(W, hx + step); hp += " C" + (hx + step * 0.3).toFixed(1) + "," + (L.horizon - (0.004 + Rh() * 0.022) * H).toFixed(1) + " " + (hx + step * 0.7).toFixed(1) + "," + (L.horizon - (0.004 + Rh() * 0.022) * H).toFixed(1) + " " + nx.toFixed(1) + "," + (L.horizon + Rh() * 0.006 * H).toFixed(1); hx = nx; }
    var defs = node(hills, "defs", {}), lg = node(defs, "linearGradient", { id: "duskHill", x1: 0, y1: 0, x2: 0, y2: 1 });
    node(lg, "stop", { offset: "0", "stop-color": mixH(P.grass, P.mid, 0.3) });
    node(lg, "stop", { offset: "0.22", "stop-color": mixH(P.grass, P.amber, 0.22) });
    node(lg, "stop", { offset: "1", "stop-color": mixH(P.amber, P.mid, 0.35) });
    node(hills, "path", { d: hp + " L" + W + "," + H + " L0," + H + " Z", fill: "url(#duskHill)" });
    // a low haze line where the far fields catch the last light
    var haze = div(host, { left: 0, top: px(L.horizon + 0.03 * H), width: px(W), height: px(0.12 * H), zIndex: 3, background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, " + P.glow + " 50%, rgba(0,0,0,0) 100%)", opacity: 0.35 });
    haze.setAttribute("data-why", "haze in the light over the far fields: the sun's side is the bright side");
    // the sun's path on the fields below it (seen on a words-only line, where no photo stands in front)
    var path = div(host, { left: px(L.sun.cx - 2.2 * L.sun.r), top: px(L.horizon + 0.008 * H), width: px(4.4 * L.sun.r), height: px(H - L.horizon), zIndex: 3, background: "linear-gradient(180deg, " + P.glow + " 0%, rgba(255,214,150,0.5) 30%, rgba(255,214,150,0) 80%)", clipPath: "polygon(40% 0, 60% 0, 100% 100%, 0 100%)", filter: "blur(" + px(1.2 * u) + ")", opacity: 0.5 });
    path.setAttribute("data-why", "the low sun's light laid across the fields in broken lines toward the viewer");
    // the sun, low on the horizon, sinking a little at every line
    var sun = div(host, { left: px(L.sun.cx - L.bloom), top: px(L.sun.cy - L.bloom), width: px(2 * L.bloom), height: px(2 * L.bloom), zIndex: 4, borderRadius: "50%", background: "radial-gradient(closest-side, " + P.sun + " 0%, " + P.sun + " 40%, " + P.glow + " 47%, rgba(255,220,160,0.35) 62%, rgba(255,200,140,0) 100%)" });
    sun.setAttribute("data-why", "the one light: a low sun on the horizon behind the subject, its side decides the rim and the bloom");
    var sinkTotal = 0.5 * L.sun.r;
    tl.fromTo(sun, { y: 0 }, { y: sinkTotal, duration: lastAt, ease: "none", immediateRender: true }, 0);
    // photos
    var photoBox = { x: 0, y: L.photoTop, w: W, h: H - L.photoTop };
    var layers = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var hold = Math.max(0.8, tEnd - t0);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var pl = div(host, { left: px(photoBox.x), top: px(photoBox.y), width: px(photoBox.w), height: px(photoBox.h), zIndex: 5, visibility: k === 0 ? "visible" : "hidden", overflow: "hidden" });
      if (photo) {
        pl.setAttribute("data-why", "the photo graded once as a backlit picture: warm lights, shadows toward the sky, the sun's bloom on its side");
        var pim = div(pl, { left: 0, top: 0, width: "100%", height: "100%", backgroundSize: "100% 100%", transformOrigin: (L.sun.cx / W * 100).toFixed(1) + "% 10%" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        (function (pim, img, w, h, fx, fy) { var go = function () { try { pim.style.backgroundImage = "url(" + gradePaint(img, w, h, fx, fy, P, L.sun.cx) + ")"; } catch (e) { /* stays sky */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })(pim, img, photoBox.w, photoBox.h, fx, fy);
        tl.fromTo(pim, { scale: 1.0 }, { scale: 1.045, duration: hold + 0.5, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else pl.setAttribute("data-why", "a words-only line: open sky over the far hill line");
      // words in the dark upper sky
      var wr = photo ? L.box : L.textBox;
      var wl = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 8, visibility: k === 0 ? "visible" : "hidden" });
      var kb = null, tx = null;
      if (kick) {
        kb = div(wl, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", color: P.kick, fontSize: px(Math.max(30, Math.min(L.kick.h * 0.7, 3.2 * u))) }, "duskkick");
        kb.textContent = kick;
        for (var n2 = 0; n2 < 12 && kb.scrollWidth > L.kick.w + 1; n2++) kb.style.fontSize = px(Math.max(30, parseFloat(kb.style.fontSize) * 0.9));
      }
      if (line) {
        tx = div(wl, { left: px(wr.x), top: px(wr.y), width: px(wr.w), color: P.words, textAlign: "left", textShadow: "0 0 " + px(2.4 * u) + " rgba(10,8,30,0.55)" }, "duskline");
        var f = fit(line, wr.w, wr.h, (photo ? (L.tall ? 8.2 : 6.4) : (L.tall ? 9.4 : 7.6)) * u, photo ? 3 : 4); tx.style.fontSize = px(f);
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(s2); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 18 && (tx.offsetHeight > wr.h || tx.scrollWidth > wr.w + 1) && f > 3 * u; t2++) { f *= 0.92; tx.style.fontSize = px(f); }
      }
      // words rise softly into the sky; leave a little before the dip
      [kb, tx].forEach(function (w, j) {
        if (!w) return;
        tl.fromTo(w, { opacity: k === 0 ? 1 : 0, y: k === 0 ? 0 : 2 * u }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.1 + j * 0.12);
        if (tNext != null) tl.to(w, { opacity: 0, y: -1.2 * u, duration: 0.3, ease: "power2.in", immediateRender: false }, tNext - 0.4);
      });
      if (k > 0) { tl.set(pl, { visibility: "visible" }, t0 - 0.05); tl.set(wl, { visibility: "visible" }, t0 - 0.05); }
      if (tNext != null) { tl.set(pl, { visibility: "hidden" }, tNext); tl.set(wl, { visibility: "hidden" }, tNext); }
      else { tl.set(pl, { visibility: "hidden" }, lastAt); tl.set(wl, { visibility: "hidden" }, lastAt); }
      layers.push({ t0: t0, tNext: tNext });
    });
    // the grass in silhouette at the foot: three layers, each a strip of blades over a solid dark field below it
    var gWrap = div(host, { left: 0, top: px(H - L.grassH), width: px(W), height: px(H + L.grassH), zIndex: 20 });
    gWrap.setAttribute("data-why", "dark grass in the foreground frames the light; every cut the camera dips into it");
    var gl = [];
    for (var g = 0; g < 3; g++) {
      var lay = div(gWrap, { left: px(-0.04 * W), top: 0, width: px(1.08 * W), height: px(H + L.grassH), transformOrigin: "50% " + px(L.grassH) });
      var gs = svg(lay, 1.08 * W, L.grassH * 1.02, 0);
      node(gs, "path", { d: bladesPath(1.08 * W, L.grassH, R, 46 + g * 14, 1 - g * 0.22), fill: mixH(P.grass, P.mid, 0.18 - g * 0.08) });
      div(lay, { left: 0, top: px(L.grassH - 1), width: "100%", height: px(H + 2), background: mixH(P.grass, P.mid, 0.18 - g * 0.08) });
      gl.push(lay);
    }
    var sw = { t: 0 }, setSway = function () { gl.forEach(function (lay, j) { lay.style.transform = "skewX(" + sway(sw.t, j).toFixed(2) + "deg)"; }); };
    tl.fromTo(sw, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: setSway }, 0);
    // the dip at every cut: the grass rises over the frame, the photo is changed behind it, the grass falls back
    layers.forEach(function (ly) {
      if (ly.tNext == null) return;
      var up = -(H - L.grassH) - 0.02 * H;
      tl.to(gWrap, { y: up, duration: 0.34, ease: "power2.in", immediateRender: false }, ly.tNext - 0.34);
      tl.to(gWrap, { y: 0, duration: 0.55, ease: "power3.out", immediateRender: false }, ly.tNext + 0.02);
    });
  }

  G.PulseDusk = { build: build, palette: palette, layout: layout, dusk: dusk, sway: sway, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseDusk;
})(typeof window !== "undefined" ? window : globalThis);
