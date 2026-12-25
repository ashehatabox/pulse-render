/*
 * Pulse Look part "drawn" (Video styles plan §3, Look 4 "Hand-drawn": boiling outlines, scribble wipes, marker circle,
 * a sketchbook page).
 *
 * data.lookWorld = "drawn" (set by a Look's `world: "drawn"`, e.g. look.hand-drawn). The whole video plays on one
 * sketchbook page in #fx (z 6) over the usual pictures: an off-white sheet tinted a touch toward the brand ground, with
 * a faint dot grid. Every photo beat draws a marker frame first (four strokes that overshoot their corners, drawn on one
 * after another), then the photo appears inside it in three held steps. The frame and the photo's edge BOIL: three
 * hand-wobbled versions of the same rectangle swap twelve times a second (the classic boil of hand-drawn animation), so
 * nothing is ever perfectly still or perfectly straight. A loose marker loop in the brand accent circles the photo's
 * focus point (with a second, quicker lap), boiling too. Between two photos a thick marker scribble in the brand ground
 * colour scrawls across the frame and is pulled away again to show the next drawing (the scribble wipe). Statement beats
 * get a hand-drawn underline stroke under the middle of the page. The headline and kicker turn to the brand's ground
 * colour on the page (CSS .look-drawn), with no shade. Words: only the owner's. Shapes from a seeded LCG; the boil
 * phase is floor(t · 12) mod 3 from the timeline time: no Math.random, no clock.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var f1 = function (v) { return v.toFixed(1); };
  var mix = function (a, b, t) {
    var p = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    var x = p(a), y = p(b);
    return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")";
  };
  function rng(seed) {
    var s = (seed * 2654435761 + 1013904223) >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  var SVGNS = "http://www.w3.org/2000/svg";

  /** A wobbly rectangle: 4 sides × `n` points, each moved by up to ±j px. Returns the points (clockwise). Pure (tests). */
  function wobble(w, h, n, j, seed) {
    var r = rng(seed), pts = [];
    var side = function (x0, y0, x1, y1) {
      for (var k = 0; k < n; k++) { var t = k / n; pts.push([x0 + (x1 - x0) * t + (r() - 0.5) * 2 * j, y0 + (y1 - y0) * t + (r() - 0.5) * 2 * j]); }
    };
    side(0, 0, w, 0); side(w, 0, w, h); side(w, h, 0, h); side(0, h, 0, 0);
    return pts;
  }
  var polyClip = function (pts) { return "polygon(" + pts.map(function (p) { return px(p[0]) + " " + px(p[1]); }).join(", ") + ")"; };

  /** One marker stroke from a to b that overshoots both ends by `over` px and bows by up to `bow` px. Pure (tests). */
  function stroke(a, b, over, bow, seed) {
    var r = rng(seed), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var s = [a[0] - ux * over * (0.4 + r()), a[1] - uy * over * (0.4 + r())];
    var e = [b[0] + ux * over * (0.4 + r()), b[1] + uy * over * (0.4 + r())];
    var c = [(s[0] + e[0]) / 2 - uy * (r() - 0.5) * 2 * bow, (s[1] + e[1]) / 2 + ux * (r() - 0.5) * 2 * bow];
    return "M" + f1(s[0]) + " " + f1(s[1]) + " Q" + f1(c[0]) + " " + f1(c[1]) + " " + f1(e[0]) + " " + f1(e[1]);
  }

  /** A loose marker loop round (cx, cy): 1.3 turns of a wobbling ellipse as one path. Pure (tests). */
  function loop(cx, cy, rx, ry, seed) {
    var r = rng(seed), d = "", N = 44, a0 = -2.2 + r() * 0.4;
    for (var k = 0; k <= N; k++) {
      var t = k / N, a = a0 + t * Math.PI * 2 * 1.3, g = 1 + (r() - 0.5) * 0.06 + t * 0.08;
      d += (k ? " L" : "M") + f1(cx + Math.cos(a) * rx * g) + " " + f1(cy + Math.sin(a) * ry * g);
    }
    return d;
  }

  /** The scribble that covers a rect: a zig-zag of marker lines, top to bottom. Pure (tests). */
  function scribble(x, y, w, h, gap, seed) {
    var r = rng(seed), d = "M" + f1(x - gap * 0.6) + " " + f1(y - gap * 0.8), rows = Math.ceil(h / (gap * 0.8)) + 2;
    for (var k = 0; k <= rows; k++) {
      // Strongly slanted strokes (each line drops almost a gap as it crosses), like a marker scrawled fast.
      var yy = y + k * gap * 0.8 + (r() - 0.5) * gap * 0.35;
      d += " L" + f1(k % 2 ? x - gap * 0.6 + (r() - 0.5) * gap : x + w + gap * 0.6 + (r() - 0.5) * gap) + " " + f1(yy + gap * 0.8);
    }
    return d;
  }

  /** The drawing's rect for a W × H frame. Pure (tests). */
  function frameRect(W, H) {
    var wide = W >= H * 0.9;
    var w = wide ? 0.54 * W : 0.84 * W, h = wide ? 0.48 * H : Math.min(0.47 * H, w * 1.12);
    var cx = wide ? 0.64 * W : 0.5 * W, cy = wide ? 0.7 * H : 0.555 * H;
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
  }

  /** Audit 28: the drawing moves down (and shrinks, keeping its shape) until it starts 2 units under the headline's last
   *  row, so a three-row line on square never runs into the drawing. `bottom` = the headline's bottom in frame px
   *  (0 = unknown). Never smaller than 0.28 H. Pure (tests). */
  function fitBelow(C, bottom, W, H, u) {
    if (!(bottom > 0) || W >= H * 1.2 || bottom + 2 * u <= C.y) return C;
    var y = bottom + 2 * u, h = Math.max(0.28 * H, Math.min(C.h, 0.965 * H - y)), w = (h * C.w) / C.h;
    return { x: C.x + (C.w - w) / 2, y: y, w: w, h: h };
  }

  /** The headline's bottom (frame px; layout only, transforms ignored — or, with `rect`, as drawn at build: a centred
   *  statement card is placed by a transform) of the card whose words are `text`; 0 if none. */
  function headBottom(text, rect) {
    var key = String(text || "").replace(/\*/g, "").replace(/\s+/g, "");
    if (!key || typeof document === "undefined") return 0;
    var cards = document.querySelectorAll("#cards .card .head");
    for (var j = 0; j < cards.length; j++) {
      var hd = cards[j];
      if (String(hd.textContent || "").replace(/\*/g, "").replace(/\s+/g, "") !== key) continue;
      var y = hd.offsetHeight, n = hd, root = document.getElementById("cards");
      if (rect && root) { var rr = root.getBoundingClientRect(), hr = hd.getBoundingClientRect(); return ((hr.bottom - rr.top) * (root.offsetWidth || 1)) / Math.max(1, rr.width); }
      while (n && n !== root && n !== document.body) { y += n.offsetTop; n = n.offsetParent; }
      return y;
    }
    return 0;
  }

  var chans = function (h) { var m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(h); if (m) return [+m[1], +m[2], +m[3]]; var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var relL = function (h) { return chans(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (t, v, k) { return t + v * [0.2126, 0.7152, 0.0722][k]; }, 0); };
  var ratio = function (a, b) { var x = relL(a), y = relL(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** The colour the words are written in on the page: the ground where it reads, else the brand ink, else a dark ground. Pure (tests). */
  function wordsInk(ground, ink, page) {
    if (ratio(ground, page) >= 4.5) return ground;
    if (ratio(ink, page) >= 4.5) return ink;
    return mix(ground, "#000000", 0.82);
  }
  /** The emphasis colour on the page: the accent where it reads (3:1, it is large and underlined), else the accent darkened until it does. Pure (tests). */
  function emInk(accent, page) {
    for (var f = 0; f <= 0.8; f += 0.1) { var c = f ? mix(accent, "#000000", f) : accent; if (ratio(c, page) >= 3.5) return c; }
    return mix(accent, "#000000", 0.8);
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), accent = hexOk(S.brand.accent, "#d99a4e");
    var page = mix(ground, "#f7f4ec", 0.95), ink = mix(ground, "#000000", 0.25);
    // The words are written in the brand ground on the pale page; a light ground (cream, white) would print cream on cream
    // (audit 29), so they then take the brand's own dark ink, or the ground taken down to a dark brown-black.
    var words = wordsInk(ground, hexOk(S.brand.ink, "#111111"), page), em = emInk(accent, page);
    if (words !== ground) document.documentElement.style.setProperty("--drawn-ink", words);
    if (words !== ground) document.documentElement.style.setProperty("--drawn-em", em);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var beats = [];
    (B || []).forEach(function (b, i) { if (b && i !== o.endIdx && b.visual !== "end") beats.push({ i: i, photo: isPhoto(i) }); });
    if (!beats.length) return;
    var host = document.createElement("div");
    host.className = "drawnfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: page,
      backgroundImage: "radial-gradient(circle, " + mix(ground, "#f7f4ec", 0.72) + " " + px(0.22 * u) + ", rgba(0,0,0,0) " + px(0.3 * u) + ")", backgroundSize: px(4 * u) + " " + px(4 * u), backgroundPosition: px(2 * u) + " " + px(2 * u) });
    el("fx").appendChild(host);
    var R0 = frameRect(W, H);
    var boilers = []; // { set(phase) }

    beats.forEach(function (q, k) {
      var b = B[q.i], i = q.i;
      var t0 = k === 0 && b.start < 0.3 ? 0 : b.start - 0.1, t1 = b.start + b.seconds;
      if (q.photo && k > 0 && !beats[k - 1].photo) t0 = b.start - 0.45; // run 124: drawn over the statement's last moment
      var first = t0 === 0;
      if (!q.photo) {
        if (!(typeof b.onScreen === "string" && b.onScreen.trim())) return;
        var sv0 = document.createElementNS(SVGNS, "svg");
        sv0.setAttribute("width", W); sv0.setAttribute("height", H);
        Object.assign(sv0.style, { position: "absolute", left: 0, top: 0, zIndex: 40 });
        // Audit 28: under the statement's last row (a four-row line on 9:16 reached past 0.62 H and the stroke crossed it).
        var y0 = Math.min(0.94 * H, Math.max((wide ? 0.82 : 0.62) * H, headBottom(b.onScreen, true) + 2.2 * u));
        var vs = [0, 1, 2].map(function (v) { return stroke([0.22 * W, y0], [0.78 * W, y0 - 1.2 * u], 2 * u, 1.4 * u, 60 + i * 7 + v); });
        var ul = document.createElementNS(SVGNS, "path");
        ul.setAttribute("d", vs[0]);
        ul.setAttribute("fill", "none"); ul.setAttribute("stroke", accent); ul.setAttribute("stroke-width", f1(1.3 * u)); ul.setAttribute("stroke-linecap", "round");
        sv0.appendChild(ul);
        host.appendChild(sv0);
        var L0 = 0.62 * W;
        ul.setAttribute("stroke-dasharray", f1(L0 * 1.2)); ul.setAttribute("stroke-dashoffset", f1(L0 * 1.2));
        gsap.set(sv0, { opacity: 0 });
        tl.set(sv0, { opacity: 1 }, t0);
        tl.to(ul, { attr: { "stroke-dashoffset": 0 }, duration: 0.45, ease: "power2.out" }, (first ? 0.15 : b.start + 0.5));
        // Run 124: the next drawing's frame is drawn over the statement's end; the stroke leaves as its photo comes in.
        tl.set(sv0, { opacity: 0 }, t1 - 0.05);
        boilers.push({ from: t0, to: t1, set: function (ph) { ul.setAttribute("d", vs[ph]); } });
        return;
      }
      var m = el("bi" + i);
      var R = fitBelow(R0, headBottom(b.onScreen), W, H, u);
      var fxk = Number.isFinite(b.focusX) ? b.focusX : 0.5, fyk = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var grp = document.createElement("div");
      Object.assign(grp.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k });
      host.appendChild(grp);
      var ph = document.createElement("div");
      Object.assign(ph.style, { position: "absolute", left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), backgroundImage: 'url("' + m.getAttribute("src") + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: (fxk * 100).toFixed(1) + "% " + (fyk * 100).toFixed(1) + "%" });
      if (o.paint) o.paint(ph);
      grp.appendChild(ph);
      var clips = [0, 1, 2].map(function (v) { return polyClip(wobble(R.w, R.h, 6, 0.45 * u, 100 + i * 5 + v)); });
      ph.style.clipPath = clips[0];
      var sv = document.createElementNS(SVGNS, "svg");
      sv.setAttribute("width", W); sv.setAttribute("height", H);
      Object.assign(sv.style, { position: "absolute", left: 0, top: 0 });
      grp.appendChild(sv);
      var C = [[R.x, R.y], [R.x + R.w, R.y], [R.x + R.w, R.y + R.h], [R.x, R.y + R.h]];
      var sides = [0, 1, 2, 3].map(function (s) {
        var vs = [0, 1, 2].map(function (v) { return stroke(C[s], C[(s + 1) % 4], 2.2 * u, 0.7 * u, 200 + i * 13 + s * 3 + v); });
        var p = document.createElementNS(SVGNS, "path");
        p.setAttribute("d", vs[0]); p.setAttribute("fill", "none"); p.setAttribute("stroke", ink); p.setAttribute("stroke-width", f1(0.85 * u)); p.setAttribute("stroke-linecap", "round");
        sv.appendChild(p);
        var Ls = (s % 2 ? R.h : R.w) + 6 * u;
        p.setAttribute("stroke-dasharray", f1(Ls)); p.setAttribute("stroke-dashoffset", first ? "0" : f1(Ls));
        return { p: p, vs: vs, L: Ls };
      });
      // The accent loop round the focus point (inside the frame).
      var fx0 = R.x + Math.max(0.28, Math.min(0.72, fxk)) * R.w, fy0 = R.y + Math.max(0.3, Math.min(0.7, fyk)) * R.h;
      var lvs = [0, 1, 2].map(function (v) { return loop(fx0, fy0, 0.24 * R.w, 0.17 * R.h, 400 + i * 7 + v); });
      var lp = document.createElementNS(SVGNS, "path");
      lp.setAttribute("d", lvs[0]); lp.setAttribute("fill", "none"); lp.setAttribute("stroke", accent); lp.setAttribute("stroke-width", f1(1.15 * u)); lp.setAttribute("stroke-linecap", "round"); lp.setAttribute("stroke-linejoin", "round");
      var LL = Math.PI * (0.24 * R.w + 0.17 * R.h) * 1.45;
      lp.setAttribute("stroke-dasharray", f1(LL)); lp.setAttribute("stroke-dashoffset", f1(LL));
      sv.appendChild(lp);
      gsap.set(grp, { opacity: 0 });
      tl.set(grp, { opacity: 1 }, t0);
      if (first) gsap.set(grp, { opacity: 1 });
      // Run 124 (audit 29's cut gaps): after a words-only beat there is no scribble to hide the change, so the next
      // frame is drawn 0.45 s early, over the end of the statement, and the photo is in by the cut.
      var prevQ = beats[k - 1], afterWords = !first && !!prevQ && !prevQ.photo;
      var tFrame = first ? 0 : afterWords ? b.start - 0.45 : b.start + 0.05;
      if (!first) sides.forEach(function (s, j) { tl.to(s.p, { attr: { "stroke-dashoffset": 0 }, duration: 0.16, ease: "power1.out" }, tFrame + j * 0.11); });
      if (!first) {
        gsap.set(ph, { opacity: 0 });
        tl.to(ph, { opacity: 1, duration: 0.25, ease: "steps(3)" }, tFrame + 0.42);
      }
      var tLoop = first ? 0.5 : tFrame + 0.85;
      if (tLoop + 0.5 < t1 - 0.3) tl.to(lp, { attr: { "stroke-dashoffset": 0 }, duration: 0.5, ease: "power1.inOut" }, tLoop);
      // Run 124: the last drawing stays until the end card covers it; a drawing before a words-only beat is rubbed out
      // over 0.3 s on threes while the statement's words come in, never cut to a bare page.
      var nx = beats[k + 1], last = !nx, tOff = last ? (Number.isFinite(o.endAt) ? o.endAt + 0.7 : t1 + 0.7) : t1 + 0.02;
      if (nx && !nx.photo) { tl.to(grp, { opacity: 0, duration: 0.3, ease: "steps(3)", immediateRender: false }, t1 - 0.05); tOff = t1 + 0.3; }
      tl.set(grp, { opacity: 0 }, tOff);
      boilers.push({ from: t0, to: tOff + 0.05, set: function (phs) { ph.style.clipPath = clips[phs]; sides.forEach(function (s) { s.p.setAttribute("d", s.vs[phs]); }); lp.setAttribute("d", lvs[phs]); } });

      // The scribble wipe into the NEXT photo beat.
      var nq = beats[k + 1];
      if (nq && nq.photo) {
        var nb = B[nq.i], tc = nb.start;
        var scv = document.createElementNS(SVGNS, "svg");
        scv.setAttribute("width", W); scv.setAttribute("height", H);
        Object.assign(scv.style, { position: "absolute", left: 0, top: 0, zIndex: 80 });
        var gap = 10 * u;
        var sp = document.createElementNS(SVGNS, "path");
        // The scribble covers this drawing and the next one (audit 28: they can sit at different places).
        var nR = fitBelow(R0, headBottom(nb.onScreen), W, H, u);
        var Ux = Math.min(R.x, nR.x), Uy = Math.min(R.y, nR.y), Uw = Math.max(R.x + R.w, nR.x + nR.w) - Ux, Uh = Math.max(R.y + R.h, nR.y + nR.h) - Uy;
        sp.setAttribute("d", scribble(Ux - 2 * u, Uy - 3 * u, Uw + 4 * u, Uh + 6 * u, gap, 900 + i));
        sp.setAttribute("fill", "none"); sp.setAttribute("stroke", ink); sp.setAttribute("stroke-width", f1(gap * 1.25)); sp.setAttribute("stroke-linecap", "round"); sp.setAttribute("stroke-linejoin", "round");
        scv.appendChild(sp);
        host.appendChild(scv);
        var SL = sp.getTotalLength ? sp.getTotalLength() : (Uw + 4 * gap) * (Uh / gap + 2);
        sp.setAttribute("stroke-dasharray", f1(SL)); sp.setAttribute("stroke-dashoffset", f1(SL));
        gsap.set(scv, { opacity: 0 });
        tl.set(scv, { opacity: 1 }, tc - 0.5);
        tl.to(sp, { attr: { "stroke-dashoffset": 0 }, duration: 0.42, ease: "power1.in" }, tc - 0.5);
        tl.to(sp, { attr: { "stroke-dashoffset": -SL }, duration: 0.42, ease: "power1.out" }, tc + 0.02);
        tl.set(scv, { opacity: 0 }, tc + 0.46);
      }
    });

    // The boil: three versions swapped 12 times a second, from the timeline time.
    var D = o.endAt || (B.length ? B[B.length - 1].start : 0);
    var clock = { t: 0 }, last = -1;
    var apply = function () {
      var phs = Math.floor(clock.t * 12) % 3;
      if (phs === last) return;
      last = phs;
      boilers.forEach(function (bo) { if (clock.t >= bo.from - 0.6 && clock.t <= bo.to + 0.6) bo.set(phs); });
    };
    tl.to(clock, { t: D, duration: D, ease: "none", onUpdate: function () { last = -1; apply(); } }, 0);
  }

  G.PulseDrawn = { build: build, wordsInk: wordsInk, emInk: emInk, wobble: wobble, stroke: stroke, loop: loop, scribble: scribble, frameRect: frameRect, fitBelow: fitBelow };
})(typeof window !== "undefined" ? window : globalThis);
