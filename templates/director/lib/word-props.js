/*
 * Pulse Look part "props" (Video styles plan §6.3 "Word props 3D"; after the general grammar of tabletop type set-ups where
 * the words are solid objects: thick block letters standing on a table, lit from one side, dropped in with weight and
 * knocked over at the end; nothing copied: no real set, sign, typeface or photograph; every part drawn by us from the brand's
 * colours, fonts, the owner's photos and words).
 *
 * data.lookWorld = "props" (set by a Look's `world: "props"`, e.g. look.word-props). The whole video is ONE tabletop set
 * (#fx z 6): a dark wall in the brand colour, lit by one window light from the upper left, a table across the lower part.
 * Each photo hangs on the wall as a framed print (shadow down-right, from the same light). The line is made of SOLID WORDS:
 * each word a thick block (the head font, a cream face, a side extruded down-right in the brand colour, a contact shadow),
 * the emphasis word's face in the brand colour; the words stand on the table, rows stacked on each other like blocks. Each
 * word is DROPPED in one after another and lands with weight (a squash, a settle). Every cut the words TOPPLE backwards
 * off the table one by one, and the camera pans along the wall to the next print. A words-only beat: bigger words alone on
 * the table. Deterministic: timeline-driven only.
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

  /** Wall, table, letter faces and sides. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b");
    var wall = mixH(a, "#141110", 0.8), wallLit = mixH(a, "#3a3029", 0.62), table = mixH(a, "#2b2219", 0.6), tableEdge = mixH(a, "#0c0907", 0.82);
    var face = "#f8f1e4", side = mixH(a, "#000000", 0.12);
    if (lum(side) < 0.06) side = mixH(a, "#e8d9c4", 0.35);
    if (con(side, wall) < 1.5) side = mixH(a, "#ffffff", 0.15);
    var em = a; for (var q = 0; q < 20 && con(em, wall) < 4.6; q++) em = mixH(em, "#ffffff", 0.1);
    var emSide = mixH(em, "#000000", 0.55);
    return { wall: wall, wallLit: wallLit, table: table, tableEdge: tableEdge, face: face, side: side, em: em, emSide: emSide, frame: "#efe6d6", mat: "#fbf7ef", kick: a === em ? mixH(a, "#000000", 0.1) : em, kickInk: con("#141110", em) > con("#ffffff", em) ? "#141110" : "#ffffff" };
  }

  /** Where the print hangs and where the words stand (their base on the table); 9:16 words inside 288-1248 px. `caps`: a voice's captions play, and upright they start at 55% of the height, so the table stands higher and carries them. Pure (tests). */
  function layout(W, H, caps) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9 && caps) return { tall: true, u: u, print: { x: 0.13 * W, y: 0.05 * H, w: 0.74 * W, h: 0.255 * H }, table: 0.535 * H, words: { x: 0.06 * W, y: 0.345 * H, w: 0.88 * W, h: 0.19 * H }, solo: { x: 0.06 * W, y: 0.17 * H, w: 0.88 * W, h: 0.365 * H }, kick: { x: 0.08 * W, y: 0.16 * H } };
    if (W < H * 0.9) return { tall: true, u: u, print: { x: 0.13 * W, y: 0.055 * H, w: 0.74 * W, h: 0.29 * H }, table: 0.625 * H, words: { x: 0.06 * W, y: 0.4 * H, w: 0.88 * W, h: 0.21 * H }, solo: { x: 0.06 * W, y: 0.22 * H, w: 0.88 * W, h: 0.39 * H }, kick: { x: 0.08 * W, y: 0.16 * H } };
    var wide = W > H * 1.3;
    return { tall: false, u: u, print: { x: 0.06 * W, y: 0.08 * H, w: (wide ? 0.36 : 0.42) * W, h: 0.6 * H }, table: 0.74 * H, words: { x: (wide ? 0.45 : 0.51) * W, y: 0.2 * H, w: (wide ? 0.5 : 0.45) * W, h: 0.52 * H }, solo: { x: 0.08 * W, y: 0.16 * H, w: 0.84 * W, h: 0.56 * H }, kick: { x: (wide ? 0.46 : 0.52) * W, y: 0.12 * H } };
  }

  /** The extruded side as a text-shadow stack, deepest step darkest, then a soft cast shadow (light from the upper left). Pure (tests). */
  function extrude(depthPx, side, steps) {
    steps = steps || 12; var out = [];
    for (var s = 1; s <= steps; s++) { var d = depthPx * s / steps; out.push(px(d * 0.7) + " " + px(d) + " 0 " + mixH(side, "#000000", 0.25 * s / steps)); }
    out.push(px(depthPx * 0.9) + " " + px(depthPx * 1.5) + " " + px(depthPx * 0.9) + " rgba(0,0,0,0.45)");
    return out.join(", ");
  }

  /** A word's drop: 0 = held above, 1 = landed; a squash between. Pure (tests): the land frame squashes, the rest settle. */
  function squash(p) { if (p < 0.6) return 1; if (p < 0.75) return 1 - (p - 0.6) / 0.15 * 0.16; return 0.84 + Math.min(1, (p - 0.75) / 0.25) * 0.16; }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var caps = (!o.data || o.data.captions !== false) && !!(S.audio && S.audio.groups && S.audio.groups.length);
    var W = S.width, H = S.height, P = palette(S.brand), L = layout(W, H, caps), u = L.u;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.wall }, "propsx");
    host.setAttribute("data-why", "one tabletop set: the words are solid blocks standing on a table, the photos framed prints on the wall");
    // the window light from the upper left: the only light, which is why every side and shadow falls down-right
    div(host, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 1, background: "radial-gradient(ellipse 85% 70% at 18% 12%, " + P.wallLit + " 0%, rgba(0,0,0,0) 70%)" });
    // the table
    var tbl = div(host, { left: 0, top: px(L.table), width: "100%", height: px(H - L.table), zIndex: 2, background: "linear-gradient(180deg, " + mixH(P.table, "#ffffff", 0.06) + " 0%, " + P.table + " 30%, " + P.tableEdge + " 100%)" });
    div(tbl, { left: 0, top: 0, width: "100%", height: px(Math.max(2, 0.25 * u)), background: "rgba(255,240,220,0.18)" });
    // the table's wood grain, running toward the camera, and the window light falling across it from the left
    div(tbl, { left: 0, top: 0, width: "100%", height: "100%", opacity: 0.5, backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0, rgba(0,0,0,0) " + px(0.6 * u) + ", rgba(255,230,200,0.05) " + px(2.2 * u) + ", rgba(0,0,0,0) " + px(4.8 * u) + ")" });
    div(tbl, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(100deg, rgba(255,235,205,0.16) 0%, rgba(255,235,205,0) 55%)" });
    // the window's light falling on the table in two slanted panes: why the sides and shadows fall down-right
    [0, 1].forEach(function (q) { var x0 = (0.04 + q * 0.3) * W, w0 = 0.22 * W, hh = H - L.table; div(tbl, { left: 0, top: 0, width: "100%", height: "100%", background: "rgba(255,238,210,0.09)", clipPath: "polygon(" + px(x0) + " 0, " + px(x0 + w0) + " 0, " + px(x0 + w0 + 0.5 * hh) + " " + px(hh) + ", " + px(x0 + 0.5 * hh) + " " + px(hh) + ")" }); });
    div(host, { left: 0, top: px(L.table - 3 * u), width: "100%", height: px(3 * u), zIndex: 2, background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.28))" });
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // a slow push in on the whole set: the camera leans toward the words
    var cam = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 });
    gsap.set(cam, { transformOrigin: "50% " + (L.table / H * 100).toFixed(0) + "%" });

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      tl.fromTo(cam, { scale: 1 }, { scale: 1.035, duration: tEnd - t0, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      // the print on the wall: slides in with the camera's pan, out at the next cut
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pr = L.print, fr = div(cam, { left: px(pr.x), top: px(pr.y), width: px(pr.w), height: px(pr.h), background: P.frame, boxShadow: px(1.6 * u) + " " + px(2.4 * u) + " " + px(2.6 * u) + " rgba(0,0,0,0.5)", zIndex: 2, visibility: k === 0 ? "visible" : "hidden" });
        var m = 1.4 * u, mat = div(fr, { left: px(m), top: px(m), width: px(pr.w - 2 * m), height: px(pr.h - 2 * m), background: P.mat });
        var ph = div(mat, { left: px(m), top: px(m), width: px(pr.w - 4 * m), height: px(pr.h - 4 * m), backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        // the same window light across the glass
        div(mat, { left: px(m), top: px(m), width: px(pr.w - 4 * m), height: px(pr.h - 4 * m), background: "linear-gradient(125deg, rgba(255,250,240,0.16) 0%, rgba(255,250,240,0) 40%, rgba(0,0,0,0.12) 100%)" });
        fr.setAttribute("data-why", "the owner's photo as a framed print on the wall, lit from the same window as the words");
        ph.setAttribute("data-why", "the photo itself, sharp: the words in front are the props, the print the subject");
        if (k > 0) { tl.set(fr, { visibility: "visible" }, t0 - 0.8); tl.fromTo(fr, { x: W }, { x: 0, duration: 0.75, ease: "power2.inOut", immediateRender: false }, t0 - 0.8); }
        if (tNext != null) { tl.to(fr, { x: -W, duration: 0.75, ease: "power2.inOut" }, tNext - 0.8); tl.set(fr, { visibility: "hidden" }, tNext); }
        else tl.set(fr, { visibility: "hidden" }, lastAt);
      }
      if (kick) {
        var kb = L.kick, kt = div(cam, { left: px(kb.x), top: px(photo ? kb.y : L.solo.y - 4.5 * u), height: px(L.tall ? 4 * u : 4.6 * u), padding: "0 " + px(1.4 * u), display: "flex", alignItems: "center", background: P.kick, color: P.kickInk, fontSize: px(L.tall ? 2.9 * u : 2.8 * u), whiteSpace: "nowrap", zIndex: 5, visibility: k === 0 ? "visible" : "hidden" }, "propkick");
        if (L.tall && photo) kt.style.top = px(L.words.y - 5.5 * u);
        kt.textContent = kick;
        for (var z3 = 0; z3 < 10 && kt.offsetWidth > 0.8 * W; z3++) kt.style.fontSize = px(parseFloat(kt.style.fontSize) * 0.92);
        kt.setAttribute("data-why", "the kicker on a small brand-colour card propped against the wall");
        if (k > 0) { tl.set(kt, { visibility: "visible" }, t0); tl.fromTo(kt, { opacity: 0, y: -1.5 * u }, { opacity: 1, y: 0, duration: 0.25, ease: "power2.out", immediateRender: true }, t0 + 0.05); }
        tl.set(kt, { visibility: "hidden" }, tNext != null ? tNext - 0.5 : lastAt);
        if (tNext != null) tl.to(kt, { opacity: 0, duration: 0.2 }, tNext - 0.72);
      }
      if (!line) return;
      // the solid words: rows stacked on the table, fitted to their box, bottom row on the table
      var box = photo ? L.words : L.solo;
      var wr = div(cam, { left: px(box.x), top: px(box.y), width: px(box.w), height: px(L.table - box.y), display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "flex-end", alignItems: "flex-end", rowGap: "0px", zIndex: 4, visibility: k === 0 ? "visible" : "hidden" }, "propline");
      wr.style.perspective = px(90 * u);
      var size = (photo ? (L.tall ? 10.5 : 8.6) : (L.tall ? 13 : 11)) * u;
      var words = [];
      String(line).split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return; var em = /^\*[^*]+\*$/.test(seg);
        (em ? [seg.slice(1, -1)] : seg.split(/\s+/)).forEach(function (w) {
          if (!w) return;
          if (!em && /^[^\p{L}\p{N}]+$/u.test(w) && words.length) { words[words.length - 1].textContent += w; return; }
          var sp = document.createElement("span"); sp.textContent = w;
          Object.assign(sp.style, { display: "inline-block", position: "relative", margin: "0 " + px(0.18 * size) + " " + px(0.16 * size) + " 0", color: em ? P.em : P.face, lineHeight: "1", whiteSpace: "nowrap", transformOrigin: "50% 100%" });
          sp.dataset.em = em ? "1" : ""; wr.appendChild(sp); words.push(sp);
        });
      });
      var apply = function () { words.forEach(function (sp) { var d = Math.max(4, 0.13 * size); sp.style.fontSize = px(size); sp.style.textShadow = extrude(d, sp.dataset.em ? P.emSide : P.side, 12); sp.style.marginRight = px(0.2 * size + d * 0.7); sp.style.marginBottom = px(d * 1.05); });
      };
      apply();
      var fits = function () { var t = Infinity, mx = 0; words.forEach(function (sp) { t = Math.min(t, sp.offsetTop); mx = Math.max(mx, sp.offsetWidth); }); return t >= -1 && mx <= box.w; };
      for (var z = 0; z < 30 && !fits(); z++) { size *= 0.93; apply(); }
      // the bottom row is reflected in the table's varnish (a glossy top under the window light)
      var lowRow = Math.max.apply(null, words.map(function (sp) { return sp.offsetTop; }));
      words.forEach(function (sp) { if (Math.abs(sp.offsetTop - lowRow) < 2) sp.style.webkitBoxReflect = "below " + px(Math.max(4, 0.13 * size) * 1.05) + " linear-gradient(transparent 52%, rgba(0,0,0,0.3))"; });
      wr.setAttribute("data-why", "each word a solid block letter standing on the table; the emphasis word's face in the brand colour");
      if (k > 0) {
        tl.set(wr, { visibility: "visible" }, t0);
        // dropped in one after another, landing with weight
        words.forEach(function (sp, w) {
          var at = t0 + 0.05 + w * Math.min(0.085, 0.9 / Math.max(1, words.length)), drop = { p: 0 };
          gsap.set(sp, { y: -(L.table + size) });
          tl.to(drop, { p: 1, duration: 0.55, ease: "none", onUpdate: function () { var p = drop.p, f = Math.min(1, p / 0.6); var y = -(L.table + size) * (1 - f * f); var s = squash(p); gsap.set(sp, { y: p >= 0.6 ? 0 : y, scaleY: s, scaleX: 1 + (1 - s) * 0.6 }); } }, at);
        });
      }
      // a small settle while read, as a set wobbles under a camera that breathes
      if (tNext != null) {
        // every cut the words topple backwards off the table, one after another
        tl.to(words, { rotationX: 92, opacity: 0, duration: 0.36, ease: "power2.in", stagger: 0.045, transformPerspective: 70 * u }, tNext - 0.85);
        tl.set(wr, { visibility: "hidden" }, tNext);
        wr.setAttribute("data-why", "every cut the solid words topple backwards one by one; the camera pans along the wall to the next print");
      } else tl.set(wr, { visibility: "hidden" }, lastAt);
    });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseProps = { build: build, palette: palette, layout: layout, extrude: extrude, squash: squash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseProps;
})(typeof window !== "undefined" ? window : globalThis);
