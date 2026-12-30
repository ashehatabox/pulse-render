/*
 * Pulse Look part "swiss" (Video styles plan §6.3 "Swiss" / International Typographic Style; after the general grammar
 * of 1950s-60s Swiss posters and catalogues: a visible modular grid of columns and fields, asymmetric layouts, flush-left
 * ragged-right type set large and tight, hairline rules, one signal colour, photographs cropped hard into grid fields;
 * nothing copied: no real poster, typeface, logo or layout; every part drawn by us from the brand's colours, fonts, the
 * owner's photos and words).
 *
 * data.lookWorld = "swiss" (set by a Look's `world: "swiss"`, e.g. look.swiss-grid). The whole video is ONE page on ONE
 * modular grid (six columns with gutters, twelve fields down, drawn as faint hairlines the whole time). Each beat the photo
 * stands in full colour in a hard-edged rectangle that spans whole grid fields; the line is set flush left in large tight
 * type, word by word rising out of its own field line; a signal-colour bar and a small signal square mark the reading
 * start. Every cut the photo's rectangle RE-FLOWS along the grid to the next layout (its edges travel from field line to
 * field line while the next photo takes its place), the grid lighting up for a moment as it moves. A words-only beat: the
 * line set larger across the grid with the signal colour filling one field block. Deterministic: timeline-driven only.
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

  /** Paper, ink, signal colour, grid hairline, emphasis. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d7261e"), g = hexOk(brand && brand.ground, "#111111");
    var paper = mixH("#f5f4f0", a, 0.025), ink = lum(g) < 0.08 ? mixH("#121212", g, 0.25) : "#141414";
    if (con(ink, paper) < 12) ink = "#111111";
    var signal = a; for (var q = 0; q < 8 && con(signal, paper) < 2.4; q++) signal = mixH(signal, ink, 0.18);
    var emph = a; for (var q2 = 0; q2 < 10 && con(emph, paper) < 4.5; q2++) emph = mixH(emph, ink, 0.2);
    var onSig = con("#ffffff", signal) >= con(ink, signal) ? "#ffffff" : ink;
    return { paper: paper, ink: ink, signal: signal, emph: emph, onSignal: onSig, grid: mixH(paper, ink, 0.13), gridHot: mixH(paper, signal, 0.55), kick: ink };
  }

  /** The grid: 6 columns with gutters inside the margins, 12 fields down. Returns column/field edges in px. Pure. */
  function grid(W, H) {
    var tall = W < H * 0.9, m = (tall ? 0.112 : 0.07) * W, mt = tall ? 0.04 * H : 0.07 * H, gut = 0.022 * Math.min(W, H);
    var cw = (W - 2 * m - 5 * gut) / 6, fh = (H - 2 * mt - 11 * gut) / 12, cols = [], rows = [];
    for (var i = 0; i < 6; i++) cols.push({ x0: m + i * (cw + gut), x1: m + i * (cw + gut) + cw });
    for (var j = 0; j < 12; j++) rows.push({ y0: mt + j * (fh + gut), y1: mt + j * (fh + gut) + fh });
    return { tall: tall, m: m, mt: mt, gut: gut, cols: cols, rows: rows };
  }

  /** A field rectangle from column c0..c1 and row r0..r1 (inclusive). */
  function field(Gd, c0, c1, r0, r1) { return { x: Gd.cols[c0].x0, y: Gd.rows[r0].y0, w: Gd.cols[c1].x1 - Gd.cols[c0].x0, h: Gd.rows[r1].y1 - Gd.rows[r0].y0 }; }

  /** Layout `k` (alternating, asymmetric): photo field, text field, kicker, signal bar and square. 9:16 words inside 288-1248 px. Pure (tests). */
  function layout(W, H, k, photo, caps) {
    var Gd = grid(W, H), u = Math.min(W, H) / 100, L = { tall: Gd.tall, u: u, grid: Gd };
    if (Gd.tall) {
      // the words always in fields 3-6 (≈ 15-55% down); the photo above-right or below
      L.kick = { x: Gd.cols[0].x0, y: Math.max(0.155 * H, Gd.rows[2].y0), w: Gd.cols[5].x1 - Gd.cols[0].x0, h: 0.028 * H };
      L.text = { x: Gd.cols[0].x0, y: L.kick.y + L.kick.h + 0.012 * H, w: Gd.cols[5].x1 - Gd.cols[0].x0, h: Gd.rows[5].y1 - (L.kick.y + L.kick.h + 0.012 * H) };
      var v = k % 3;
      L.pic = v === 0 ? field(Gd, 1, 5, 6, 11) : v === 1 ? field(Gd, 0, 3, 6, 11) : field(Gd, 2, 5, 6, 10);
      L.bar = v === 1 ? field(Gd, 4, 5, 6, 6) : field(Gd, 0, 0, 6, 8);
      L.sq = v === 2 ? field(Gd, 0, 0, 11, 11) : { x: Gd.cols[5].x1 - 2.6 * u, y: Gd.rows[0].y0, w: 2.6 * u, h: 2.6 * u };
      if (!photo) { L.text = { x: Gd.cols[0].x0, y: L.kick.y + L.kick.h + 0.012 * H, w: Gd.cols[5].x1 - Gd.cols[0].x0, h: (caps && H > 1.5 * W ? 0.53 : 0.64) * H - (L.kick.y + L.kick.h + 0.012 * H) }; L.pic = field(Gd, 3, 5, 9, 11); }
    } else {
      var left = k % 2 === 0;
      L.pic = left ? field(Gd, 3, 5, 0, 11) : field(Gd, 0, 2, 0, 11);
      var tx0 = left ? 0 : 3;
      L.kick = { x: Gd.cols[tx0].x0, y: Gd.rows[1].y0, w: Gd.cols[tx0 + 2].x1 - Gd.cols[tx0].x0, h: 0.05 * H };
      L.text = { x: Gd.cols[tx0].x0, y: Gd.rows[2].y0, w: Gd.cols[tx0 + 2].x1 - Gd.cols[tx0].x0, h: Gd.rows[9].y1 - Gd.rows[2].y0 };
      L.bar = field(Gd, tx0, tx0, 10, 10); L.sq = { x: Gd.cols[tx0 + 2].x1 - 2.6 * u, y: Gd.rows[11].y1 - 2.6 * u, w: 2.6 * u, h: 2.6 * u };
      if (!photo) { L.kick.x = Gd.cols[0].x0; L.kick.w = Gd.cols[5].x1 - Gd.cols[0].x0; L.text = { x: Gd.cols[0].x0, y: Gd.rows[2].y0, w: Gd.cols[4].x1 - Gd.cols[0].x0, h: Gd.rows[8].y1 - Gd.rows[2].y0 }; L.pic = field(Gd, 4, 5, 9, 11); }
    }
    return L;
  }

  /** inset() string that shows only rect r of a W×H frame. Pure (tests). */
  function insetOf(r, W, H) { return "inset(" + px(r.y) + " " + px(W - r.x - r.w) + " " + px(H - r.y - r.h) + " " + px(r.x) + ")"; }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), Gd = grid(W, H), u = Math.min(W, H) / 100;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "swissx");
    host.setAttribute("data-why", "the whole video one page on one modular grid: photos cropped into grid fields, the line set flush left, every cut a re-flow along the grid");
    // the grid itself, always faintly there; it lights up while a field moves
    var mk = function (col) {
      var s = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0">';
      Gd.cols.forEach(function (c) { s += '<path d="M' + c.x0.toFixed(1) + " 0 V" + H + " M" + c.x1.toFixed(1) + " 0 V" + H + '" stroke="' + col + '" stroke-width="' + Math.max(1, 0.12 * u).toFixed(2) + '"/>'; });
      Gd.rows.forEach(function (r) { s += '<path d="M0 ' + r.y0.toFixed(1) + " H" + W + '" stroke="' + col + '" stroke-width="' + Math.max(1, 0.09 * u).toFixed(2) + '"/>'; });
      return s + "</svg>";
    };
    var gr = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1 }); gr.innerHTML = mk(P.grid);
    var hot = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, opacity: 0 }); hot.innerHTML = mk(P.gridHot);
    gr.setAttribute("data-why", "the modular grid is the Look's subject: everything on the page snaps to its columns and fields");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    var prevRect = null, prevPic = null;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, k, photo, o.caps), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt, tIn = k === 0 ? 0 : t0 - 0.35;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var pane = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 + k, visibility: k === 0 ? "visible" : "hidden" });
      if (k > 0) tl.set(pane, { visibility: "visible" }, tIn);
      // the field: a full-frame window clipped to whole grid fields; photo or a block of signal colour
      var win = div(pane, { left: 0, top: 0, width: px(W), height: px(H), overflow: "hidden" });
      var rect = L.pic, from = prevRect || rect, cur = { x: from.x, y: from.y, w: from.w, h: from.h };
      var setClip = function () { win.style.clipPath = insetOf(cur, W, H); };
      setClip();
      // while the field re-flows, the photo stays cover-fitted and centred in the moving field (then rests in its own)
      var fitMover = function () { if (!mover) return; var sc = Math.max(cur.w / rect.w, cur.h / rect.h); gsap.set(mover, { scale: sc, x: cur.x + (cur.w - rect.w * sc) / 2 - rect.x, y: cur.y + (cur.h - rect.h * sc) / 2 - rect.y }); };
      var inner, mover = null;
      if (photo) {
        var src = el("bi" + i).getAttribute("src"), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        // the photo cover-fitted to its own field (not the frame), so the crop is the field's crop
        mover = div(win, { left: px(rect.x), top: px(rect.y), width: px(rect.w), height: px(rect.h), transformOrigin: "0 0" });
        inner = div(mover, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", backgroundColor: P.grid });
        fitMover();
        inner.setAttribute("data-why", "the photo in full colour, cropped hard into whole grid fields — the Swiss poster's objective picture");
        tl.fromTo(inner, { scale: 1.0 }, { scale: 1.05, duration: tEnd - t0 + 0.7, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else {
        inner = div(win, { left: px(rect.x), top: px(rect.y), width: px(rect.w), height: px(rect.h), background: P.signal });
        inner.setAttribute("data-why", "a words-only beat: the signal colour fills one block of fields, sliding a field along so the page never stands still");
        tl.fromTo(inner, { x: 0 }, { x: -Gd.cols[0].x1 + Gd.cols[0].x0 - Gd.gut, duration: tEnd - t0, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      if (k > 0) {
        // the re-flow: the new field starts where the last one stood (the new picture fading up in place), then its
        // edges travel along the grid lines to their new fields; the grid lights while it moves
        tl.fromTo(inner, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.out", immediateRender: false }, tIn);
        var pr = { p: 0 };
        tl.fromTo(pr, { p: 0 }, { p: 1, duration: 0.5, ease: "power3.inOut", immediateRender: false, onUpdate: function () { var p = pr.p; cur.x = from.x + (rect.x - from.x) * p; cur.y = from.y + (rect.y - from.y) * p; cur.w = from.w + (rect.w - from.w) * p; cur.h = from.h + (rect.h - from.h) * p; setClip(); fitMover(); } }, tIn + 0.25);
        tl.fromTo(hot, { opacity: 0 }, { opacity: 0.9, duration: 0.25, ease: "sine.out", immediateRender: false }, tIn + 0.2);
        tl.to(hot, { opacity: 0, duration: 0.5, ease: "sine.in" }, tIn + 0.6);
        win.setAttribute("data-why", "every cut the picture field re-flows along the grid to the next asymmetric layout: the cut is a change of layout, not a wipe");
      }
      if (prevPic) tl.set(prevPic, { visibility: "hidden" }, tIn + 0.3);
      prevRect = rect; prevPic = pane;
      // signal bar and square
      var bar = div(pane, { left: px(L.bar.x), top: px(L.bar.y), width: px(L.bar.w), height: px(Math.min(L.bar.h, 1.4 * u)), background: P.signal, transformOrigin: "0 50%" });
      bar.setAttribute("data-why", "one signal-colour rule marks where the eye starts on the page");
      var sq = div(pane, { left: px(L.sq.x), top: px(L.sq.y), width: px(L.sq.w), height: px(Math.min(L.sq.h, L.sq.w)), background: P.signal });
      tl.fromTo(bar, { scaleX: k === 0 ? 1 : 0 }, { scaleX: 1, duration: 0.5, ease: "power3.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.1);
      tl.fromTo(sq, { scale: k === 0 ? 1 : 0 }, { scale: 1, duration: 0.35, ease: "power3.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.3);
      // kicker: small, spaced, with a hairline above
      var kb = null;
      if (kick) {
        kb = div(pane, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "flex-end", color: P.kick, fontSize: px(Math.max(30, Math.min(L.kick.h * 0.78, 3.3 * u))), borderTop: px(Math.max(2, 0.22 * u)) + " solid " + P.ink, paddingTop: px(0.6 * u), boxSizing: "border-box" }, "swisskick");
        kb.textContent = kick; for (var n2 = 0; n2 < 12 && kb.scrollWidth > L.kick.w + 1; n2++) kb.style.fontSize = px(Math.max(30, parseFloat(kb.style.fontSize) * 0.9));
        if (k > 0) tl.fromTo(kb, { opacity: 0, x: -2 * u }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out", immediateRender: false }, t0 + 0.25);
      }
      // the line: flush left, ragged right, large and tight; each word rises out of its own line
      if (line) {
        var tx = div(pane, { left: px(L.text.x), top: px(L.text.y), width: px(L.text.w), color: P.ink }, "swissline");
        var fs = (photo ? (L.tall ? 12 : 9) : (L.tall ? 14 : 11)) * u; tx.style.fontSize = px(fs);
        var words = [];
        // a comma or quote mark written against the marked word belongs to it, or it stands alone ("Thursday ,") and can open the next row
        line.replace(/([^\s*]*)\*([^*]+)\*([^\s*]*)/g, "*$1$2$3*").split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; var em = /^\*[^*]+\*$/.test(seg); (em ? seg.slice(1, -1) : seg).split(/\s+/).forEach(function (w) { if (w) words.push({ w: w, em: em }); }); });
        var spans = words.map(function (wd, j) {
          var m = document.createElement("span"); Object.assign(m.style, { display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.12em", marginBottom: "-0.12em", marginRight: "0.24em", whiteSpace: "nowrap" });
          var s = document.createElement("span"); s.textContent = wd.w; Object.assign(s.style, { display: "inline-block" }); if (wd.em) s.style.color = P.emph;
          m.appendChild(s); tx.appendChild(m); return s;
        });
        var fits = function () { return tx.offsetHeight <= L.text.h && spans.every(function (s) { return s.parentNode.offsetWidth <= L.text.w + 1; }); };
        for (var t3 = 0; t3 < 24 && !fits() && fs > 4.2 * u; t3++) { fs *= 0.93; tx.style.fontSize = px(fs); }
        // a line that runs down to the bar takes the bar with it, or it strikes through the last row
        var foot = L.text.y + tx.offsetHeight + (photo ? 0.8 : 1.8) * u; // a card's letters are larger, and so are their tails
        if (L.bar.y > L.text.y && L.bar.y < foot && L.bar.x < L.text.x + L.text.w && L.bar.x + L.bar.w > L.text.x) bar.style.top = px(foot);
        if (k > 0) { tl.set(tx, { visibility: "hidden" }, tIn); tl.set(tx, { visibility: "visible" }, t0 + 0.28); }
        if (tNext != null) tl.set(tx, { visibility: "hidden" }, tNext - 0.1);
        tx.setAttribute("data-why", "the line is the picture's equal: set large, flush left, ragged right, each word rising out of its field line");
        if (k > 0) spans.forEach(function (s, j) { tl.fromTo(s, { yPercent: 105 }, { yPercent: 0, duration: 0.5, ease: "power3.out", immediateRender: false }, t0 + 0.3 + j * 0.06); tl.set(s, { yPercent: 105 }, tIn); });
        if (tNext != null) spans.forEach(function (s, j) { tl.to(s, { yPercent: -105, duration: 0.28, ease: "power2.in", immediateRender: false }, tNext - 0.62 + j * 0.02); });
        else tl.to(tx, { opacity: 0, duration: 0.3, ease: "power2.in", immediateRender: false }, lastAt - 0.6);
      }
      if (k > 0 && kb) { tl.set(kb, { visibility: "hidden" }, tIn); tl.set(kb, { visibility: "visible" }, t0 + 0.25); }
      if (tNext != null && kb) tl.set(kb, { visibility: "hidden" }, tNext - 0.3);
      if (tNext != null && kb) tl.to(kb, { opacity: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tNext - 0.6);
      if (tNext != null) { tl.to([bar], { scaleX: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tNext - 0.55); tl.to(sq, { scale: 0, duration: 0.25, ease: "power2.in", immediateRender: false }, tNext - 0.55); }
      if (tNext == null) tl.set(pane, { visibility: "hidden" }, lastAt);
    });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseSwiss = { build: build, palette: palette, grid: grid, layout: layout, insetOf: insetOf };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSwiss;
})(typeof window !== "undefined" ? window : globalThis);
