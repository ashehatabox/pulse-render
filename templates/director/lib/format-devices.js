/*
 * Pulse Format devices (Video styles plan §6.4 / scout finds S43, S46, S47): three small whole-video devices the
 * video engine's Formats ask for, drawn over any picture (plain Director or a Look world) in #cards.
 *
 *   beat.rung  = { label, n, of }            "Inside-out timeline" (S43) -> the time ladder: a rail of `of` rungs on the
 *                                            left edge; a marker climbs to rung n while the elapsed-time label ticks
 *                                            over in a rolling pill beside it (minutes -> months, the owner's words).
 *   beat.trial = { label, result, n, of }    "Deadpan lab test" (S46) -> the lab dashboard: a fixed panel on the right
 *                                            edge with an order counter ("02 / 05", the order only) and a grid of `of`
 *                                            numbered cells; cell n lights, then its result stamps in (held = a tick on
 *                                            the accent, failed = a cross on the dark cell with a small shake); the
 *                                            tested thing's name slides out beside the cell as a specimen tag.
 *   beat.again = { label, n, of } | { label?, back: true }
 *                                            "Running gag" (S47) -> the locked repeat: a slate tag stamped in at the
 *                                            top right with the occasion ("Monday"), a dot per repeat filling one by
 *                                            one; on the return the tag comes back with a turn-round arrow while the
 *                                            dots empty backwards. The Director holds the repeated photo still and
 *                                            hard-cuts it (AGAIN in index.html), so only the tag and the line change.
 *
 * The worker sends each label as the beat's kicker as well ("until the device is drawn"); prepare() takes that kicker
 * off the beat (it becomes the device's label, already in the video's language) so it isn't printed twice.
 * A device is drawn only with 2+ beats of its kind (again: 2+ repeats). Words: only the owner's labels; numbers only
 * the order (n / of). No words of its own: "held" / "failed" are a tick and a cross. Deterministic: every move is a
 * tween on the main timeline (transforms, opacity, stroke-dashoffset); no clock, no unseeded randomness.
 * Places: inside the band between the headline and the captions (9:16 36–64 % of the height, square/wide 46–70 %),
 * on the frame's edge, so the photo's middle stays clear. One device per side: ladder left; dashboard and tag right
 * (if a video has both of those, the tag moves left).
 */
(function (G) {
  "use strict";

  var KINDS = ["rung", "trial", "again"];
  var MAXL = 18;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "#" + x.map(function (v, k) { return ("0" + Math.round(v + (y[k] - v) * t).toString(16)).slice(-2); }).join(""); };
  var rgba = function (h, a) { return "rgba(" + rgb(h).join(", ") + ", " + a + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var contrast = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var two = function (n) { return (n < 10 ? "0" : "") + n; };
  var isEnd = function (b) { return !b || b.visual === "end" || b.recipe === "end"; };

  /** Which beats each device uses. Pure (tests): { rung: {items, of}, trial: {...}, again: {...} } for drawable kinds. */
  function plan(B) {
    var out = {};
    KINDS.forEach(function (k) {
      var items = [];
      (B || []).forEach(function (b, i) {
        var f = b && b[k];
        if (isEnd(b) || !f || typeof f !== "object" || Array.isArray(f)) return;
        var label = String(b._devLabel || b.kicker || f.label || "").replace(/\s+/g, " ").trim().slice(0, MAXL);
        if (k === "again" && f.back) { items.push({ i: i, label: label, back: true }); return; }
        if (!label) return;
        var it = { i: i, label: label };
        if (k === "trial") it.result = f.result === "failed" ? "failed" : f.result === "held" ? "held" : "";
        items.push(it);
      });
      var counted = items.filter(function (q) { return !q.back; });
      if (counted.length < 2) return;
      var of = clamp(Math.max(counted.length, Math.round(Number((B[counted[0].i][k] || {}).of) || 0)), 2, 10);
      var n = 0;
      items.forEach(function (q) {
        if (q.back) return;
        var given = Math.round(Number(B[q.i][k].n));
        n = Number.isFinite(given) && given > n && given <= of ? given : n + 1;
        q.n = Math.min(n, of);
      });
      // The return with no label of its own brings the first occasion back.
      items.forEach(function (q) { if (q.back && !q.label) q.label = counted[0].label; });
      // Contiguous runs: the device shows on its beats and steps aside between them (a gag's break and reaction).
      var runs = [];
      items.forEach(function (q) { var r = runs[runs.length - 1]; if (r && r[r.length - 1].i === q.i - 1) r.push(q); else runs.push([q]); });
      out[k] = { items: items, of: of, runs: runs };
    });
    return out;
  }

  /** Takes the label off the kicker of every beat a device will draw (it would print twice). Returns the plan. */
  function prepare(B) {
    var P = plan(B);
    KINDS.forEach(function (k) {
      if (!P[k]) return;
      P[k].items.forEach(function (q) { var b = B[q.i]; b._devLabel = q.label; b.kicker = ""; });
    });
    return P;
  }

  /** Places in frame pixels. Pure (tests). */
  function layout(W, H) {
    var u = Math.min(W, H) / 100;
    var tall = H > W * 1.3, wide = W > H * 1.3;
    var top = H * (tall ? 0.36 : wide ? 0.42 : 0.46), bot = H * (tall ? 0.64 : wide ? 0.72 : 0.7);
    return { u: u, tall: tall, wide: wide, top: top, bot: bot, edge: (tall ? 4.5 : 4) * u, fs: (tall ? 5.4 : 4.8) * u };
  }

  function build(ctx) {
    var S = ctx.S, B = ctx.B, el = ctx.el, tl = ctx.tl, gsap = ctx.gsap;
    var P = ctx.P || plan(B);
    if (!P.rung && !P.trial && !P.again) return null;
    var W = S.width, H = S.height, g = layout(W, H), u = g.u;
    var gr = hexOk(S.brand.ground, "#33241b"), ink = hexOk(S.brand.ink, "#fbf6ec"), acc = hexOk(S.brand.accent, "#d99a4e");
    var dark = lum(gr) <= lum(ink) ? gr : ink, light = dark === gr ? ink : gr;
    dark = mix(dark, "#000000", 0.25);
    if (lum(light) < 0.55) light = mix(light, "#ffffff", 0.6);
    var A = acc;
    for (var s = 0; s < 6 && contrast(A, dark) < 3; s++) A = mix(A, "#ffffff", 0.2);
    var onA = contrast(A, "#111111") >= contrast(A, "#ffffff") ? "#111111" : "#ffffff";
    var endAt = Number.isFinite(ctx.endAt) ? ctx.endAt : Infinity;
    var startOf = function (i) { return i === 0 ? 0 : B[i].start; };
    var endOf = function (i) { return Math.min(B[i].start + B[i].seconds, endAt); };
    var host = document.createElement("div");
    host.className = "fmtdevices";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, pointerEvents: "none" });
    el("cards").appendChild(host);
    var box = function (parent, st) { var d = document.createElement("div"); Object.assign(d.style, { position: "absolute" }, st || {}); parent.appendChild(d); return d; };
    var svgNS = "http://www.w3.org/2000/svg";
    var shadow = "0 " + px(0.5 * u) + " " + px(2.4 * u) + " rgba(0, 0, 0, 0.42)";
    // Shows a device on each of its runs of beats, steps it aside in between.
    var showRuns = function (node, runs, from) {
      runs.forEach(function (r) {
        var a = startOf(r[0].i), z = endOf(r[r.length - 1].i);
        if (a === 0) tl.set(node, { opacity: 1, x: 0 }, 0);
        else tl.fromTo(node, { opacity: 0, x: from }, { opacity: 1, x: 0, duration: 0.32, ease: "power3.out", immediateRender: false }, a - 0.12);
        tl.to(node, { opacity: 0, x: from * 0.5, duration: 0.22, ease: "power2.in" }, Math.max(a + 0.4, z - 0.3));
      });
    };
    var made = [];
    var rightTaken = !!P.trial;

    // ---- time ladder (left edge) -------------------------------------------------------------------------------
    if (P.rung) (function () {
      var Q = P.rung, of = Q.of;
      var railX = g.edge, railW = 2.8 * u, top = g.top + 2 * u, bot = g.bot - 2 * u;
      var yOf = function (n) { return bot - (bot - top) * (of === 1 ? 0 : (n - 1) / (of - 1)); };
      var root = box(host, { left: 0, top: 0, width: W + "px", height: H + "px" });
      gsap.set(root, { opacity: 0 });
      // the rail: a dark rounded column, rung ticks, and the climbed part in the accent (scaleY from the bottom)
      box(root, { left: px(railX - 1.6 * u), top: px(top - 2.6 * u), width: px(railW + 3.2 * u), height: px(bot - top + 5.2 * u), borderRadius: px(2.6 * u), background: rgba(dark, 0.78), boxShadow: shadow });
      var line = box(root, { left: px(railX + railW / 2 - 0.5 * u), top: px(top), width: px(1 * u), height: px(bot - top), background: rgba(light, 0.28), borderRadius: px(u) });
      var fill = box(root, { left: px(railX + railW / 2 - 0.5 * u), top: px(top), width: px(1 * u), height: px(bot - top), background: A, borderRadius: px(u), transformOrigin: "50% 100%" });
      gsap.set(fill, { scaleY: 0 });
      var ticks = [];
      for (var n = 1; n <= of; n++) {
        var t = box(root, { left: px(railX), top: px(yOf(n) - 0.35 * u), width: px(railW), height: px(0.7 * u), borderRadius: px(u), background: rgba(light, 0.55) });
        ticks.push(t);
      }
      void line;
      // the marker: an accent ring with a dot, and the pill with the rolling label to its right
      var mk = box(root, { left: px(railX + railW / 2 - 2.6 * u), top: px(yOf(1) - 2.6 * u), width: px(5.2 * u), height: px(5.2 * u), borderRadius: "50%", background: A, boxShadow: "0 0 0 " + px(0.7 * u) + " " + rgba(dark, 0.9) + ", " + shadow });
      var pill = box(root, { left: px(railX + railW + 2.4 * u), top: px(yOf(1) - g.fs * 0.95), height: px(g.fs * 1.9), borderRadius: px(g.fs), background: rgba(dark, 0.88), boxShadow: shadow, overflow: "hidden" });
      var labels = Q.items.map(function (q) {
        var s = box(pill, { left: px(g.fs * 0.75), top: 0, height: px(g.fs * 1.9), lineHeight: px(g.fs * 1.9), whiteSpace: "nowrap", fontFamily: "var(--head)", fontWeight: 700, fontSize: px(g.fs), color: light });
        s.textContent = q.label;
        gsap.set(s, { yPercent: 110 });
        return s;
      });
      var wMax = Math.max.apply(null, labels.map(function (s) { return s.offsetWidth || s.textContent.length * g.fs * 0.6; }));
      var maxW = W - (railX + railW + 2.4 * u) - g.edge;
      var k = wMax + g.fs * 1.5 > maxW ? maxW / (wMax + g.fs * 1.5) : 1;
      pill.style.width = px((wMax + g.fs * 1.5) * k);
      if (k < 1) labels.forEach(function (s) { gsap.set(s, { scale: k, transformOrigin: "0% 50%" }); });
      // the moving group (marker + pill) climbs by y; the fill grows by scaleY
      var grp = [mk, pill];
      Q.items.forEach(function (q, j) {
        var a = startOf(q.i), dy = yOf(q.n) - yOf(1), up = j === 0 ? 0 : 0.42;
        if (j === 0) { gsap.set(grp, { y: dy }); gsap.set(fill, { scaleY: of === 1 ? 1 : (q.n - 1) / (of - 1) }); tl.set(labels[0], { yPercent: 0 }, Math.max(0, a)); }
        else {
          tl.to(grp, { y: dy, duration: up, ease: "power3.inOut" }, a);
          tl.to(fill, { scaleY: (q.n - 1) / (of - 1), duration: up, ease: "power3.inOut" }, a);
          tl.to(labels[j - 1], { yPercent: -110, duration: 0.26, ease: "power2.in" }, a + 0.04);
          tl.fromTo(labels[j], { yPercent: 110 }, { yPercent: 0, duration: 0.36, ease: "back.out(1.4)", immediateRender: false }, a + 0.22);
          tl.fromTo(mk, { scale: 1 }, { scale: 1.3, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1, immediateRender: false }, a + up);
        }
        ticks.forEach(function (t, m) { if (m + 1 <= q.n) tl.to(t, { opacity: 1, scaleX: 1.25, duration: 0.2 }, a + up); else if (j === 0) gsap.set(t, { opacity: 0.6 }); });
      });
      showRuns(root, Q.runs, -4 * u);
      made.push("rung");
    })();

    // ---- lab dashboard (right edge) ----------------------------------------------------------------------------
    if (P.trial) (function () {
      var Q = P.trial, of = Q.of;
      // 9:16: a column (counter on top, cells below); square and wide: one row (counter on the left, cells after it) at
      // the band's foot, since the band there is too short for a column.
      var row1 = !g.tall;
      var cols = row1 ? of : of > 5 ? 2 : 1, rows = Math.ceil(of / cols);
      var head = g.fs * 1.9, headW = row1 ? g.fs * 4.2 : 0, gap = 1.4 * u;
      var cell = row1 ? Math.min(8 * u, (W * 0.62 - headW - (cols - 1) * gap) / cols) : Math.min(9 * u, (g.bot - g.top - head - 4 * u - (rows - 1) * gap) / rows);
      var cellsW = cols * cell + (cols - 1) * gap;
      // the counter ("01 / 05", head font) must fit the column's width
      var pw = row1 ? headW + cellsW + 3.2 * u : Math.max(cellsW + 3.2 * u, g.fs * 0.8 * 0.62 * 7 + 3.2 * u), ph = (row1 ? 0 : head) + rows * cell + (rows - 1) * gap + (row1 ? 2.8 : 4) * u;
      var pl = W - g.edge - pw, pt = row1 ? g.bot - ph : (g.top + g.bot) / 2 - ph / 2;
      var root = box(host, { left: 0, top: 0, width: W + "px", height: H + "px" });
      gsap.set(root, { opacity: 0 });
      var panel = box(root, { left: px(pl), top: px(pt), width: px(pw), height: px(ph), borderRadius: px(2 * u), background: rgba(dark, 0.86), boxShadow: shadow, border: px(0.3 * u) + " solid " + rgba(light, 0.22) });
      // the order counter, fixed: only the current number changes (rolled)
      var ctr = box(panel, row1 ? { left: px(0.6 * u), top: px(ph / 2 - head / 2), width: px(headW), height: px(head), overflow: "hidden" } : { left: 0, top: px(1.2 * u), width: px(pw), height: px(head), overflow: "hidden" });
      var nums = Q.items.map(function (q) {
        var s = box(ctr, { left: 0, top: 0, width: "100%", height: px(head), lineHeight: px(head), textAlign: "center", whiteSpace: "nowrap", fontFamily: "var(--head)", fontWeight: 700, fontSize: px(g.fs * (row1 ? 0.9 : cols > 1 ? 0.95 : 0.8)), color: light });
        s.innerHTML = '<span style="color:' + A + '">' + two(q.n) + "</span> / " + two(of);
        gsap.set(s, { yPercent: 110 });
        return s;
      });
      var cells = [];
      for (var c = 0; c < of; c++) {
        var cx = (row1 ? 1.6 * u + headW : (pw - cellsW) / 2) + (c % cols) * (cell + gap), cy = row1 ? 1.4 * u : 1.2 * u + head + 0.8 * u + Math.floor(c / cols) * (cell + gap);
        var d = box(panel, { left: px(cx), top: px(cy), width: px(cell), height: px(cell), borderRadius: px(1.1 * u), background: rgba(light, 0.08), border: px(0.3 * u) + " solid " + rgba(light, 0.35) });
        var nb = box(d, { left: px(0.7 * u), top: px(0.4 * u), fontFamily: "var(--body)", fontWeight: 700, fontSize: px(cell * 0.26), color: rgba(light, 0.75) });
        nb.textContent = two(c + 1);
        var fillC = box(d, { left: 0, top: 0, width: "100%", height: "100%", borderRadius: px(0.9 * u) });
        gsap.set(fillC, { opacity: 0 });
        var sv = document.createElementNS(svgNS, "svg");
        sv.setAttribute("viewBox", "0 0 100 100");
        Object.assign(sv.style, { position: "absolute", left: "14%", top: "14%", width: "72%", height: "72%", overflow: "visible" });
        d.appendChild(sv);
        var ring = box(d, { left: px(-0.9 * u), top: px(-0.9 * u), right: px(-0.9 * u), bottom: px(-0.9 * u), borderRadius: px(1.7 * u), border: px(0.6 * u) + " solid " + A });
        gsap.set(ring, { opacity: 0 });
        cells.push({ d: d, nb: nb, fill: fillC, svg: sv, ring: ring, cx: cx, cy: cy });
      }
      var mark = function (cl, result, at) {
        var held = result !== "failed";
        cl.fill.style.background = held ? A : mix(dark, "#000000", 0.35);
        var paths = held ? ["M18 54 L42 76 L84 26"] : ["M24 24 L76 76", "M76 24 L24 76"];
        paths.forEach(function (dd, m) {
          var p = document.createElementNS(svgNS, "path");
          p.setAttribute("d", dd);
          p.setAttribute("fill", "none");
          p.setAttribute("stroke", held ? onA : light);
          p.setAttribute("stroke-width", "13");
          p.setAttribute("stroke-linecap", "round");
          p.setAttribute("stroke-linejoin", "round");
          p.setAttribute("stroke-dasharray", "120");
          p.setAttribute("stroke-dashoffset", "120");
          cl.svg.appendChild(p);
          tl.to(p, { attr: { "stroke-dashoffset": 0 }, duration: 0.2, ease: "power2.out" }, at + 0.06 + m * 0.12);
        });
        tl.to(cl.fill, { opacity: 1, duration: 0.12 }, at);
        tl.to(cl.nb, { opacity: 0, duration: 0.12 }, at);
        tl.fromTo(cl.d, { scale: 1.18 }, { scale: 1, duration: 0.3, ease: "back.out(2)", immediateRender: false }, at);
        if (!held) tl.fromTo(cl.d, { x: 0 }, { keyframes: [{ x: -0.8 * u, duration: 0.05 }, { x: 0.8 * u, duration: 0.05 }, { x: -0.4 * u, duration: 0.05 }, { x: 0, duration: 0.05 }], immediateRender: false }, at + 0.32);
      };
      // the specimen tag: the tested thing's name, sliding out of the panel at its cell's height
      var tags = Q.items.map(function (q) {
        var cl = cells[q.n - 1];
        var t = box(root, { top: px(row1 ? pt - 1.4 * u - g.fs * 1.8 : pt + cl.cy + cell / 2 - g.fs * 0.9), height: px(g.fs * 1.8), lineHeight: px(g.fs * 1.8), padding: "0 " + px(g.fs * 0.7), borderRadius: px(0.8 * u), background: light, color: dark, whiteSpace: "nowrap", fontFamily: "var(--body)", fontWeight: 800, fontSize: px(g.fs * 0.82), letterSpacing: "0.08em", textTransform: "uppercase", boxShadow: shadow });
        t.textContent = q.label;
        var tw = t.offsetWidth || q.label.length * g.fs * 0.62 + g.fs * 1.4;
        var maxW = row1 ? W - 2 * g.edge : pl - 2 * u - g.edge;
        // column: left of the panel at its cell's height; row: above the panel, its right edge over the cell's right edge
        var right = row1 ? Math.min(W - g.edge, pl + cl.cx + cell + 1 * u) : pl - 1.6 * u;
        t.style.left = px(Math.max(g.edge, right - Math.min(tw, maxW)));
        if (tw > maxW) gsap.set(t, { scale: maxW / tw, transformOrigin: "100% 50%" });
        gsap.set(t, row1 ? { opacity: 0, y: 2 * u } : { opacity: 0, x: 3 * u });
        return t;
      });
      Q.items.forEach(function (q, j) {
        var a = startOf(q.i), cl = cells[q.n - 1], z = endOf(q.i);
        var res = a + clamp((z - a) * 0.4, 0.5, 1.2);
        if (j === 0 && a === 0) tl.set(nums[0], { yPercent: 0 }, 0);
        else {
          if (j > 0) tl.to(nums[j - 1], { yPercent: -110, duration: 0.24, ease: "power2.in" }, a);
          tl.fromTo(nums[j], { yPercent: 110 }, { yPercent: 0, duration: 0.32, ease: "power3.out", immediateRender: false }, a + 0.12);
        }
        tl.fromTo(cl.ring, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.25, ease: "power2.out", immediateRender: false }, a);
        tl.to(tags[j], { opacity: 1, x: 0, y: 0, duration: 0.34, ease: "power3.out" }, Math.max(0, a + 0.08));
        tl.to(tags[j], row1 ? { opacity: 0, y: -1.5 * u, duration: 0.2, ease: "power2.in" } : { opacity: 0, x: 2 * u, duration: 0.2, ease: "power2.in" }, Math.max(a + 0.5, z - 0.26));
        tl.to(cl.ring, { opacity: 0, duration: 0.2, ease: "power2.in" }, Math.max(a + 0.5, z - 0.2));
        if (q.result) mark(cl, q.result, res);
      });
      showRuns(root, Q.runs, 4 * u);
      made.push("trial");
    })();

    // ---- locked repeat (slate tag, top of the band) --------------------------------------------------------------
    if (P.again) (function () {
      var Q = P.again, of = Q.of;
      var left = rightTaken;
      var fs = g.fs * 1.05;
      var root = box(host, { left: 0, top: 0, width: W + "px", height: H + "px" });
      gsap.set(root, { opacity: 0 });
      var tag = box(root, { top: px(g.top), padding: px(1.4 * u) + " " + px(2.2 * u) + " " + px(1.2 * u), borderRadius: px(0.9 * u), background: light, color: dark, boxShadow: "0 " + px(0.6 * u) + " 0 " + rgba(mix(dark, "#000000", 0.2), 0.9) + ", " + shadow });
      var slot = box(tag, { position: "relative", height: px(fs * 1.25), overflow: "hidden" });
      var labels = Q.items.map(function (q) {
        var s = box(slot, { left: 0, top: 0, lineHeight: px(fs * 1.25), whiteSpace: "nowrap", fontFamily: "var(--head)", fontWeight: 800, fontSize: px(fs), color: dark });
        s.innerHTML = q.back ? '<span style="display:inline-block;margin-right:0.35em;color:' + mix(A, dark, contrast(A, light) < 2.4 ? 0.5 : 0) + '">\u21BA</span>' : "";
        s.appendChild(document.createTextNode(q.label));
        gsap.set(s, { opacity: 0 });
        return s;
      });
      var wMax = Math.max.apply(null, labels.map(function (s) { return s.offsetWidth || s.textContent.length * fs * 0.62; }));
      var dotsW = of * 3.4 * u;
      var inner = Math.max(wMax, dotsW);
      var maxInner = W * 0.5;
      slot.style.width = px(Math.min(inner, maxInner));
      if (inner > maxInner) labels.forEach(function (s) { gsap.set(s, { scale: maxInner / inner, transformOrigin: "0% 50%" }); });
      var row = box(tag, { position: "relative", height: px(3 * u), marginTop: px(0.9 * u) });
      var dots = [];
      for (var n = 0; n < of; n++) {
        var dt = box(row, { left: px(n * 3.4 * u), top: px(0.3 * u), width: px(2.5 * u), height: px(2.5 * u), borderRadius: "50%", border: px(0.4 * u) + " solid " + dark, boxSizing: "border-box" });
        var df = box(dt, { left: px(-0.4 * u), top: px(-0.4 * u), width: px(2.5 * u), height: px(2.5 * u), borderRadius: "50%", background: A === light ? dark : (contrast(A, light) < 2 ? dark : A) });
        gsap.set(df, { scale: 0 });
        dots.push(df);
      }
      var tw = tag.offsetWidth || Math.min(inner, maxInner) + 4.4 * u;
      tag.style.left = px(left ? g.edge : W - g.edge - tw);
      // the stamp grows from the frame-side edge, so it never runs past the frame
      gsap.set(tag, { rotation: left ? 3 : -3, transformOrigin: left ? "0% 50%" : "100% 50%" });
      var shown = -1;
      Q.items.forEach(function (q, j) {
        var a = startOf(q.i);
        if (shown >= 0) tl.set(labels[shown], { opacity: 0 }, a);
        tl.set(labels[j], { opacity: 1 }, a);
        shown = j;
        // the stamp: the tag slams down a size, squashes, settles (hard, like the cut)
        if (a > 0) tl.fromTo(tag, { scale: 1.28 }, { scale: 1, duration: 0.14, ease: "power3.in", immediateRender: false }, a);
        tl.fromTo(tag, { scaleY: 0.9, scaleX: 1.06 }, { scaleY: 1, scaleX: 1, duration: 0.22, ease: "back.out(2.4)", immediateRender: false }, a + (a > 0 ? 0.14 : 0));
        if (!q.back) tl.fromTo(dots[q.n - 1], { scale: 0 }, { scale: 1, duration: 0.2, ease: "back.out(2)", immediateRender: false }, a + 0.18);
        else {
          // the return: the dots empty backwards, the turn-round arrow spins once
          var filled = Q.items.filter(function (r, m) { return m < j && !r.back; }).map(function (r) { return r.n - 1; });
          filled.slice().reverse().forEach(function (d, m) { tl.to(dots[d], { scale: 0, duration: 0.12, ease: "power2.in" }, a + 0.2 + m * 0.07); });
          var arrow = labels[j].firstChild;
          if (arrow && arrow.nodeType === 1) tl.fromTo(arrow, { rotation: 0 }, { rotation: -360, duration: 0.6, ease: "power2.inOut", immediateRender: false }, a + 0.15);
        }
      });
      showRuns(root, Q.runs, left ? -3 * u : 3 * u);
      made.push("again");
    })();

    host.setAttribute("data-devices", made.join(" "));
    return { made: made };
  }

  G.PulseDevices = { plan: plan, prepare: prepare, layout: layout, build: build, KINDS: KINDS };
})(typeof window !== "undefined" ? window : globalThis);
