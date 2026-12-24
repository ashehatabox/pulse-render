/*
 * Pulse Look part "spot" (Video styles plan section 6.3, photo treatments: retro VHS / CRT, "era TV-ad parody variant, played
 * straight: 4:3, scanlines and red bleed but legible text, fat chrome-gradient extruded lettering, rotating sunburst,
 * perspective grid floor, chasing bulb borders, star wipes and zooms from infinity, something new every 1-2 s"
 * [scout 2026-12-24 run 33 KinGao294 yesterdaysut-850785], ideas only; nothing copied, every part drawn by us).
 *
 * data.lookWorld = "spot" (set by a Look's `world: "spot"`, e.g. look.retro-tv-spot). The whole video is ONE studio set:
 * a sunburst in the brand accent turning behind everything, a perspective grid floor scrolling toward the viewer, a
 * scanline and vignette pass over the whole frame. Each photo beat the owner's photo zooms in from infinity inside a 4:3
 * chrome-bezel frame ringed by chasing bulbs; the kicker pops on a star badge; the line slams in as fat chrome lettering
 * with an extruded edge and a faint red bleed; small glints pop round the frame. Every cut is a STAR WIPE: the next beat
 * opens out of a five-point star from the middle. Never prices, numbers, dates or slogans of its own: only the owner's
 * words. Deterministic: every choice from fixed seeds; every move a plain seekable tween (bulbs and floor from one clock).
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
  var hash = function (x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /** Studio dark, sunburst rays, floor line, badge and the chrome stops (the chrome's darkest stop >= 3:1 on the studio). Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k;
    var studio = mixH(dark, "#120a2a", 0.5); for (var q = 0; q < 10 && lum(studio) > 0.02; q++) studio = mixH(studio, "#000000", 0.2);
    var acc = a; for (var j = 0; j < 10 && con(acc, studio) < 3; j++) acc = mixH(acc, "#ffffff", 0.18);
    var rayA = mixH(acc, studio, 0.35), rayB = mixH(acc, studio, 0.68);
    var badge = mixH(acc, "#ffe27a", 0.45); for (var e = 0; e < 10 && lum(badge) < 0.45; e++) badge = mixH(badge, "#ffffff", 0.2);
    var badgeInk = mixH(studio, "#000000", 0.3);
    var chrome = ["#ffffff", "#dfe7f1", "#a9b7c9", "#eef3f8"];
    var gold = [mixH(acc, "#ffffff", 0.75), mixH(acc, "#ffffff", 0.35), acc, mixH(acc, "#ffffff", 0.6)];
    var edge = mixH(acc, "#000000", 0.55);
    return { studio: studio, accent: acc, rayA: rayA, rayB: rayB, badge: badge, badgeInk: badgeInk, chrome: chrome, gold: gold, edge: edge, floor: mixH(acc, "#ffffff", 0.25), bulb: "#fff3c4" };
  }

  /** Sunburst centre, 4:3 frame, badge, line box and horizon in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u }, fw;
    if (tall) {
      fw = 0.82 * W; L.frame = { x: (W - fw) / 2, y: 0.085 * H, w: fw, h: fw * 0.75 };
      L.badge = { x: 0.66 * W, y: 0.34 * H, w: 0.27 * W, h: 0.27 * W };
      L.line = { x: 0.05 * W, y: 0.505 * H, w: 0.9 * W, h: 0.14 * H };
      L.sun = [0.5 * W, 0.28 * H]; L.horizon = 0.68 * H;
    } else if (W < H * 1.3) {
      fw = 0.6 * W; L.frame = { x: 0.2 * W, y: 0.05 * H, w: fw, h: fw * 0.75 };
      L.badge = { x: 0.73 * W, y: 0.33 * H, w: 0.22 * W, h: 0.22 * W };
      L.line = { x: 0.05 * W, y: 0.58 * H, w: 0.9 * W, h: 0.27 * H };
      L.sun = [0.5 * W, 0.28 * H]; L.horizon = 0.87 * H;
    } else {
      fw = 0.48 * W; L.frame = { x: 0.05 * W, y: 0.13 * H, w: fw, h: fw * 0.75 };
      L.badge = { x: 0.38 * W, y: 0.6 * H, w: 0.15 * W, h: 0.15 * W };
      L.line = { x: 0.58 * W, y: 0.24 * H, w: 0.38 * W, h: 0.5 * H };
      L.sun = [0.3 * W, 0.45 * H]; L.horizon = 0.88 * H;
    }
    L.stLine = tall ? { x: 0.05 * W, y: 0.3 * H, w: 0.9 * W, h: 0.3 * H } : { x: 0.07 * W, y: 0.2 * H, w: 0.86 * W, h: 0.56 * H };
    L.stBadge = tall ? { x: 0.62 * W, y: 0.16 * H, w: 0.3 * W, h: 0.3 * W } : { x: 0.72 * W, y: 0.04 * H, w: 0.2 * W, h: 0.2 * W };
    return L;
  }

  /** A star polygon (n points, inner ratio r) centred in a box, as CSS percentages. Pure (tests). */
  function star(n, r, turn) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) { var a = -Math.PI / 2 + (turn || 0) + i * Math.PI / n, rr = i % 2 ? r : 1; pts.push([50 + 50 * rr * Math.cos(a), 50 + 50 * rr * Math.sin(a)]); }
    return "polygon(" + pts.map(function (p) { return p[0].toFixed(2) + "% " + p[1].toFixed(2) + "%"; }).join(", ") + ")";
  }
  /** The star wipe's clip at radius R (px) round c. Pure (tests). */
  function starClip(cx, cy, R) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.45 : R; pts.push(px(cx + rr * Math.cos(a)) + " " + px(cy + rr * Math.sin(a))); }
    return "polygon(" + pts.join(", ") + ")";
  }
  /** Bulb centres round a rectangle, one every `step` px. Pure (tests). */
  function bulbs(r, step) {
    var out = [], per = 2 * (r.w + r.h), n = Math.max(8, Math.round(per / step));
    for (var i = 0; i < n; i++) {
      var d = (i / n) * per, x, y;
      if (d < r.w) { x = r.x + d; y = r.y; } else if (d < r.w + r.h) { x = r.x + r.w; y = r.y + d - r.w; } else if (d < 2 * r.w + r.h) { x = r.x + r.w - (d - r.w - r.h); y = r.y + r.h; } else { x = r.x; y = r.y + r.h - (d - 2 * r.w - r.h); }
      out.push([x, y]);
    }
    return out;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.studio }, "spotx");
    host.setAttribute("data-why", "the whole video one retro TV-spot set: sunburst, grid floor, chrome lettering, star wipes");
    var total = Number.isFinite(o.endAt) ? o.endAt + 3 : 30;
    // the sunburst: one big conic sheet turning slowly (one tween for the whole video)
    var D = 2.4 * Math.max(W, H);
    var sun = div(host, { left: px(L.sun[0] - D / 2), top: px(L.sun[1] - D / 2), width: px(D), height: px(D), zIndex: 1,
      background: "repeating-conic-gradient(" + P.rayA + " 0deg 9deg, " + P.rayB + " 9deg 18deg)" });
    tl.fromTo(sun, { rotation: 0 }, { rotation: total * 6, duration: total, ease: "none", immediateRender: true }, 0);
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, background: "radial-gradient(circle at " + px(L.sun[0]) + " " + px(L.sun[1]) + ", rgba(0,0,0,0) " + px(0.12 * Math.max(W, H)) + ", " + P.studio + "cc " + px(0.55 * Math.max(W, H)) + ", " + P.studio + " " + px(0.9 * Math.max(W, H)) + ")" });
    // the grid floor: converging lines + rows that run toward the viewer from one clock
    var NS = "http://www.w3.org/2000/svg", fl = document.createElementNS(NS, "svg"), hz = L.horizon, vx = W / 2;
    fl.setAttribute("width", W); fl.setAttribute("height", H); Object.assign(fl.style, { position: "absolute", left: 0, top: 0, zIndex: 3 });
    var floorBg = document.createElementNS(NS, "rect"); floorBg.setAttribute("x", 0); floorBg.setAttribute("y", hz); floorBg.setAttribute("width", W); floorBg.setAttribute("height", H - hz); floorBg.setAttribute("fill", P.studio); fl.appendChild(floorBg);
    for (var c = -10; c <= 10; c++) { var ln = document.createElementNS(NS, "line"); ln.setAttribute("x1", vx + c * W * 0.012); ln.setAttribute("y1", hz); ln.setAttribute("x2", vx + c * W * 0.16); ln.setAttribute("y2", H); ln.setAttribute("stroke", P.floor); ln.setAttribute("stroke-opacity", "0.55"); ln.setAttribute("stroke-width", (0.25 * u).toFixed(1)); fl.appendChild(ln); }
    var rows = [];
    for (var r = 0; r < 9; r++) { var rl = document.createElementNS(NS, "line"); rl.setAttribute("x1", 0); rl.setAttribute("x2", W); rl.setAttribute("stroke", P.floor); rl.setAttribute("stroke-width", (0.25 * u).toFixed(1)); fl.appendChild(rl); rows.push(rl); }
    var glow = document.createElementNS(NS, "line"); glow.setAttribute("x1", 0); glow.setAttribute("x2", W); glow.setAttribute("y1", hz); glow.setAttribute("y2", hz); glow.setAttribute("stroke", P.accent); glow.setAttribute("stroke-width", (0.6 * u).toFixed(1)); fl.appendChild(glow);
    host.appendChild(fl);
    var bulbGroups = [];
    var clock = { t: 0 };
    var tick = function () {
      var t = clock.t, ph = (t * 0.9) % 1;
      rows.forEach(function (rl, k2) { var f = (k2 + ph) / rows.length, y = hz + (H - hz) * f * f; rl.setAttribute("y1", y.toFixed(1)); rl.setAttribute("y2", y.toFixed(1)); rl.setAttribute("stroke-opacity", (0.15 + 0.6 * f).toFixed(2)); });
      var on = Math.floor(t / 0.16) % 2;
      bulbGroups.forEach(function (gp) { gp[0].style.opacity = on ? "1" : "0.25"; gp[1].style.opacity = on ? "0.25" : "1"; });
    };
    tl.fromTo(clock, { t: 0 }, { t: total, duration: total, ease: "none", onUpdate: tick, immediateRender: true }, 0);
    // scanlines + vignette over everything (static)
    div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 90, pointerEvents: "none",
      background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0 2px, rgba(0,0,0,0) 2px 4px), radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" });
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var chromeBg = function (st) { return "linear-gradient(180deg, " + st[0] + " 0%, " + st[1] + " 44%, " + st[2] + " 52%, " + st[3] + " 100%)"; };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt + 0.7 : t0 + 4), span = Math.max(0.6, tEnd - t0);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "a TV-spot beat: the photo zooms in from infinity in a chrome frame with chasing bulbs, the line in chrome letters" : "a words-only beat: the line alone in chrome letters on the set");
      var seed = 700 + i * 29, cx = W / 2, cy = photo ? L.frame.y + L.frame.h / 2 : H * 0.45;
      if (k > 0) {
        // the star wipe: this beat opens out of a five-point star from the middle
        var wp = { r: 0 }, Rmax = 1.25 * Math.hypot(W, H);
        tl.set(layer, { visibility: "visible" }, t0 - 0.36);
        tl.fromTo(wp, { r: 0 }, { r: Rmax, duration: 0.46, ease: "power2.in", immediateRender: false, onUpdate: function () { layer.style.clipPath = wp.r >= Rmax - 1 ? "none" : starClip(cx, cy, Math.max(0.5, wp.r)); } }, t0 - 0.36);
        layer.style.clipPath = starClip(cx, cy, 0.5);
      }
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext + 0.05);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      var tA = k === 0 ? 0 : t0 - 0.2;
      if (photo) {
        var F = L.frame, img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, bz = 1.3 * u;
        var rig = div(layer, { left: px(F.x - 2.4 * u), top: px(F.y - 2.4 * u), width: px(F.w + 4.8 * u), height: px(F.h + 4.8 * u), zIndex: 5 });
        // chasing bulbs: two alternating sets switched by the clock
        var gA = div(rig, { left: 0, top: 0, width: "100%", height: "100%" }), gB = div(rig, { left: 0, top: 0, width: "100%", height: "100%" }), br = 0.85 * u;
        bulbs({ x: 0.9 * u, y: 0.9 * u, w: F.w + 3 * u, h: F.h + 3 * u }, 4.2 * u).forEach(function (q, n) {
          div(n % 2 ? gB : gA, { left: px(q[0] - br), top: px(q[1] - br), width: px(2 * br), height: px(2 * br), borderRadius: "50%", background: "radial-gradient(circle at 40% 35%, #ffffff, " + P.bulb + " 45%, " + P.accent + " 100%)", boxShadow: "0 0 " + px(1.2 * u) + " " + P.bulb });
        });
        bulbGroups.push([gA, gB]);
        var bez = div(rig, { left: px(2.4 * u - bz), top: px(2.4 * u - bz), width: px(F.w + 2 * bz), height: px(F.h + 2 * bz), borderRadius: px(3.2 * u), background: chromeBg(P.chrome), boxShadow: "0 " + px(0.8 * u) + " " + px(1.6 * u) + " rgba(0,0,0,0.55)" });
        var scr = div(bez, { left: px(bz), top: px(bz), width: px(F.w), height: px(F.h), borderRadius: px(2.4 * u), overflow: "hidden", background: "#000" });
        var pic = div(scr, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.22) contrast(1.06)" });
        if (o.paint) o.paint(pic);
        div(scr, { left: 0, top: 0, width: "100%", height: "100%", background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, rgba(0,0,0,0) 2px 4px), radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.08), rgba(0,0,0,0.35) 100%)" });
        tl.fromTo(pic, { scale: 1 }, { scale: 1.07, duration: span + 0.4, ease: "sine.inOut", immediateRender: k === 0 }, tA);
        rig.style.transformOrigin = "50% 50%";
        // zoom from infinity, then a breathing bob (never frozen)
        if (k > 0) tl.fromTo(rig, { scale: 0.04, rotation: -300 }, { scale: 1, rotation: 0, duration: 0.5, ease: "back.out(1.5)", immediateRender: true }, tA);
        tl.fromTo(rig, { y: 0 }, { y: -0.8 * u, duration: Math.max(0.4, span - 0.6), ease: "sine.inOut", immediateRender: k === 0 }, tA + (k ? 0.5 : 0));
        // and back to infinity as the next beat's star opens, so no old screen stands under the next line
        if (tNext != null) tl.to(rig, { scale: 0.02, rotation: 240, duration: 0.36, ease: "power2.in", immediateRender: false }, tNext - 0.38);
        // glints round the frame, popping in turn
        for (var gi = 0; gi < 3; gi++) {
          var gx = F.x + (gi === 0 ? 0.04 : gi === 1 ? 0.96 : 0.12) * F.w, gy = F.y + (gi === 0 ? 0.02 : gi === 1 ? 0.3 : 0.98) * F.h, gs = (6 + hash(seed, gi) * 3) * u;
          var gl = div(layer, { left: px(gx - gs / 2), top: px(gy - gs / 2), width: px(gs), height: px(gs), background: "#ffffff", clipPath: star(4, 0.18, 0), zIndex: 8, filter: "drop-shadow(0 0 " + px(0.6 * u) + " #fff)" });
          gsap.set(gl, { scale: 0, opacity: 0 });
          var ta = t0 + 0.9 + gi * 0.45;
          if (ta + 0.5 < tEnd - 0.3) {
            tl.fromTo(gl, { scale: 0, rotation: 0, opacity: 1 }, { scale: 1, rotation: 45, opacity: 1, duration: 0.25, ease: "power2.out", immediateRender: false }, ta);
            tl.to(gl, { scale: 0, rotation: 90, opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, ta + 0.25);
          }
        }
      }
      if (kick) {
        var KB = photo ? L.badge : L.stBadge;
        var bd = div(layer, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), zIndex: 9, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", background: P.badge, clipPath: star(16, 0.84, 0), filter: "drop-shadow(0 " + px(0.5 * u) + " 0 " + P.edge + ")" });
        var kt = document.createElement("div"); kt.className = "spotkick"; kt.textContent = kick; bd.appendChild(kt);
        var kfs = Math.max(28, 5.2 * u * KB.w / (0.27 * W > 0 ? Math.min(W, H) * 0.27 : KB.w));
        Object.assign(kt.style, { color: P.badgeInk, fontSize: px(kfs), width: px(KB.w * 0.62) });
        for (var f1 = 0; f1 < 16 && (kt.offsetHeight > KB.h * 0.56 || kt.scrollWidth > KB.w * 0.64) && kfs > 28; f1++) { kfs *= 0.92; kt.style.fontSize = px(Math.max(28, kfs)); }
        gsap.set(bd, { rotation: -8 });
        if (k > 0) tl.fromTo(bd, { scale: 0, rotation: -120 }, { scale: 1, rotation: -8, duration: 0.38, ease: "back.out(2)", immediateRender: true }, t0 + 0.25);
        tl.to(bd, { rotation: 6, duration: Math.max(0.4, span - 0.7), ease: "sine.inOut", immediateRender: false }, t0 + (k ? 0.63 : 0));
        if (tNext != null) tl.to(bd, { scale: 0, duration: 0.22, ease: "power2.in", immediateRender: false }, tNext - 0.45);
      }
      if (line) {
        var LB = photo ? L.line : L.stLine;
        var box = div(layer, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), zIndex: 7, display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", columnGap: "0.28em", rowGap: "0.06em" });
        var fsz = (photo ? (L.tall ? 8.4 : W < H * 1.3 ? 8.6 : 6.8) : 12) * u, words = [];
        String(line).split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return; var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
          t.split(/\s+/).forEach(function (w) {
            if (!w) return;
            // punctuation stays on the word it follows ("DEEP," never leaves "," on its own)
            if (!/[\p{L}\p{N}]/u.test(w) && words.length) { words[words.length - 1].textContent += w; return; }
            var s = document.createElement("span"); s.className = "spotword"; s.textContent = w.toUpperCase();
            Object.assign(s.style, { display: "inline-block", backgroundImage: chromeBg(em ? P.gold : P.chrome), WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
              filter: "drop-shadow(0 0.05em 0 " + P.edge + ") drop-shadow(0 0.05em 0 " + mixH(P.edge, "#000000", 0.4) + ") drop-shadow(0.05em 0 0 rgba(255,40,40,0.35)) drop-shadow(0 0.02em 0.1em rgba(0,0,0,0.6))" });
            box.appendChild(s); words.push(s);
          });
        });
        box.style.fontSize = px(fsz);
        var tooBig = function () { if (box.scrollHeight > LB.h + 1) return true; for (var q = 0; q < words.length; q++) if (words[q].offsetWidth > LB.w) return true; return false; };
        for (var f2 = 0; f2 < 20 && tooBig() && fsz > 3.4 * u; f2++) { fsz *= 0.92; box.style.fontSize = px(fsz); }
        if (k > 0) tl.fromTo(words, { scale: 2.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.24, ease: "power3.out", stagger: 0.07, immediateRender: true }, t0 + (photo ? 0.45 : 0.05));
        box.style.transformOrigin = "50% 50%";
        tl.fromTo(box, { scale: 1 }, { scale: 1.04, duration: Math.max(0.4, span - 0.6), ease: "sine.inOut", immediateRender: k === 0 }, t0 + (k ? 0.9 : 0));
        if (tNext != null) tl.to(box, { opacity: 0, duration: 0.2, ease: "power2.in", immediateRender: false }, tNext - 0.42);
      }
    });
  }

  G.PulseSpot = { build: build, palette: palette, layout: layout, star: star, starClip: starClip, bulbs: bulbs, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSpot;
})(typeof window !== "undefined" ? window : globalThis);
