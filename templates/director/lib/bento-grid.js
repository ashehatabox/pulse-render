/*
 * Pulse Look part "bento" (Video styles plan section 6.3 "3D and layout Looks": Bento grid; several pieces playing at
 * once as one tidy grid of rounded tiles; ideas only, every layout ours).
 *
 * data.lookWorld = "bento" (set by a Look's `world: "bento"`, e.g. look.bento-grid). The whole video is ONE grid of
 * rounded tiles on a light brand-tinted ground in #fx (z 6) that never cuts: it REFLOWS. Every photo has its own tile
 * and keeps it for the whole video; at each beat the grid re-arranges (one of four arrangements in turn): the beat's
 * photo grows into the hero tile while the one before shrinks into a side tile and the next one waits in a small tile,
 * the dark text tile moves to its new place and its words rise in, and the accent tile shows the beat's running
 * number. Tiles glide and resize together (clip-path inset tweens, expo.inOut 0.7 s), photos re-frame inside their
 * tiles and push slowly; tiles a layout doesn't use fold into their centre. Statements: the text tile takes the hero
 * place. Equal gutters, one radius, no borders or shadows. Figures: only the running number. Frame 0 is the first
 * arrangement complete. Deterministic: the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

  /** Ground, tile and type colours from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(mixH(light, "#ffffff", 0.25), dark, 0.07);
    return { paper: paper, tile: mixH(light, "#ffffff", 0.5), dark: dark, light: mixH(light, "#ffffff", 0.3), accent: a, onAccent: lum(a) > 0.36 ? mixH(dark, "#000000", 0.15) : "#ffffff", em: lum(a) < 0.12 ? mixH(a, "#ffffff", 0.45) : a };
  }

  // Arrangements in grid cells [col, row, colspan, rowspan]. Tall: 6 x 10; square / wide: 8 x 6.
  var TALL = [
    { txt: [0, 0, 6, 2], hero: [0, 2, 4, 5], s1: [4, 2, 2, 3], acc: [4, 5, 2, 2], s2: [0, 7, 6, 3] },
    { hero: [0, 0, 6, 4], txt: [0, 4, 4, 3], acc: [4, 4, 2, 3], s1: [0, 7, 3, 3], s2: [3, 7, 3, 3] },
    { txt: [0, 0, 4, 3], acc: [4, 0, 2, 3], hero: [0, 3, 6, 4], s1: [0, 7, 2, 3], s2: [2, 7, 4, 3] },
    { s1: [0, 0, 2, 3], txt: [2, 0, 4, 3], hero: [0, 3, 6, 4], s2: [0, 7, 4, 3], acc: [4, 7, 2, 3] },
  ];
  var TALL_ST = { txt: [0, 0, 6, 5], s1: [0, 5, 3, 2], acc: [3, 5, 3, 2], s2: [0, 7, 6, 3] };
  var SQ = [
    { txt: [0, 0, 5, 2], acc: [5, 0, 3, 2], hero: [0, 2, 5, 4], s1: [5, 2, 3, 2], s2: [5, 4, 3, 2] },
    { hero: [0, 0, 5, 4], s1: [5, 0, 3, 2], acc: [5, 2, 3, 2], txt: [0, 4, 5, 2], s2: [5, 4, 3, 2] },
    { acc: [0, 0, 3, 2], s1: [0, 2, 3, 2], s2: [0, 4, 3, 2], hero: [3, 0, 5, 4], txt: [3, 4, 5, 2] },
    { txt: [0, 0, 8, 2], hero: [0, 2, 4, 4], s1: [4, 2, 4, 2], s2: [4, 4, 2, 2], acc: [6, 4, 2, 2] },
  ];
  var SQ_ST = { txt: [0, 0, 5, 4], s1: [5, 0, 3, 2], acc: [5, 2, 3, 4], s2: [0, 4, 5, 2] };

  /** The grid box and cell size. 9:16: rows 0-6 end inside the 288-1248 px band. Pure (tests). */
  function grid(W, H) {
    var u = Math.min(W, H) / 100, gut = 1.8 * u, tall = W < H * 0.9;
    var x0 = tall ? 5 * u : 4 * u, y0 = tall ? 0.15 * H : 4 * u, x1 = W - x0, y1 = tall ? 0.86 * H : H - 4 * u;
    var cols = tall ? 6 : 8, rows = tall ? 10 : 6;
    return { x0: x0, y0: y0, cw: (x1 - x0 + gut) / cols, ch: (y1 - y0 + gut) / rows, gut: gut, tall: tall, cols: cols, rows: rows };
  }

  /** One arrangement in pixels for beat k (statement or photo). Pure (tests). */
  function arrangement(W, H, k, statement) {
    var g = grid(W, H), set = statement ? (g.tall ? TALL_ST : SQ_ST) : (g.tall ? TALL : SQ)[k % 4], out = {};
    Object.keys(set).forEach(function (n) {
      var c = set[n];
      out[n] = { x: g.x0 + c[0] * g.cw, y: g.y0 + c[1] * g.ch, w: c[2] * g.cw - g.gut, h: c[3] * g.ch - g.gut };
    });
    return out;
  }

  /** Which photo fills which tile at shown beat k: hero = this beat's photo, s1 = the one before (or after), s2 = the next. Pure (tests). */
  function cast(k, photoAt, nPhotos) {
    // photoAt: index into the photo list for shown beat k (or -1 for a statement)
    var cur = photoAt[k], ref = cur >= 0 ? cur : (function () { for (var j = k; j >= 0; j--) if (photoAt[j] >= 0) return photoAt[j]; return 0; })();
    var out = {};
    if (nPhotos < 1) return out;
    if (cur >= 0) out.hero = cur;
    var used = cur >= 0 ? [cur] : [];
    var pick = function (cands) { for (var j = 0; j < cands.length; j++) { var c = ((cands[j] % nPhotos) + nPhotos) % nPhotos; if (used.indexOf(c) < 0) { used.push(c); return c; } } return -1; };
    var s1 = pick(cur >= 0 ? [cur - 1, cur + 1] : [ref, ref + 1]);
    if (s1 >= 0) out.s1 = s1;
    var s2 = pick(cur >= 0 ? [cur + 1, cur + 2, cur - 2] : [ref + 1, ref + 2, ref - 1]);
    if (s2 >= 0) out.s2 = s2;
    return out;
  }

  /** Font size: at most `lines` lines (bold head ≈ 0.6 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    var best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.58), h / (n * 1.12)));
    return best;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var P = palette(S.brand), RAD = 3.4 * u;
    var host = document.createElement("div");
    host.className = "bentofx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.paper });
    el("fx").appendChild(host);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var total = Math.max(1, endT + 0.5);
    // the photo list (one tile each): photo beats in order, then other beats' photos for statements' side tiles
    var photos = [], photoAt = [];
    shown.forEach(function (i) {
      if (isPhoto(i)) { photoAt.push(photos.length); photos.push(i); } else photoAt.push(-1);
    });
    if (!photos.length) B.forEach(function (b, i) { if (photos.length < 3 && i !== o.endIdx && b && b.visual !== "end" && el("bi" + i) && el("bi" + i).tagName === "IMG") photos.push(i); });
    var ins = function (r) { return "inset(" + px(r.y) + " " + px(W - r.x - r.w) + " " + px(H - r.y - r.h) + " " + px(r.x) + " round " + px(RAD) + ")"; };
    // per tile: rect per shown beat (or null)
    var arr = shown.map(function (i, k) { return arrangement(W, H, k, photoAt[k] < 0); });
    var tiles = [];
    photos.forEach(function (bi, p) {
      var b = B[bi], fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var t = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 });
      var mover = div(t, { left: 0, top: 0, width: px(W), height: px(H), transformOrigin: "0 0" });
      var push = div(mover, { left: 0, top: 0, width: px(W), height: px(H), backgroundImage: 'url("' + el("bi" + bi).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
      if (o.paint) o.paint(push);
      t.setAttribute("data-why", "this photo's own tile: it grows into the hero place on its beat and shrinks aside after; slow push inside the tile");
      tl.fromTo(push, { scale: 1 }, { scale: 1.07, duration: total, ease: "none", immediateRender: true }, 0);
      tiles.push({ el: t, mover: mover, rects: shown.map(function (_, k) { var c = cast(k, photoAt, photos.length); var slot = ["hero", "s1", "s2"].filter(function (n) { return c[n] === p; })[0]; return slot && arr[k][slot] ? arr[k][slot] : null; }) });
    });
    var fitPose = function (r) { var s = Math.max(r.w / W, r.h / H) * 1.04; return { x: r.x + r.w / 2 - (W * s) / 2, y: r.y + r.h / 2 - (H * s) / 2, scale: s }; };
    // text tile (dark) and accent tile (running number)
    var txtT = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4, background: P.dark });
    var accT = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4, background: P.accent });
    tiles.push({ el: txtT, rects: arr.map(function (a) { return a.txt || null; }) });
    tiles.push({ el: accT, rects: arr.map(function (a) { return a.acc || null; }) });
    var kept = function (rects, k) { for (var j = k; j >= 0; j--) if (rects[j]) return rects[j]; for (var m = k; m < rects.length; m++) if (rects[m]) return rects[m]; return null; };
    var shutR = function (r) { return { x: r.x + r.w / 2 - 1, y: r.y + r.h / 2 - 1, w: 2, h: 2 }; };
    var same = function (a, b) { return Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5; };
    tiles.forEach(function (T) {
      var r0 = T.rects[0], any = kept(T.rects, 0);
      if (!any) { gsap.set(T.el, { opacity: 0 }); return; }
      // one rect proxy per tile drives its clip and its photo's cover pose together
      var st = Object.assign({}, r0 || shutR(any));
      var apply = function () {
        T.el.style.clipPath = ins(st);
        if (T.mover) { var f = fitPose(st.w > 4 ? st : { x: st.x - 40, y: st.y - 40, w: 80, h: 80 }); gsap.set(T.mover, f); }
      };
      apply();
      if (!r0) T.el.style.opacity = 0;
      if (T.mover && !r0) gsap.set(T.mover, fitPose(any));
      for (var k = 1; k < shown.length; k++) {
        var a = T.rects[k - 1], b = T.rects[k], t0 = B[shown[k]].start - 0.35;
        if (!a && !b) continue;
        if (a && b && same(a, b)) continue;
        var from = a ? a : shutR(b), to = b ? b : shutR(a);
        if (!a) tl.set(T.el, { opacity: 1 }, t0);
        if (!a && T.mover) tl.set(T.mover, fitPose(b), t0);
        tl.fromTo(st, Object.assign({}, from), Object.assign({ duration: 0.7, ease: "expo.inOut", immediateRender: false, onUpdate: a && b ? apply : function () { T.el.style.clipPath = ins(st); } }, to), t0);
        if (!b) tl.set(T.el, { opacity: 0 }, t0 + 0.7);
      }
    });
    // words and numbers per beat, placed in that beat's tiles
    shown.forEach(function (i, k) {
      var b = B[i], A = arr[k], st = photoAt[k] < 0;
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var on = [];
      if (A.txt && (line || kick)) {
        var R = A.txt, pad = 2.8 * u;
        var box = div(txtT, { left: px(R.x + pad), top: px(R.y + pad), width: px(R.w - 2 * pad), zIndex: 2 });
        var kfs = 2.9 * u;
        if (kick) { var kd = div(box, { position: "relative", fontSize: px(kfs), color: P.em, marginBottom: px(1.2 * u) }, "bentokick"); kd.textContent = kick; }
        var room = R.h - 2 * pad - (kick ? kfs * 1.6 : 0);
        var fs = Math.max(3.8 * u, fit(line, R.w - 2 * pad, room, (st ? 12 : 9) * u, st ? 5 : 4));
        var tx = div(box, { position: "relative", fontSize: px(fs), color: P.light }, "bentoline");
        var spans = [];
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
          txt.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = "0.26em"; return; }
            var s = document.createElement("span");
            s.className = "bentoword";
            s.textContent = w;
            if (em) s.style.color = P.em;
            tx.appendChild(s);
            spans.push(s);
          });
        });
        for (var tries = 0; tries < 8 && tx.offsetHeight > room && fs > 3.4 * u; tries++) { fs *= 0.9; tx.style.fontSize = px(fs); }
        // bottom-align the words in the tile
        var bh = box.offsetHeight || room;
        box.style.top = px(R.y + Math.max(pad, R.h - pad - bh));
        on.push(box);
        if (k > 0) { gsap.set(spans, { opacity: 0, y: fs * 0.45 }); tl.to(spans, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.045 }, t0 + 0.1); }
      }
      if (A.acc) {
        var Q = A.acc, nfs = Math.min(Q.h * 0.62, Q.w * 0.42);
        var nd = div(accT, { left: px(Q.x + 2.6 * u), top: px(Q.y + Q.h - 2.2 * u - nfs * 0.95), fontSize: px(nfs), color: P.onAccent, zIndex: 2 }, "bentonum");
        nd.textContent = (k < 9 ? "0" : "") + (k + 1);
        on.push(nd);
        if (k > 0) tl.fromTo(nd, { opacity: 0, y: nfs * 0.3 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, t0 + 0.1);
      }
      if (k > 0) on.forEach(function (e) { gsap.set(e, { opacity: 0 }); if (e.className !== "bentonum") tl.set(e, { opacity: 1 }, t0 + 0.08); });
      // leave before the next reflow
      if (shown[k + 1] !== undefined) on.forEach(function (e) { tl.to(e, { opacity: 0, duration: 0.18, ease: "power2.in" }, tNext - 0.34); });
    });
  }

  G.PulseBento = { build: build, palette: palette, grid: grid, arrangement: arrangement, cast: cast, fit: fit, TALL: TALL, SQ: SQ };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBento;
})(typeof window !== "undefined" ? window : globalThis);
