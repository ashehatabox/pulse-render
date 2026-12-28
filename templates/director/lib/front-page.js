/*
 * Pulse Look part "press" (Video styles plan section 6.3 framing devices: "period newspaper front page", taken here as a
 * whole-video grammar: the spinning-front-page montage; ideas only, every layout ours).
 *
 * data.lookWorld = "press" (set by a Look's `world: "press"`, e.g. look.front-page). Every beat is one front page of the
 * brand's own paper on newsprint, over a dark table: the masthead is the brand's name (never a real paper's name), a
 * dateline strip carries only the running issue number ("No. 01") and the brand's web address (no dates, no prices),
 * the headline is the beat's line in the brand's head font, set big and tight, the photo is printed as a black halftone
 * with a thin rule and the kicker as its caption, and the rest of the page is columns of grey type bars (never words:
 * no invented news). The emphasis word gets an editor's mark: an accent pencil loop drawn round it after the page lands.
 * Between beats the next page SPINS in from the middle (two and a half turns, scale 0.04 -> 1, power3.out) over the
 * last one, lands a little askew and settles; the old page darkens under it. Pages push in slowly while held.
 * Statements: the headline takes the photo's place too. Frame 0 is the first front page complete. 9:16: masthead,
 * headline and caption sit inside the 288-1248 px band. Deterministic: seeded bars, the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function rng(seed) {
    var s = (seed * 2654435761 + 1013904223) >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  /** Newsprint, ink, table and the editor's pencil from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(mixH(light, "#ebe5d6", 0.6), dark, 0.03);
    var ink = mixH(dark, "#111111", 0.7);
    var pencil = a;
    for (var i = 0; i < 6 && (lum(paper) + 0.05) / (lum(pencil) + 0.05) < 2.6; i++) pencil = mixH(pencil, "#000000", 0.18);
    return { table: mixH(dark, "#000000", 0.35), tableLit: mixH(dark, light, 0.1), paper: paper, ink: ink, grey: mixH(paper, ink, 0.24), rule: mixH(paper, ink, 0.7), pencil: pencil };
  }

  /** The page and its parts in pixels. 9:16: masthead, headline and caption inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100;
    var L = { tall: tall, wide: wide };
    if (tall) {
      L.page = { x: 0.045 * W, y: 0.14 * H, w: 0.91 * W, h: 0.75 * H };
      var x0 = L.page.x + 4.4 * u, w0 = L.page.w - 8.8 * u;
      L.mast = { x: x0, y: 0.152 * H, w: w0, h: 0.06 * H };
      L.date = { x: x0, y: 0.216 * H, w: w0, h: 0.016 * H };
      L.head = { x: x0, y: 0.24 * H, w: w0, h: 0.168 * H };
      L.pic = { x: x0, y: 0.416 * H, w: w0, h: 0.21 * H };
      L.cap = { x: x0, y: 0.63 * H, w: w0, h: 0.02 * H };
      L.cols = { x: x0, y: 0.66 * H, w: w0, h: 0.215 * H, n: 4 };
      L.stHead = { x: x0, y: 0.25 * H, w: w0, h: 0.38 * H };
    } else {
      var pw = wide ? 0.6 * W : 0.92 * W, ph = 0.92 * H;
      L.page = { x: (W - pw) / 2, y: 0.04 * H, w: pw, h: ph };
      var xa = L.page.x + 4 * u, wa = pw - 8 * u, y = L.page.y;
      L.mast = { x: xa, y: y + 0.035 * H, w: wa, h: 0.085 * H };
      L.date = { x: xa, y: y + 0.13 * H, w: wa, h: 0.034 * H };
      L.head = { x: xa, y: y + 0.17 * H, w: wa, h: 0.19 * H };
      var picW = wa * 0.6;
      L.pic = { x: xa, y: y + 0.375 * H, w: picW, h: 0.43 * H };
      L.cap = { x: xa, y: y + 0.815 * H, w: picW, h: 0.034 * H };
      L.cols = { x: xa + picW + 2.4 * u, y: y + 0.375 * H, w: wa - picW - 2.4 * u, h: 0.5 * H, n: 2 };
      L.stHead = { x: xa, y: y + 0.18 * H, w: wa, h: 0.4 * H };
    }
    return L;
  }

  /** Font size: at most `lines` lines (bold head about 0.6 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.02)));
    return best;
  }

  /** Column type bars for page k: [{x, y, w}] in a box, seeded. Pure (tests). */
  function bars(box, k, u) {
    var r = rng(37 + k * 11), out = [], gap = 2.2 * u, cw = (box.w - gap * (box.n - 1)) / box.n, lh = 1.7 * u;
    for (var c = 0; c < box.n; c++) {
      var x = box.x + c * (cw + gap), yy = box.y;
      while (yy + lh <= box.y + box.h) {
        var para = r() < 0.09;
        var w = para ? cw * (0.3 + 0.4 * r()) : cw * (0.88 + 0.12 * r());
        out.push({ x: x, y: yy, w: w, col: c });
        yy += para ? lh * 1.9 : lh;
      }
    }
    return out;
  }

  /** The issue number shown in the dateline strip. Pure (tests). */
  function issue(k) { return "No. " + (k < 9 ? "0" : "") + (k + 1); }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var P = palette(S.brand), L = layout(W, H);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "radial-gradient(ellipse at 50% 45%, " + P.tableLit + " 0%, " + P.table + " 72%)" }, "pressfx");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var name = String((S.brand && S.brand.name) || "").trim() || "The Daily";
    var url = String((S.brand && S.brand.url) || "").trim();
    var cxp = L.page.x + L.page.w / 2, cyp = L.page.y + L.page.h / 2;
    var pages = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var wrap = div(host, { left: px(L.page.x), top: px(L.page.y), width: px(L.page.w), height: px(L.page.h), zIndex: 2 + k, transformOrigin: "50% 50%" });
      var pg = div(wrap, { left: 0, top: 0, width: "100%", height: "100%", background: P.paper, boxShadow: "0 " + px(1.4 * u) + " " + px(4 * u) + " rgba(0,0,0,0.5)", overflow: "hidden" });
      pg.setAttribute("data-why", "one front page of the brand's own paper per beat; the next spins in over it");
      var dim = div(wrap, { left: 0, top: 0, width: "100%", height: "100%", background: "#000", opacity: 0, zIndex: 9 });
      var lx = function (v) { return v - L.page.x; }, ly = function (v) { return v - L.page.y; };
      // masthead
      var mfs = Math.min(L.mast.h * 0.92, L.mast.w / (Math.max(6, name.length) * 0.54));
      var m = div(pg, { left: px(lx(L.mast.x)), top: px(ly(L.mast.y)), width: px(L.mast.w), height: px(L.mast.h), display: "flex", alignItems: "center", justifyContent: "center", fontSize: px(mfs), color: P.ink }, "pressmast");
      m.textContent = name;
      var rule = function (y, h) { div(pg, { left: px(lx(L.mast.x)), top: px(ly(y)), width: px(L.mast.w), height: px(h), background: P.rule }); };
      rule(L.date.y - 0.9 * u, 0.45 * u); rule(L.date.y - 0.3 * u, 0.15 * u); rule(L.date.y + L.date.h + 0.3 * u, 0.15 * u);
      var dl = div(pg, { left: px(lx(L.date.x)), top: px(ly(L.date.y)), width: px(L.date.w), height: px(L.date.h), display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: px(Math.min(L.date.h * 0.86, 2.9 * u)), color: P.ink }, "pressmeta");
      dl.innerHTML = "<span>" + issue(k) + "</span><span>" + esc(url) + "</span>";
      // headline
      var hb = photo ? L.head : L.stHead;
      var hfs = fit(line, hb.w, hb.h, (photo ? 11 : 14) * u, photo ? 3 : 5);
      var hd = div(pg, { left: px(lx(hb.x)), top: px(ly(hb.y)), width: px(hb.w), height: px(hb.h), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" });
      var tx = div(hd, { position: "relative", fontSize: px(hfs), color: P.ink }, "pressline");
      var emSpan = null;
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
        var s = document.createElement("span");
        s.className = "pressword";
        s.textContent = t;
        s.style.display = "inline";
        if (em && !emSpan) { emSpan = s; s.style.position = "relative"; s.style.display = "inline-block"; }
        tx.appendChild(s);
      });
      for (var tries = 0; tries < 10 && (tx.offsetHeight > hb.h || tx.scrollWidth > hb.w + 1) && hfs > 3.4 * u; tries++) { hfs *= 0.92; tx.style.fontSize = px(hfs); }
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var box = div(pg, { left: px(lx(L.pic.x)), top: px(ly(L.pic.y)), width: px(L.pic.w), height: px(L.pic.h), overflow: "hidden", isolation: "isolate", outline: "1px solid " + P.rule, background: P.paper });
        var im = div(box, { left: "-2%", top: "-2%", width: "104%", height: "104%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.22) brightness(1.14)", mixBlendMode: "multiply", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        div(box, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: "radial-gradient(circle, rgba(0,0,0,0) 0 34%, " + P.paper + " 66%)", backgroundSize: px(0.62 * u) + " " + px(0.62 * u), mixBlendMode: "lighten", opacity: 0.6 });
        gsap.set(im, { scale: 1 });
        tl.to(im, { scale: 1.06, duration: Math.max(1, (tNext != null ? tNext : endT) - t0), ease: "none" }, t0);
        if (kick) {
          var cp = div(pg, { left: px(lx(L.cap.x)), top: px(ly(L.cap.y)), width: px(L.cap.w), height: px(L.cap.h), fontSize: px(Math.min(L.cap.h * 0.86, 2.7 * u)), color: P.ink, display: "flex", alignItems: "center" }, "presscap");
          cp.textContent = kick;
        }
        var cl = bars(L.cols, k, u), svg = '<svg width="' + L.page.w.toFixed(0) + '" height="' + L.page.h.toFixed(0) + '" style="position:absolute;left:0;top:0">';
        cl.forEach(function (q) { svg += '<rect x="' + lx(q.x).toFixed(1) + '" y="' + ly(q.y).toFixed(1) + '" width="' + q.w.toFixed(1) + '" height="' + (0.62 * u).toFixed(1) + '" fill="' + P.grey + '"/>'; });
        var gap = 2.2 * u, cw = (L.cols.w - gap * (L.cols.n - 1)) / L.cols.n;
        for (var c = 1; c < L.cols.n; c++) { var rx = lx(L.cols.x + c * (cw + gap) - gap / 2); svg += '<rect x="' + rx.toFixed(1) + '" y="' + ly(L.cols.y).toFixed(1) + '" width="1" height="' + L.cols.h.toFixed(1) + '" fill="' + P.rule + '" opacity="0.5"/>'; }
        pg.insertAdjacentHTML("beforeend", svg + "</svg>");
      } else {
        if (kick) { var sk = div(pg, { left: px(lx(hb.x)), top: px(ly(hb.y) + 0.6 * u), width: px(hb.w), textAlign: "center", fontSize: px(2.7 * u), color: P.ink }, "presscap"); sk.textContent = kick; }
        var sb = bars({ x: L.cols.x, y: hb.y + hb.h + 2 * u, w: L.cols.w, h: Math.max(4 * u, L.page.y + L.page.h - (hb.y + hb.h) - 6 * u), n: L.tall ? 4 : 3 }, k, u), sv = '<svg width="' + L.page.w.toFixed(0) + '" height="' + L.page.h.toFixed(0) + '" style="position:absolute;left:0;top:0">';
        if (!L.tall) sb = bars({ x: L.mast.x, y: hb.y + hb.h + 2 * u, w: L.mast.w, h: Math.max(4 * u, L.page.y + L.page.h - (hb.y + hb.h) - 6 * u), n: 3 }, k, u);
        sb.forEach(function (q) { sv += '<rect x="' + lx(q.x).toFixed(1) + '" y="' + ly(q.y).toFixed(1) + '" width="' + q.w.toFixed(1) + '" height="' + (0.62 * u).toFixed(1) + '" fill="' + P.grey + '"/>'; });
        pg.insertAdjacentHTML("beforeend", sv + "</svg>");
      }
      // the editor's pencil loop round the emphasis word
      if (emSpan) {
        var ew = emSpan.offsetWidth, eh = emSpan.offsetHeight;
        if (ew > 0 && eh > 0) {
          var rx2 = ew / 2 + 0.12 * hfs, ry2 = eh / 2 + 0.02 * hfs, C = Math.PI * (3 * (rx2 + ry2) - Math.sqrt((3 * rx2 + ry2) * (rx2 + 3 * ry2)));
          emSpan.insertAdjacentHTML("beforeend", '<svg width="' + (2 * rx2 + 20).toFixed(1) + '" height="' + (2 * ry2 + 20).toFixed(1) + '" style="position:absolute;left:' + (ew / 2 - rx2 - 10).toFixed(1) + "px;top:" + (eh / 2 - ry2 - 10).toFixed(1) + 'px;overflow:visible;pointer-events:none"><ellipse cx="' + (rx2 + 10).toFixed(1) + '" cy="' + (ry2 + 10).toFixed(1) + '" rx="' + rx2.toFixed(1) + '" ry="' + ry2.toFixed(1) + '" transform="rotate(-4 ' + (rx2 + 10).toFixed(1) + " " + (ry2 + 10).toFixed(1) + ')" fill="none" stroke="' + P.pencil + '" stroke-width="' + Math.max(3, 0.07 * hfs).toFixed(1) + '" stroke-linecap="round" stroke-dasharray="' + (C * 1.08).toFixed(1) + '" stroke-dashoffset="' + (C * 1.08).toFixed(1) + '"/></svg>');
          var ell = emSpan.querySelector("ellipse");
          if (k === 0) gsap.set(ell, { attr: { "stroke-dashoffset": 0 } });
          else tl.to(ell, { attr: { "stroke-dashoffset": 0 }, duration: 0.5, ease: "power2.inOut" }, t0 + 0.55);
        }
      }
      // spin in, settle askew, push in slowly
      var lean = k % 2 ? 1.1 : -0.9;
      if (k === 0) gsap.set(wrap, { rotation: lean, scale: 1 });
      else {
        gsap.set(wrap, { opacity: 0, rotation: -900 + lean, scale: 0.04 });
        tl.set(wrap, { opacity: 1 }, t0 - 0.45);
        tl.to(wrap, { rotation: lean, scale: 1.015, duration: 0.85, ease: "power3.out" }, t0 - 0.45);
      }
      tl.to(wrap, { scale: 1.06, duration: Math.max(0.6, (tNext != null ? tNext - 0.45 : endT) - (t0 + 0.4)), ease: "none" }, k === 0 ? 0 : t0 + 0.4);
      if (tNext != null) {
        tl.to(dim, { opacity: 0.55, duration: 0.7, ease: "power1.in" }, tNext - 0.45);
        tl.set(wrap, { opacity: 0 }, tNext + 0.42);
      }
      pages.push(wrap);
    });
  }

  G.PulsePress = { build: build, palette: palette, layout: layout, fit: fit, bars: bars, issue: issue };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePress;
})(typeof window !== "undefined" ? window : globalThis);
