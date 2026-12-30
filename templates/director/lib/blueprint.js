/*
 * Pulse Look part "blueprint" (Video styles plan §6.3, Look "Blueprint explainer": line drawings on a blue grid,
 * callouts; our own build, ideas only: no drawing, title block or wording copied; colours and fonts from the brand).
 *
 * data.lookWorld = "blueprint" (set by a Look's `world: "blueprint"`, e.g. look.blueprint-explainer). The whole video
 * is a set of drafting sheets in #fx (z 6), one sheet per beat: the brand's deepest tone pulled toward a blueprint
 * blue, a fine and a coarse grid, a border with margin ticks and a title block (the brand name and the owner's kicker
 * in spaced capitals). Each photo becomes LINE WORK: the grey photo dodged by a blurred negative of itself (edges
 * only), inverted, and its brightness turned into alpha (an SVG colour matrix), so only its outlines show, in drafting white. Grammar of a technical
 * drawing: the line work is plotted in left to right behind a pen; dimension lines with arrowheads and extension
 * lines draw on round the drawing (no figures: never a number of our own); a detail circle is drawn round the focus
 * point and a leader runs from it to the owner's line, lettered in capitals (*emphasis* in the brand accent,
 * underlined); a wordless DETAIL VIEW shows the focus point enlarged 2.3x in its own circle. Cuts are detail views: the next sheet opens out of the last sheet's detail circle. Statements are
 * general-note boxes with corner ticks. Frame 0 is the first sheet finished. Words: only the owner's. Deterministic:
 * the timeline only; no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var hex = function (c) { return "#" + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, k) { return v + (y[k] - v) * t; })); };
  var rgba = function (h, al) { var c = rgb(h); return "rgba(" + c.join(", ") + ", " + al + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var SVGNS = "http://www.w3.org/2000/svg";

  /** Sheet, line white and accent from the brand (hex). Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    var sheet = mixH(dark, "#1a4c8e", 0.68);
    return { sheet: sheet, deep: mixH(sheet, "#06142a", 0.45), line: mixH(light, "#eaf2ff", 0.7), accent: lum(a) < 0.12 ? mixH(a, "#ffffff", 0.35) : a };
  }

  /** Boxes for one sheet; 9:16 keeps every word inside the 288-1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      var title = { x: 0.62 * W, y: 0.1 * H, w: 0.32 * W, h: 0.13 * H };
      if (!photo) return { title: title, text: { x: 0.14 * W, y: 0.3 * H, w: 0.72 * W, h: 0.42 * H }, u: u };
      return { title: title, draw: { x: 0.08 * W, y: 0.12 * H, w: 0.5 * W, h: 0.76 * H }, text: { x: 0.62 * W, y: 0.3 * H, w: 0.32 * W, h: 0.3 * H }, detail: { x: 0.78 * W, y: 0.77 * H, r: 0.105 * H }, u: u };
    }
    var t9 = { x: 0.08 * W, y: 0.155 * H, w: 0.84 * W, h: 0.05 * H };
    if (!photo) return { title: t9, text: { x: 0.12 * W, y: 0.3 * H, w: 0.76 * W, h: 0.3 * H }, u: u };
    return { title: t9, draw: { x: 0.12 * W, y: 0.24 * H, w: 0.8 * W, h: 0.29 * H }, text: { x: 0.1 * W, y: 0.555 * H, w: 0.82 * W, h: 0.09 * H }, detail: { x: 0.5 * W, y: 0.815 * H, r: 0.25 * W }, u: u };
  }

  /** The detail circle round the focus point, in frame pixels, kept inside the drawing. Pure (tests). */
  function callout(D, fx, fy, u) {
    var r = Math.max(5 * u, 0.16 * Math.min(D.w, D.h));
    var cx = D.x + Math.min(Math.max(fx, 0.18), 0.82) * D.w, cy = D.y + Math.min(Math.max(fy, 0.2), 0.8) * D.h;
    cx = Math.min(D.x + D.w - r, Math.max(D.x + r, cx));
    cy = Math.min(D.y + D.h - r, Math.max(D.y + r, cy));
    return { cx: cx, cy: cy, r: r };
  }

  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.78), (w * lines) / (chars * 0.74), h / (lines * 1.2));
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, wide = W >= H * 0.9;
    var P = palette(S.brand), u = Math.min(W, H) / 100;
    var HL = Math.max(1.2, 0.22 * u);
    var host = document.createElement("div");
    host.className = "blueprintfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.sheet });
    el("fx").appendChild(host);
    // the line work's white turns to lines and its black to clear: luminance becomes alpha (no blend with the sheet)
    var defs = document.createElementNS(SVGNS, "svg");
    defs.setAttribute("width", 0); defs.setAttribute("height", 0);
    Object.assign(defs.style, { position: "absolute" });
    defs.innerHTML = '<filter id="bpLumAlpha" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 ' + (rgb(P.line)[0] / 255).toFixed(3) + ' 0 0 0 0 ' + (rgb(P.line)[1] / 255).toFixed(3) + ' 0 0 0 0 ' + (rgb(P.line)[2] / 255).toFixed(3) + ' 0.2126 0.7152 0.0722 0 0"/></filter>';
    host.appendChild(defs);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var brandName = String((S.brand && S.brand.name) || "").replace(/\s*\(demo\)\s*/i, "").trim();
    var div = function (parent, st, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, st || {}); parent.appendChild(d); return d; };
    var gridIn = function (node) {
      node.style.backgroundColor = P.sheet;
      node.style.backgroundImage = "linear-gradient(" + rgba(P.line, 0.15) + " 1px, transparent 1px), linear-gradient(90deg, " + rgba(P.line, 0.15) + " 1px, transparent 1px), linear-gradient(" + rgba(P.line, 0.07) + " 1px, transparent 1px), linear-gradient(90deg, " + rgba(P.line, 0.07) + " 1px, transparent 1px)";
      node.style.backgroundSize = [12.5, 12.5, 2.5, 2.5].map(function (v) { return px(v * u) + " " + px(v * u); }).join(", ");
    };
    var sheetOf = function (page) {
      page.style.background = "radial-gradient(ellipse at 45% 40%, " + P.sheet + " 40%, " + P.deep + " 125%)";
      div(page, { inset: 0, backgroundImage: "linear-gradient(" + rgba(P.line, 0.07) + " 1px, transparent 1px), linear-gradient(90deg, " + rgba(P.line, 0.07) + " 1px, transparent 1px)", backgroundSize: px(2.5 * u) + " " + px(2.5 * u) });
      div(page, { inset: 0, backgroundImage: "linear-gradient(" + rgba(P.line, 0.15) + " 1px, transparent 1px), linear-gradient(90deg, " + rgba(P.line, 0.15) + " 1px, transparent 1px)", backgroundSize: px(12.5 * u) + " " + px(12.5 * u) });
      var m = 3 * u;
      div(page, { left: px(m), top: px(m), right: px(m), bottom: px(m), border: px(HL * 1.6) + " solid " + rgba(P.line, 0.55) });
      for (var j = 1; j < 8; j++) {
        div(page, { left: px(m + (W - 2 * m) * j / 8), top: px(m), width: px(HL), height: px(1.4 * u), background: rgba(P.line, 0.5) });
        div(page, { left: px(m + (W - 2 * m) * j / 8), bottom: px(m), width: px(HL), height: px(1.4 * u), background: rgba(P.line, 0.5) });
      }
    };
    // line work of a photo into a w x h box: edges only, in drafting white, its black turned clear
    var linework = function (parent, src, fx, fy, w, h, zoom) {
      var g = div(parent, { left: 0, top: 0, width: px(w), height: px(h), isolation: "isolate", filter: "invert(1) grayscale(1) brightness(1.5) contrast(2.6) url(#bpLumAlpha)", background: "#fff" });
      var pos = (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%";
      div(g, { inset: 0, backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, filter: "grayscale(1) contrast(1.1) brightness(1.3)" });
      div(g, { inset: 0, backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, filter: "grayscale(1) contrast(1.1) brightness(1.3) invert(1) blur(" + px(0.32 * u * (zoom || 1)) + ")", mixBlendMode: "color-dodge" });
      return g;
    };
    var svgIn = function (parent) {
      var s = document.createElementNS(SVGNS, "svg");
      s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", "0 0 " + W + " " + H);
      Object.assign(s.style, { position: "absolute", left: 0, top: 0, overflow: "visible" });
      parent.appendChild(s);
      return s;
    };
    var pathIn = function (svg, d, color, wdt, at, dur, list) {
      var p = document.createElementNS(SVGNS, "path");
      p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", color); p.setAttribute("stroke-width", wdt); p.setAttribute("stroke-linecap", "round");
      svg.appendChild(p);
      var len = p.getTotalLength();
      p.setAttribute("stroke-dasharray", len.toFixed(1) + " " + (len + 2).toFixed(1));
      if (at == null) p.setAttribute("stroke-dashoffset", "0");
      else { p.setAttribute("stroke-dashoffset", len.toFixed(1)); tl.to(p, { attr: { "stroke-dashoffset": 0 }, duration: dur, ease: "power2.inOut" }, at); }
      if (list) list.push(p);
      return p;
    };
    var arrow = function (svg, x, y, ang, color) {
      var s = 1.6 * u, c = Math.cos(ang), n = Math.sin(ang);
      var pts = [[x, y], [x - c * s * 1.6 - n * s * 0.5, y - n * s * 1.6 + c * s * 0.5], [x - c * s * 1.6 + n * s * 0.5, y - n * s * 1.6 - c * s * 0.5]];
      var p = document.createElementNS(SVGNS, "polygon");
      p.setAttribute("points", pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "));
      p.setAttribute("fill", color);
      svg.appendChild(p);
      return p;
    };
    var words = function (ln, line) {
      var spans = [];
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg);
        (em ? seg.slice(1, -1) : seg).split(/\s+/).filter(Boolean).forEach(function (wd) {
          if (!em && spans.length && /^[.,!?;:\u2026)]+$/.test(wd)) { spans[spans.length - 1].textContent += wd; return; }
          var sp = document.createElement("span");
          sp.className = "bpword";
          sp.textContent = wd;
          sp.style.color = em ? P.accent : P.line;
          if (em) sp.style.borderBottom = px(HL * 1.4) + " solid " + P.accent;
          ln.appendChild(sp);
          spans.push(sp);
        });
      });
      return spans;
    };
    var titleBlock = function (page, T, kick, at) {
      var tb = div(page, { left: px(T.x), top: px(T.y), width: px(T.w), height: px(T.h), border: px(HL * 1.4) + " solid " + rgba(P.line, 0.8), display: "flex", alignItems: "stretch" });
      if (wide) tb.style.flexDirection = "column";
      var c1 = div(tb, { position: "relative", flex: wide ? "1 1 50%" : "0 0 auto", display: "flex", alignItems: "center", justifyContent: "center", [wide ? "borderBottom" : "borderRight"]: px(HL) + " solid " + rgba(P.line, 0.6), color: P.line, fontSize: px((wide ? 2.6 : 2.8) * u), padding: "0 " + px(1.6 * u), overflow: "hidden" }, "bptitle");
      c1.textContent = brandName;
      // the brand name and kicker fit their cells: spaced capitals take about 0.9 em a letter
      var cellW = wide ? T.w - 3.2 * u : T.w * 0.5 - 3.2 * u;
      var MINF = 2.7 * u, f1 = Math.min(Math.max(MINF, (wide ? 2.1 : 2.5) * u), cellW / Math.max(1, brandName.length * 0.92));
      // a long name that would print under the feed minimum goes on two lines, a little tighter (audit 29)
      var cut = brandName.indexOf(" ", Math.floor(brandName.length / 2) - 2);
      if (f1 < MINF && brandName.indexOf(" ") > 0) {
        if (cut < 0) cut = brandName.lastIndexOf(" ");
        var a1 = brandName.slice(0, cut), a2 = brandName.slice(cut + 1), longest = Math.max(a1.length, a2.length);
        var rowH = wide ? T.h * 0.5 : T.h;
        f1 = Math.min(MINF, cellW / Math.max(1, longest * 0.8), rowH / 2.5);
        c1.textContent = "";
        [a1, a2].forEach(function (p) { var l = document.createElement("div"); l.textContent = p; c1.appendChild(l); });
        Object.assign(c1.style, { flexDirection: "column", letterSpacing: "0.1em", lineHeight: "1.1", whiteSpace: "nowrap" });
      }
      c1.style.fontSize = px(f1);
      var c2 = div(tb, { position: "relative", flex: "1 1 50%", display: "flex", alignItems: "center", justifyContent: "center", color: P.accent, fontSize: px((wide ? 2.6 : 2.8) * u), padding: "0 " + px(u), overflow: "hidden" }, "bpkick");
      c2.textContent = kick || "";
      c2.style.fontSize = px(Math.min(2.7 * u, cellW / Math.max(1, String(kick || "").length * 0.92)));
      if (at != null) { gsap.set(tb, { autoAlpha: 0 }); tl.to(tb, { autoAlpha: 1, duration: 0.3, ease: "power2.out" }, at); }
      return tb;
    };
    var z = 10, lastOpen = null;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var L = layout(W, H, photo);
      var page = div(host, { left: 0, top: 0, width: W + "px", height: H + "px", zIndex: z++, overflow: "hidden" }, "bppage");
      sheetOf(page);
      page.setAttribute("data-why", photo ? "a drafting sheet: line work plotted in, dimensions, a detail circle and the lettered callout; the next sheet opens out of the detail" : "a general note on the sheet");
      // a detail view: this sheet opens out of the last sheet's detail circle
      if (k > 0) {
        var oc = lastOpen || { x: W / 2, y: H / 2, r: 6 * u };
        var R = Math.hypot(Math.max(oc.x, W - oc.x), Math.max(oc.y, H - oc.y));
        var pc = { r: oc.r };
        var putC = function () { page.style.clipPath = "circle(" + px(pc.r) + " at " + px(oc.x) + " " + px(oc.y) + ")"; };
        putC();
        gsap.set(page, { autoAlpha: 0 });
        tl.set(page, { autoAlpha: 1 }, t0 - 0.28);
        tl.to(pc, { r: R, duration: 0.55, ease: "power3.inOut", onUpdate: putC, immediateRender: false }, t0 - 0.28);
      }
      tl.set(page, { autoAlpha: 0 }, tNext + 0.32);
      var at = k === 0 ? null : t0 - 0.05;
      titleBlock(page, L.title, kick, at == null ? null : at);
      var svg = svgIn(page);
      if (photo) {
        var D = L.draw, src = el("bi" + i).getAttribute("src");
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var win = div(page, { left: px(D.x), top: px(D.y), width: px(D.w), height: px(D.h), overflow: "hidden" });
        page.appendChild(svg);
        svg.style.zIndex = 4;
        var push = div(win, { left: 0, top: 0, width: px(D.w), height: px(D.h), transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        gridIn(push);
        push.style.backgroundPosition = px(-D.x) + " " + px(-D.y);
        linework(push, src, fx, fy, D.w, D.h);
        gsap.set(push, { scale: 1 });
        tl.to(push, { scale: 1.04, duration: Math.max(0.5, tNext - t0), ease: "sine.inOut" }, t0);
        var plotEnd = at == null ? 0 : at + 0.6;
        if (at != null) {
          // plotted left to right behind a pen
          var pp = { p: 0 };
          var pen = div(page, { left: px(D.x), top: px(D.y - u), width: px(HL * 1.5), height: px(D.h + 2 * u), background: rgba(P.line, 0.7), zIndex: 3 });
          var nib = div(pen, { left: px(-1.1 * u), top: px(D.h / 2), width: px(2.4 * u), height: px(2.4 * u), borderRadius: "50%", background: P.accent });
          var putP = function () { win.style.clipPath = "inset(0 " + ((1 - pp.p) * 100).toFixed(2) + "% 0 0)"; pen.style.transform = "translateX(" + px(pp.p * D.w) + ")"; nib.style.transform = "translateY(" + px(Math.sin(pp.p * 19) * D.h * 0.32) + ")"; };
          putP();
          tl.to(pp, { p: 1, duration: 0.75, ease: "power1.inOut", onUpdate: putP, immediateRender: false }, at);
          gsap.set(pen, { autoAlpha: 0 });
          tl.set(pen, { autoAlpha: 1 }, at);
          tl.set(pen, { autoAlpha: 0 }, at + 0.77);
        }
        // dimension lines (no figures) and extension lines
        var dc = rgba(P.line, 0.75), gap = 2.6 * u, ext = 1.6 * u;
        var dimT = at == null ? null : plotEnd - 0.1;
        var yT = D.y - gap, xL = D.x - gap;
        pathIn(svg, "M " + D.x + " " + (D.y - 0.5 * u) + " L " + D.x + " " + (yT - ext), dc, HL, dimT, 0.25);
        pathIn(svg, "M " + (D.x + D.w) + " " + (D.y - 0.5 * u) + " L " + (D.x + D.w) + " " + (yT - ext), dc, HL, dimT, 0.25);
        pathIn(svg, "M " + D.x + " " + yT + " L " + (D.x + D.w) + " " + yT, dc, HL, dimT == null ? null : dimT + 0.1, 0.45);
        pathIn(svg, "M " + (D.x - 0.5 * u) + " " + D.y + " L " + (xL - ext) + " " + D.y, dc, HL, dimT, 0.25);
        pathIn(svg, "M " + (D.x - 0.5 * u) + " " + (D.y + D.h) + " L " + (xL - ext) + " " + (D.y + D.h), dc, HL, dimT, 0.25);
        pathIn(svg, "M " + xL + " " + D.y + " L " + xL + " " + (D.y + D.h), dc, HL, dimT == null ? null : dimT + 0.1, 0.45);
        var arrows = [arrow(svg, D.x, yT, Math.PI, dc), arrow(svg, D.x + D.w, yT, 0, dc), arrow(svg, xL, D.y, -Math.PI / 2, dc), arrow(svg, xL, D.y + D.h, Math.PI / 2, dc)];
        if (dimT != null) { gsap.set(arrows, { autoAlpha: 0 }); tl.to(arrows, { autoAlpha: 1, duration: 0.2 }, dimT + 0.45); }
        // the detail circle round the focus point and its leader to the callout
        var C = callout(D, fx, fy, u);
        var cT = at == null ? null : plotEnd;
        pathIn(svg, "M " + (C.cx + C.r) + " " + C.cy + " A " + C.r + " " + C.r + " 0 1 1 " + (C.cx + C.r - 0.01) + " " + (C.cy - 0.01), P.accent, HL * 1.5, cT, 0.5);
        var T = L.text;
        var lx = wide ? T.x - 1.5 * u : T.x + 6 * u, ly = wide ? T.y + 2 * u : T.y - 1.2 * u;
        var a0 = Math.atan2(ly - C.cy, lx - C.cx);
        var sx = C.cx + Math.cos(a0) * C.r, sy = C.cy + Math.sin(a0) * C.r;
        var lead = wide ? "M " + sx + " " + sy + " L " + (lx - 3 * u) + " " + ly + " L " + lx + " " + ly : "M " + sx + " " + sy + " L " + lx + " " + (ly - 2 * u) + " L " + lx + " " + ly;
        pathIn(svg, lead, P.accent, HL * 1.2, cT == null ? null : cT + 0.4, 0.3);
        var dot = div(page, { left: px(lx - 0.8 * u), top: px(ly - 0.8 * u), width: px(1.6 * u), height: px(1.6 * u), borderRadius: "50%", background: P.accent });
        if (cT != null) { gsap.set(dot, { autoAlpha: 0 }); tl.to(dot, { autoAlpha: 1, duration: 0.15 }, cT + 0.68); }
        lastOpen = { x: C.cx, y: C.cy, r: C.r };
        if (line) {
          var fs = Math.max((wide ? 3.4 : 4.2) * u, fit(line, T.w, T.h, (wide ? 6 : 6.2) * u, wide ? 5 : 3));
          var ln = div(page, { left: px(T.x), top: px(T.y), width: px(T.w), height: px(T.h), display: "flex", flexWrap: "wrap", alignContent: "flex-start", justifyContent: "flex-start", fontSize: px(fs) }, "bpline");
          var sp = words(ln, line);
          // a long line beside the drawing ends above the detail circle, which would lie on its last rows
          for (var fq = 0; wide && fq < 14 && ln.scrollHeight > L.detail.y - L.detail.r - T.y - 1.5 * u; fq++) { fs *= 0.94; ln.style.fontSize = px(fs); }
          if (cT != null) { gsap.set(sp, { autoAlpha: 0, x: -fs * 0.3 }); tl.to(sp, { autoAlpha: 1, x: 0, duration: 0.3, ease: "power2.out", stagger: 0.06 }, at + 0.3); }
        }
        // the detail view: the focus point enlarged in its own circle (no words)
        if (L.detail) {
          var Dv = L.detail, k2 = 2.3, zw = D.w * k2, zh = D.h * k2;
          var ox = Dv.x - fx * zw, oy = Dv.y - fy * zh;
          var dv = div(page, { left: px(ox), top: px(oy), width: px(zw), height: px(zh), clipPath: "circle(" + px(Dv.r) + " at " + px(fx * zw) + " " + px(fy * zh) + ")", transformOrigin: px(fx * zw) + " " + px(fy * zh) });
          gridIn(dv);
          dv.style.backgroundPosition = px(-ox) + " " + px(-oy);
          linework(dv, src, fx, fy, zw, zh, k2);
          var rim = div(page, { left: px(Dv.x - Dv.r), top: px(Dv.y - Dv.r), width: px(2 * Dv.r), height: px(2 * Dv.r), borderRadius: "50%", border: px(HL * 1.5) + " solid " + P.accent, boxSizing: "border-box" });
          var ring = div(page, { left: px(Dv.x - Dv.r - 1.4 * u), top: px(Dv.y - Dv.r - 1.4 * u), width: px(2 * Dv.r + 2.8 * u), height: px(2 * Dv.r + 2.8 * u), borderRadius: "50%", border: px(HL) + " dashed " + rgba(P.line, 0.45) });
          if (cT != null) {
            gsap.set([dv, ring, rim], { autoAlpha: 0, scale: 0.6 });
            tl.to([dv, ring, rim], { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(1.3)" }, cT + 0.6);
          }
          lastOpen = { x: Dv.x, y: Dv.y, r: Dv.r };
        }
      } else {
        var T2 = L.text;
        var fs2 = Math.max(5 * u, fit(line, T2.w * 0.86, T2.h * 0.72, (wide ? 8 : 8.4) * u, 4));
        var box = div(page, { left: px(T2.x), top: px(T2.y), width: px(T2.w), height: px(T2.h), border: px(HL * 1.4) + " solid " + rgba(P.line, 0.7), display: "flex", alignItems: "center", justifyContent: "center" });
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) {
          div(box, { left: c[0] ? "auto" : px(-1.6 * u), right: c[0] ? px(-1.6 * u) : "auto", top: c[1] ? "auto" : px(-HL * 0.7), bottom: c[1] ? px(-HL * 0.7) : "auto", width: px(3.2 * u), height: px(HL * 1.4), background: P.line });
          div(box, { top: c[1] ? "auto" : px(-1.6 * u), bottom: c[1] ? px(-1.6 * u) : "auto", left: c[0] ? "auto" : px(-HL * 0.7), right: c[0] ? px(-HL * 0.7) : "auto", width: px(HL * 1.4), height: px(3.2 * u), background: P.line });
        });
        var ln2 = div(box, { position: "relative", width: "86%", display: "flex", flexWrap: "wrap", justifyContent: "center", fontSize: px(fs2) }, "bpline");
        var sp2 = words(ln2, line);
        if (at != null) { gsap.set(sp2, { autoAlpha: 0, y: fs2 * 0.25 }); tl.to(sp2, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out", stagger: 0.07 }, at + 0.1); }
        // a held note sheet still breathes: a slow push on the note box (the render's no-freeze check, audit 29)
        tl.to(box, { scale: 1.035, duration: Math.max(0.5, (tNext != null ? tNext : t0 + 3) - t0), ease: "sine.inOut" }, t0);
        lastOpen = { x: W / 2, y: T2.y + T2.h / 2, r: 5 * u };
      }
    });
  }

  G.PulseBlueprint = { build: build, palette: palette, layout: layout, callout: callout, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBlueprint;
})(typeof window !== "undefined" ? window : globalThis);
