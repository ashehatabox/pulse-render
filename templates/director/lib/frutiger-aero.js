/*
 * Pulse Look part "aero" (Video styles plan §6.3, Look "Frutiger Aero": glossy aqua bubbles and droplets over a
 * sky-to-grass world, 2000s gloss; all code-drawn, ideas only).
 *
 * data.lookWorld = "aero" (set by a Look's `world: "aero"`, e.g. look.frutiger-aero). The whole video plays in #fx
 * (z 6) in ONE continuous world that never cuts: a bright sky (the brand accent mixed in a little), soft light rays
 * turning slowly from a sun glow, a rolling glossy grass hill at the foot, and seeded soap bubbles (rim, inner tint,
 * a white specular spot) rising and wobbling through the whole video. Each beat's photo sits in a glossy aqua panel
 * (rounded, white rim, a gloss highlight over its top half, a soft sky-blue glow) with its mirror reflection fading
 * under it; the line sits on a white glass pill in the brand's darkest tone, the kicker on a gel button in the accent
 * with its own top shine. Between beats the panel floats up and fades while a ring of small bubbles bursts from it and
 * the next panel rises from below with a soft overshoot. Statements: the line alone on a large glass pill.
 * Frame 0 is the first panel in place. Deterministic: seeded hashes and the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  var rgba = function (h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; };

  /** Seeded value in [0, 1). Pure (tests). */
  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Sky, grass, ink and gel colours: the Aero sky and grass with the brand accent mixed in. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#2e8be4");
    var dark = lum(g) <= lum(k) ? g : k;
    return {
      skyTop: mixH("#2f8fe0", a, 0.16), skyMid: mixH("#8fd3f7", a, 0.1), skyLow: mixH("#e6f7ff", a, 0.06),
      grass: mixH("#4fbf3a", a, 0.14), grassLight: mixH("#b6ef7a", a, 0.1), grassDark: mixH("#2c8a2a", a, 0.12),
      ink: mixH(dark, "#0a1a2a", 0.2), gel: a, gelLight: mixH(a, "#ffffff", 0.5), onGel: lum(a) > 0.4 ? mixH(dark, "#000000", 0.2) : "#ffffff",
      rim: mixH("#bfe9ff", a, 0.12),
    };
  }

  /** Boxes: panel (photo), reflection below it, the line's pill. 9:16 words and photo inside 288-1248 px. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      if (!photo) return { text: { x: 0.14 * W, y: 0.22 * H, w: 0.72 * W, h: 0.42 * H }, hill: 0.8 * H };
      if (W < H * 1.3) return { stack: true, pic: { x: 0.16 * W, y: 0.07 * H, w: 0.68 * W, h: 0.44 * H }, text: { x: 0.08 * W, y: 0.585 * H, w: 0.84 * W, h: 0.22 * H }, hill: 0.84 * H };
      var pw = Math.min(0.46 * W, 0.5 * H * 1.25), ph = pw / 1.25;
      return { pic: { x: 0.07 * W, y: 0.14 * H, w: pw, h: ph }, text: { x: 0.07 * W + pw + 5 * u, y: 0.22 * H, w: W - (0.07 * W + pw + 5 * u) - 0.06 * W, h: 0.44 * H }, hill: 0.8 * H };
    }
    if (!photo) return { text: { x: 8 * u, y: 0.26 * H, w: W - 16 * u, h: 0.3 * H }, hill: 0.74 * H };
    return { stack: true, text: { x: 7 * u, y: 0.155 * H, w: W - 14 * u, h: 0.17 * H }, pic: { x: 0.08 * W, y: 0.345 * H, w: 0.84 * W, h: 0.28 * H }, hill: 0.76 * H };
  }

  /** Font size: at most `lines` lines (bold sans ≈ 0.6 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.64), (w * lines) / (chars * 0.58), h / (lines * 1.2));
  }

  /** Seeded bubbles for the whole video: start x, size, rise time, phase. Pure (tests). */
  function bubbles(n, W, H) {
    var out = [], u = Math.min(W, H) / 100;
    for (var j = 0; j < n; j++) {
      var s = (3 + Math.pow(hash(j, 3), 1.6) * 11) * u;
      out.push({ x: hash(j, 1) * (W - s), s: s, rise: 6 + hash(j, 5) * 7, phase: hash(j, 7), wob: (1.2 + hash(j, 9) * 2.2) * u, cyc: 1 + Math.round(hash(j, 11) * 2) });
    }
    return out;
  }

  /** A soap bubble: rim, inner tint, a specular highlight. */
  function bubble(s, P) {
    var d = document.createElement("div");
    Object.assign(d.style, { position: "absolute", width: px(s), height: px(s), borderRadius: "50%", background: "radial-gradient(circle at 50% 55%, rgba(255,255,255,0) 52%, " + rgba(P.rim, 0.35) + " 70%, rgba(255,255,255,0.75) 96%, rgba(255,255,255,0) 100%), radial-gradient(circle at 70% 75%, " + rgba(P.gelLight, 0.28) + " 0%, rgba(255,255,255,0) 55%)" });
    var sp = document.createElement("div");
    Object.assign(sp.style, { position: "absolute", left: "20%", top: "16%", width: "30%", height: "20%", borderRadius: "50%", background: "radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%)", transform: "rotate(-30deg)" });
    d.appendChild(sp);
    return d;
  }

  /** A repeating 0 -> 1 ramp (a bubble rising again and again). Pure. */
  function cycle(n, phase) { return function (p) { var v = p * n + phase; return v - Math.floor(v); }; }

  function wave(cycles, phase) { return function (p) { return Math.sin(2 * Math.PI * (cycles * p + phase)); }; }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand);
    var host = document.createElement("div");
    host.className = "aerofx";
    var hillY = layout(W, H, true).hill;
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: "linear-gradient(180deg, " + P.skyTop + " 0%, " + P.skyMid + " 46%, " + P.skyLow + " " + ((hillY / H) * 100).toFixed(1) + "%)" });
    el("fx").appendChild(host);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var total = Math.max(1, endT + 0.5);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    // sun glow and slow light rays
    var sx = wide ? 0.82 * W : 0.78 * W, sy = 0.08 * H;
    div(host, { left: px(sx - 40 * u), top: px(sy - 40 * u), width: px(80 * u), height: px(80 * u), borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.55) 16%, rgba(255,255,255,0.18) 38%, rgba(255,255,255,0) 66%)", zIndex: 1 });
    var R = Math.hypot(W, H) * 1.2;
    var rays = div(host, { left: px(sx - R), top: px(sy - R), width: px(2 * R), height: px(2 * R), borderRadius: "50%", zIndex: 1, background: "repeating-conic-gradient(from 0deg, rgba(255,255,255,0.13) 0deg 5deg, rgba(255,255,255,0) 5deg 15deg)", WebkitMaskImage: "radial-gradient(circle, #000 0%, rgba(0,0,0,0.5) 25%, rgba(0,0,0,0) 48%)", maskImage: "radial-gradient(circle, #000 0%, rgba(0,0,0,0.5) 25%, rgba(0,0,0,0) 48%)" });
    tl.fromTo(rays, { rotation: 0 }, { rotation: 6 * total, duration: total, ease: "none", immediateRender: true }, 0);
    // the glossy hill (two rolling layers) at the foot
    var SVGNS = "http://www.w3.org/2000/svg";
    var sv = document.createElementNS(SVGNS, "svg");
    sv.setAttribute("width", W); sv.setAttribute("height", H - hillY + 8 * u); sv.setAttribute("viewBox", "0 0 " + W + " " + (H - hillY + 8 * u));
    Object.assign(sv.style, { position: "absolute", left: 0, top: px(hillY - 8 * u), zIndex: 3 });
    var defs = document.createElementNS(SVGNS, "defs");
    defs.innerHTML = '<linearGradient id="aeroG1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.grassLight + '"/><stop offset="0.35" stop-color="' + P.grass + '"/><stop offset="1" stop-color="' + P.grassDark + '"/></linearGradient>' +
      '<linearGradient id="aeroG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mixH(P.grassLight, P.skyLow, 0.35) + '"/><stop offset="1" stop-color="' + mixH(P.grass, P.skyMid, 0.3) + '"/></linearGradient>' +
      '<linearGradient id="aeroSh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    sv.appendChild(defs);
    var h0 = 8 * u, hh = H - hillY + 8 * u;
    var back = document.createElementNS(SVGNS, "path");
    back.setAttribute("d", "M0 " + (h0 * 0.6) + " C" + W * 0.25 + " " + (-h0 * 0.6) + " " + W * 0.55 + " " + (h0 * 1.6) + " " + W + " " + h0 * 0.2 + " V" + hh + " H0Z");
    back.setAttribute("fill", "url(#aeroG2)");
    sv.appendChild(back);
    var front = document.createElementNS(SVGNS, "path");
    front.setAttribute("d", "M0 " + (h0 * 2.2) + " C" + W * 0.3 + " " + (h0 * 0.4) + " " + W * 0.7 + " " + (h0 * 0.6) + " " + W + " " + (h0 * 2.6) + " V" + hh + " H0Z");
    front.setAttribute("fill", "url(#aeroG1)");
    sv.appendChild(front);
    var shine = document.createElementNS(SVGNS, "path");
    shine.setAttribute("d", "M" + W * 0.12 + " " + (h0 * 1.75) + " C" + W * 0.35 + " " + (h0 * 0.7) + " " + W * 0.62 + " " + (h0 * 0.8) + " " + W * 0.86 + " " + (h0 * 1.9) + " C" + W * 0.62 + " " + (h0 * 1.35) + " " + W * 0.36 + " " + (h0 * 1.3) + " " + W * 0.12 + " " + (h0 * 1.75) + "Z");
    shine.setAttribute("fill", "url(#aeroSh)");
    sv.appendChild(shine);
    host.appendChild(sv);
    // bubbles rising through the whole video, each on its own wobble
    var bl = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 40, pointerEvents: "none" });
    bubbles(wide ? 16 : 14, W, H).forEach(function (q, j) {
      var bb = bubble(q.s, P);
      bb.style.left = px(q.x);
      bb.style.top = "0px";
      bl.appendChild(bb);
      var loops = Math.max(1, Math.ceil(total / q.rise));
      tl.fromTo(bb, { y: H + q.s }, { y: -q.s, duration: q.rise * loops, ease: cycle(loops, q.phase), immediateRender: true }, 0);
      tl.fromTo(bb, { x: 0 }, { x: q.wob, duration: total, ease: wave(Math.max(2, Math.round(total / 2.4)) + q.cyc, q.phase), immediateRender: true }, 0);
    });
    var panels = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.6, tNext - t0 + 0.3);
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + k });
      panels.push(grp);
      var bob = div(grp, { left: 0, top: 0, width: px(W), height: px(H) });
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var Rp = L.pic, rad = 4.5 * u, src = el("bi" + i).getAttribute("src");
        var pos = (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%";
        // reflection: a flipped copy fading out under the panel
        var rf = div(bob, { left: px(Rp.x), top: px(Rp.y + Rp.h + 0.8 * u), width: px(Rp.w), height: px(Rp.h * 0.32), overflow: "hidden", borderRadius: px(rad), zIndex: 2, opacity: 0.38, WebkitMaskImage: "linear-gradient(180deg, #000 0%, rgba(0,0,0,0) 85%)", maskImage: "linear-gradient(180deg, #000 0%, rgba(0,0,0,0) 85%)" });
        var rfi = div(rf, { left: 0, top: px(-Rp.h * 0.68), width: px(Rp.w), height: px(Rp.h), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, transform: "scaleY(-1)" });
        if (o.paint) o.paint(rfi);
        var pan = div(bob, { left: px(Rp.x), top: px(Rp.y), width: px(Rp.w), height: px(Rp.h), borderRadius: px(rad), overflow: "hidden", zIndex: 3, boxShadow: "0 " + px(1.6 * u) + " " + px(5 * u) + " " + rgba(P.skyTop, 0.45) + ", 0 0 0 " + px(0.7 * u) + " rgba(255,255,255,0.85)" });
        var pic = div(pan, { left: 0, top: 0, width: px(Rp.w), height: px(Rp.h), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, transformOrigin: pos });
        if (o.paint) o.paint(pic);
        div(pan, { left: 0, top: 0, width: px(Rp.w), height: px(Rp.h * 0.46), borderRadius: px(rad) + " " + px(rad) + " " + px(Rp.w * 0.5) + " " + px(Rp.w * 0.5) + " / " + px(rad) + " " + px(rad) + " " + px(Rp.h * 0.12) + " " + px(Rp.h * 0.12), background: "linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 70%, rgba(255,255,255,0.02) 100%)", zIndex: 2 });
        div(pan, { left: 0, top: 0, width: px(Rp.w), height: px(Rp.h), borderRadius: px(rad), boxShadow: "inset 0 0 " + px(3 * u) + " " + rgba(P.rim, 0.55), zIndex: 3 });
        pan.setAttribute("data-why", "photo in this beat's glossy panel, a slow push; bubbles drift past, the world never cuts");
        tl.fromTo(pic, { scale: 1.02 }, { scale: 1.08, duration: span, ease: "none", immediateRender: k === 0 }, t0);
      }
      if (line) {
        var box = L.text;
        var fs = photo ? Math.max((wide && !L.stack ? 4.4 : 5.4) * u, fit(line, box.w - 8 * u, box.h - 4 * u, (wide && !L.stack ? 7 : 8.6) * u, wide && !L.stack ? 4 : 3)) : Math.max(6 * u, fit(line, box.w - 10 * u, box.h - 6 * u, (wide ? 9 : 11) * u, 4));
        var pill = div(bob, { left: px(box.x), top: px(box.y), width: px(box.w), zIndex: 6, borderRadius: px(5 * u), padding: px(2.2 * u) + " " + px(4 * u), boxSizing: "border-box", background: "linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.82) 50%, rgba(240,250,255,0.9) 100%)", boxShadow: "0 " + px(1 * u) + " " + px(3.5 * u) + " " + rgba(P.skyTop, 0.35) + ", inset 0 " + px(-0.6 * u) + " " + px(1.6 * u) + " " + rgba(P.rim, 0.6) });
        var tx = div(pill, { position: "relative", fontSize: px(fs), color: P.ink, textAlign: photo && !L.stack ? "left" : "center" }, "aeroline");
        var spans = [];
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
          txt.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = "0.24em"; return; }
            var s = document.createElement("span");
            s.className = "aeroword";
            s.textContent = w;
            if (em) s.style.color = lum(P.gel) > 0.35 ? mixH(P.gel, P.ink, 0.45) : P.gel;
            tx.appendChild(s);
            spans.push(s);
          });
        });
        var th = pill.offsetHeight || fs * 2.6;
        var ty = photo && L.stack && !wide ? box.y + Math.max(0, box.h - th) : photo && L.stack ? box.y : box.y + Math.max(0, (box.h - th) / 2);
        pill.style.top = px(ty);
        if (kick) {
          var kfs = Math.max(3.8 * u, fs * 0.42);
          var kb = div(bob, { left: px(photo && L.stack ? W / 2 : box.x + (photo ? 3 * u : box.w / 2)), top: px(ty - kfs * 1.4), fontSize: px(kfs), color: P.onGel, padding: "0.3em 1em", borderRadius: "999px", zIndex: 7, background: "linear-gradient(180deg, " + P.gelLight + " 0%, " + P.gel + " 52%, " + mixH(P.gel, "#000000", 0.18) + " 100%)", boxShadow: "inset 0 " + px(0.4 * u) + " " + px(0.6 * u) + " rgba(255,255,255,0.6), 0 " + px(0.5 * u) + " " + px(1.6 * u) + " " + rgba(P.skyTop, 0.4), transform: (photo && L.stack) || !photo ? "translate(-50%, -50%)" : "translateY(-50%)" }, "aerokick");
          kb.textContent = kick;
        }
        if (k > 0) {
          gsap.set(spans, { opacity: 0, y: fs * 0.3 });
          tl.to(spans, { opacity: 1, y: 0, duration: 0.36, ease: "power3.out", stagger: 0.04 }, t0 + 0.02);
        }
      }
      // the panel floats on a slow bob all the time it is on
      tl.fromTo(bob, { y: 0 }, { y: -1.2 * u, duration: span, ease: wave(Math.max(1, Math.round(span / 2.6)), 0), immediateRender: k === 0 }, t0);
      if (k === 0) return;
      var prev = panels[k - 1];
      gsap.set(grp, { autoAlpha: 0 });
      tl.to(prev, { y: -10 * u, autoAlpha: 0, scale: 0.94, duration: 0.45, ease: "power2.in" }, t0 - 0.4);
      tl.fromTo(grp, { autoAlpha: 0, y: 14 * u, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.25)", immediateRender: false }, t0 - 0.05);
      // a burst of small bubbles from the old panel's middle
      var PL = layout(W, H, isPhoto(shown[k - 1])), C = PL.pic || PL.text;
      for (var j = 0; j < 7; j++) {
        var s = (2.4 + hash(k * 31 + j, 2) * 3) * u, bb = bubble(s, P);
        bb.style.left = px(C.x + C.w / 2 - s / 2);
        bb.style.top = px(C.y + C.h / 2 - s / 2);
        bb.style.zIndex = 60;
        host.appendChild(bb);
        var ang = (j / 7) * 6.283 + hash(k, j) * 0.6, dist = (14 + hash(k * 31 + j, 4) * 14) * u;
        gsap.set(bb, { autoAlpha: 0, scale: 0.3 });
        tl.fromTo(bb, { autoAlpha: 0, scale: 0.3, x: 0, y: 0 }, { autoAlpha: 1, scale: 1, x: Math.cos(ang) * dist, y: Math.sin(ang) * dist - 6 * u, duration: 0.55, ease: "power2.out", immediateRender: false }, t0 - 0.35);
        tl.to(bb, { autoAlpha: 0, scale: 1.25, duration: 0.18, ease: "power1.in" }, t0 + 0.2 + j * 0.03);
      }
    });
  }

  G.PulseAero = { build: build, palette: palette, layout: layout, fit: fit, bubbles: bubbles, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseAero;
})(typeof window !== "undefined" ? window : globalThis);
