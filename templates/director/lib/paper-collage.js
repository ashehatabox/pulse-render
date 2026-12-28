/*
 * Pulse Look part "collage" (Video styles plan §3, Look 3 "Cut-paper collage": paper textures, torn edges, cut-out
 * photos, 12 fps stop-motion holds, tape).
 *
 * data.lookWorld = "collage" (set by a Look's `world: "collage"`, e.g. look.cut-paper). The whole video plays on one
 * brand-tinted sheet of paper (the brand ground mixed far toward cream, with fibres and soft blotches) in #fx (z 6),
 * over the usual pictures. Every photo beat tears its photo out as a paper print: a torn-edged piece on a slightly
 * larger torn cream backing, two strips of tape, a cast shadow, tilted a few degrees. Each print is slapped onto the
 * pile in stop-motion (four held steps in a third of a second, like hand-moved paper shot on twelves), then breathes
 * in held steps (8 a second) while it is read; the two prints before it stay underneath, so the pile grows across the
 * video. One big torn block of the brand accent hops to a new place at every cut (two held steps). Statement beats get
 * a torn sheet of the brand ground behind their words. The headline keeps the Look's style (scrapbook: cream strips,
 * dark type), so it reads on paper and on prints. Words: only the owner's. Every shape comes from a seeded LCG
 * (seed = beat index): no Math.random, no clock; every move is a tween or set on the main timeline.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var mix = function (a, b, t) {
    var p = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    var x = p(a), y = p(b);
    return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")";
  };
  /** A seeded LCG in [0, 1). Pure. */
  function rng(seed) {
    var s = (seed * 2654435761 + 1013904223) >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  /** A torn rectangle w × h as a clip-path polygon string: points every `step` px round the edge, each pulled inward
   * by 0…`depth` px (more often a little than a lot, like a torn fibre edge). Pure (tests). */
  function torn(w, h, step, depth, seed) {
    var r = rng(seed), pts = [];
    var edge = function (x0, y0, x1, y1, nx, ny) {
      var len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / step));
      for (var k = 0; k < n; k++) {
        var t = k / n, d = depth * Math.pow(r(), 1.6);
        pts.push([x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d]);
      }
    };
    edge(0, 0, w, 0, 0, 1);
    edge(w, 0, w, h, -1, 0);
    edge(w, h, 0, h, 0, -1);
    edge(0, h, 0, 0, 1, 0);
    return "polygon(" + pts.map(function (p) { return px(p[0]) + " " + px(p[1]); }).join(", ") + ")";
  }

  /** Where each beat's print sits: { cx, cy, w, h, rot, fromX } in px. Pure (tests). */
  function place(W, H, k, seed) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9, r = rng(seed + 17);
    var w = wide ? 0.58 * W : 0.8 * W;
    var h = wide ? 0.56 * H : Math.min(0.46 * H, w * 1.1);
    var cx = (wide ? 0.6 * W : 0.5 * W) + (r() - 0.5) * 6 * u;
    var cy = (wide ? 0.64 * H : 0.55 * H) + (r() - 0.5) * 4 * u;
    var rot = (k % 2 ? 1 : -1) * (1.5 + r() * 3);
    return { cx: cx, cy: cy, w: w, h: h, rot: rot, fromX: (k % 2 ? 1 : -1) * 0.85 * W };
  }

  /** Which beats get a print (photo beats before the end card) and which get a ground sheet (statements). Pure (tests). */
  function plan(beats, endIdx, isPhoto) {
    var prints = [], sheets = [];
    (beats || []).forEach(function (b, i) {
      if (!b || i === endIdx || b.visual === "end") return;
      if (isPhoto(i)) prints.push(i);
      else if (typeof b.onScreen === "string" && b.onScreen.trim()) sheets.push(i);
    });
    return { prints: prints, sheets: sheets };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), accent = hexOk(S.brand.accent, "#d99a4e");
    var paper = mix(ground, "#efe5d2", 0.9), cream = mix(ground, "#f8f2e6", 0.95);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var P = plan(B, o.endIdx, isPhoto);
    if (!P.prints.length && !P.sheets.length) return;
    var host = document.createElement("div");
    host.className = "collagefx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: paper,
      backgroundImage: [
        "radial-gradient(ellipse at 22% 18%, rgba(255,255,255,0.35), rgba(255,255,255,0) 42%)",
        "radial-gradient(ellipse at 78% 82%, rgba(0,0,0,0.07), rgba(0,0,0,0) 46%)",
        "repeating-linear-gradient(17deg, rgba(0,0,0,0.025) 0 1px, rgba(0,0,0,0) 1px " + px(1.3 * u) + ")",
        "repeating-linear-gradient(-71deg, rgba(255,255,255,0.05) 0 1px, rgba(255,255,255,0) 1px " + px(0.9 * u) + ")",
      ].join(", ") });
    el("fx").appendChild(host);

    // One torn accent block that hops at every cut (stop-motion: set, never tweened smoothly).
    var blk = document.createElement("div");
    var bw = wide ? 0.62 * W : 0.95 * W, bh = wide ? 0.42 * H : 0.3 * H;
    Object.assign(blk.style, { position: "absolute", left: 0, top: 0, width: px(bw), height: px(bh), background: accent, opacity: 0.88, clipPath: torn(bw, bh, 2.2 * u, 1.6 * u, 901), zIndex: 1 });
    host.appendChild(blk);
    var hop = function (k) {
      var r = rng(300 + k);
      return { x: (wide ? 0.08 * W : -0.08 * W) + r() * (W - bw + (wide ? 0 : 0.16 * W)) * (wide ? 0.7 : 1), y: (wide ? 0.28 : 0.4) * H + r() * (wide ? 0.4 : 0.32) * H, rotation: (r() - 0.5) * 14 };
    };
    var cuts = P.prints.concat(P.sheets).sort(function (a, b) { return a - b; });
    gsap.set(blk, hop(0));
    cuts.forEach(function (i, k) {
      if (!k) return;
      var t = Math.max(0, B[i].start - 0.2), a = hop(k - 1), b0 = hop(k);
      var mid = { x: (a.x + b0.x) / 2 + 3 * u, y: (a.y + b0.y) / 2 - 2 * u, rotation: (a.rotation + b0.rotation) / 2 };
      tl.set(blk, mid, t);
      tl.set(blk, b0, t + 1 / 12);
    });

    // Statement beats: a torn sheet of the brand ground behind the words (the solo card sits in the middle).
    // Audit 26: a statement of four lines on square ran past the sheet (its last word printed over the photos), so the
    // sheet grows to cover the tallest centred words card (layout box, before any transform) with a margin.
    var solo = Array.prototype.slice.call(document.querySelectorAll("#cards .card.solo"));
    var cover = solo.reduce(function (m, c) {
      var top = 0, n = c; while (n && n.id !== "cards" && n !== document.body) { top += n.offsetTop || 0; n = n.offsetParent; }
      return c.offsetHeight ? { top: Math.min(m.top, top), bot: Math.max(m.bot, top + c.offsetHeight) } : m;
    }, { top: Infinity, bot: -Infinity });
    P.sheets.forEach(function (i, k) {
      var b = B[i], sw = wide ? 0.84 * W : 0.9 * W, sh = wide ? 0.64 * H : 0.38 * H;
      var sy = (wide ? 0.42 : 0.47) * H - sh / 2;
      if (cover.bot > cover.top) {
        var ct = Math.max(1.5 * u, cover.top - 3.5 * u), cb = Math.min(H - 1.5 * u, cover.bot + 3.5 * u);
        if (ct < sy) { sh += sy - ct; sy = ct; }
        if (cb > sy + sh) sh = cb - sy;
      }
      var s = document.createElement("div");
      Object.assign(s.style, { position: "absolute", left: px((W - sw) / 2), top: px(sy), width: px(sw), height: px(sh), background: ground, clipPath: torn(sw, sh, 2 * u, 1.8 * u, 500 + i), zIndex: 30 + i });
      host.appendChild(s);
      // In before the words (lands 0.1 s before the beat), out in three held steps as the words leave.
      var t0 = i === 0 ? 0 : b.start - 0.44, t1 = b.start + b.seconds - (i + 1 === o.endIdx ? 0.05 : 0.62);
      gsap.set(s, { opacity: 0, rotation: k % 2 ? 1.4 : -1.2 });
      if (i === 0) tl.set(s, { opacity: 1 }, 0);
      else {
        tl.set(s, { opacity: 1, y: -0.5 * H, rotation: -6 }, t0);
        tl.to(s, { y: 0, rotation: k % 2 ? 1.4 : -1.2, duration: 0.34, ease: "steps(4)" }, t0);
      }
      if (i + 1 === o.endIdx) tl.set(s, { opacity: 0 }, t1);
      else {
        tl.to(s, { y: 0.7 * H, rotation: k % 2 ? 8 : -8, duration: 0.3, ease: "steps(3)" }, t1);
        tl.set(s, { opacity: 0 }, t1 + 0.32);
      }
    });

    // Photo beats: torn prints that pile up.
    var made = [];
    P.prints.forEach(function (i, k) {
      var b = B[i], m = el("bi" + i);
      var g = place(W, H, k, i);
      var fxk = Number.isFinite(b.focusX) ? b.focusX : 0.5, fyk = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var wrap = document.createElement("div");
      Object.assign(wrap.style, { position: "absolute", left: px(g.cx - g.w / 2), top: px(g.cy - g.h / 2), width: px(g.w), height: px(g.h), zIndex: 10 + k });
      var back = document.createElement("div");
      var m2 = 1.6 * u;
      Object.assign(back.style, { position: "absolute", left: px(-m2), top: px(-m2), width: px(g.w + 2 * m2), height: px(g.h + 2 * m2), background: cream, clipPath: torn(g.w + 2 * m2, g.h + 2 * m2, 1.6 * u, 1.5 * u, 700 + i) });
      // A crisp cut-paper shadow: the backing's own torn shape, darkened and offset (no blur filter: cheap to render).
      var shd = document.createElement("div");
      Object.assign(shd.style, { position: "absolute", left: px(-m2 + 0.7 * u), top: px(-m2 + 1.2 * u), width: px(g.w + 2 * m2), height: px(g.h + 2 * m2), background: "rgba(0, 0, 0, 0.24)", clipPath: torn(g.w + 2 * m2, g.h + 2 * m2, 1.6 * u, 1.5 * u, 700 + i) });
      var ph = document.createElement("div");
      Object.assign(ph.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + m.getAttribute("src") + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: (fxk * 100).toFixed(1) + "% " + (fyk * 100).toFixed(1) + "%", clipPath: torn(g.w, g.h, 1.3 * u, 0.9 * u, 800 + i) });
      if (o.paint) o.paint(ph);
      wrap.appendChild(shd);
      wrap.appendChild(back);
      wrap.appendChild(ph);
      [[-0.06, -0.04, -28], [0.94, 0.9, -28]].forEach(function (q, j) {
        var tp = document.createElement("div");
        var tw = 16 * u, th = 4.4 * u;
        Object.assign(tp.style, { position: "absolute", left: px(q[0] * g.w - tw / 2 + tw * 0.3), top: px(q[1] * g.h), width: px(tw), height: px(th), background: "rgba(255, 252, 240, 0.62)", boxShadow: "inset 0 0 " + px(0.5 * u) + " rgba(0,0,0,0.08)", transform: "rotate(" + (q[2] + j * 4 + (k % 2) * 56) + "deg)", clipPath: "polygon(0% 12%, 3% 0%, 6% 14%, 9% 2%, 100% 0%, 97% 30%, 100% 58%, 96% 82%, 100% 100%, 7% 94%, 4% 100%, 1% 86%, 0% 100%, 3% 52%)" });
        wrap.appendChild(tp);
      });
      host.appendChild(wrap);
      gsap.set(wrap, { rotation: g.rot, transformOrigin: "50% 50%" });
      var t0 = k === 0 && b.start < 0.3 ? 0 : b.start - 0.22;
      var t1 = b.start + b.seconds;
      if (t0 === 0) gsap.set(wrap, { opacity: 1 });
      else {
        gsap.set(wrap, { opacity: 0 });
        tl.set(wrap, { opacity: 1, x: g.fromX, rotation: g.rot + (k % 2 ? 9 : -9) }, t0);
        tl.to(wrap, { x: 0, rotation: g.rot, duration: 0.34, ease: "steps(4)" }, t0);
      }
      // Held breathing while it is read (8 held steps a second).
      var hold = Math.max(0.5, t1 - (t0 + 0.34));
      tl.to(wrap, { y: -1.4 * u, rotation: g.rot + (k % 2 ? 0.7 : -0.7), duration: hold, ease: "steps(" + Math.max(2, Math.round(hold * 8)) + ")" }, t0 + (t0 === 0 ? 0 : 0.34));
      made.push({ wrap: wrap, t0: t0 });
      // The print three back leaves the pile when this one lands.
      if (k >= 3) tl.set(made[k - 3].wrap, { opacity: 0 }, t0 + 0.34);
    });
  }

  G.PulseCollage = { build: build, torn: torn, place: place, plan: plan, rng: rng };
})(typeof window !== "undefined" ? window : globalThis);
