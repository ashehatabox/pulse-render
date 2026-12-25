/*
 * Pulse Look part "blackboard" (Video styles plan section 6.3 "Whiteboard, sketchnote, chalkboard, chalk pastel":
 * powdery strokes on a dark board; ideas only, every stroke ours).
 *
 * data.lookWorld = "blackboard" (set by a Look's `world: "blackboard"`, e.g. look.chalkboard). The whole video is one
 * classroom board in a wooden frame (#fx z 6): a dark board tinted from the brand's deepest tone toward slate, with a
 * seeded chalk-dust texture. Every beat the board is written anew as a sketchnote: the owner's photo pinned in colour
 * with two accent magnets, the line hand-written in chalk word by word (a powdery SVG chalk filter over the brand's head
 * font), the kicker in a chalk-drawn box, and chalk annotations drawn on with the line: an accent underline under the
 * emphasis word, an arrow from the words to the photo, stars. Between beats a felt eraser sweeps across the board in
 * three passes; the old writing fades pass by pass and leaves a faint smear that stays on the board (real boards are
 * never clean). Statements: big chalk words in a rough chalk box. Frame 0 is the first board finished.
 * 9:16: the line, the photo and the annotations sit inside the 288-1248 px band. Deterministic: seeded jitter, the
 * timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  function rng(seed) {
    var s = (seed * 2654435761 + 1013904223) >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  /** Board, frame, chalk and coloured chalk from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var board = mixH(mixH(dark, "#26332d", 0.6), "#000000", 0.12);
    var colour = a;
    // coloured chalk must read on the board: lift it toward white until it stands off
    for (var i = 0; i < 8 && (lum(colour) + 0.05) / (lum(board) + 0.05) < 4.2; i++) colour = mixH(colour, "#ffffff", 0.16);
    return {
      board: board, boardLit: mixH(board, "#ffffff", 0.07), chalk: mixH(light, "#f3f1ea", 0.65), colour: colour,
      frame: mixH(mixH(a, "#6b4a2b", 0.6), "#000000", 0.25), frameLit: mixH(mixH(a, "#8a6340", 0.6), "#ffffff", 0.08),
      magnet: a, felt: "#2b2b2b", eraserTop: mixH(a, "#7a5a3a", 0.5),
    };
  }

  /** The board's parts in pixels. 9:16: everything that reads inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100;
    var L = { tall: tall, wide: wide, frame: 2.4 * u };
    if (tall) {
      L.kick = { x: 0.09 * W, y: 0.158 * H };
      L.line = { x: 0.09 * W, y: 0.178 * H, w: 0.82 * W, h: 0.12 * H };
      L.pic = { x: 0.1 * W, y: 0.32 * H, w: 0.8 * W, h: 0.31 * H };
      L.doodle = { x: 0.1 * W, y: 0.665 * H, w: 0.8 * W };
      L.ledge = 0.77 * H;
      L.st = { x: 0.08 * W, y: 0.2 * H, w: 0.84 * W, h: 0.36 * H };
    } else {
      var picW = wide ? 0.38 * W : 0.4 * W;
      L.pic = { x: 0.07 * W, y: 0.17 * H, w: picW, h: 0.64 * H };
      var tx = L.pic.x + picW + 0.05 * W, tw = W - tx - 0.05 * W;
      L.kick = { x: tx, y: 0.22 * H };
      L.line = { x: tx, y: 0.3 * H, w: tw, h: 0.4 * H };
      L.doodle = { x: tx, y: 0.75 * H, w: tw };
      L.st = { x: 0.1 * W, y: 0.2 * H, w: 0.8 * W, h: 0.56 * H };
    }
    return L;
  }

  /** Font size for the chalk line: at most `lines` lines (head font about 0.58 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.58), h / (n * 1.12)));
    return best;
  }

  /** A hand-drawn chalk stroke between points: a jittered path, seeded. Pure (tests). */
  function roughPath(pts, seed, j) {
    var r = rng(seed), d = "";
    pts.forEach(function (p, i) {
      var x = p[0] + (r() - 0.5) * j, y = p[1] + (r() - 0.5) * j;
      if (i === 0) { d += "M" + x.toFixed(1) + " " + y.toFixed(1); return; }
      var q = pts[i - 1], mx = (q[0] + p[0]) / 2 + (r() - 0.5) * j * 1.6, my = (q[1] + p[1]) / 2 + (r() - 0.5) * j * 1.6;
      d += " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + x.toFixed(1) + " " + y.toFixed(1);
    });
    return d;
  }

  /** Eraser passes across a rect: three zig-zag rows, each [x0, y, x1, y]. Pure (tests). */
  function eraserPasses(W, H, L) {
    var y0 = L.tall ? 0.18 * H : 0.22 * H, y1 = L.tall ? 0.6 * H : 0.78 * H;
    return [0, 1, 2].map(function (k) { var y = y0 + (y1 - y0) * (k / 2); return k % 2 ? [0.9 * W, y, 0.1 * W, y] : [0.1 * W, y, 0.9 * W, y]; });
  }

  var NS = "http://www.w3.org/2000/svg";

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var P = palette(S.brand), L = layout(W, H);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.board }, "bbfx");
    // chalk filter (powdery, broken edges), shared by every stroke and word
    var defs = document.createElementNS(NS, "svg");
    defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
    defs.innerHTML = '<filter id="bbChalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="' + (0.9 / Math.max(1, u / 10)).toFixed(2) + '" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.0" result="holes"/><feDisplacementMap in="SourceGraphic" in2="n" scale="' + Math.max(1.5, 0.35 * u).toFixed(1) + '" xChannelSelector="R" yChannelSelector="G" result="rough"/><feComposite in="rough" in2="holes" operator="in"/></filter>';
    host.appendChild(defs);
    // board texture: seeded dust painted once into a canvas
    var cv = document.createElement("canvas"); cv.width = Math.round(W / 2); cv.height = Math.round(H / 2);
    var cx = cv.getContext("2d"), rr = rng(5);
    for (var bI = 0; bI < 9; bI++) {
      var gx = rr() * cv.width, gy = rr() * cv.height, gr = (0.2 + rr() * 0.35) * cv.width;
      var gr2 = cx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      gr2.addColorStop(0, "rgba(255,255,255," + (0.03 + rr() * 0.04).toFixed(3) + ")"); gr2.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = gr2; cx.fillRect(0, 0, cv.width, cv.height);
    }
    for (var dI = 0; dI < 2600; dI++) { cx.fillStyle = "rgba(255,255,255," + (0.03 + rr() * 0.07).toFixed(3) + ")"; cx.fillRect(rr() * cv.width, rr() * cv.height, 1, 1); }
    // old eraser arcs, faint
    cx.strokeStyle = "rgba(255,255,255,0.035)"; cx.lineWidth = 0.09 * cv.width; cx.lineCap = "round";
    for (var eI = 0; eI < 4; eI++) { cx.beginPath(); var ey = rr() * cv.height; cx.moveTo(-20, ey); cx.bezierCurveTo(cv.width * 0.3, ey + (rr() - 0.5) * 120, cv.width * 0.7, ey + (rr() - 0.5) * 120, cv.width + 20, ey + (rr() - 0.5) * 60); cx.stroke(); }
    div(host, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: "url(" + cv.toDataURL() + ")", backgroundSize: "100% 100%" });
    var smear = div(host, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 1 });
    var board = div(host, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 2 });
    // wooden frame + chalk ledge
    var fr = L.frame;
    div(host, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 8, boxSizing: "border-box", border: px(fr) + " solid " + P.frame, boxShadow: "inset 0 0 0 " + px(0.35 * u) + " " + P.frameLit + ", inset 0 " + px(0.8 * u) + " " + px(2.4 * u) + " rgba(0,0,0,0.55)" });
    var ledgeY = L.tall ? L.ledge : H - fr - 2.2 * u;
    div(host, { left: 0, top: px(ledgeY), width: "100%", height: px(2.2 * u), zIndex: 8, background: "linear-gradient(" + P.frameLit + ", " + P.frame + ")", boxShadow: "0 " + px(0.5 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.5)" });
    div(host, { left: px(0.62 * W), top: px(ledgeY - 1.1 * u), width: px(7 * u), height: px(1.3 * u), zIndex: 9, background: P.chalk, borderRadius: px(0.5 * u), transform: "rotate(-3deg)", opacity: 0.92 });
    if (L.tall) div(host, { left: 0, top: px(ledgeY + 2.2 * u), width: "100%", height: px(H - ledgeY - 2.2 * u), zIndex: 7, background: mixH(P.board, "#000000", 0.25) });
    // the eraser
    var er = div(host, { left: px(-6.5 * u), top: px(-3 * u), width: px(13 * u), height: px(6 * u), zIndex: 10, borderRadius: px(0.8 * u), background: "linear-gradient(" + P.eraserTop + " 0 42%, " + P.felt + " 42% 100%)", boxShadow: "0 " + px(0.6 * u) + " " + px(1.4 * u) + " rgba(0,0,0,0.5)", opacity: 0 });

    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var svgOn = function (par, z) { var s = document.createElementNS(NS, "svg"); s.setAttribute("width", W); s.setAttribute("height", H); s.style.cssText = "position:absolute;left:0;top:0;overflow:visible;z-index:" + (z || 3); par.appendChild(s); return s; };
    var stroke = function (svg, d, col, w, at, dur, first) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", col); p.setAttribute("stroke-width", w.toFixed(1));
      p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("filter", "url(#bbChalk)");
      svg.appendChild(p);
      var len = p.getTotalLength() + 2;
      p.setAttribute("stroke-dasharray", len.toFixed(1));
      if (first) p.setAttribute("stroke-dashoffset", "0");
      else { p.setAttribute("stroke-dashoffset", len.toFixed(1)); tl.to(p, { attr: { "stroke-dashoffset": 0 }, duration: dur, ease: "power1.inOut" }, at); }
      return p;
    };
    var star = function (svg, cx0, cy0, r, col, seed, at, first) {
      var pts = [];
      for (var q = 0; q <= 5; q++) { var a = -Math.PI / 2 + q * (4 * Math.PI / 5); pts.push([cx0 + r * Math.cos(a), cy0 + r * Math.sin(a)]); }
      stroke(svg, roughPath(pts, seed, 0.12 * r), col, Math.max(2, 0.55 * u), at, 0.32, first);
    };

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), first = k === 0;
      var t0 = first ? 0 : B[i].start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var pg = div(board, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 2 + k });
      pg.setAttribute("data-why", "the board is written anew for every beat and wiped with an eraser between them");
      if (!first) gsap.set(pg, { opacity: 0 }), tl.set(pg, { opacity: 1 }, t0 - 0.05);
      var sv = svgOn(pg, 4);
      var at = first ? 0 : t0 + 0.02;
      // photo pinned with magnets
      var pic = null;
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, tilt = k % 2 ? 1.6 : -1.8;
        pic = div(pg, { left: px(L.pic.x), top: px(L.pic.y), width: px(L.pic.w), height: px(L.pic.h), zIndex: 2, background: "#f4f1ea", padding: px(0.9 * u), boxSizing: "border-box", boxShadow: "0 " + px(0.9 * u) + " " + px(2.2 * u) + " rgba(0,0,0,0.55)", transform: "rotate(" + tilt + "deg)" });
        var win = div(pic, { left: px(0.9 * u), top: px(0.9 * u), right: px(0.9 * u), bottom: px(0.9 * u), overflow: "hidden" });
        var im = div(win, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(im);
        [0.14, 0.86].forEach(function (mx) { div(pic, { left: px(mx * L.pic.w - 1.8 * u), top: px(-1.4 * u), width: px(3.6 * u), height: px(3.6 * u), borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, " + mixH(P.magnet, "#ffffff", 0.45) + ", " + P.magnet + " 55%, " + mixH(P.magnet, "#000000", 0.4) + ")", boxShadow: "0 " + px(0.4 * u) + " " + px(0.8 * u) + " rgba(0,0,0,0.5)" }); });
        tl.fromTo(im, { scale: 1 }, { scale: 1.05, duration: Math.max(1, (tNext != null ? tNext : endT) - t0), ease: "none", immediateRender: false }, t0);
        if (!first) { gsap.set(pic, { scale: 1.08, opacity: 0 }); tl.to(pic, { scale: 1, opacity: 1, duration: 0.26, ease: "power3.out" }, t0); }
        at = first ? 0 : t0 + 0.22;
      }
      // kicker in a chalk box (coloured chalk)
      var box0 = photo ? L.line : L.st;
      if (kick) {
        var kf = (L.tall ? 3.8 : 3.6) * u;
        var kd = div(pg, { left: px(photo ? L.kick.x : L.st.x), top: px((photo ? L.kick.y : L.st.y) - (photo ? 0 : 0.5 * kf)), fontSize: px(kf), color: P.colour, filter: "url(#bbChalk)", zIndex: 3 }, "bbkick");
        kd.textContent = kick;
        var kw = kd.offsetWidth, kh = kd.offsetHeight, kx = parseFloat(kd.style.left), ky = parseFloat(kd.style.top);
        if (!photo) { kd.style.left = px(L.st.x + (L.st.w - kw) / 2); kx = L.st.x + (L.st.w - kw) / 2; }
        stroke(sv, roughPath([[kx - 1.2 * u, ky - 0.6 * u], [kx + kw + 1.2 * u, ky - 0.8 * u], [kx + kw + 1.4 * u, ky + kh + 0.5 * u], [kx - 1 * u, ky + kh + 0.7 * u], [kx - 1.3 * u, ky - 0.4 * u]], 11 + k, 0.5 * u), P.colour, Math.max(2, 0.4 * u), at, 0.4, first);
        if (!first) { gsap.set(kd, { clipPath: "inset(0 100% 0 0)" }); tl.to(kd, { clipPath: "inset(0 0% 0 0)", duration: 0.3, ease: "none" }, at); }
        at += 0.3;
      }
      // the line, written word by word
      var fs = fit(line, box0.w, photo ? box0.h - (L.tall ? 0 : 0) : box0.h - 6 * u, (photo ? (L.tall ? 8.4 : 7.4) : 11) * u, photo ? (L.tall ? 3 : 5) : 5);
      var tb = div(pg, { left: px(box0.x), top: px(box0.y + (photo ? (L.tall ? 1.6 * u : 0) : 4 * u)), width: px(box0.w), height: px(photo ? box0.h : box0.h - 6 * u), display: "flex", alignItems: photo && L.tall ? "flex-start" : "center", justifyContent: photo ? "flex-start" : "center", zIndex: 3 });
      var tx = div(tb, { position: "relative", fontSize: px(fs), color: P.chalk, textAlign: photo ? "left" : "center", filter: "url(#bbChalk)", textShadow: "0 0 0.06em rgba(255,255,255,0.35)" }, "bbline");
      var words = [], emw = null;
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
        t.split(/\s+/).forEach(function (w) {
          if (!w) return;
          if (/^[,.;:!?\u2019']/.test(w) && words.length) { words[words.length - 1].textContent += w; return; }
          var s = document.createElement("span"); s.className = "bbword"; s.textContent = w; s.style.marginRight = "0.26em";
          if (em) { s.style.color = P.colour; if (!emw) emw = s; }
          tx.appendChild(s); words.push(s);
        });
      });
      for (var tries = 0; tries < 10 && (tx.offsetHeight > parseFloat(tb.style.height) || tx.scrollWidth > box0.w + 1) && fs > 3.4 * u; tries++) { fs *= 0.92; tx.style.fontSize = px(fs); }
      var wt = at;
      words.forEach(function (s) {
        var dur = Math.min(0.28, 0.05 + 0.028 * s.textContent.length);
        if (!first) { gsap.set(s, { clipPath: "inset(-10% 100% -20% 0)" }); tl.to(s, { clipPath: "inset(-10% -4% -20% 0)", duration: dur, ease: "none" }, wt); }
        wt += dur + 0.015;
      });
      // annotations: underline the emphasis, an arrow to the photo, stars
      var hr = host.getBoundingClientRect();
      var rel = function (n) { var r = n.getBoundingClientRect(); return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height }; };
      var an = wt + 0.05;
      if (emw) {
        var e = rel(emw);
        stroke(sv, roughPath([[e.x - 0.2 * u, e.y + e.h * 0.98], [e.x + e.w * 0.5, e.y + e.h * 1.04], [e.x + e.w + 0.4 * u, e.y + e.h * 0.96]], 21 + k, 0.5 * u), P.colour, Math.max(2.5, 0.6 * u), an, 0.3, first);
        an += 0.25;
      }
      if (photo) {
        var lr = rel(tx), pr = { x: L.pic.x, y: L.pic.y, w: L.pic.w, h: L.pic.h };
        var a0, a1;
        if (L.tall) { a0 = [Math.min(lr.x + lr.w + 2 * u, 0.86 * W), lr.y + lr.h * 0.55]; a1 = [pr.x + pr.w * 0.82, pr.y - 0.4 * u]; if (a0[1] > a1[1] - 4 * u) a0 = [0.86 * W, a1[1] - 5 * u]; }
        else { a0 = [lr.x - 1 * u, lr.y + lr.h + 2.4 * u]; a1 = [pr.x + pr.w + 1.6 * u, pr.y + pr.h * 0.62]; }
        var mid = [(a0[0] + a1[0]) / 2 + (L.tall ? 3 * u : 0), (a0[1] + a1[1]) / 2 + (L.tall ? 0 : 3 * u)];
        stroke(sv, roughPath([a0, mid, a1], 31 + k, 0.4 * u), P.chalk, Math.max(2, 0.5 * u), an, 0.36, first);
        var ang = Math.atan2(a1[1] - mid[1], a1[0] - mid[0]), hl = 2.4 * u;
        stroke(sv, roughPath([[a1[0] - hl * Math.cos(ang - 0.5), a1[1] - hl * Math.sin(ang - 0.5)], a1, [a1[0] - hl * Math.cos(ang + 0.5), a1[1] - hl * Math.sin(ang + 0.5)]], 41 + k, 0.2 * u), P.chalk, Math.max(2, 0.5 * u), an + 0.3, 0.14, first);
        // doodle row under the photo (tall) / under the words (square): stars and a wave, no words
        var dx = L.doodle.x, dy = L.tall ? L.doodle.y + 2.5 * u : Math.min(L.doodle.y, lr.y + lr.h + 7 * u);
        if (!L.tall && dy > 0.86 * H) dy = 0.86 * H;
        star(sv, dx + 2.4 * u, dy, 1.9 * u, P.colour, 51 + k, an + 0.45, first);
        var wv = [];
        for (var q = 0; q <= 8; q++) wv.push([dx + 5.6 * u + q * (L.tall ? 2.6 : 1.6) * u, dy + (q % 2 ? -0.9 : 0.9) * u]);
        stroke(sv, roughPath(wv, 61 + k, 0.25 * u), P.chalk, Math.max(2, 0.45 * u), an + 0.55, 0.4, first);
        if (L.tall) star(sv, dx + L.doodle.w - 2.4 * u, dy, 1.6 * u, P.chalk, 71 + k, an + 0.7, first);
      } else {
        var sr = rel(tx);
        stroke(sv, roughPath([[sr.x - 3 * u, sr.y - 2.4 * u], [sr.x + sr.w + 3 * u, sr.y - 2.8 * u], [sr.x + sr.w + 3.4 * u, sr.y + sr.h + 2.2 * u], [sr.x - 2.6 * u, sr.y + sr.h + 2.6 * u], [sr.x - 3.2 * u, sr.y - 2 * u]], 81 + k, 0.7 * u), P.chalk, Math.max(2, 0.45 * u), an, 0.6, first);
        star(sv, sr.x - 3 * u, sr.y + sr.h + 6 * u, 2 * u, P.colour, 91 + k, an + 0.5, first);
        star(sv, sr.x + sr.w + 3 * u, sr.y - 6 * u, 1.6 * u, P.colour, 92 + k, an + 0.6, first);
      }
      // the eraser wipes this board before the next one
      if (tNext != null) {
        var passes = eraserPasses(W, H, L), te = tNext - 0.6, pd = 0.17;
        var ss = svgOn(smear, 1);
        passes.forEach(function (p2, n) {
          var tt = te + n * pd;
          tl.set(er, { opacity: 1, x: p2[0], y: p2[1], rotation: n % 2 ? 6 : -6 }, tt);
          tl.to(er, { x: p2[2], y: p2[3], duration: pd, ease: "sine.inOut" }, tt);
          var sm = document.createElementNS(NS, "path");
          sm.setAttribute("d", roughPath([[p2[0], p2[1]], [(p2[0] + p2[2]) / 2, p2[1] + (n - 1) * 1.5 * u], [p2[2], p2[3]]], 101 + k * 3 + n, 0.6 * u));
          sm.setAttribute("fill", "none"); sm.setAttribute("stroke", "#ffffff"); sm.setAttribute("stroke-width", (L.tall ? 17 : 22) * u); sm.setAttribute("stroke-linecap", "round");
          sm.setAttribute("opacity", "0.035"); sm.style.filter = "blur(" + px(2.2 * u) + ")";
          ss.appendChild(sm);
          var sl = sm.getTotalLength() + 2;
          sm.setAttribute("stroke-dasharray", sl.toFixed(1)); sm.setAttribute("stroke-dashoffset", sl.toFixed(1));
          tl.to(sm, { attr: { "stroke-dashoffset": 0 }, duration: pd, ease: "sine.inOut" }, tt);
          tl.to(pg, { opacity: 1 - (n + 1) / 3, duration: pd, ease: "none" }, tt);
        });
        tl.set(er, { opacity: 0 }, te + 3 * pd);
        tl.to(ss, { opacity: 0.55, duration: 0.6, ease: "none" }, te + 3 * pd + 0.2);
      }
    });
  }

  G.PulseBlackboard = { build: build, palette: palette, layout: layout, fit: fit, roughPath: roughPath, eraserPasses: eraserPasses };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBlackboard;
})(typeof window !== "undefined" ? window : globalThis);
