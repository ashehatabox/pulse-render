/*
 * Pulse Look part "iso" (Video styles plan section 6.3 "Glow world / isometric": glowing objects on grid platforms, an
 * isometric how-it-works diorama with a path; ideas only, every shape drawn by us in SVG/CSS, colours from the brand).
 *
 * data.lookWorld = "iso" (set by a Look's `world: "iso"`, e.g. look.iso-glow). The whole video is ONE night world seen
 * in isometric projection (no perspective: parallel lines stay parallel): a faint grid floor in the brand's glow colour,
 * one raised platform per beat, the platforms joined by a path along the grid, a few small glowing cubes standing about.
 * Each beat the camera glides along the path to the next platform (the world moves, never rotates); the stretch of path
 * it travels lights up behind it, so the way already walked stays bright and the way ahead stays dim. On arrival the
 * platform's top lights and the beat's photo rises out of it as an upright card with a thin glowing rim and a contact
 * glow; it sinks back before the camera leaves. The line sits in the sky above (bold sans, the *emphasis* in the glow
 * colour) with the kicker on a glowing chip. Words-only beats: the platform carries a beacon and the line is larger.
 * 9:16: chip and line inside the 288-1248 px band. Deterministic: seeded platform route and cubes, the timeline only.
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
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /** Night ground, glow, faces and words from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#40c0e0");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var night = mixH(dark, "#05070d", 0.62);
    var glow = a;
    for (var i = 0; i < 12 && con(glow, night) < 5; i++) glow = mixH(glow, "#ffffff", 0.14);
    var ink = mixH(light, "#ffffff", 0.3);
    if (con(ink, night) < 12) ink = "#f4f4f4";
    return { night: night, fog: mixH(night, glow, 0.12), grid: mixH(night, glow, 0.26), glow: glow, dim: mixH(night, glow, 0.34), ink: ink, chipInk: con(night, glow) >= con("#ffffff", glow) ? night : "#ffffff",
      top: mixH(night, light, 0.16), left: mixH(night, light, 0.085), right: mixH(night, "#000000", 0.15), cube: mixH(night, glow, 0.5) };
  }

  /** Screen offset of a grid point (isometric: 30 degrees). Pure (tests). */
  function iso(gx, gy, c) { return { x: (gx - gy) * c * 0.8660254, y: (gx + gy) * c * 0.5 }; }

  /** The platforms' grid places: a seeded zigzag to the right (down-right or up-right, 6 units a step, so a neighbour shows only its tip at the frame edge). Pure (tests). */
  function route(n, seed) {
    var R = rng(seed), out = [{ gx: 0, gy: 0 }], up = R() < 0.5;
    for (var k = 1; k < n; k++) {
      var p = out[k - 1], turn = R() < 0.72;
      if (turn) up = !up;
      out.push(up ? { gx: p.gx, gy: p.gy - 6 } : { gx: p.gx + 6, gy: p.gy });
    }
    return out;
  }

  /** The fixed screen parts in pixels: where the current platform's top centre sits, the card, the line. 9:16: chip and
   * line inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100;
    var L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.c = 0.13 * W;
      L.anchor = { x: 0.5 * W, y: 0.655 * H };
      L.card = { w: 0.64 * W, h: 0.31 * H };
      L.chip = { x: 0.08 * W, y: 0.155 * H, w: 0.84 * W, h: 0.026 * H };
      L.line = { x: 0.08 * W, y: 0.19 * H, w: 0.84 * W, h: 0.11 * H };
      L.stLine = { x: 0.08 * W, y: 0.19 * H, w: 0.84 * W, h: 0.2 * H };
    } else {
      var x0 = wide ? 0.07 * W : 0.06 * W, cw = wide ? 0.34 * W : 0.355 * W;
      L.c = (wide ? 0.06 : 0.085) * W;
      L.anchor = { x: wide ? 0.68 * W : 0.66 * W, y: 0.72 * H };
      L.card = { w: wide ? 0.34 * W : 0.42 * W, h: 0.5 * H };
      L.chip = { x: x0, y: 0.2 * H, w: cw, h: 0.045 * H };
      L.line = { x: x0, y: 0.27 * H, w: cw, h: 0.42 * H };
      L.stLine = { x: x0, y: 0.27 * H, w: cw, h: 0.46 * H };
      // Audit 33: on square a words-only statement kept the photo line's narrow column (a third of the width) and came out
      // at photo-line size over an empty world; with no card beside it, it now takes the upper left above the platform.
      // Under the label's chip, which ends at 0.26 H: from 0.21 H the first row stood on it in every wide text card.
      if (wide) L.stLine = { x: x0, y: 0.27 * H, w: 0.56 * W, h: 0.26 * H };
    }
    L.card.x = L.anchor.x - L.card.w / 2;
    L.card.y = L.anchor.y - 0.1 * L.c - L.card.h;
    return L;
  }

  /** Font size for the sans line within `lines` lines (bold sans about 0.56 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.6), (w * n) / (chars * 0.56), h / (n * 1.12)));
    return best;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand), c = L.c, NS = "http://www.w3.org/2000/svg";
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.night }, "isofx");
    host.setAttribute("data-why", "one isometric night world: a platform per beat on a grid, joined by a path the camera glides along");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var n = Math.max(1, shown.length), R = rng(23 + n), pts = route(n + 1, 5 + n);
    // a fixed soft fog glow round the place the camera holds (small, so the dark ground doesn't band)
    div(host, { left: px(L.anchor.x - 0.45 * Math.max(W, H)), top: px(L.anchor.y - 0.36 * Math.max(W, H)), width: px(0.9 * Math.max(W, H)), height: px(0.6 * Math.max(W, H)), borderRadius: "50%", background: "radial-gradient(closest-side, " + P.fog + ", rgba(0,0,0,0))" });

    // world bounds in grid units
    var gx0 = 1e9, gx1 = -1e9, gy0 = 1e9, gy1 = -1e9;
    pts.forEach(function (p) { gx0 = Math.min(gx0, p.gx); gx1 = Math.max(gx1, p.gx); gy0 = Math.min(gy0, p.gy); gy1 = Math.max(gy1, p.gy); });
    var pad = Math.ceil(Math.max(W, H) / c) + 4;
    gx0 -= pad; gx1 += pad; gy0 -= pad; gy1 += pad;
    var corners = [iso(gx0, gy0, c), iso(gx1, gy0, c), iso(gx0, gy1, c), iso(gx1, gy1, c)];
    var minX = Math.min.apply(null, corners.map(function (q) { return q.x; })), minY = Math.min.apply(null, corners.map(function (q) { return q.y; })) - 2 * c;
    var maxX = Math.max.apply(null, corners.map(function (q) { return q.x; })), maxY = Math.max.apply(null, corners.map(function (q) { return q.y; }));
    var SX = function (gx, gy) { return iso(gx, gy, c).x - minX; }, SY = function (gx, gy) { return iso(gx, gy, c).y - minY; };
    var ww = maxX - minX, wh = maxY - minY;
    var world = div(host, { left: 0, top: 0, width: px(ww), height: px(wh), zIndex: 2, willChange: "transform" });
    var sv = document.createElementNS(NS, "svg");
    sv.setAttribute("width", ww.toFixed(0)); sv.setAttribute("height", wh.toFixed(0));
    sv.style.position = "absolute"; sv.style.left = "0"; sv.style.top = "0"; sv.style.overflow = "visible";
    world.appendChild(sv);
    var mk = function (tag, at, par) { var e = document.createElementNS(NS, tag); for (var key in at) e.setAttribute(key, at[key]); (par || sv).appendChild(e); return e; };
    // the grid floor
    var gd = "";
    for (var gx = gx0; gx <= gx1; gx++) gd += "M" + SX(gx, gy0).toFixed(1) + " " + SY(gx, gy0).toFixed(1) + " L" + SX(gx, gy1).toFixed(1) + " " + SY(gx, gy1).toFixed(1) + " ";
    for (var gy = gy0; gy <= gy1; gy++) gd += "M" + SX(gx0, gy).toFixed(1) + " " + SY(gx0, gy).toFixed(1) + " L" + SX(gx1, gy).toFixed(1) + " " + SY(gx1, gy).toFixed(1) + " ";
    mk("path", { d: gd, stroke: P.grid, "stroke-width": Math.max(1.5, 0.16 * u).toFixed(1), fill: "none" });
    // the path, one segment per move: a dim line, a soft wide underglow and a bright line drawn on as the camera moves
    var segs = [];
    for (var s = 0; s + 1 < pts.length; s++) {
      var a = pts[s], b2 = pts[s + 1];
      var d = "M" + SX(a.gx, a.gy).toFixed(1) + " " + SY(a.gx, a.gy).toFixed(1) + " L" + SX(b2.gx, b2.gy).toFixed(1) + " " + SY(b2.gx, b2.gy).toFixed(1);
      mk("path", { d: d, stroke: P.dim, "stroke-width": (0.08 * c).toFixed(1), fill: "none", "stroke-linecap": "round" });
      var len = Math.hypot(SX(b2.gx, b2.gy) - SX(a.gx, a.gy), SY(b2.gx, b2.gy) - SY(a.gx, a.gy));
      var under = mk("path", { d: d, stroke: P.glow, "stroke-width": (0.26 * c).toFixed(1), fill: "none", opacity: "0.22", "stroke-linecap": "round", "stroke-dasharray": len.toFixed(1) + " " + (len + 4).toFixed(1), "stroke-dashoffset": len.toFixed(1) });
      var lit = mk("path", { d: d, stroke: P.glow, "stroke-width": (0.08 * c).toFixed(1), fill: "none", "stroke-linecap": "round", "stroke-dasharray": len.toFixed(1) + " " + (len + 4).toFixed(1), "stroke-dashoffset": len.toFixed(1) });
      segs.push({ under: under, lit: lit, len: len });
    }
    // small glowing cubes about the route (seeded, off the path)
    var cube = function (gx, gy, z, size, col) {
      var h = size * c * 0.9, t = function (x, y) { return (SX(x, y)).toFixed(1) + " " + (SY(x, y) - z * c).toFixed(1); }, tt = function (x, y) { return (SX(x, y)).toFixed(1) + " " + (SY(x, y) - z * c - h).toFixed(1); };
      var s2 = size / 2;
      mk("path", { d: "M" + t(gx - s2, gy + s2) + " L" + t(gx + s2, gy + s2) + " L" + tt(gx + s2, gy + s2) + " L" + tt(gx - s2, gy + s2) + " Z", fill: mixH(col, P.night, 0.35) });
      mk("path", { d: "M" + t(gx + s2, gy + s2) + " L" + t(gx + s2, gy - s2) + " L" + tt(gx + s2, gy - s2) + " L" + tt(gx + s2, gy + s2) + " Z", fill: mixH(col, P.night, 0.6) });
      mk("path", { d: "M" + tt(gx - s2, gy - s2) + " L" + tt(gx + s2, gy - s2) + " L" + tt(gx + s2, gy + s2) + " L" + tt(gx - s2, gy + s2) + " Z", fill: col });
    };
    pts.forEach(function (p, k) {
      for (var q = 0; q < 2; q++) {
        var ox = (R() < 0.5 ? -1 : 1) * (2.6 + R() * 1.6), oy = (R() < 0.5 ? -1 : 1) * (2.6 + R() * 1.6);
        if (k % 2 === q) cube(p.gx + ox, p.gy + oy, 0, 0.5 + R() * 0.4, R() < 0.5 ? P.cube : P.glow);
      }
    });
    // the platforms: raised 3 x 3 blocks; the top lights when the camera arrives
    var PH = 0.42, half = 1.5, tops = [];
    pts.forEach(function (p, k) {
      var gx = p.gx, gy = p.gy, z = PH * c;
      var T = function (x, y) { return SX(x, y).toFixed(1) + " " + (SY(x, y) - z).toFixed(1); }, Bt = function (x, y) { return SX(x, y).toFixed(1) + " " + SY(x, y).toFixed(1); };
      mk("path", { d: "M" + T(gx - half, gy + half) + " L" + T(gx + half, gy + half) + " L" + Bt(gx + half, gy + half) + " L" + Bt(gx - half, gy + half) + " Z", fill: P.left });
      mk("path", { d: "M" + T(gx + half, gy + half) + " L" + T(gx + half, gy - half) + " L" + Bt(gx + half, gy - half) + " L" + Bt(gx + half, gy + half) + " Z", fill: P.right });
      var topD = "M" + T(gx - half, gy - half) + " L" + T(gx + half, gy - half) + " L" + T(gx + half, gy + half) + " L" + T(gx - half, gy + half) + " Z";
      mk("path", { d: topD, fill: P.top, stroke: P.dim, "stroke-width": Math.max(1.5, 0.16 * u).toFixed(1), "stroke-linejoin": "round" });
      var on = mk("path", { d: topD, fill: mixH(P.top, P.glow, 0.18), stroke: P.glow, "stroke-width": Math.max(2, 0.3 * u).toFixed(1), "stroke-linejoin": "round", opacity: "0" });
      tops.push({ on: on, x: SX(gx, gy), y: SY(gx, gy) - z });
    });
    // the camera: world offset that puts platform k's top centre on the anchor
    var cam = function (k) { return { x: L.anchor.x - tops[k].x, y: L.anchor.y - tops[k].y }; };
    gsap.set(world, cam(0));

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var arrive = k === 0 ? 0 : t0 + 0.2;
      // the platform's top lights on arrival
      if (k === 0) gsap.set(tops[0].on, { opacity: 1 }); else tl.to(tops[k].on, { opacity: 1, duration: 0.4, ease: "power2.out" }, arrive - 0.1);
      if (tNext != null) tl.to(tops[k].on, { opacity: 0.35, duration: 0.4, ease: "power2.in" }, tNext - 0.4);
      // the card rises out of the platform (or a beacon on a words-only beat)
      var parts = [];
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, src = el("bi" + i).getAttribute("src");
        var cx = tops[k].x, cyb = tops[k].y - 0.1 * c, CW = L.card.w, CH = L.card.h;
        var foot = div(world, { left: px(cx - CW * 0.62), top: px(cyb - 0.18 * c), width: px(CW * 1.24), height: px(0.5 * c), borderRadius: "50%", background: "radial-gradient(closest-side, " + P.glow + ", rgba(0,0,0,0))", opacity: 0 });
        var card = div(world, { left: px(cx - CW / 2), top: px(cyb - CH), width: px(CW), height: px(CH), borderRadius: px(1.4 * u), overflow: "hidden", boxShadow: "0 0 0 " + px(0.35 * u) + " " + P.glow + ", 0 0 " + px(3 * u) + " " + mixH(P.glow, P.night, 0.4), transformOrigin: "50% 100%", background: P.top });
        card.setAttribute("data-why", "the beat's photo rises out of its platform as an upright card");
        var pic = div(card, { left: px(-0.03 * CW), top: px(-0.03 * CH), width: px(1.06 * CW), height: px(1.06 * CH), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        tl.fromTo(pic, { scale: 1 }, { scale: 1.05, duration: Math.max(0.8, tEnd - t0), ease: "none", immediateRender: false }, t0);
        if (k > 0) {
          gsap.set(card, { scaleY: 0, opacity: 0 });
          tl.to(card, { scaleY: 1, opacity: 1, duration: 0.6, ease: "expo.out", immediateRender: false }, arrive);
          tl.to(foot, { opacity: 0.55, duration: 0.5, ease: "power2.out" }, arrive);
        } else gsap.set(foot, { opacity: 0.55 });
        if (tNext != null) {
          tl.to(card, { scaleY: 0, opacity: 0, duration: 0.35, ease: "power2.in" }, tNext - 0.6);
          tl.to(foot, { opacity: 0, duration: 0.3, ease: "power2.in" }, tNext - 0.58);
        }
      } else {
        var bx = tops[k].x, by = tops[k].y;
        var beam = div(world, { left: px(bx - 0.06 * c), top: px(by - 2.6 * c), width: px(0.12 * c), height: px(2.6 * c), background: "linear-gradient(to top, " + P.glow + ", rgba(0,0,0,0))", transformOrigin: "50% 100%", opacity: 0.9 });
        var orb = div(world, { left: px(bx - 0.22 * c), top: px(by - 0.55 * c), width: px(0.44 * c), height: px(0.44 * c), borderRadius: "50%", background: P.glow, boxShadow: "0 0 " + px(2.4 * u) + " " + P.glow });
        parts.push(beam, orb);
        if (k > 0) { gsap.set(beam, { scaleY: 0 }); gsap.set(orb, { scale: 0 }); tl.to(beam, { scaleY: 1, duration: 0.6, ease: "expo.out", immediateRender: false }, arrive); tl.to(orb, { scale: 1, duration: 0.5, ease: "back.out(1.4)", immediateRender: false }, arrive); }
        if (tNext != null) { tl.to(beam, { scaleY: 0, duration: 0.35, ease: "power2.in" }, tNext - 0.6); tl.to(orb, { scale: 0, duration: 0.35, ease: "power2.in" }, tNext - 0.6); }
      }
      // the words in the sky: kicker chip and the line
      var words = [];
      if (kick) {
        var chip = div(host, { left: px(L.chip.x), top: px(L.chip.y), height: px(L.chip.h * 1.3), padding: "0 " + px(1.6 * u), borderRadius: px(L.chip.h), background: P.glow, color: P.chipInk, display: "flex", alignItems: "center", fontSize: px(Math.max(28, Math.min(L.chip.h * 0.82, 2.7 * u))), zIndex: 5, transformOrigin: "0 50%" }, "isochip");
        chip.textContent = kick;
        words.push(chip);
      }
      var LB = photo ? L.line : L.stLine;
      if (line) {
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 9 : 7.2) : 9.4) * u, photo ? 3 : 4);
        var lx = div(host, { left: px(LB.x), top: px(LB.y), width: px(LB.w), fontSize: px(fs), color: P.ink, zIndex: 5 }, "isoline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg);
          if (em) { var e = document.createElement("span"); e.textContent = seg.slice(1, -1); e.style.color = P.glow; lx.appendChild(e); } else lx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 10 && (lx.offsetHeight > LB.h || lx.scrollWidth > LB.w + 1) && fs > 3.4 * u; t2++) { fs *= 0.92; lx.style.fontSize = px(fs); }
        words.push(lx);
      }
      if (k > 0 && words.length) {
        gsap.set(words, { opacity: 0, y: 2.4 * u });
        tl.to(words, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out", stagger: 0.08, immediateRender: false }, t0 - 0.05);
      }
      if (tNext != null) {
        if (words.length) tl.to(words, { opacity: 0, y: -1.6 * u, duration: 0.28, ease: "power2.in" }, tNext - 0.35);
        // the camera glides to the next platform; the stretch walked lights up behind it
        var sg = segs[k], from = cam(k), to = cam(k + 1);
        tl.fromTo(world, from, { x: to.x, y: to.y, duration: 0.8, ease: "power2.inOut", immediateRender: false }, tNext - 0.5);
        tl.to([sg.lit, sg.under], { attr: { "stroke-dashoffset": 0 }, duration: 0.8, ease: "power2.inOut" }, tNext - 0.5);
      }
    });
  }

  G.PulseIso = { build: build, palette: palette, layout: layout, iso: iso, route: route, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseIso;
})(typeof window !== "undefined" ? window : globalThis);
