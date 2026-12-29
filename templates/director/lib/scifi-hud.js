/*
 * Pulse Look part "hud" (Video styles plan section 6.3 / Next steps: "Sci-fi HUD": thin wireframe globe, radar rings,
 * readouts on black; ideas only, every line drawn by us).
 *
 * data.lookWorld = "hud" (set by a Look's `world: "hud"`, e.g. look.scifi-hud). The whole video plays in #fx (z 6) on
 * one near-black console with a faint grid: a thin wireframe globe turning (meridian ellipses whose width follows the
 * spin), a radar with a rotating sweep, segmented level bars and a running "0k / 0n" counter, all in ONE line colour
 * (the brand accent, lifted when it is dark). Each photo sits in a targeting frame: corner brackets lock on from wide,
 * a reticle settles on the focus point, a scan line passes down the photo once, fine scanlines and an accent tint sit
 * over it. The line is typed on word by word in spaced upper-case body type with a blinking block caret; the kicker is
 * a bracketed tag. Cuts: a bright scan band sweeps down the frame while the old frame flickers off in steps and the
 * new one flickers on. Readouts carry only the brand name, the beat counter and the brand's web address: never
 * invented figures, coordinates or codes. Frame 0 is the first frame locked. Deterministic: the timeline only.
 */
(function (G) {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  var rgba = function (h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; };

  /** Console colours: a near-black ground from the brand's darkest tone; one line colour from the accent. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#111111"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0b050");
    var dark = lum(g) <= lum(k) ? g : k;
    var line = a, l = lum(a);
    if (l < 0.18) line = mixH(a, "#ffffff", 0.45);
    else if (l < 0.28) line = mixH(a, "#ffffff", 0.25);
    return { ground: mixH(dark, "#000000", 0.72), panel: mixH(dark, "#000000", 0.5), line: line, soft: mixH(line, "#ffffff", 0.55), dim: mixH(line, mixH(dark, "#000000", 0.72), 0.62) };
  }

  /** Boxes: meta strip, text panel, photo frame, globe, radar, bars. 9:16 words inside 288-1248 px. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 1.3) {
      var L = { meta: { x: 5 * u, y: 0.07 * H, w: W - 10 * u, h: 4 * u }, globe: { cx: 0.84 * W, cy: 0.72 * H, r: 0.13 * H }, radar: { cx: 0.66 * W, cy: 0.74 * H, r: 0.11 * H }, bars: { x: 0.59 * W, y: 0.9 * H, w: 0.36 * W, h: 2.4 * u } };
      if (!photo) { L.text = { x: 0.1 * W, y: 0.18 * H, w: 0.8 * W, h: 0.4 * H }; return L; }
      L.pic = { x: 0.05 * W, y: 0.15 * H, w: 0.5 * W, h: 0.72 * H };
      L.text = { x: 0.59 * W, y: 0.15 * H, w: 0.36 * W, h: 0.42 * H };
      return L;
    }
    if (W >= H * 0.9) {
      var Q = { meta: { x: 5 * u, y: 3.4 * u, w: W - 10 * u, h: 4 * u }, globe: { cx: 0.81 * W, cy: 0.74 * H, r: 0.12 * W }, radar: { cx: 0.81 * W, cy: 0.43 * H, r: 0.1 * W }, bars: { x: 0.69 * W, y: 0.9 * H, w: 0.25 * W, h: 2.4 * u } };
      if (!photo) { Q.text = { x: 0.08 * W, y: 0.16 * H, w: 0.84 * W, h: 0.5 * H }; return Q; }
      Q.text = { x: 5 * u, y: 0.1 * H, w: W - 10 * u, h: 0.2 * H };
      Q.pic = { x: 5 * u, y: 0.32 * H, w: 0.6 * W, h: 0.6 * H };
      return Q;
    }
    var T = { meta: { x: 6 * u, y: 0.152 * H, w: W - 12 * u, h: 4 * u }, globe: { cx: 0.7 * W, cy: 0.79 * H, r: 0.15 * W }, radar: { cx: 0.24 * W, cy: 0.79 * H, r: 0.12 * W }, bars: { x: 6 * u, y: 0.9 * H, w: W - 12 * u, h: 2.4 * u } };
    if (!photo) { T.text = { x: 6 * u, y: 0.2 * H, w: W - 12 * u, h: 0.42 * H }; return T; }
    T.text = { x: 6 * u, y: 0.178 * H, w: W - 12 * u, h: 0.155 * H };
    T.pic = { x: 6 * u, y: 0.345 * H, w: W - 12 * u, h: 0.298 * H };
    return T;
  }

  /** Font size: at most `lines` lines of spaced upper case (≈ 0.72 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, "").toUpperCase(), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    var best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.74), (w * n) / (chars * 0.7), h / (n * 1.25)));
    return best;
  }

  /** "01 / 05": the beat counter, the only figure the console shows. Pure (tests). */
  function counter(k, n) { var p = function (v) { return (v < 10 ? "0" : "") + v; }; return p(k + 1) + " / " + p(n); }

  /** Meridian half-widths for a spin angle (degrees): |sin| of each meridian's longitude. Pure (tests). */
  function meridians(n, R, spin) {
    var out = [];
    for (var j = 0; j < n; j++) out.push(Math.abs(Math.sin(((spin + (j * 180) / n) * Math.PI) / 180)) * R);
    return out;
  }

  /** Stepped flicker: off-on-off-on to 1 (the console's way in). */
  var flickIn = function (p) { return p < 0.25 ? 0.7 : p < 0.45 ? 0.1 : p < 0.7 ? 0.9 : p < 0.82 ? 0.35 : 1; };
  var flickOut = function (p) { return p < 0.3 ? 0 : p < 0.5 ? 0.6 : p < 0.75 ? 0.2 : 1; };

  function svg(W, H, par, z) {
    var s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H);
    Object.assign(s.style, { position: "absolute", left: 0, top: 0, zIndex: z, overflow: "visible" });
    par.appendChild(s);
    return s;
  }
  function sv(par, tag, at) { var e = document.createElementNS(SVGNS, tag); for (var k in at) e.setAttribute(k, at[k]); par.appendChild(e); return e; }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, tall = W < H * 0.9;
    var P = palette(S.brand);
    var brandName = String((S.brand && S.brand.name) || "").replace(/\s*\(demo\)\s*$/i, "").trim();
    var url = String((S.brand && S.brand.url) || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
    var host = document.createElement("div");
    host.className = "hudfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: "radial-gradient(ellipse at 50% 45%, " + mixH(P.ground, P.line, 0.07) + " 0%, " + P.ground + " 70%)" });
    el("fx").appendChild(host);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    // faint console grid + vignette
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, backgroundImage: "linear-gradient(" + rgba(P.line, 0.07) + " 1px, transparent 1px), linear-gradient(90deg, " + rgba(P.line, 0.07) + " 1px, transparent 1px)", backgroundSize: px(6 * u) + " " + px(6 * u) });
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" });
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
    var L0 = layout(W, H, true);
    var sw = Math.max(1.2, 0.22 * u);
    // ---- the instruments (whole video) ----
    var inst = svg(W, H, host, 4);
    // globe: outline, parallels, meridians turning
    var gl = L0.globe, gR = gl.r;
    sv(inst, "circle", { cx: gl.cx, cy: gl.cy, r: gR, fill: rgba(P.line, 0.04), stroke: P.line, "stroke-width": sw * 1.3, opacity: 0.9 });
    [-0.66, -0.33, 0, 0.33, 0.66].forEach(function (f) {
      var yy = gl.cy + f * gR, rx = Math.sqrt(1 - f * f) * gR;
      sv(inst, "ellipse", { cx: gl.cx, cy: yy, rx: rx, ry: rx * 0.16, fill: "none", stroke: P.line, "stroke-width": sw, opacity: 0.45 });
    });
    var mer = [];
    for (var j = 0; j < 6; j++) mer.push(sv(inst, "ellipse", { cx: gl.cx, cy: gl.cy, rx: gR, ry: gR, fill: "none", stroke: P.line, "stroke-width": sw, opacity: 0.6 }));
    var orbit = sv(inst, "ellipse", { cx: gl.cx, cy: gl.cy, rx: gR * 1.32, ry: gR * 0.36, fill: "none", stroke: P.soft, "stroke-width": sw, opacity: 0.5, "stroke-dasharray": (2 * u) + " " + (1.2 * u), transform: "rotate(-18 " + gl.cx + " " + gl.cy + ")" });
    var sat = sv(inst, "circle", { cx: gl.cx + gR * 1.32, cy: gl.cy, r: 0.9 * u, fill: P.soft });
    var spin = { a: 0 };
    var setGlobe = function () {
      var rx = meridians(6, gR, spin.a);
      for (var m = 0; m < 6; m++) mer[m].setAttribute("rx", Math.max(0.5, rx[m]).toFixed(2));
      var t = (spin.a * Math.PI) / 90, ex = Math.cos(t) * gR * 1.32, ey = Math.sin(t) * gR * 0.36, c = Math.cos(-0.314), s = Math.sin(-0.314);
      sat.setAttribute("cx", (gl.cx + ex * c - ey * s).toFixed(2));
      sat.setAttribute("cy", (gl.cy + ex * s + ey * c).toFixed(2));
    };
    setGlobe();
    tl.fromTo(spin, { a: 0 }, { a: 24 * total, duration: total, ease: "none", immediateRender: true, onUpdate: setGlobe }, 0);
    void orbit;
    // radar: rings, cross, a rotating sweep wedge, blips that ping on each beat
    var rd = L0.radar;
    [1, 0.66, 0.33].forEach(function (f) { sv(inst, "circle", { cx: rd.cx, cy: rd.cy, r: rd.r * f, fill: "none", stroke: P.line, "stroke-width": sw, opacity: f === 1 ? 0.85 : 0.4 }); });
    sv(inst, "line", { x1: rd.cx - rd.r, y1: rd.cy, x2: rd.cx + rd.r, y2: rd.cy, stroke: P.line, "stroke-width": sw, opacity: 0.35 });
    sv(inst, "line", { x1: rd.cx, y1: rd.cy - rd.r, x2: rd.cx, y2: rd.cy + rd.r, stroke: P.line, "stroke-width": sw, opacity: 0.35 });
    var sweep = div(host, { left: px(rd.cx - rd.r), top: px(rd.cy - rd.r), width: px(2 * rd.r), height: px(2 * rd.r), borderRadius: "50%", zIndex: 3, background: "conic-gradient(from 0deg, " + rgba(P.line, 0) + " 0deg, " + rgba(P.line, 0) + " 290deg, " + rgba(P.line, 0.45) + " 358deg, " + rgba(P.line, 0) + " 360deg)" });
    tl.fromTo(sweep, { rotation: 0 }, { rotation: 120 * total, duration: total, ease: "none", immediateRender: true }, 0);
    // level bars: segmented, refilling each beat (no figures)
    var bx = L0.bars, NSEG = tall ? 24 : 14, segW = (bx.w - (NSEG - 1) * 0.6 * u) / NSEG, segs = [];
    var barRow = div(host, { left: px(bx.x), top: px(bx.y), width: px(bx.w), height: px(bx.h), zIndex: 5 });
    for (var q = 0; q < NSEG; q++) segs.push(div(barRow, { left: px(q * (segW + 0.6 * u)), top: 0, width: px(segW), height: px(bx.h), background: P.line, opacity: 0.18 }));
    // meta strip: brand name left, counter right, web address centred under the bars on wide
    var meta = L0.meta, mfs = 2.8 * u /* audit 24: 28 px floor on a 1080 frame */;
    var mL = div(host, { left: px(meta.x), top: px(meta.y), fontSize: px(mfs), color: P.soft, zIndex: 8 }, "hudmeta");
    mL.textContent = brandName ? "\u25B8 " + brandName : "";
    var mR = div(host, { left: px(meta.x), top: px(meta.y), width: px(meta.w), textAlign: "right", fontSize: px(mfs), color: P.line, zIndex: 8 }, "hudmeta");
    div(host, { left: px(meta.x), top: px(meta.y + mfs * 1.55), width: px(meta.w), height: px(Math.max(1, 0.18 * u)), background: rgba(P.line, 0.5), zIndex: 8 });
    if (url) {
      // The address is there to be read: the dim tone of the decorations left it at 1.9:1.
      var mU = div(host, { left: px(tall ? bx.x : meta.x), top: px(tall ? meta.y : H - 5.2 * u), width: px(tall ? bx.w : 0.5 * W), textAlign: tall ? "center" : "left", fontSize: px(mfs), color: P.soft, zIndex: 8 }, "hudmeta");
      mU.textContent = url;
      if (tall) mU.style.top = px(0.645 * H + 0.4 * u);
    }
    var cnt = [];
    shown.forEach(function (i, k) { var c = document.createElement("span"); c.textContent = counter(k, shown.length); c.style.opacity = k === 0 ? 1 : 0; c.style.position = k === 0 ? "relative" : "absolute"; c.style.right = "0"; c.style.top = "0"; mR.appendChild(c); cnt.push(c); });
    // the cut's scan band (one element, re-used)
    var band = div(host, { left: 0, top: px(-6 * u), width: px(W), height: px(6 * u), zIndex: 50, background: "linear-gradient(180deg, " + rgba(P.line, 0) + " 0%, " + rgba(P.line, 0.25) + " 70%, " + rgba(P.soft, 0.95) + " 96%, " + rgba(P.line, 0) + " 100%)", opacity: 0 });
    var groups = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.6, tNext - t0 + 0.3);
      var grp = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + k });
      groups.push(grp);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var lockT = k === 0 ? 0 : t0 + 0.05;
      if (photo) {
        var R = L.pic, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var src = el("bi" + i).getAttribute("src"), pos = (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%";
        var fr = div(grp, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), overflow: "hidden", zIndex: 2, background: P.panel });
        var pic = div(fr, { left: 0, top: 0, width: px(R.w), height: px(R.h), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, transformOrigin: pos, filter: "saturate(0.62) contrast(1.08) brightness(0.9)" });
        if (o.paint) o.paint(pic);
        div(fr, { left: 0, top: 0, width: px(R.w), height: px(R.h), background: rgba(P.line, 0.16), mixBlendMode: "color" });
        div(fr, { left: 0, top: 0, width: px(R.w), height: px(R.h), backgroundImage: "repeating-linear-gradient(180deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 4px)" });
        div(fr, { left: 0, top: 0, width: px(R.w), height: px(R.h), boxShadow: "inset 0 0 " + px(6 * u) + " rgba(0,0,0,0.6)" });
        var scan = div(fr, { left: 0, top: px(-4 * u), width: px(R.w), height: px(4 * u), background: "linear-gradient(180deg, " + rgba(P.line, 0) + " 0%, " + rgba(P.soft, 0.55) + " 90%, " + rgba(P.line, 0) + " 100%)" });
        fr.setAttribute("data-why", "the photo in a targeting frame: brackets lock on, the reticle settles on the product, one scan pass; slow push");
        tl.fromTo(pic, { scale: 1.03 }, { scale: 1.1, duration: span, ease: "none", immediateRender: k === 0 }, t0);
        tl.fromTo(scan, { y: 0 }, { y: R.h + 4 * u, duration: Math.min(1.4, span * 0.5), ease: "power1.inOut", immediateRender: false }, lockT + 0.25);
        // brackets + reticle + side ticks in one svg
        var ov = svg(W, H, grp, 4), c = 4.5 * u, sw2 = Math.max(2, 0.45 * u);
        var corners = [[R.x, R.y, 1, 1], [R.x + R.w, R.y, -1, 1], [R.x, R.y + R.h, 1, -1], [R.x + R.w, R.y + R.h, -1, -1]];
        var bks = corners.map(function (q) {
          var g = sv(ov, "g", {});
          sv(g, "path", { d: "M" + q[0] + " " + (q[1] + q[3] * c) + " L" + q[0] + " " + q[1] + " L" + (q[0] + q[2] * c) + " " + q[1], fill: "none", stroke: P.line, "stroke-width": sw2 });
          return { g: g, dx: -q[2] * 7 * u, dy: -q[3] * 7 * u };
        });
        sv(ov, "rect", { x: R.x, y: R.y, width: R.w, height: R.h, fill: "none", stroke: P.line, "stroke-width": sw, opacity: 0.35 });
        var fxp = R.x + R.w * 0.5 + (fx - 0.5) * R.w * 0.3, fyp = R.y + R.h * 0.5 + (fy - 0.5) * R.h * 0.3, rr = Math.min(R.w, R.h) * 0.16;
        var ret = sv(ov, "g", {});
        var inner = sv(ret, "g", {});
        sv(inner, "circle", { cx: fxp, cy: fyp, r: rr, fill: "none", stroke: P.line, "stroke-width": sw2 * 0.8, "stroke-dasharray": (rr * 0.42) + " " + (rr * 0.36) });
        sv(ret, "circle", { cx: fxp, cy: fyp, r: rr * 0.55, fill: "none", stroke: P.soft, "stroke-width": sw, opacity: 0.8 });
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { sv(ret, "line", { x1: fxp + d[0] * rr * 0.7, y1: fyp + d[1] * rr * 0.7, x2: fxp + d[0] * rr * 1.25, y2: fyp + d[1] * rr * 1.25, stroke: P.line, "stroke-width": sw2 * 0.8 }); });
        sv(ret, "circle", { cx: fxp, cy: fyp, r: Math.max(2, 0.5 * u), fill: P.line });
        bks.forEach(function (bk) {
          if (k === 0) return;
          gsap.set(bk.g, { x: bk.dx, y: bk.dy, opacity: 0 });
          tl.to(bk.g, { x: 0, y: 0, opacity: 1, duration: 0.42, ease: "expo.out" }, lockT);
        });
        gsap.set(inner, { transformOrigin: "50% 50%" });
        tl.fromTo(inner, { rotation: k === 0 ? 0 : 90 }, { rotation: k === 0 ? 40 : 0, duration: k === 0 ? span : 0.6, ease: k === 0 ? "none" : "power3.out", immediateRender: k === 0 }, lockT);
        if (k > 0) { gsap.set(ret, { opacity: 0, scale: 1.6, transformOrigin: fxp + "px " + fyp + "px" }); tl.to(ret, { opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" }, lockT + 0.1); }
      }
      if (line) {
        var box = L.text;
        var fs = Math.max((photo ? 4.4 : 5.5) * u, fit(line, box.w - 6 * u, box.h - 5 * u - (kick ? 4.6 * u : 0), (photo ? (tall ? 8.4 : 7) : 10) * u, photo ? 3 : 4));
        var pane = div(grp, { left: px(box.x), top: px(box.y), width: px(box.w), zIndex: 6, padding: px(2 * u) + " " + px(3 * u), boxSizing: "border-box", background: rgba(P.panel, 0.82), border: Math.max(1, 0.2 * u).toFixed(1) + "px solid " + rgba(P.line, 0.6), clipPath: "polygon(0 0, calc(100% - " + px(3 * u) + ") 0, 100% " + px(3 * u) + ", 100% 100%, " + px(3 * u) + " 100%, 0 calc(100% - " + px(3 * u) + "))" });
        if (kick) {
          var kt = div(pane, { position: "relative", fontSize: px(Math.max(2.6 * u, fs * 0.5)), color: P.line, marginBottom: px(1 * u) }, "hudmeta");
          kt.textContent = "[ " + kick + " ]";
        }
        var tx = div(pane, { position: "relative", fontSize: px(fs), color: P.soft, textAlign: "left" }, "hudline");
        var spans = [];
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
          txt.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = "0.36em"; return; }
            var s = document.createElement("span");
            s.className = "hudword";
            s.textContent = w;
            if (em) { s.style.color = P.line; s.style.boxShadow = "inset 0 -0.12em 0 " + rgba(P.line, 0.55); }
            tx.appendChild(s);
            spans.push(s);
          });
        });
        var caret = document.createElement("span");
        caret.className = "hudcaret";
        Object.assign(caret.style, { display: "inline-block", width: "0.55em", height: "0.9em", marginLeft: "0.15em", background: P.line, verticalAlign: "-0.08em" });
        tx.appendChild(caret);
        for (var tries = 0; tries < 8 && pane.offsetHeight > box.h && fs > 3.4 * u; tries++) { fs *= 0.9; tx.style.fontSize = px(fs); }
        var th = pane.offsetHeight || fs * 3;
        if (!photo) pane.style.top = px(box.y + Math.max(0, (box.h - th) / 2));
        else if (tall) pane.style.top = px(box.y + Math.max(0, box.h - th));
        if (k > 0) {
          gsap.set(spans, { opacity: 0 });
          tl.to(spans, { opacity: 1, duration: 0.02, ease: "none", stagger: Math.min(0.09, 0.9 / Math.max(1, spans.length)) }, lockT + 0.12);
        }
        var blinks = Math.max(1, Math.round(span * 2));
        tl.fromTo(caret, { opacity: 1 }, { opacity: 0, duration: span, ease: function (p) { return Math.floor(p * blinks * 2) % 2 === 0 ? 0 : 1; }, immediateRender: k === 0 }, t0);
      }
      // level bars refill on each beat
      tl.fromTo(segs, { opacity: 0.18 }, { opacity: 0.95, duration: 0.03, ease: "none", stagger: Math.min(0.05, (span * 0.6) / NSEG), immediateRender: k === 0 }, lockT + 0.1);
      if (k > 0) {
        tl.set(cnt[k - 1], { opacity: 0 }, t0);
        tl.set(cnt[k], { opacity: 1 }, t0);
        var prev = groups[k - 1];
        gsap.set(grp, { opacity: 0 });
        tl.to(prev, { opacity: 0, duration: 0.3, ease: flickOut }, t0 - 0.3);
        tl.fromTo(grp, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: flickIn, immediateRender: false }, t0 - 0.02);
        tl.fromTo(band, { y: 0, opacity: 1 }, { y: H + 6 * u, opacity: 1, duration: 0.42, ease: "power1.in", immediateRender: false }, t0 - 0.32);
        tl.set(band, { opacity: 0 }, t0 + 0.1);
      }
    });
  }

  G.PulseHud = { build: build, palette: palette, layout: layout, fit: fit, counter: counter, meridians: meridians };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseHud;
})(typeof window !== "undefined" ? window : globalThis);
