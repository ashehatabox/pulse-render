/*
 * Pulse Look part "upa" (Video styles plan section 6.3 "Rubber hose / limited animation / 60s TV": the UPA-style flat
 * shapes on twos and the mid-century cartoon of angular shapes and playful colour; ideas only, every shape ours).
 *
 * data.lookWorld = "upa" (set by a Look's `world: "upa"`, e.g. look.mid-century). The whole video is ONE long painted
 * background, the way a limited-animation cartoon was shot: flat colour fields in four brand-derived tones (sky,
 * angular hills, a ground band) with the thin ink line drawn separately and printed slightly off the fills, spindly
 * one-line trees with flat triangle and lollipop crowns, boomerangs and starbursts in the sky. The camera trucks along
 * it from beat to beat in drawings held two frames each (12 a second; a far layer moves at half speed), then HOLDS while
 * the line is read: limited animation, nothing moves but one twinkling starburst. Each beat's photo stands in the
 * landscape as a slanted picture card on a stake, a flat accent block printed off behind it; it pops in three held
 * drawings when the camera arrives. The line is hand-set in upper case on a flat kidney-shaped cartouche, its words
 * popping in two frames apart. Statements: a bigger cartouche alone between starbursts.
 * 9:16: line 0.15-0.31 H, card 0.34-0.70 H, inside the 288-1248 px band. Deterministic: seeded, timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  var con = function (x, y) { var p = lum(x), q = lum(y); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); };
  /** Audit 31: the accent taken toward black until it reads `min`:1 on `bg` (a pale accent on a pale page vanished). Pure. */
  var readable = function (a, bg, min) { var c = a; for (var t = 0.1; con(c, bg) < min && t <= 1.001; t += 0.1) c = mixH(a, "#000000", t); return c; };
  function rng(seed) { var s = (seed * 2654435761 + 1013904223) >>> 0; return function () { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /** Four flat fields, the ink line, the cartouche and the card block from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var cream = mixH(light, "#f6ecd2", 0.6);
    return {
      sky: mixH(cream, a, 0.22), far: mixH(mixH(a, dark, 0.3), cream, 0.25), hill: mixH(dark, a, 0.28), ground: mixH(a, dark, 0.58), low: mixH(a, dark, 0.72),
      line: mixH(dark, "#000000", 0.6), cart: cream, block: a, text: mixH(dark, "#000000", 0.5),
      emph: readable(lum(a) > 0.4 ? mixH(a, "#000000", 0.35) : a, cream, 3), kick: mixH(dark, "#000000", 0.2), kickInk: cream,
    };
  }

  /** Strip geometry: where the line, the card and the horizon sit, the step between beats. Pure (tests). */
  function layout(W, H, n) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100;
    var L = { tall: tall, u: u, step: W * 1.02 };
    if (tall) { L.line = { x: 0.08 * W, y: 0.15 * H, w: 0.84 * W, h: 0.16 * H }; L.card = { cx: 0.5 * W, cy: 0.52 * H, w: 0.7 * W, h: 0.34 * H }; L.horizon = 0.66 * H; }
    else { L.line = { x: 0.54 * W, y: 0.24 * H, w: 0.4 * W, h: 0.44 * H }; L.card = { cx: 0.29 * W, cy: 0.47 * H, w: 0.44 * W, h: 0.5 * H }; L.horizon = 0.68 * H; }
    L.stripW = W + Math.max(0, (n || 1) - 1) * L.step + W * 0.2;
    return L;
  }

  /** Held drawings: an eased value snapped to steps, so a move shows 12 drawings a second. Pure (tests). */
  function onTwos(ease, steps) { return function (p) { return Math.round(ease(p) * steps) / steps; }; }

  /** Font size so the line fits `lines` lines of bold capitals. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.72), (w * n) / (chars * 0.68), h / (n * 1.18)));
    return best;
  }

  /** The painted strip (two layers of SVG): far hills, and the near set with off-register ink. Seeded. */
  function scenery(P, L, H, seed) {
    var R = rng(seed), u = L.u, wS = L.stripW, lw = Math.max(1.5, 0.28 * u).toFixed(1), off = 0.9 * u;
    var far = '<svg width="' + wS.toFixed(0) + '" height="' + H + '" style="position:absolute;left:0;top:0">';
    var pts = [[0, L.horizon]], x = 0;
    while (x < wS) { x += (8 + R() * 14) * u; pts.push([x, L.horizon - (4 + R() * 13) * u]); x += (6 + R() * 10) * u; pts.push([x, L.horizon - R() * 3 * u]); }
    pts.push([wS, L.horizon], [wS, H], [0, H]);
    var poly = pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    far += '<polygon points="' + poly + '" fill="' + P.far + '"/>';
    // boomerangs and starbursts in the sky (line only, off the fills)
    for (var bx = 6 * u; bx < wS; bx += (22 + R() * 20) * u) {
      var by = L.horizon - (24 + R() * 30) * u, r = (2 + R() * 2) * u;
      if (by < 4 * u) by = 4 * u + R() * 6 * u;
      if (R() < 0.5) far += '<path d="M' + (bx - 3 * r).toFixed(1) + ' ' + by.toFixed(1) + ' Q ' + bx.toFixed(1) + ' ' + (by - 2.4 * r).toFixed(1) + ' ' + (bx + 3 * r).toFixed(1) + ' ' + by.toFixed(1) + ' Q ' + bx.toFixed(1) + ' ' + (by - 1.1 * r).toFixed(1) + ' ' + (bx - 3 * r).toFixed(1) + ' ' + by.toFixed(1) + 'Z" fill="' + P.block + '" fill-opacity="0.55"/>';
      else far += '<path d="M' + bx.toFixed(1) + ' ' + (by - 1.8 * r).toFixed(1) + ' L' + bx.toFixed(1) + ' ' + (by + 1.8 * r).toFixed(1) + ' M' + (bx - 1.8 * r).toFixed(1) + ' ' + by.toFixed(1) + ' L' + (bx + 1.8 * r).toFixed(1) + ' ' + by.toFixed(1) + ' M' + (bx - r).toFixed(1) + ' ' + (by - r).toFixed(1) + ' L' + (bx + r).toFixed(1) + ' ' + (by + r).toFixed(1) + ' M' + (bx + r).toFixed(1) + ' ' + (by - r).toFixed(1) + ' L' + (bx - r).toFixed(1) + ' ' + (by + r).toFixed(1) + '" stroke="' + P.line + '" stroke-width="' + lw + '" stroke-linecap="round"/>';
    }
    far += "</svg>";
    // near set: the ground band (fill, then the ink line printed a little off), trees and tufts
    var gy = L.horizon + 2 * u;
    var near = '<svg width="' + wS.toFixed(0) + '" height="' + H + '" style="position:absolute;left:0;top:0;overflow:visible">';
    var gp = [[0, gy]], gx = 0;
    while (gx < wS) { gx += (14 + R() * 18) * u; gp.push([gx, gy + (R() - 0.5) * 3 * u]); }
    gp.push([wS, H], [0, H]);
    var gpoly = gp.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    var gline = gp.slice(0, -2).map(function (p, i) { return (i ? "L" : "M") + (p[0] + off).toFixed(1) + " " + (p[1] - off).toFixed(1); }).join(" ");
    near += '<polygon points="' + gpoly + '" fill="' + P.ground + '"/><path d="' + gline + '" fill="none" stroke="' + P.line + '" stroke-width="' + lw + '"/>';
    for (var tx = 3 * u; tx < wS; tx += (9 + R() * 16) * u) {
      var th = (10 + R() * 16) * u, base = gy + (R() * 2) * u, cw = (3 + R() * 3) * u, ty = base - th;
      var col = R() < 0.5 ? P.hill : P.block;
      if (R() < 0.5) near += '<polygon points="' + (tx - cw).toFixed(1) + ',' + (ty + 1.6 * cw).toFixed(1) + ' ' + tx.toFixed(1) + ',' + (ty - 1.2 * cw).toFixed(1) + ' ' + (tx + cw).toFixed(1) + ',' + (ty + 1.6 * cw).toFixed(1) + '" fill="' + col + '"/>' +
        '<polygon points="' + (tx - cw + off).toFixed(1) + ',' + (ty + 1.6 * cw - off).toFixed(1) + ' ' + (tx + off).toFixed(1) + ',' + (ty - 1.2 * cw - off).toFixed(1) + ' ' + (tx + cw + off).toFixed(1) + ',' + (ty + 1.6 * cw - off).toFixed(1) + '" fill="none" stroke="' + P.line + '" stroke-width="' + lw + '"/>';
      else near += '<ellipse cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" rx="' + cw.toFixed(1) + '" ry="' + (1.3 * cw).toFixed(1) + '" fill="' + col + '"/><ellipse cx="' + (tx + off).toFixed(1) + '" cy="' + (ty - off).toFixed(1) + '" rx="' + cw.toFixed(1) + '" ry="' + (1.3 * cw).toFixed(1) + '" fill="none" stroke="' + P.line + '" stroke-width="' + lw + '"/>';
      near += '<line x1="' + tx.toFixed(1) + '" y1="' + (ty + cw).toFixed(1) + '" x2="' + tx.toFixed(1) + '" y2="' + base.toFixed(1) + '" stroke="' + P.line + '" stroke-width="' + lw + '"/>';
    }
    // a lower field with a row of line-drawn tufts and pebbles
    var ly = Math.max(gy + 10 * u, H * 0.8);
    near += '<rect x="0" y="' + ly.toFixed(1) + '" width="' + wS.toFixed(0) + '" height="' + (H - ly).toFixed(1) + '" fill="' + P.low + '"/><line x1="0" y1="' + (ly - off).toFixed(1) + '" x2="' + wS.toFixed(0) + '" y2="' + (ly - off).toFixed(1) + '" stroke="' + P.line + '" stroke-width="' + lw + '"/>';
    for (var px2 = 2 * u; px2 < wS; px2 += (5 + R() * 7) * u) {
      var py = ly + (3 + R() * (H - ly - 6 * u > 0 ? H - ly - 6 * u : 2 * u));
      if (R() < 0.5) near += '<path d="M' + (px2 - 1.2 * u).toFixed(1) + ' ' + py.toFixed(1) + ' L' + px2.toFixed(1) + ' ' + (py - 2.2 * u).toFixed(1) + ' L' + (px2 + 1.2 * u).toFixed(1) + ' ' + py.toFixed(1) + '" fill="none" stroke="' + P.sky + '" stroke-opacity="0.55" stroke-width="' + lw + '"/>';
      else near += '<ellipse cx="' + px2.toFixed(1) + '" cy="' + py.toFixed(1) + '" rx="' + (0.9 * u).toFixed(1) + '" ry="' + (0.5 * u).toFixed(1) + '" fill="' + P.far + '"/>';
    }
    return { far: far, near: near + "</svg>" };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var P = palette(S.brand), L = layout(W, H, shown.length);
    var seed = String(S.brand && S.brand.name || "x").split("").reduce(function (s, c) { return s + c.charCodeAt(0); }, 0);
    var R = rng(seed + 5);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.sky }, "upafx");
    host.setAttribute("data-why", "one long painted background, trucked along in held drawings: a limited-animation cartoon");
    var sc = scenery(P, L, H, seed);
    var farL = div(host, { left: 0, top: 0, width: px(L.stripW), height: px(H), willChange: "transform" });
    farL.innerHTML = sc.far;
    var nearL = div(host, { left: 0, top: 0, width: px(L.stripW), height: px(H), willChange: "transform" });
    nearL.innerHTML = sc.near;
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var ease = onTwos(function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }, 11);
    var pop = function (node, t) { // three held drawings: small, overshoot, settle
      gsap.set(node, { scale: 0.55, opacity: 0 });
      tl.set(node, { scale: 0.55, opacity: 1 }, t);
      tl.set(node, { scale: 1.09 }, t + 1 / 12);
      tl.set(node, { scale: 0.97 }, t + 2 / 12);
      tl.set(node, { scale: 1 }, t + 3 / 12);
    };
    shown.forEach(function (i, k) {
      var b = B[i], first = k === 0, photo = isPhoto(i);
      var t0 = first ? 0 : b.start;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var ox = k * L.step; // this beat's place on the strip
      // camera: truck to the beat's place in held drawings, then hold
      if (first) { gsap.set(nearL, { x: 0 }); gsap.set(farL, { x: 0 }); }
      else {
        tl.to(nearL, { x: -ox, duration: 0.92, ease: ease }, t0 - 0.62);
        tl.to(farL, { x: -ox * 0.5, duration: 0.92, ease: ease }, t0 - 0.62);
      }
      var tIn = first ? 0 : t0 + 0.2;
      if (photo) {
        var c = L.card, skew = (k % 2 ? -1 : 1) * (3 + R() * 2);
        var g = div(nearL, { left: px(ox + c.cx - c.w / 2), top: px(c.cy - c.h / 2), width: px(c.w), height: px(c.h), transformOrigin: "50% 100%" });
        // stake into the ground
        g.insertAdjacentHTML("beforeend", '<svg width="' + c.w.toFixed(0) + '" height="' + (L.horizon + 4 * u - (c.cy - c.h / 2)).toFixed(0) + '" style="position:absolute;left:0;top:0;overflow:visible"><line x1="' + (c.w / 2).toFixed(1) + '" y1="' + (c.h * 0.9).toFixed(1) + '" x2="' + (c.w / 2).toFixed(1) + '" y2="' + (L.horizon + 4 * u - (c.cy - c.h / 2)).toFixed(1) + '" stroke="' + P.line + '" stroke-width="' + Math.max(2, 0.6 * u).toFixed(1) + '"/></svg>');
        var a = 4 * u, poly = skew > 0 ? "polygon(" + px(a) + " 0, 100% 0, calc(100% - " + px(a) + ") 100%, 0 100%)" : "polygon(0 0, calc(100% - " + px(a) + ") 0, 100% 100%, " + px(a) + " 100%)";
        div(g, { left: px(2.2 * u), top: px(2.2 * u), width: "100%", height: "100%", background: P.block, clipPath: poly });
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var ph = div(g, { left: 0, top: 0, width: "100%", height: "100%", clipPath: poly, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.15) contrast(1.06)" });
        ph.setAttribute("data-why", "the photo held still on a picture card: limited animation holds the drawing while it is read");
        var pts = skew > 0 ? [[a, 0], [c.w, 0], [c.w - a, c.h], [0, c.h]] : [[0, 0], [c.w - a, 0], [c.w, c.h], [a, c.h]];
        g.insertAdjacentHTML("beforeend", '<svg width="' + c.w.toFixed(0) + '" height="' + c.h.toFixed(0) + '" style="position:absolute;left:0;top:0;overflow:visible"><polygon points="' + pts.map(function (p) { return (p[0] - 0.8 * u).toFixed(1) + "," + (p[1] - 0.8 * u).toFixed(1); }).join(" ") + '" fill="none" stroke="' + P.line + '" stroke-width="' + Math.max(2, 0.4 * u).toFixed(1) + '"/></svg>');
        if (!first) pop(g, tIn);
        // Audit 31: the twinkle alone read as a frozen frame (no-freeze failed on a 9:16 dark kit); the card on its stake
        // rocks between two held drawings every 8 frames at 12 fps while it is read, as a limited-animation hold does.
        var tEndC = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
        for (var tc = tIn + 0.7, jc = 0; tc < tEndC - 0.4; tc += 8 / 12, jc++) tl.set(g, { rotation: jc % 2 ? -0.9 : 0.9 }, tc);
      }
      var lb = photo ? L.line : (L.tall ? { x: 0.08 * W, y: 0.24 * H, w: 0.84 * W, h: 0.3 * H } : { x: 0.16 * W, y: 0.2 * H, w: 0.68 * W, h: 0.46 * H });
      if (line || kick) {
        var box = div(nearL, { left: px(ox + lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: photo && L.tall ? "flex-end" : "center" }, "upaline");
        if (kick) {
          var kb = document.createElement("div");
          Object.assign(kb.style, { fontFamily: "var(--body)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", fontSize: px(2.9 * u), color: P.kickInk, background: P.kick, padding: px(0.5 * u) + " " + px(1.6 * u), marginBottom: px(1.2 * u), transform: "rotate(-3deg)", whiteSpace: "nowrap" });
          kb.textContent = kick;
          box.appendChild(kb);
          if (!first) { gsap.set(kb, { opacity: 0 }); tl.set(kb, { opacity: 1 }, tIn + 0.25); }
        }
        if (line) {
          var cw = div(box, { position: "relative", minWidth: px(lb.w * (L.tall ? 0.6 : 0.78)) });
          var shape = "46% 54% 42% 58% / 58% 44% 56% 42%";
          var under = div(cw, { left: 0, top: 0, width: "100%", height: "100%", background: P.cart, borderRadius: shape });
          var ink = div(cw, { left: px(0.9 * u), top: px(-0.9 * u), width: "100%", height: "100%", border: Math.max(2, 0.4 * u).toFixed(1) + "px solid " + P.line, borderRadius: shape, boxSizing: "border-box" });
          var fs = fit(line, lb.w * 0.68, lb.h * (kick ? 0.72 : 0.9) - 6.8 * u, (photo ? 6.6 : 9) * u, photo ? 3 : 4);
          var tx = document.createElement("div");
          Object.assign(tx.style, { position: "relative", fontFamily: "var(--head)", fontWeight: 800, textTransform: "uppercase", fontSize: px(fs), lineHeight: 1.08, color: P.text, textAlign: "center", padding: px(3.4 * u) + " " + px(6.5 * u), maxWidth: px(lb.w * (photo && L.tall ? 0.8 : 1)), boxSizing: "border-box" });
          var words = [];
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            var em = /^\*[^*]+\*$/.test(seg);
            (em ? [seg.slice(1, -1)] : seg.split(/\s+/)).forEach(function (w) {
              if (!w) return;
              var sp = document.createElement("span");
              sp.textContent = w;
              sp.style.display = "inline-block";
              if (em) { sp.style.color = P.emph; sp.style.transform = "rotate(-4deg)"; }
              tx.appendChild(sp); tx.appendChild(document.createTextNode(" "));
              words.push(sp);
            });
          });
          cw.appendChild(tx);
          var room = lb.h - (kick ? box.firstChild.offsetHeight + 1.2 * u : 0);
          for (var tries = 0; tries < 10 && cw.offsetHeight > room + 1 && fs > 3.4 * u; tries++) { fs *= 0.92; tx.style.fontSize = px(fs); }
          if (!first) {
            pop(cw, tIn + 0.08);
            // Audit 34: one word a drawing (2/12 s) left a 19-word card unfinished when the camera moved on ("inside the loaf"
            // never showed); past eight words, several words pop in on the same drawing, so every line is set within eight.
            var per = Math.max(1, Math.ceil(words.length / 8));
            words.forEach(function (w, j) { var tw = tIn + 0.3 + Math.floor(j / per) * 2 / 12; gsap.set(w, { opacity: 0, y: 0.6 * fs }); tl.set(w, { opacity: 1, y: -0.12 * fs }, tw); tl.set(w, { y: 0 }, tw + 1 / 12); });
          }
          void under; void ink;
        }
      }
      // one starburst twinkles while the beat holds (the only thing that moves)
      var sx = ox + (L.tall ? (k % 2 ? 0.16 : 0.84) * W : 0.5 * W), sy = L.tall ? 0.34 * H : 0.13 * H, r = 3.4 * u;
      var st = div(nearL, { left: px(sx - 2 * r), top: px(sy - 2 * r), width: px(4 * r), height: px(4 * r) });
      st.innerHTML = '<svg width="' + (4 * r).toFixed(0) + '" height="' + (4 * r).toFixed(0) + '" viewBox="-2 -2 4 4"><path d="M0 -1.8 L0.25 -0.25 L1.8 0 L0.25 0.25 L0 1.8 L-0.25 0.25 L-1.8 0 L-0.25 -0.25 Z" fill="' + P.block + '" stroke="' + P.line + '" stroke-width="0.08"/></svg>';
      var tEnd = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      for (var tt = t0 + 0.4, j = 0; tt < tEnd - 0.3; tt += 4 / 12, j++) tl.set(st, { scale: j % 3 === 0 ? 0.7 : j % 3 === 1 ? 1.1 : 0.9, rotation: (j % 4) * 11 }, tt);
    });
  }

  G.PulseUpa = { build: build, palette: palette, layout: layout, onTwos: onTwos, fit: fit, scenery: scenery };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseUpa;
})(typeof window !== "undefined" ? window : globalThis);
