/*
 * Pulse Look part "marbling" (after the general grammar of hand paper marbling: inks dropped on a thickened bath spread into
 * rings, a comb drawn through the bath drags them into feathered stripes, a sheet laid on the surface lifts the pattern;
 * nothing copied: no real marbled sheet, pattern book, bindery or typeface; the pattern is computed from the brand's own
 * colours with the classic drop and tine-line maths, the owner's photos and words).
 *
 * data.lookWorld = "marbling" (set by a Look's `world: "marbling"`, e.g. look.marbled-paper). The whole video is ONE
 * MARBLING BATH seen from above (#fx z 6): the brand's colours dropped as rings of ink that cover the bath, combed once
 * before frame 0. Each photo beat the owner's photo is a print on a cream sheet floating on the bath (a soft shadow under
 * it, a slow push inside), the line on a bookbinder's cream label with a double ruled border (head font, dark ink, the
 * emphasis word in the brand colour deepened to read on cream), the kicker on a small brand-colour tab. Every cut the
 * sheet is LIFTED off the bath, a COMB is drawn right across it (a wooden bar with a row of brass pins) and behind the
 * pins the inks are dragged into the next pattern (each beat adds one comb stroke, alternating down and across, so the
 * pattern grows finer through the video), then the next print is laid down. A words-only beat is a larger label alone
 * on the bath. Deterministic: seeded drops, timeline-driven only.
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
  /** A seeded generator (LCG): the same seed, the same bath. */
  var lcg = function (seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

  /** Inks, label and tab colours from the brand. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b"), g = hexOk(brand && brand.ground, "#2b2320"), i = hexOk(brand && brand.ink, "#f6efe2");
    var dark = lum(g) < lum(i) ? g : i, light = lum(g) < lum(i) ? i : g;
    if (lum(dark) > 0.08) dark = mixH(dark, "#1a1410", 0.6);
    var inks = [a, mixH(a, dark, 0.55), mixH(light, "#efe6d6", 0.4), mixH(a, "#fff4e6", 0.45), mixH(dark, "#3a4a52", 0.25), mixH(a, "#5a2a1a", 0.3)];
    var label = "#f6efe2", ink = "#231a14";
    var em = mixH(a, ink, 0.15); for (var q = 0; q < 20 && con(em, label) < 4.6; q++) em = mixH(em, ink, 0.14);
    var tab = mixH(a, ink, 0.2); for (var q2 = 0; q2 < 20 && con("#fbf6ec", tab) < 4.6; q2++) tab = mixH(tab, ink, 0.14);
    return { inks: inks, base: mixH(light, "#e9dfcc", 0.5), label: label, ink: ink, em: em, rule: mixH(a, ink, 0.55), tab: tab, tabInk: "#fbf6ec", sheet: "#f8f2e6", bar: "#5b3a22", pin: "#d9b36a" };
  }

  /** The bath's ink drops (rings round seeded centres), in unit space (0..1 of the width; height h = H/W). Pure (tests). */
  function drops(h, seed, n) {
    var r = lcg(seed || 7), out = [], N = n || 16, cols = 4, rows = Math.max(3, Math.round(N / cols));
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var cx = (x + 0.5 + (r() - 0.5) * 0.7) / cols, cy = ((y + 0.5 + (r() - 0.5) * 0.7) / rows) * h;
      var R = (0.11 + r() * 0.08) * Math.sqrt(h);
      out.push({ x: cx, y: cy, r: R, c: (x + y * 2) % 6 }, { x: cx, y: cy, r: R * 0.62, c: (x + y * 2 + 3) % 6 }, { x: cx, y: cy, r: R * 0.3, c: (x + y * 2 + 1) % 6 });
    }
    return out;
  }

  /** The comb stroke drawn at cut k (k = 0 is the stroke made before frame 0): alternately down and across, finer each time. Pure (tests). */
  function comb(k, seed) {
    var r = lcg((seed || 7) * 31 + k * 977 + 5), down = k % 2 === 0, sp = Math.max(0.035, 0.11 * Math.pow(0.82, k));
    return { down: down, sp: sp, off: r() * sp, z: (0.06 + 0.03 * r()) * (k % 4 < 2 ? 1 : -1), lam: sp * 0.22 };
  }

  /** Where a point of the finished bath came from, and which ink it carries: the inverse of every stroke, then every drop. Pure (tests). */
  function sample(x, y, D, C) {
    for (var c = C.length - 1; c >= 0; c--) {
      var s = C[c];
      if (s.down) { var dx = x - s.off, d = Math.abs(dx - Math.round(dx / s.sp) * s.sp); y -= s.z * Math.exp(-d / s.lam); }
      else { var dy = y - s.off, e = Math.abs(dy - Math.round(dy / s.sp) * s.sp); x -= s.z * Math.exp(-e / s.lam); }
    }
    for (var j = D.length - 1; j >= 0; j--) {
      var q = D[j], vx = x - q.x, vy = y - q.y, d2 = vx * vx + vy * vy, r2 = q.r * q.r;
      if (d2 < r2) return q.c;
      var f = Math.sqrt(1 - r2 / d2); x = q.x + vx * f; y = q.y + vy * f;
    }
    return -1;
  }

  /** The bath after `strokes` comb strokes, painted once into a canvas (cw wide). */
  function paintBath(cw, ch, P, seed, strokes) {
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    var im = x.createImageData(cw, ch), d = im.data, h = ch / cw, D = drops(h, seed, 16), C = [];
    for (var k = 0; k < strokes; k++) C.push(comb(k, seed));
    var cols = P.inks.map(rgb), base = rgb(P.base);
    for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) {
      var v = sample((xx + 0.5) / cw, (yy + 0.5) / cw, D, C), col = v < 0 ? base : cols[v], o = (yy * cw + xx) * 4;
      var n = (Math.sin(xx * 12.9898 + yy * 78.233) * 43758.5453) % 1; n = (n < 0 ? n + 1 : n) - 0.5;
      d[o] = col[0] + n * 10; d[o + 1] = col[1] + n * 10; d[o + 2] = col[2] + n * 10; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c;
  }

  /** Print sheet, label and tab places; 9:16 words inside 288-1248 px. `caps`: voice captions play (square and wide: words end above 71%). Pure (tests). */
  function layout(W, H, caps) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9) return { tall: true, u: u, label: { x: 0.08 * W, y: 0.17 * H, w: 0.84 * W, h: 0.175 * H }, tab: { y: 0.156 * H, h: 0.028 * H }, sheet: { x: 0.1 * W, y: 0.375 * H, w: 0.8 * W, h: 0.5 * H }, solo: { x: 0.09 * W, y: 0.2 * H, w: 0.82 * W, h: 0.4 * H } };
    var wide = W > H * 1.3;
    return { tall: false, u: u, label: { x: (wide ? 0.57 : 0.575) * W, y: 0.2 * H, w: (wide ? 0.37 : 0.38) * W, h: (caps ? 0.44 : 0.52) * H }, tab: { y: 0.165 * H, h: 0.055 * H }, sheet: { x: 0.05 * W, y: 0.09 * H, w: (wide ? 0.46 : 0.48) * W, h: 0.82 * H }, solo: { x: 0.15 * W, y: 0.16 * H, w: 0.7 * W, h: (caps ? 0.5 : 0.6) * H } };
  }

  function setWords(node, line, col) {
    String(line || "").split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return;
      var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span"); sp.textContent = em ? seg.slice(1, -1) : seg;
      if (em) { sp.style.color = col; sp.style.fontStyle = "italic"; }
      node.appendChild(sp);
    });
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), caps = (!o.data || o.data.captions !== false) && !!(S.audio && S.audio.groups && S.audio.groups.length), L = layout(W, H, caps), u = L.u;
    var seed = 0; String((S.brand && S.brand.name) || "bath").split("").forEach(function (ch) { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.base }, "marblex");
    host.setAttribute("data-why", "the whole video one marbling bath in the brand's inks: every cut a comb drags them into the next pattern");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // the bath: one layer per pattern (the first combed once), each painted once at half size
    var cw = Math.round(W / 2), ch = Math.round(H / 2), baths = [];
    var cam = div(host, { left: 0, top: 0, width: "100%", height: "100%" });
    tl.fromTo(cam, { scale: 1 }, { scale: 1.06, duration: lastAt, ease: "none", immediateRender: true }, 0);
    for (var k = 0; k < Math.max(1, n); k++) {
      var cv = paintBath(cw, ch, P, seed, k + 1), lay = div(cam, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + cv.toDataURL("image/jpeg", 0.92) + '")', backgroundSize: "100% 100%", zIndex: 1 + k });
      lay.setAttribute("data-why", k === 0 ? "the brand's inks dropped as rings on the bath and combed once" : "the same inks after one more comb stroke");
      baths.push(lay);
    }
    // paper grain over the bath
    div(cam, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 40, opacity: 0.18, mixBlendMode: "multiply", background: "repeating-linear-gradient(0deg, rgba(60,40,20,0.18) 0 1px, rgba(0,0,0,0) 1px 3px), radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 55%, rgba(40,25,10,0.55) 100%)" });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      // the comb stroke into this beat's pattern (from the last one)
      if (k > 0) {
        var st = comb(k, seed), lay = baths[k], tc = t0 - 0.8, dur = 0.72;
        var bar = div(host, { zIndex: 60, visibility: "hidden" });
        var pins = st.down ? Math.round(1 / st.sp) + 2 : Math.round((H / W) / st.sp) + 2;
        if (st.down) {
          Object.assign(bar.style, { left: 0, top: 0, width: px(W), height: px(3.6 * u) });
          div(bar, { left: 0, top: 0, width: "100%", height: px(2.2 * u), background: "linear-gradient(180deg, #7a5230, " + P.bar + " 60%, #3e2614)", boxShadow: "0 " + px(0.8 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.45)" });
          for (var p = 0; p < pins; p++) div(bar, { left: px((st.off + (p - 1) * st.sp) * W - 0.65 * u), top: px(1.6 * u), width: px(1.3 * u), height: px(2 * u), borderRadius: px(0.65 * u), background: "linear-gradient(90deg, #a8813e, " + P.pin + " 45%, #8a6a30)" });
        } else {
          Object.assign(bar.style, { left: 0, top: 0, width: px(3.6 * u), height: px(H) });
          div(bar, { left: 0, top: 0, width: px(2.2 * u), height: "100%", background: "linear-gradient(90deg, #7a5230, " + P.bar + " 60%, #3e2614)", boxShadow: px(0.8 * u) + " 0 " + px(1.2 * u) + " rgba(0,0,0,0.45)" });
          for (var p2 = 0; p2 < pins; p2++) div(bar, { top: px((st.off + (p2 - 1) * st.sp) * W - 0.65 * u), left: px(1.6 * u), width: px(2 * u), height: px(1.3 * u), borderRadius: px(0.65 * u), background: "linear-gradient(180deg, #a8813e, " + P.pin + " 45%, #8a6a30)" });
        }
        bar.setAttribute("data-why", "the comb: drawn right across the bath at the cut, it drags the inks into the next pattern behind its pins");
        var pr = { p: 0 }, lead = 3.6 * u;
        var paintComb = function (lay, bar, down) { return function () {
          var q = pr.p;
          if (down) { var yy = -lead + q * (H + 2 * lead); lay.style.clipPath = "inset(0px 0px " + px(Math.max(0, H - yy - 1.6 * u)) + " 0px)"; bar.style.transform = "translate(0px," + px(yy - 2.2 * u) + ")"; }
          else { var xx = -lead + q * (W + 2 * lead); lay.style.clipPath = "inset(0px " + px(Math.max(0, W - xx - 1.6 * u)) + " 0px 0px)"; bar.style.transform = "translate(" + px(xx - 2.2 * u) + ",0px)"; }
        }; };
        var pc = paintComb(lay, bar, st.down); pr.p = 0; pc();
        tl.set(bar, { visibility: "visible" }, tc);
        tl.to(pr, { p: 1, duration: dur, ease: "sine.inOut", onUpdate: pc, immediateRender: false }, tc);
        tl.set(bar, { visibility: "hidden" }, tc + dur);
      }
      // the print: a cream sheet on the bath (photo beats), or a larger label alone (words-only)
      var sh = photo ? L.sheet : L.solo;
      var sheet = div(host, { left: px(sh.x), top: px(sh.y), width: px(sh.w), height: px(sh.h), zIndex: 70 + k, background: P.sheet, boxShadow: "0 " + px(1 * u) + " " + px(2.4 * u) + " rgba(20,12,6,0.45)", visibility: k === 0 ? "visible" : "hidden", overflow: "hidden" });
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5, m = 1.5 * u;
        var win = div(sheet, { left: px(m), top: px(m), width: px(sh.w - 2 * m), height: px(sh.h - 2 * m), overflow: "hidden" });
        var ph = div(win, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        ph.setAttribute("data-why", "the owner's photo printed on a cream sheet laid on the bath");
        tl.fromTo(ph, { scale: 1 }, { scale: 1.06, duration: Math.max(0.5, tEnd - t0 + 0.4), ease: "none", immediateRender: k === 0 }, k === 0 ? 0 : t0 - 0.2);
      } else {
        Object.assign(sheet.style, { background: P.label });
        div(sheet, { left: px(1.4 * u), top: px(1.4 * u), right: px(1.4 * u), bottom: px(1.4 * u), border: px(0.35 * u) + " solid " + P.rule });
        div(sheet, { left: px(2.4 * u), top: px(2.4 * u), right: px(2.4 * u), bottom: px(2.4 * u), border: px(0.15 * u) + " solid " + P.rule });
        var tp = div(sheet, { left: px(4.5 * u), top: px(5 * u), width: px(sh.w - 9 * u), height: px(sh.h - 12 * u), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: P.ink, fontSize: px((L.tall ? 9 : 7) * u), lineHeight: "1.12" }, "marbline");
        var ti = document.createElement("div"); ti.style.maxWidth = px(sh.w - 9 * u); tp.appendChild(ti); setWords(ti, line, P.em);
        for (var z = 0; z < 30 && (ti.offsetHeight > sh.h - 12 * u || ti.scrollWidth > sh.w - 9 * u + 2); z++) tp.style.fontSize = px(parseFloat(tp.style.fontSize) * 0.94);
        div(sheet, { left: px(sh.w / 2 - 6 * u), top: px(sh.h - 4.6 * u), width: px(12 * u), height: px(0.5 * u), background: P.em });
        sheet.setAttribute("data-why", "a words-only beat: a larger bookbinder's label alone on the bath");
      }
      // laid down on the bath (after the comb), lifted off before the next comb
      if (k > 0) {
        tl.set(sheet, { visibility: "visible" }, t0 - 0.12);
        tl.fromTo(sheet, { opacity: 0, scale: 1.07, y: -1.5 * u, rotation: k % 2 ? 1.6 : -1.6 }, { opacity: 1, scale: 1, y: 0, rotation: 0, duration: 0.5, ease: "power3.out", immediateRender: false }, t0 - 0.12);
      }
      if (tNext != null) {
        tl.to(sheet, { y: -1.15 * H, rotation: k % 2 ? -4 : 4, duration: 0.42, ease: "power2.in" }, tNext - 1.02);
        tl.set(sheet, { visibility: "hidden" }, tNext - 0.6);
      } else tl.to(sheet, { opacity: 0, duration: 0.3, ease: "power2.in" }, lastAt - 0.6);
      // the line on a bookbinder's label (photo beats)
      if (line && photo) {
        var lb = L.label;
        var lab = div(host, { left: px(lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h), zIndex: 90, background: P.label, boxShadow: "0 " + px(0.6 * u) + " " + px(1.6 * u) + " rgba(20,12,6,0.4)", visibility: k === 0 ? "visible" : "hidden" });
        div(lab, { left: px(1 * u), top: px(1 * u), right: px(1 * u), bottom: px(1 * u), border: px(0.3 * u) + " solid " + P.rule });
        div(lab, { left: px(1.8 * u), top: px(1.8 * u), right: px(1.8 * u), bottom: px(1.8 * u), border: px(0.12 * u) + " solid " + P.rule });
        var pad = 3.6 * u;
        var wb = div(lab, { left: px(pad), top: px(pad), width: px(lb.w - 2 * pad), height: px(lb.h - 2 * pad), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: P.ink, fontSize: px((L.tall ? 8.2 : 7.6) * u), lineHeight: "1.1" }, "marbline");
        var wi = document.createElement("div"); wi.style.maxWidth = px(lb.w - 2 * pad); wb.appendChild(wi); setWords(wi, line, P.em);
        for (var z2 = 0; z2 < 30 && (wi.offsetHeight > lb.h - 2 * pad + 1 || wi.scrollWidth > lb.w - 2 * pad + 2); z2++) wb.style.fontSize = px(parseFloat(wb.style.fontSize) * 0.94);
        lab.setAttribute("data-why", "the line on a bookbinder's cream label with a double ruled border; the emphasis word in the brand colour");
        if (k > 0) { tl.set(lab, { visibility: "visible" }, t0 + 0.05); tl.fromTo(lab, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.32, ease: "power3.out", immediateRender: false }, t0 + 0.05); tl.fromTo(wi.children, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.07, ease: "power1.out", immediateRender: false }, t0 + 0.15); }
        if (tNext != null) { tl.to(lab, { opacity: 0, y: -1 * u, duration: 0.26, ease: "power2.in" }, tNext - 1.1); tl.set(lab, { visibility: "hidden" }, tNext - 0.8); }
        else tl.to(lab, { opacity: 0, duration: 0.3, ease: "power2.in" }, lastAt - 0.6);
      }
      if (kick) {
        var tb = div(host, { top: px(photo ? L.tab.y : sh.y - L.tab.h * 0.5), height: px(L.tab.h), padding: "0 " + px(1.6 * u), display: "flex", alignItems: "center", background: P.tab, color: P.tabInk, fontSize: px(L.tall ? 3.6 * u : 3.1 * u), whiteSpace: "nowrap", zIndex: 95, visibility: k === 0 ? "visible" : "hidden", boxShadow: "0 " + px(0.3 * u) + " " + px(0.6 * u) + " rgba(0,0,0,0.35)" }, "marbkick");
        tb.textContent = kick;
        var maxw = (photo ? L.label.w : sh.w) * 0.9;
        for (var z3 = 0; z3 < 12 && tb.offsetWidth > maxw; z3++) tb.style.fontSize = px(parseFloat(tb.style.fontSize) * 0.92);
        var cx = photo ? L.label.x + L.label.w / 2 : sh.x + sh.w / 2; tb.style.left = px(cx - tb.offsetWidth / 2);
        tb.setAttribute("data-why", "the kicker on a small tab in the brand colour pasted over the label's edge");
        if (k > 0) { tl.set(tb, { visibility: "visible" }, t0 + 0.1); tl.fromTo(tb, { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: false }, t0 + 0.1); }
        if (tNext != null) { tl.to(tb, { opacity: 0, duration: 0.2, ease: "power2.in" }, tNext - 1.1); tl.set(tb, { visibility: "hidden" }, tNext - 0.85); }
        else tl.to(tb, { opacity: 0, duration: 0.3, ease: "power2.in" }, lastAt - 0.6);
      }
      if (tNext == null) tl.set(sheet, { visibility: "hidden" }, lastAt);
    });
    tl.set(host, { visibility: "hidden" }, lastAt);
    void gsap;
  }

  G.PulseMarbling = { build: build, palette: palette, layout: layout, drops: drops, comb: comb, sample: sample };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseMarbling;
})(typeof window !== "undefined" ? window : globalThis);
