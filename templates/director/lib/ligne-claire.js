/*
 * Pulse Look part "clair" (Video styles plan section 6.3 "Ligne claire": flat colour, one even clean line, daylight;
 * ideas only, every panel ours).
 *
 * data.lookWorld = "clair" (set by a Look's `world: "clair"`, e.g. look.ligne-claire). The video is read like a comic
 * album: one cream album page per few beats, cut into wide panels with white gutters and thin even borders. Each beat
 * adds the next panel in reading order and the camera glides down the page to it: the panel's border is ruled first,
 * then the owner's photo is inked as clean line art (one even dark line, never boiling, no hatching) and the flat
 * colours are laid in under the line a moment later. The line sits in a pale rectangular caption box in the panel's
 * top-left corner (upper case, the brand's body font), the kicker in a small box at the bottom right. Panels already
 * read stay on the page above. When a page is full the next page slides in over it. Statements: a flat colour panel
 * with the line in a big caption box. Smooth 30 fps camera, no shake: the calm, daylight opposite of ink-cartoon.
 * 9:16: the current panel is framed inside the 288-1248 px band. Deterministic: the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

  /** Paper, line, caption boxes and the statement flat from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var flat = mixH(a, "#ffffff", 0.18);
    return {
      table: mixH(dark, "#000000", 0.2), paper: mixH(mixH(light, "#faf6ec", 0.7), a, 0.03), line: mixH(dark, "#141414", 0.75),
      caption: mixH("#fbefb4", a, 0.12), kicker: mixH(a, "#ffffff", 0.55), flat: flat,
      flatInk: lum(flat) > 0.32 ? mixH(dark, "#141414", 0.75) : "#fbf8f0",
    };
  }

  /** Album geometry: panel rects in page pixels and the page's size. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100;
    var L = { tall: tall, gutter: 1.8 * u, margin: 3.4 * u };
    L.pageW = W * (tall ? 0.94 : 0.9);
    L.panelW = L.pageW - 2 * L.margin;
    L.panelH = tall ? 0.48 * H : 0.62 * H;
    L.per = tall ? 3 : 2;
    L.pageH = L.margin * 2 + L.per * L.panelH + (L.per - 1) * L.gutter;
    L.focusY = tall ? 0.41 * H : 0.5 * H; // where the current panel's centre sits on screen
    L.pageX = (W - L.pageW) / 2;
    return L;
  }

  /** Page index, panel index on that page and the panel's rect in page pixels for the k-th shown beat. Pure (tests). */
  function slot(k, L) {
    var p = Math.floor(k / L.per), n = k % L.per;
    return { page: p, n: n, x: L.margin, y: L.margin + n * (L.panelH + L.gutter), w: L.panelW, h: L.panelH };
  }

  /** Camera y (page translate) that puts the k-th panel's centre at L.focusY, clamped to the page. Pure (tests). */
  function cameraY(k, L, H) {
    var s = slot(k, L), y = L.focusY - (s.y + s.h / 2);
    return Math.min(y, H * 0.135); // the first panel never drops below the top of the band; the page may run off the foot
  }

  /** Caption font size: at most `lines` lines of upper case (about 0.66 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.7), (w * n) / (chars * 0.66), h / (n * 1.18)));
    return best;
  }

  var NS = "http://www.w3.org/2000/svg";
  function filters(P, u) {
    var r = Math.max(1, 0.45 * u).toFixed(1), lv = "0.06 0.2 0.34 0.48 0.62 0.76 0.88 0.97";
    // flat colours: an opening (erode + dilate) flattens texture, then eight even steps per channel keep the hues
    var post = function () { return '<feComponentTransfer in="o" result="post"><feFuncR type="discrete" tableValues="' + lv + '"/><feFuncG type="discrete" tableValues="' + lv + '"/><feFuncB type="discrete" tableValues="' + lv + '"/></feComponentTransfer><feColorMatrix in="o" type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" result="g0"/><feComponentTransfer in="g0" result="gq"><feFuncR type="discrete" tableValues="0.1 0.35 0.6 0.85 1"/><feFuncG type="discrete" tableValues="0.1 0.35 0.6 0.85 1"/><feFuncB type="discrete" tableValues="0.1 0.35 0.6 0.85 1"/></feComponentTransfer>'; };
    var base = '<feGaussianBlur in="SourceGraphic" stdDeviation="' + (0.32 * u).toFixed(2) + '" result="b0"/><feMorphology in="b0" operator="erode" radius="' + r + '" result="b1"/><feMorphology in="b1" operator="dilate" radius="' + r + '" result="o"/>' + post();
    var lines = '<feConvolveMatrix in="gq" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="e"/><feColorMatrix in="e" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  9 0 0 0 -0.35" result="m"/><feMorphology in="m" operator="dilate" radius="' + Math.max(0.6, 0.08 * u).toFixed(1) + '" result="d"/><feFlood flood-color="' + P.line + '" result="inkc"/><feComposite in="inkc" in2="d" operator="in" result="lines"/>';
    return '<filter id="lcFill" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' + base + '<feColorMatrix in="post" type="saturate" values="1.12" result="sat"/>' + lines + '<feMerge><feMergeNode in="sat"/><feMergeNode in="lines"/></feMerge></filter>' +
      '<filter id="lcLine" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' + base + lines + '<feFlood flood-color="' + P.paper + '" result="pp"/><feMerge><feMergeNode in="pp"/><feMergeNode in="lines"/></feMerge></filter>';
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var P = palette(S.brand), L = layout(W, H);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.table }, "clairfx");
    var defs = document.createElementNS(NS, "svg");
    defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
    defs.innerHTML = filters(P, u);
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
    var pages = [], cams = [];
    var pageOf = function (p) {
      if (pages[p]) return pages[p];
      var cam = div(host, { left: px(L.pageX), top: 0, width: px(L.pageW), height: px(L.pageH), zIndex: 2 + p, willChange: "transform" });
      var pg = div(cam, { left: 0, top: 0, width: "100%", height: "100%", background: P.paper, boxShadow: "0 " + px(1 * u) + " " + px(4 * u) + " rgba(0,0,0,0.45)" });
      pg.setAttribute("data-why", "an album page read panel by panel; the camera glides down to the new panel");
      // the page's panels are pencilled in first (light, unfinished), as a comic page is laid out before inking
      var rough = '<svg width="' + L.pageW.toFixed(0) + '" height="' + L.pageH.toFixed(0) + '" style="position:absolute;left:0;top:0">';
      for (var q = 0; q < L.per; q++) { var sq = slot(p * L.per + q, L); rough += '<rect x="' + sq.x.toFixed(1) + '" y="' + sq.y.toFixed(1) + '" width="' + sq.w.toFixed(1) + '" height="' + sq.h.toFixed(1) + '" fill="none" stroke="' + mixH(P.paper, P.line, 0.42) + '" stroke-width="' + Math.max(1.5, 0.2 * u).toFixed(1) + '"/><line x1="' + (sq.x + 0.08 * sq.w).toFixed(1) + '" y1="' + (sq.y + 0.12 * sq.h).toFixed(1) + '" x2="' + (sq.x + 0.42 * sq.w).toFixed(1) + '" y2="' + (sq.y + 0.12 * sq.h).toFixed(1) + '" stroke="' + mixH(P.paper, P.line, 0.3) + '" stroke-width="' + Math.max(1.5, 0.18 * u).toFixed(1) + '"/>'; }
      pg.insertAdjacentHTML("beforeend", rough + "</svg>");
      pages[p] = pg; cams[p] = cam;
      return pg;
    };
    var camAt = function (k) { return cameraY(k, L, H); };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), first = k === 0;
      var t0 = first ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var s = slot(k, L), pg = pageOf(s.page), cam = cams[s.page];
      // camera: a new page slides in from the right; on the same page the camera glides down to the panel
      if (first) gsap.set(cam, { y: camAt(k), x: 0 });
      else if (s.n === 0) {
        gsap.set(cam, { y: camAt(k), x: W * 1.05, rotation: 1.5 });
        tl.to(cam, { x: 0, rotation: 0, duration: 0.7, ease: "power3.out" }, t0 - 0.5);
        tl.to(cams[s.page - 1], { x: -0.45 * W, opacity: 0, duration: 0.7, ease: "power2.in" }, t0 - 0.5); // audit 25: at -0.25 W / 0.4 the old page's cut-off caption peeked in at the left edge
      } else tl.to(cam, { y: camAt(k), duration: 0.75, ease: "power2.inOut" }, t0 - 0.45);
      var pnl = div(pg, { left: px(s.x), top: px(s.y), width: px(s.w), height: px(s.h), overflow: "hidden", background: photo ? P.paper : P.flat });
      var bw = Math.max(2, 0.36 * u);
      var bord = document.createElementNS(NS, "svg");
      bord.setAttribute("width", s.w); bord.setAttribute("height", s.h);
      bord.style.cssText = "position:absolute;left:" + px(s.x) + ";top:" + px(s.y) + ";overflow:visible;z-index:5";
      var per = 2 * (s.w + s.h);
      bord.innerHTML = '<rect x="0" y="0" width="' + s.w.toFixed(1) + '" height="' + s.h.toFixed(1) + '" fill="none" stroke="' + P.line + '" stroke-width="' + bw.toFixed(1) + '" stroke-dasharray="' + per.toFixed(1) + '" stroke-dashoffset="' + (first ? 0 : per).toFixed(1) + '"/>';
      pg.appendChild(bord);
      var tIn = first ? 0 : s.n === 0 ? t0 - 0.4 : t0 - 0.12; // a new page is inked while it slides in
      if (!first) tl.to(bord.firstChild, { attr: { "stroke-dashoffset": 0 }, duration: 0.32, ease: "power1.inOut" }, tIn);
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var src = el("bi" + i).getAttribute("src"), pos = (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%";
        var mv = div(pnl, { left: 0, top: 0, width: "100%", height: "100%", transformOrigin: pos, willChange: "transform" });
        var ln = div(mv, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, filter: "url(#lcLine)" });
        var fl = div(mv, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, filter: "url(#lcFill)" });
        if (first) gsap.set(fl, { opacity: 1 });
        else { gsap.set([ln, fl], { opacity: 0 }); tl.to(ln, { opacity: 1, duration: 0.2, ease: "none" }, tIn + 0.2); tl.to(fl, { opacity: 1, duration: 0.45, ease: "power1.inOut" }, tIn + 0.62); tl.set(ln, { opacity: 0, visibility: "hidden" }, tIn + 1.1); }
        if (first) gsap.set(ln, { visibility: "hidden" });
        tl.fromTo(mv, { scale: 1 }, { scale: 1.05, duration: Math.max(1, (tNext != null ? tNext : endT) - t0), ease: "none", immediateRender: false }, t0);
      }
      // caption box (top left) with the line; the kicker box bottom right
      var cmaxW = photo ? s.w * (L.tall ? 0.78 : 0.62) : s.w * 0.84, cmaxH = photo ? s.h * 0.42 : s.h * 0.6;
      var fs = fit(line, cmaxW - 3 * u, cmaxH - 2.4 * u, (photo ? (L.tall ? 6 : 5.6) : 8.5) * u, photo ? 3 : 5);
      fs = Math.max(fs, Math.min(4.2 * u, fs * 1.0));
      if (line) {
        var cb = div(pg, { left: px(photo ? s.x - bw / 2 : s.x + (s.w - cmaxW) / 2), top: px(photo ? s.y - bw / 2 : s.y + (s.h - cmaxH) / 2), maxWidth: px(cmaxW), padding: px(1.1 * u) + " " + px(1.5 * u), background: P.caption, border: px(bw) + " solid " + P.line, zIndex: 6, boxSizing: "border-box", fontSize: px(fs), color: P.line }, "clairline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span");
          sp.textContent = em ? seg.slice(1, -1) : seg;
          if (em) { sp.style.fontWeight = "900"; sp.style.boxShadow = "inset 0 -0.34em 0 " + mixH(P.caption, P.kicker, 0.9); }
          cb.appendChild(sp);
        });
        for (var tries = 0; tries < 10 && cb.offsetHeight > cmaxH && fs > 3 * u; tries++) { fs *= 0.92; cb.style.fontSize = px(fs); }
        if (!photo) { cb.style.left = px(s.x + (s.w - cb.offsetWidth) / 2); cb.style.top = px(s.y + (s.h - cb.offsetHeight) / 2); }
        if (!first) { gsap.set(cb, { clipPath: "inset(0 100% 0 0)" }); tl.to(cb, { clipPath: "inset(0 0% 0 0)", duration: 0.34, ease: "power2.out" }, tIn + (photo ? 0.5 : 0.3)); }
      }
      if (kick) {
        var kb = div(pg, { left: 0, top: 0, padding: px(0.6 * u) + " " + px(1.2 * u), background: P.kicker, border: px(bw) + " solid " + P.line, zIndex: 6, fontSize: px(2.9 * u), color: P.line, boxSizing: "border-box" }, "clairkick");
        kb.textContent = kick;
        kb.style.left = px(s.x + s.w - kb.offsetWidth + bw / 2); kb.style.top = px(s.y + s.h - kb.offsetHeight + bw / 2);
        if (!first) { gsap.set(kb, { opacity: 0 }); tl.to(kb, { opacity: 1, duration: 0.25, ease: "none" }, tIn + 0.9); }
      }
      if (!first) gsap.set(pnl, { opacity: 0 }), tl.set(pnl, { opacity: 1 }, tIn + 0.15);
      // two panels later this one is off screen: stop filtering it (render cost)
      var gone = shown[k + 2] !== undefined ? B[shown[k + 2]].start + 0.4 : null;
      if (gone != null) tl.set(pnl, { visibility: "hidden" }, gone);
    });
  }

  G.PulseClair = { build: build, palette: palette, layout: layout, slot: slot, cameraY: cameraY, fit: fit, filters: filters };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseClair;
})(typeof window !== "undefined" ? window : globalThis);
