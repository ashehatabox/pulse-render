/*
 * Pulse Look part "shadow" (Video styles plan section 6.3 "Coloured shadow puppetry": coloured silhouettes behind a lit
 * screen; ideas only, every shape ours).
 *
 * data.lookWorld = "shadow" (set by a Look's `world: "shadow"`, e.g. look.shadow-theatre). One small shadow theatre for
 * the whole video: a dark proscenium in the brand's deepest tone, and inside it a paper screen lit from behind by one
 * warm lamp (a hot spot in the middle falling off to the corners, a fine paper weave painted once). Every beat the
 * owner's product is a coloured shadow puppet pressed against the screen: the worker's cut-out of the photo turned into
 * translucent painted leather (three brand-tinted gel tones, a dark outline, a few punched holes that let the lamp
 * through), on a thin control rod from below. Its move is the theatre's own physics: it enters from near the lamp —
 * big, soft and pale — and travels to the screen, where it shrinks to size and turns sharp (the reason for the move);
 * while the line is read it only sways on its rod; before the cut it pulls back from the screen and blurs away. The
 * line is cut-out lettering held against the screen the same way (dark shadow letters, the emphasis word in accent
 * gel). Between beats the lamp dips for a moment, as when a hand passes in front of it. A photo without a clean cut-out
 * is shown as a round lantern slide projected on the screen instead. Statements: the lettering alone, bigger.
 * 9:16: line in 0.17-0.33 H, puppet in 0.36-0.76 H (inside the 288-1248 px band). Deterministic: seeded, timeline only.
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

  /** Theatre, screen, lamp and the three gel tones of the puppets from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k;
    var deep = lum(dark) > 0.06 ? mixH(dark, "#000000", 0.6) : dark;
    var lamp = mixH("#ffe9c2", a, 0.12);
    return {
      house: mixH(deep, "#000000", 0.35), frame: mixH(deep, a, 0.14), trim: mixH(a, "#000000", 0.25),
      lamp: lamp, edge: mixH(mixH(lamp, a, 0.35), deep, 0.42),
      shadow: mixH(deep, "#000000", 0.55),
      gel1: mixH(deep, "#000000", 0.3), gel2: mixH(a, "#000000", 0.38), gel3: mixH(a, "#ffffff", 0.08),
      emph: readable(lum(a) > 0.45 ? mixH(a, "#000000", 0.25) : a, mixH(lamp, mixH(mixH(lamp, a, 0.35), deep, 0.42), 0.5), 3),
    };
  }

  /** Screen rect and the places of the line and the puppet, in frame pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100;
    var L = { tall: tall, u: u };
    if (tall) {
      L.screen = { x: 0.05 * W, y: 0.135 * H, w: 0.9 * W, h: 0.67 * H };
      L.line = { x: 0.1 * W, y: 0.17 * H, w: 0.8 * W, h: 0.16 * H };
      L.puppet = { x: 0.14 * W, y: 0.37 * H, w: 0.72 * W, h: 0.35 * H };
    } else {
      L.screen = { x: 0.06 * W, y: 0.09 * H, w: 0.88 * W, h: 0.76 * H };
      L.line = { x: 0.54 * W, y: 0.2 * H, w: 0.36 * W, h: 0.5 * H };
      L.puppet = { x: 0.1 * W, y: 0.16 * H, w: 0.42 * W, h: 0.6 * H };
    }
    L.floor = L.screen.y + L.screen.h; // the rods come up from the screen's lower edge
    return L;
  }

  /** The puppet's size and place: the product box fitted inside the puppet area, standing on its foot. Pure (tests). */
  function fitPuppet(box, aspW, aspH, area) {
    var s = Math.min(area.w / aspW, area.h / aspH);
    var w = aspW * s, h = aspH * s;
    return { w: w, h: h, x: area.x + (area.w - w) / 2, y: area.y + area.h - h };
  }

  /** Font size so the line fits `lines` lines of bold capitals (about 0.64 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.7), (w * n) / (chars * 0.66), h / (n * 1.16)));
    return best;
  }

  var NS = "http://www.w3.org/2000/svg";
  /** The painted-leather filter: the cut-out's light mapped onto three gel tones, a dark outline round its alpha and a
   * few punched holes (seeded dots). */
  function filters(P, u) {
    var tab = function (i) { return [rgb(P.gel1)[i] / 255, rgb(P.gel1)[i] / 255, rgb(P.gel2)[i] / 255, rgb(P.gel3)[i] / 255].map(function (v) { return v.toFixed(3); }).join(" "); };
    var tab2 = function (i) { return [rgb(mixH(P.gel1, P.gel2, 0.5))[i] / 255, rgb(P.gel2)[i] / 255, rgb(P.gel3)[i] / 255, rgb(P.lamp)[i] / 255].map(function (v) { return v.toFixed(3); }).join(" "); };
    var ol = Math.max(1.5, 0.42 * u).toFixed(1);
    return '<filter id="shLeather" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="' + (0.25 * u).toFixed(2) + '" result="b"/>' +
      '<feColorMatrix in="b" type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" result="g"/>' +
      '<feComponentTransfer in="g" result="gel"><feFuncR type="discrete" tableValues="' + tab(0) + '"/><feFuncG type="discrete" tableValues="' + tab(1) + '"/><feFuncB type="discrete" tableValues="' + tab(2) + '"/></feComponentTransfer>' +
      '<feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="discrete" tableValues="0 1 1 1"/></feComponentTransfer>' +
      '<feComposite in="gel" in2="a" operator="in" result="fill"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + (0.5 / u).toFixed(4) + '" numOctaves="1" seed="7" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.8  26 0 0 0 -16.6" result="holes"/>' +
      '<feGaussianBlur in="a" stdDeviation="' + (1.1 * u).toFixed(1) + '" result="ab"/><feComponentTransfer in="ab" result="inner"><feFuncA type="linear" slope="40" intercept="-38"/></feComponentTransfer>' +
      '<feComposite in="holes" in2="inner" operator="in" result="pun"/>' +
      '<feMorphology in="a" operator="dilate" radius="' + ol + '" result="out"/>' +
      '<feFlood flood-color="' + P.shadow + '" result="sc"/><feComposite in="sc" in2="out" operator="in" result="rim"/>' +
      '<feMerge><feMergeNode in="rim"/><feMergeNode in="fill"/><feMergeNode in="pun"/></feMerge></filter>' +
      '<filter id="shSlide" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" result="g"/>' +
      '<feComponentTransfer in="g"><feFuncR type="table" tableValues="' + tab2(0) + '"/><feFuncG type="table" tableValues="' + tab2(1) + '"/><feFuncB type="table" tableValues="' + tab2(2) + '"/></feComponentTransfer></filter>';
  }

  /** The painted-leather puppet drawn ONCE into a canvas (the same look as #shLeather, without a filter that would be
   * re-run on every frame): light posterised onto the gel tones, a dark outline round the alpha, seeded punched holes
   * where the leather is thick. Returns false when the image can't be read (the filter version stays). */
  function paintLeather(cv, img, P, u, seed) {
    try {
      var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
      if (!ctx || !img.naturalWidth) return false;
      var hw = Math.max(1, Math.round(w / 2)), hh = Math.max(1, Math.round(h / 2));
      var t = document.createElement("canvas"); t.width = hw; t.height = hh;
      var tc = t.getContext("2d"); tc.filter = "blur(" + (0.15 * u).toFixed(1) + "px)"; tc.drawImage(img, 0, 0, hw, hh); tc.filter = "none";
      var d = tc.getImageData(0, 0, hw, hh), px_ = d.data, tones = [P.gel1, P.gel1, P.gel2, P.gel3].map(rgb);
      for (var k = 0; k < px_.length; k += 4) {
        if (px_[k + 3] < 110) { px_[k + 3] = 0; continue; }
        var l = (0.3 * px_[k] + 0.59 * px_[k + 1] + 0.11 * px_[k + 2]) / 255, c = tones[Math.min(3, Math.floor(l * 4))];
        px_[k] = c[0]; px_[k + 1] = c[1]; px_[k + 2] = c[2]; px_[k + 3] = 255;
      }
      tc.putImageData(d, 0, 0);
      // silhouette in the shadow tone, stamped round a circle for the outline
      var sil = document.createElement("canvas"); sil.width = hw; sil.height = hh;
      var sc = sil.getContext("2d"); sc.drawImage(t, 0, 0); sc.globalCompositeOperation = "source-in"; sc.fillStyle = P.shadow; sc.fillRect(0, 0, hw, hh);
      ctx.clearRect(0, 0, w, h);
      var ol = Math.max(1.5, 0.42 * u);
      for (var a = 0; a < 16; a++) ctx.drawImage(sil, Math.cos(a * Math.PI / 8) * ol, Math.sin(a * Math.PI / 8) * ol, w, h);
      ctx.drawImage(t, 0, 0, w, h);
      // punched holes on a jittered grid, only where the leather is thick (all four probes inside the shape)
      var R = rng(seed), step = 2.4 * u, rr = 0.42 * u, probe = 2 * u, al = function (x, y) { var X = Math.round(x / 2), Y = Math.round(y / 2); return X >= 0 && Y >= 0 && X < hw && Y < hh && px_[(Y * hw + X) * 4 + 3] > 0; };
      ctx.fillStyle = P.gel3;
      for (var y = step / 2; y < h; y += step) for (var x = step / 2 + ((y / step) % 2) * step / 2; x < w; x += step) {
        if (R() < 0.45) continue;
        var jx = x + (R() - 0.5) * 0.6 * u, jy = y + (R() - 0.5) * 0.6 * u;
        if (al(jx, jy) && al(jx - probe, jy) && al(jx + probe, jy) && al(jx, jy - probe) && al(jx, jy + probe)) { ctx.beginPath(); ctx.arc(jx, jy, rr, 0, Math.PI * 2); ctx.fill(); }
      }
      return true;
    } catch (e) { return false; }
  }

  /** The beats the theatre shows: every beat before the end card with a photo or a line. Pure (tests). */
  function plan(B, isPhoto, endIdx) {
    var out = [];
    B.forEach(function (b, i) {
      if (!b || i === endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      out.push(i);
    });
    return out;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var P = palette(S.brand), L = layout(W, H), R = rng(String(S.brand && S.brand.name || "x").length * 97 + 13);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.house }, "shadowfx");
    var defs = document.createElementNS(NS, "svg");
    defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
    defs.innerHTML = filters(P, u);
    host.appendChild(defs);
    var sc = L.screen;
    // the screen: paper lit from behind, its weave painted once
    var scr = div(host, { left: px(sc.x), top: px(sc.y), width: px(sc.w), height: px(sc.h), overflow: "hidden", background: "radial-gradient(ellipse 62% 56% at 50% 46%, " + P.lamp + " 0%, " + mixH(P.lamp, P.edge, 0.35) + " 55%, " + P.edge + " 100%)" });
    scr.setAttribute("data-why", "a paper screen lit by one lamp behind it: everything on it is a shadow");
    var cv = document.createElement("canvas");
    cv.width = Math.round(sc.w / 2); cv.height = Math.round(sc.h / 2);
    Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity: 0.5 });
    var cx = cv.getContext && cv.getContext("2d");
    if (cx) {
      var rr = rng(4242);
      for (var yy = 0; yy < cv.height; yy += 2) { cx.fillStyle = "rgba(90,60,30," + (0.03 + rr() * 0.05).toFixed(3) + ")"; cx.fillRect(0, yy, cv.width, 1); }
      for (var xx = 0; xx < cv.width; xx += 3) { cx.fillStyle = "rgba(90,60,30," + (0.02 + rr() * 0.04).toFixed(3) + ")"; cx.fillRect(xx, 0, 1, cv.height); }
      for (var q = 0; q < 900; q++) { cx.fillStyle = "rgba(70,45,20," + (rr() * 0.12).toFixed(3) + ")"; cx.fillRect(rr() * cv.width, rr() * cv.height, 1 + rr() * 2, 1); }
    }
    scr.appendChild(cv);
    var stage = div(scr, { left: px(-sc.x), top: px(-sc.y), width: px(W), height: px(H) }); // frame coordinates inside the screen
    // the lamp: its dips (a hand passing) and a faint steady flicker, both on the timeline
    var dim = div(scr, { left: 0, top: 0, width: "100%", height: "100%", background: P.shadow, opacity: 0, zIndex: 8 });
    // proscenium: frame round the screen, a scalloped valance and a thin trim
    var fw = Math.max(2, 0.6 * u);
    div(host, { left: px(sc.x - fw), top: px(sc.y - fw), width: px(sc.w + 2 * fw), height: px(sc.h + 2 * fw), border: px(fw) + " solid " + P.trim, boxSizing: "border-box", zIndex: 4 });
    var val = '<svg width="' + W + '" height="' + (sc.y + 4 * u).toFixed(0) + '" style="position:absolute;left:0;top:0;z-index:5">';
    val += '<rect x="0" y="0" width="' + W + '" height="' + (sc.y + 0.4 * u).toFixed(1) + '" fill="' + P.frame + '"/>';
    var n = Math.max(6, Math.round(W / (9 * u))), sw = W / n;
    for (var k = 0; k < n; k++) val += '<path d="M' + (k * sw).toFixed(1) + ' ' + (sc.y).toFixed(1) + ' Q ' + ((k + 0.5) * sw).toFixed(1) + ' ' + (sc.y + 3.6 * u).toFixed(1) + ' ' + ((k + 1) * sw).toFixed(1) + ' ' + sc.y.toFixed(1) + ' Z" fill="' + P.frame + '" stroke="' + P.trim + '" stroke-width="' + Math.max(1.5, 0.25 * u).toFixed(1) + '"/>';
    host.insertAdjacentHTML("beforeend", val + "</svg>");
    div(host, { left: 0, top: px(sc.y + sc.h + fw), width: px(W), height: px(H - sc.y - sc.h - fw), background: "linear-gradient(" + P.frame + ", " + P.house + ")", zIndex: 4 });

    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var cutOf = function (i) { var m = el("co" + i); return m && m.tagName === "IMG" && B[i] && B[i].lift ? m : null; };
    var cropOf = function (i) {
      var b = B[i], bx = Array.isArray(b.cutBox) && b.cutBox.length === 4 && b.cutBox.every(function (v) { return Number.isFinite(Number(v)); }) ? b.cutBox.map(Number) : null;
      if (!bx || !cutOf(i)) return null;
      var l = Math.max(0, bx[0]), t = Math.max(0, bx[1]), r = Math.min(1, bx[2]), bt = Math.min(1, bx[3]);
      if (r - l < 0.05 || bt - t < 0.05 || (r - l) * (bt - t) > 0.5) return null; // a tray or a flat lay is no puppet
      var iw = Number(b.liftW) || cutOf(i).naturalWidth || 1, ih = Number(b.liftH) || cutOf(i).naturalHeight || 1;
      return { l: l, t: t, r: r, b: bt, iw: iw, ih: ih, aspW: (r - l) * iw, aspH: (bt - t) * ih };
    };
    var shown = plan(B, isPhoto, o.endIdx);
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    // faint steady flicker of the lamp, seeded steps
    var fl = div(scr, { left: 0, top: 0, width: "100%", height: "100%", background: "#000", opacity: 0.03, zIndex: 7 });
    var fr = rng(77);
    for (var ft = 0.25; ft < endT; ft += 0.25) tl.set(fl, { opacity: (0.01 + fr() * 0.05).toFixed(3) }, ft);

    shown.forEach(function (i, k) {
      var b = B[i], first = k === 0, photo = isPhoto(i);
      var t0 = first ? 0 : b.start;
      var tEnd = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var last = shown[k + 1] === undefined;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var lineBox = photo ? L.line : (L.tall ? { x: 0.1 * W, y: 0.3 * H, w: 0.8 * W, h: 0.3 * H } : { x: 0.16 * W, y: 0.24 * H, w: 0.68 * W, h: 0.44 * H });
      // the lamp dips as the old shadows pull back and the new ones arrive
      if (!first) { tl.to(dim, { opacity: 0.42, duration: 0.16, ease: "power1.in" }, t0 - 0.2); tl.to(dim, { opacity: 0, duration: 0.3, ease: "power1.out" }, t0 - 0.02); }
      var groups = [];
      if (photo) {
        var cr = cropOf(i), src = el("bi" + i).getAttribute("src");
        var pup = div(stage, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3, willChange: "transform, filter, opacity" });
        if (cr) {
          var f = fitPuppet(cr, cr.aspW, cr.aspH, L.puppet), s = f.w / cr.aspW;
          var img = div(pup, { left: px(f.x - cr.l * cr.iw * s), top: px(f.y - cr.t * cr.ih * s), width: px(cr.iw * s), height: px(cr.ih * s), backgroundImage: 'url("' + cutOf(i).getAttribute("src") + '")', backgroundSize: "100% 100%", filter: "url(#shLeather)", willChange: "transform" });
          img.setAttribute("data-why", "the product as a painted leather puppet pressed against the screen");
          // the same puppet painted once into a canvas; it replaces the filtered layer as soon as the cut-out is read
          (function (img, cut, wpx, hpx, seed) {
            var cv = document.createElement("canvas");
            cv.width = Math.round(wpx); cv.height = Math.round(hpx);
            Object.assign(cv.style, { position: "absolute", left: img.style.left, top: img.style.top, width: px(wpx), height: px(hpx), visibility: "hidden" });
            img.parentNode.insertBefore(cv, img.nextSibling);
            var go = function () { if (paintLeather(cv, cut, P, u, seed)) { cv.style.visibility = "visible"; img.style.display = "none"; } };
            if (cut.complete && cut.naturalWidth) go(); else cut.addEventListener("load", go, { once: true });
          })(img, cutOf(i), cr.iw * s, cr.ih * s, 31 + i * 7);
          var footX = f.x + f.w * (0.45 + R() * 0.1), footY = f.y + f.h * 0.82;
          var rod = '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;overflow:visible"><line x1="' + footX.toFixed(1) + '" y1="' + footY.toFixed(1) + '" x2="' + (footX + (R() - 0.5) * 14 * u).toFixed(1) + '" y2="' + (L.floor + 2 * u).toFixed(1) + '" stroke="' + P.shadow + '" stroke-width="' + Math.max(2, 0.5 * u).toFixed(1) + '" stroke-linecap="round"/></svg>';
          pup.insertAdjacentHTML("afterbegin", rod);
          pup.style.transformOrigin = px(footX) + " " + px(L.floor);
        } else {
          // no clean cut-out: the photo as a round lantern slide projected on the screen
          var a = L.puppet, d = Math.min(a.w, a.h) * 0.98, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
          var sl = div(pup, { left: px(a.x + (a.w - d) / 2), top: px(a.y + (a.h - d) / 2), width: px(d), height: px(d), borderRadius: "50%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "url(#shSlide)", mixBlendMode: "multiply", WebkitMaskImage: "radial-gradient(circle, #000 60%, transparent 71%)", maskImage: "radial-gradient(circle, #000 60%, transparent 71%)" });
          sl.setAttribute("data-why", "no clean cut-out: the photo is shown whole as a lantern slide on the screen");
          pup.style.transformOrigin = "50% " + px(a.y + a.h / 2);
        }
        groups.push({ el: pup, sway: !!cr });
      }
      if (line || kick) {
        var lb = lineBox;
        var tx = div(stage, { left: px(lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h), zIndex: 4, willChange: "transform, filter, opacity", display: "flex", flexDirection: "column", justifyContent: photo && L.tall ? "flex-end" : "center", alignItems: L.tall || !photo ? "center" : "flex-start" }, "shadowline");
        if (kick) {
          var kb = document.createElement("div");
          Object.assign(kb.style, { fontFamily: "var(--body)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", fontSize: px(2.9 * u), color: P.lamp, background: P.shadow, padding: px(0.5 * u) + " " + px(1.4 * u), borderRadius: px(0.4 * u), marginBottom: px(1.2 * u), whiteSpace: "nowrap" });
          kb.textContent = kick;
          tx.appendChild(kb);
        }
        if (line) {
          var fs = fit(line, lb.w, lb.h - (kick ? 5 * u : 0), (photo ? (L.tall ? 7.4 : 8.4) : 10) * u, photo ? 3 : 4);
          var ln = document.createElement("div");
          Object.assign(ln.style, { fontFamily: "var(--head)", fontWeight: 800, textTransform: "uppercase", fontSize: px(fs), lineHeight: 1.08, color: P.shadow, textAlign: L.tall || !photo ? "center" : "left", maxWidth: px(lb.w) });
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span");
            sp.textContent = em ? seg.slice(1, -1) : seg;
            if (em) { sp.style.color = P.emph; sp.style.webkitTextStroke = Math.max(1.5, 0.05 * fs).toFixed(1) + "px " + P.shadow; sp.style.paintOrder = "stroke fill"; }
            ln.appendChild(sp);
          });
          tx.appendChild(ln);
          var room = lb.h - (kick ? kb.offsetHeight + 1.2 * u : 0);
          for (var tries = 0; tries < 10 && ln.offsetHeight > room + 1 && fs > 3.4 * u; tries++) { fs *= 0.92; ln.style.fontSize = px(fs); }
        }
        // two thin rods hold the lettering from below
        var rods = '<svg width="' + lb.w.toFixed(0) + '" height="' + (L.floor - lb.y + 2 * u).toFixed(0) + '" style="position:absolute;left:0;top:0;overflow:visible;z-index:-1">';
        var rodY = line ? Math.min(lb.h, lb.h / 2 + ln.offsetHeight / 2 + (kick ? kb.offsetHeight / 2 : 0) + 0.6 * u) : lb.h * 0.6;
        [0.3, 0.7].forEach(function (p) { rods += '<line x1="' + (lb.w * p).toFixed(1) + '" y1="' + rodY.toFixed(1) + '" x2="' + (lb.w * p + (p - 0.5) * 6 * u).toFixed(1) + '" y2="' + (L.floor - lb.y + 2 * u).toFixed(1) + '" stroke="' + P.shadow + '" stroke-opacity="0.85" stroke-width="' + Math.max(1.5, 0.32 * u).toFixed(1) + '"/>'; });
        if (photo) rods = '<svg width="0" height="0">'; // over a puppet the letters hang from the top bar instead (no rods across the product)
        tx.insertAdjacentHTML("afterbegin", rods + "</svg>");
        tx.style.transformOrigin = "50% 100%";
        groups.push({ el: tx, sway: false, text: true });
      }
      groups.forEach(function (g, gi) {
        var dl = gi * 0.12;
        // arrive: from near the lamp (big, soft, pale) to the screen (sharp, true size) — the theatre's own depth move
        if (first) gsap.set(g.el, { scale: 1, filter: "blur(0px)", opacity: 1 });
        else {
          gsap.set(g.el, { scale: 1.32, filter: "blur(" + px(1.8 * u) + ")", opacity: 0 });
          tl.to(g.el, { scale: 1, filter: "blur(0px)", opacity: 1, duration: 0.62, ease: "power3.out" }, t0 - 0.04 + dl);
        }
        // sharp against the screen: no filter at all while it holds (cheaper frames)
        tl.set(g.el, { filter: "none" }, first ? 0 : t0 + 0.6 + dl);
        // hold: only the puppeteer's hand moves it, a slow sway on the rod
        if (g.sway) {
          var sp = Math.max(1.2, tEnd - t0 - 0.8), amp = 1.4 + R() * 0.8;
          tl.fromTo(g.el, { rotation: -amp * 0.4, y: 0 }, { rotation: amp * 0.6, y: -0.8 * u, duration: sp, ease: "sine.inOut", immediateRender: false }, t0 + 0.5);
        }
        // leave: pulls back from the screen and blurs away before the cut (the last one stays until the end card)
        if (!last) tl.set(g.el, { filter: "blur(0px)" }, tEnd - 0.37 + dl * 0.3);
        if (!last) tl.to(g.el, { scale: 1.22, filter: "blur(" + px(1.6 * u) + ")", opacity: 0, duration: 0.34, ease: "power2.in" }, tEnd - 0.36 + dl * 0.3);
      });
    });
  }

  G.PulseShadow = { build: build, paintLeather: paintLeather, palette: palette, layout: layout, fitPuppet: fitPuppet, fit: fit, filters: filters, plan: plan };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseShadow;
})(typeof window !== "undefined" ? window : globalThis);
