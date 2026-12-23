/*
 * Pulse Look part "book" (Video styles plan §3, Look 11 "Picture book": charcoal outlines, pastels, rounded type, boil;
 * visual rules read from the daisy-days frame preset of HyperFrames, Apache-2.0, ideas only: no preset file copied).
 *
 * data.lookWorld = "book" (set by a Look's `world: "book"`, e.g. look.picture-book). The whole video is one storybook
 * page in #fx (z 6) over the usual pictures: a pastel sky (the brand accent faded toward cream), a drawn sun and two
 * clouds, and two rolling hills (pastel tints of the brand's colours), every shape filled flat and outlined in soft
 * charcoal. Every outline BOILS: three hand-wobbled versions of each shape swap eight times a second (floor(t · 8) mod 3
 * from the timeline time), so the page always feels drawn by hand. The clouds drift slowly. Each photo beat shows the
 * photo as the page's picture: a rounded card with a pastel header cap, a charcoal outline and a hard soft-charcoal
 * offset shadow, breathing up and down a little. The line sits in a rounded white caption card in the brand's head
 * font, the emphasis word in the accent; the kicker in a butter badge pill. Statements are a big caption card on the
 * hill. Between beats the card and caption turn like a page: a 2-D squash (scaleX 1 → 0 about the left edge, 0.3 s,
 * ending on the cut), and the next opens from its right edge (0.42 s, back.out). The page (sky, hills, sun) never cuts:
 * one calm continuous world. Frame 0 is the first page finished. Words: only the owner's. Shapes from a seeded LCG;
 * no unseeded randomness, no clock.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var f1 = function (v) { return v.toFixed(1); };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  function rng(seed) {
    var s = (seed * 2654435761 + 1013904223) >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  var SVGNS = "http://www.w3.org/2000/svg";

  /** Pastel palette from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#2d2d2d"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#f8635f");
    var dark = lum(g) <= lum(k) ? g : k;
    var cream = "#f7f1e4";
    return {
      line: mix(dark, "#2d2d2d", 0.5),
      sky: mix("#bfe3f0", a, 0.14),
      sky2: mix("#eef7f4", a, 0.08),
      hill1: mix(a, "#ffffff", 0.42),
      hill2: mix("#a8e6cf", dark, 0.12),
      sun: mix(a, "#fde68a", 0.45),
      cap: [mix(a, cream, 0.45), mix(dark, cream, 0.7), mix(a, "#fde68a", 0.6)],
      badge: mix(a, "#fde68a", 0.7),
      accent: a,
      card: "#ffffff",
    };
  }

  /** A closed wobbly blob: `pts` ([x, y] around a shape) each moved by up to ±j px, as a smooth path. Pure (tests). */
  function wob(pts, j, seed) {
    var r = rng(seed), q = pts.map(function (p) { return [p[0] + (r() - 0.5) * 2 * j, p[1] + (r() - 0.5) * 2 * j]; });
    var n = q.length, d = "";
    for (var k = 0; k < n; k++) {
      var p0 = q[(k - 1 + n) % n], p1 = q[k], p2 = q[(k + 1) % n], p3 = q[(k + 2) % n];
      if (!k) d += "M" + f1(p1[0]) + " " + f1(p1[1]);
      d += " C" + f1(p1[0] + (p2[0] - p0[0]) / 6) + " " + f1(p1[1] + (p2[1] - p0[1]) / 6) + " " + f1(p2[0] - (p3[0] - p1[0]) / 6) + " " + f1(p2[1] - (p3[1] - p1[1]) / 6) + " " + f1(p2[0]) + " " + f1(p2[1]);
    }
    return d + " Z";
  }
  var circlePts = function (cx, cy, rx, ry, n) { var o = []; for (var k = 0; k < n; k++) { var a = (k / n) * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
  var cloudPts = function (cx, cy, s) { var o = []; for (var k = 0; k < 18; k++) { var a = (k / 18) * Math.PI * 2, bump = 1 + 0.16 * Math.abs(Math.sin(a * 2.5)); o.push([cx + Math.cos(a) * s * 1.6 * bump, cy + Math.sin(a) * s * 0.7 * bump]); } return o; };
  var hillPts = function (W, H, y0, amp, ph) { var o = []; for (var k = 0; k <= 10; k++) { var x = -0.1 * W + (k / 10) * 1.2 * W; o.push([x, y0 - amp * Math.sin(ph + (k / 10) * Math.PI * 1.6)]); } o.push([1.1 * W, H * 1.05]); o.push([-0.1 * W, H * 1.05]); return o; };

  /** Boxes for one page. On 9:16 the caption and picture sit inside the 288–1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (W >= H * 1.2) return photo ? { pic: { x: 0.52 * W, y: 0.12 * H, w: 0.4 * W, h: 0.64 * H }, cap: { x: 0.07 * W, y: 0.22 * H, w: 0.4 * W } } : { pic: null, cap: { x: 0.2 * W, y: 0.24 * H, w: 0.6 * W } };
    if (wide) return photo ? { pic: { x: 0.2 * W, y: 0.36 * H, w: 0.6 * W, h: 0.5 * H }, cap: { x: 7 * u, y: 0.07 * H, w: W - 14 * u } } : { pic: null, cap: { x: 10 * u, y: 0.2 * H, w: W - 20 * u } };
    return photo ? { pic: { x: 9 * u, y: 0.375 * H, w: W - 18 * u, h: 0.275 * H }, cap: { x: 8 * u, y: 0.155 * H, w: W - 16 * u } } : { pic: null, cap: { x: 9 * u, y: 0.24 * H, w: W - 18 * u } };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9, side = W >= H * 1.2;
    var P = palette(S.brand || {});
    var LW = Math.max(3, 0.55 * u), SH = 1.1 * u;
    var host = document.createElement("div");
    host.className = "bookfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: "linear-gradient(" + P.sky + ", " + P.sky2 + " 70%)" });
    el("fx").appendChild(host);
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    Object.assign(svg.style, { position: "absolute", left: 0, top: 0 });
    host.appendChild(svg);
    var boilers = [];
    var shape = function (pts, fill, seed, parent) {
      var p = document.createElementNS(SVGNS, "path");
      var vs = [0, 1, 2].map(function (v) { return wob(pts, 0.45 * u, seed * 7 + v); });
      p.setAttribute("d", vs[0]);
      p.setAttribute("fill", fill); p.setAttribute("stroke", P.line); p.setAttribute("stroke-width", f1(LW)); p.setAttribute("stroke-linejoin", "round");
      (parent || svg).appendChild(p);
      boilers.push(function (ph) { p.setAttribute("d", vs[ph]); });
      return p;
    };
    // The page: sun, clouds, two hills (lower on 9:16 so the band above stays clear for the story).
    shape(circlePts(0.82 * W, (wide ? 0.13 : 0.1) * H, 7 * u, 7 * u, 12), P.sun, 1);
    var clouds = [[0.2 * W, (wide ? 0.2 : 0.08) * H, 4.2 * u], [0.62 * W, (wide ? 0.08 : 0.135) * H, 3.4 * u]].map(function (c, j) {
      var g = document.createElementNS(SVGNS, "g");
      svg.appendChild(g);
      shape(cloudPts(c[0], c[1], c[2]), "#ffffff", 3 + j, g);
      return g;
    });
    var hy = wide ? 0.84 : 0.735;
    shape(hillPts(W, H, hy * H, 4 * u, 0.4), P.hill2, 5);
    shape(hillPts(W, H, (hy + 0.06) * H, 3 * u, 2.4), P.hill1, 6);
    // Little flowers on the front hill (a ring of dots round a centre).
    var fr = rng(11);
    for (var f = 0; f < 6; f++) {
      var fx0 = (0.08 + f * 0.17 + fr() * 0.05) * W, fy0 = (hy + 0.1 + fr() * 0.05) * H;
      for (var pe = 0; pe < 5; pe++) { var aa = (pe / 5) * Math.PI * 2; shape(circlePts(fx0 + Math.cos(aa) * 1.3 * u, fy0 + Math.sin(aa) * 1.3 * u, 0.9 * u, 0.9 * u, 7), "#ffffff", 20 + f * 5 + pe); }
      shape(circlePts(fx0, fy0, 0.8 * u, 0.8 * u, 7), P.badge, 60 + f);
    }
    var D = o.endAt || (B.length ? B[B.length - 1].start : 0);
    clouds.forEach(function (g, j) { tl.fromTo(g, { x: 0 }, { x: (j ? -1 : 1) * 6 * u, duration: Math.max(1, D), ease: "none", immediateRender: true }, 0); });

    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var rounded = function (x, y, w, h, bg, r) {
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: px(x), top: px(y), width: w ? px(w) : "auto", height: h ? px(h) : "auto", background: bg, border: px(LW) + " solid " + P.line, borderRadius: px(r), boxShadow: px(SH) + " " + px(SH) + " 0 " + P.line, boxSizing: "border-box" });
      return d;
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var parts = [];
      if (photo && L.pic) {
        var capH = 3.2 * u;
        var card = rounded(L.pic.x, L.pic.y, L.pic.w, L.pic.h, P.card, 3.2 * u);
        card.style.overflow = "hidden";
        card.style.zIndex = 20 + k;
        var capd = document.createElement("div");
        Object.assign(capd.style, { position: "absolute", left: 0, top: 0, right: 0, height: px(capH), background: P.cap[k % 3], borderBottom: px(LW) + " solid " + P.line });
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", left: 0, top: px(capH), right: 0, bottom: 0, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.08) brightness(1.03)" });
        if (o.paint) o.paint(pic);
        card.appendChild(pic); card.appendChild(capd);
        // three dots on the cap, like a storybook frame
        for (var dd = 0; dd < 3; dd++) { var dot = document.createElement("i"); Object.assign(dot.style, { position: "absolute", top: px(capH * 0.3), left: px(2 * u + dd * 2.2 * u), width: px(capH * 0.4), height: px(capH * 0.4), borderRadius: "50%", background: "#ffffff", border: px(LW * 0.6) + " solid " + P.line, boxSizing: "border-box" }); capd.appendChild(dot); }
        host.appendChild(card);
        parts.push({ el: card, origin: "0% 50%" });
      }
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (line || kick) {
        var cap = rounded(L.cap.x, L.cap.y, 0, 0, P.card, 4 * u);
        cap.className = "pbkcap";
        cap.style.zIndex = 60 + k;
        var padv = 2.2 * u;
        Object.assign(cap.style, { padding: px(padv) + " " + px(padv * 1.4), maxWidth: px(L.cap.w), color: P.line });
        if (kick) {
          var bd = document.createElement("div");
          bd.className = "pbkbadge";
          bd.textContent = kick;
          Object.assign(bd.style, { display: "inline-block", background: P.badge, border: px(LW * 0.8) + " solid " + P.line, borderRadius: "999px", padding: px(0.35 * u) + " " + px(1.8 * u), fontSize: px((wide ? 2.6 : 3) * u), marginBottom: px(1 * u), boxShadow: px(SH * 0.5) + " " + px(SH * 0.5) + " 0 " + P.line });
          cap.appendChild(bd);
        }
        if (line) {
          var tx = document.createElement("div");
          tx.className = "pbktext";
          var longest = 1;
          line.replace(/\*/g, "").split(/\s+/).forEach(function (w) { longest = Math.max(longest, w.length); });
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            if (/^\*[^*]+\*$/.test(seg)) { var s = document.createElement("em"); s.textContent = seg.slice(1, -1); s.style.color = mix(P.accent, P.line, 0.25); tx.appendChild(s); }
            else tx.appendChild(document.createTextNode(seg));
          });
          var chars = line.replace(/\*/g, "").length;
          var capW = L.cap.w - 2 * padv * 1.4 - 2 * LW;
          var capFs = (photo ? (side ? 5.6 : wide ? 6 : 8.4) : (side ? 7.5 : wide ? 8.5 : 10.4)) * u;
          // Fit: about 0.55 em a letter; at most 3 lines (photo) / 4 (statement); the longest word fits a line.
          var lines = photo ? 3 : 4;
          var fs = Math.min(capFs, capW / (longest * 0.6), (capW * lines) / (chars * 0.56));
          tx.style.fontSize = px(Math.max(4.2 * u, fs));
          cap.appendChild(tx);
        }
        host.appendChild(cap);
        if (!photo) {
          var hh = cap.offsetHeight;
          var mid = (wide ? 0.42 : 0.4) * H;
          cap.style.top = px(Math.max(L.cap.y, mid - hh / 2));
          if (!wide) { cap.style.left = px((W - Math.min(L.cap.w, cap.offsetWidth)) / 2); }
        }
        parts.push({ el: cap, origin: "0% 50%" });
      }
      var tIn = k === 0 ? 0 : b.start;
      var nx = shown[k + 1];
      var tOut = nx !== undefined ? B[nx].start : null;
      var tEnd = tOut !== null ? tOut : b.start + b.seconds;
      parts.forEach(function (p, j) {
        if (k === 0) gsap.set(p.el, { scaleX: 1, opacity: 1 });
        else {
          gsap.set(p.el, { scaleX: 0, opacity: 0, transformOrigin: "100% 50%" });
          tl.set(p.el, { opacity: 1 }, tIn);
          tl.to(p.el, { scaleX: 1, duration: 0.42, ease: "back.out(1.3)" }, tIn + j * 0.08);
        }
        // breathe
        if (j === 0 && photo) tl.to(p.el, { y: -0.8 * u, duration: Math.max(0.6, (tEnd - tIn) / 2), ease: "sine.inOut", yoyo: true, repeat: 1 }, tIn);
        if (tOut !== null) {
          tl.set(p.el, { transformOrigin: "0% 50%" }, tOut - 0.31);
          tl.to(p.el, { scaleX: 0, duration: 0.3, ease: "power2.in" }, tOut - 0.3);
          tl.set(p.el, { opacity: 0 }, tOut);
        }
      });
    });

    var clock = { t: 0 }, last = -1;
    tl.to(clock, { t: D, duration: Math.max(0.1, D), ease: "none", onUpdate: function () { var ph = Math.floor(clock.t * 8) % 3; if (ph === last) return; last = ph; boilers.forEach(function (fn) { fn(ph); }); } }, 0);
  }

  G.PulseBook = { build: build, palette: palette, wob: wob, layout: layout };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBook;
})(typeof window !== "undefined" ? window : globalThis);
