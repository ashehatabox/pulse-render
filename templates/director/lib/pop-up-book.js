/*
 * Pulse Look part "popup" (Video styles plan section 6.3 "Paper, craft and diorama": Pop-up book, hinged layers that
 * stand up as the spread opens and fold flat as the transition; sources V, ZZZ; ideas only, every shape ours).
 *
 * data.lookWorld = "popup" (set by a Look's `world: "popup"`, e.g. look.pop-up-book). The whole video is ONE open book
 * lying on a table in real CSS 3D (one perspective camera, the book tilted back). Each beat is a spread with three
 * hinged paper layers: at the back the photo, printed on card with a white border, swings up from lying flat on the
 * page; in the middle a die-cut accent strip (scalloped hills) rises in front of it; at the front a paper card with the
 * line (and an accent tab with the kicker) rises last. Standing, every card leans back exactly as far as the book is
 * tilted, so it faces the camera square: the photo is undistorted and the words print flat, sharp and inside the 9:16
 * band. Each standing card casts a soft shadow onto the page. Between beats the layers fold flat (front first), a blank
 * leaf turns over the spine (rotateY 0 -> -180 about the gutter, shaded as it passes vertical) and the next spread pops
 * up, the photo card with a small paper overshoot. Statements: the back card is a big paper card with the line. Page
 * corners carry the running page number (the only figure). The camera drifts slowly in. Frame 0 is the first spread
 * standing. Deterministic: the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

  /** Table, cover, paper and ink from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(mixH(light, "#ffffff", 0.45), "#f3ead8", 0.25);
    var ink = lum(dark) < 0.08 ? dark : mixH(dark, "#000000", 0.55);
    // the accent printed on paper must stand off it
    var em = a;
    for (var i = 0; i < 6 && (lum(paper) + 0.05) / (lum(em) + 0.05) < 3; i++) em = mixH(em, ink, 0.25);
    var tab = a, onTab = lum(a) > 0.36 ? ink : "#ffffff";
    return { table: mixH(dark, "#000000", 0.2), tableLit: mixH(dark, light, 0.12), cover: mixH(a, dark, 0.45), paper: paper, page: mixH(paper, dark, 0.04), shade: mixH(paper, dark, 0.22), ink: ink, em: em, tab: tab, onTab: onTab, hill: a, hill2: mixH(a, paper, 0.45) };
  }

  /** Screen point of a book-plane point (x, y, z) under the camera. Pure (tests). */
  function project(L, x, y, z) {
    var t = (L.tilt * Math.PI) / 180;
    var yy = y * Math.cos(t) - z * Math.sin(t), zz = y * Math.sin(t) + z * Math.cos(t);
    var sx = L.cx + x, sy = L.cy + yy, k = L.P / (L.P - zz);
    return { x: L.ox + (sx - L.ox) * k, y: L.oy + (sy - L.oy) * k, k: k };
  }

  /** The book-plane y whose hinge line lands at screen y `sy` (bisection; the page runs monotonically). Pure. */
  function hingeAt(L, sy) {
    var lo = -L.BD / 2, hi = L.BD / 2;
    for (var n = 0; n < 40; n++) { var m = (lo + hi) / 2; if (project(L, 0, m, 0).y < sy) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /**
   * The book and its cards. Cards are given in screen terms (hinge line on screen, standing size on screen) and turned
   * into the book's own plane (x across from the spine, y toward the reader, z up). Standing cards face the camera
   * square. 9:16: the line's card stands between 288 and 1248 px. Pure (tests).
   */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3;
    var L = { W: W, H: H, tall: tall, wide: wide };
    L.BW = tall ? 0.94 * W : wide ? 0.6 * W : 0.9 * W;
    L.BD = tall ? 0.8 * L.BW : wide ? 0.62 * L.BW : 0.75 * L.BW;
    L.tilt = tall ? 52 : 56;
    L.P = tall ? 3000 : 2600;
    L.ox = W / 2; L.oy = tall ? 0.42 * H : 0.4 * H;
    L.cx = W / 2;
    var front = tall ? 0.79 * H : 0.95 * H;
    // place the book so its front edge lands at `front`
    var lo = 0, hi = 2 * H;
    for (var n = 0; n < 40; n++) { L.cy = (lo + hi) / 2; if (project(L, 0, L.BD / 2, 0).y < front) lo = L.cy; else hi = L.cy; }
    var spec = function (hingeY, w, h) {
      var y = hingeAt(L, hingeY), k = project(L, 0, y, 0).k;
      return { y: y, w: w / k, h: h / k, screen: { x: L.ox + (W / 2 - w / 2 - L.ox), y: hingeY - h, w: w, h: h } };
    };
    if (tall) {
      L.back = spec(0.548 * H, 0.8 * W, 0.44 * H);
      L.hill = spec(0.562 * H, 0.9 * W, 0.075 * H);
      L.front = spec(0.648 * H, 0.88 * W, 0.122 * H);
      L.stTxt = spec(0.62 * H, 0.84 * W, 0.42 * H);
    } else if (wide) {
      L.back = spec(0.63 * H, 0.36 * W, 0.52 * H);
      L.hill = spec(0.7 * H, 0.54 * W, 0.08 * H);
      L.front = spec(0.82 * H, 0.5 * W, 0.15 * H);
      L.stTxt = spec(0.76 * H, 0.5 * W, 0.62 * H);
    } else {
      L.back = spec(0.62 * H, 0.56 * W, 0.5 * H);
      L.hill = spec(0.68 * H, 0.8 * W, 0.08 * H);
      L.front = spec(0.8 * H, 0.72 * W, 0.16 * H);
      L.stTxt = spec(0.76 * H, 0.72 * W, 0.62 * H);
    }
    return L;
  }

  /** Screen box of a standing card hinged at card.y (it faces the camera square). Pure (tests). */
  function standing(L, card) {
    var a = project(L, -card.w / 2, card.y, 0);
    return { x: a.x, y: a.y - card.h * a.k, w: card.w * a.k, h: card.h * a.k };
  }

  /** Font size for a line on a card: at most `lines` lines (head bold about 0.58 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.58), h / (n * 1.14)));
    return best;
  }

  /** Scalloped hills strip as an SVG path in a w x h box. Pure (tests). */
  function hills(w, h, n) {
    var d = "M0 " + h.toFixed(1), step = w / n;
    for (var i = 0; i < n; i++) {
      var x0 = i * step, x1 = x0 + step, top = h * (i % 2 ? 0.34 : 0.08);
      d += " L" + x0.toFixed(1) + " " + (h * 0.62).toFixed(1) + " C" + (x0 + step * 0.12).toFixed(1) + " " + top.toFixed(1) + " " + (x1 - step * 0.12).toFixed(1) + " " + top.toFixed(1) + " " + x1.toFixed(1) + " " + (h * 0.62).toFixed(1);
    }
    return d + " L" + w.toFixed(1) + " " + h.toFixed(1) + " Z";
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var P = palette(S.brand), L = layout(W, H);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "radial-gradient(ellipse at 50% 38%, " + P.tableLit + " 0%, " + P.table + " 70%)" }, "popfx");
    var cam = div(host, { left: 0, top: 0, width: px(W), height: px(H), perspective: L.P + "px", perspectiveOrigin: px(L.ox) + " " + px(L.oy) });
    var drift = div(cam, { left: 0, top: 0, width: px(W), height: px(H), transformStyle: "preserve-3d", transformOrigin: px(L.ox) + " " + px(L.cy) });
    var book = div(drift, { left: px(L.cx - L.BW / 2), top: px(L.cy - L.BD / 2), width: px(L.BW), height: px(L.BD), transformStyle: "preserve-3d", transform: "rotateX(" + L.tilt + "deg)" });
    // cover, pages, gutter
    div(book, { left: px(-1.4 * u), top: px(-1.4 * u), width: px(L.BW + 2.8 * u), height: px(L.BD + 2.8 * u), background: P.cover, borderRadius: px(1.2 * u), transform: "translateZ(-3px)", boxShadow: "0 " + px(3 * u) + " " + px(6 * u) + " rgba(0,0,0,0.45)" });
    var pageCss = function (left) { return { left: left ? 0 : px(L.BW / 2), top: 0, width: px(L.BW / 2), height: px(L.BD), background: "linear-gradient(" + (left ? "90deg" : "270deg") + ", " + P.paper + " 0%, " + P.page + " 80%, " + P.shade + " 100%)", borderRadius: left ? px(0.8 * u) + " 0 0 " + px(0.8 * u) : "0 " + px(0.8 * u) + " " + px(0.8 * u) + " 0" }; };
    var pl = div(book, pageCss(true)), pr = div(book, pageCss(false));
    // a ribbon bookmark in the accent hangs over the right page's front edge onto the table
    var rib = div(book, { left: px(L.BW * 0.8), top: px(L.BD * 0.82), width: px(3.4 * u), height: px(L.BD * 0.18 + (L.tall ? 22 : 9) * u), background: "linear-gradient(90deg, " + mixH(P.tab, "#000000", 0.18) + ", " + P.tab + " 45%, " + mixH(P.tab, "#000000", 0.12) + ")", transform: "translateZ(0.2px)", clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - " + px(2.6 * u) + "), 0 100%)" });
    rib.setAttribute("data-why", "a ribbon bookmark: the book's one accent object outside the cards");
    // a thin printed frame line on both pages
    [pl, pr].forEach(function (p) { div(p, { left: px(2.4 * u), top: px(2.4 * u), right: px(2.4 * u), bottom: px(2.4 * u), border: "1px solid " + mixH(P.paper, P.ink, 0.25), borderRadius: px(0.6 * u) }); });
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
    // page numbers (the only figures): even on the left, odd on the right, changed at each turn
    var pnL = div(pl, { left: px(5.5 * u), bottom: px(4.6 * u), fontSize: px(3.4 * u), color: mixH(P.paper, P.ink, 0.55) }, "popnum");
    var pnR = div(pr, { right: px(5.5 * u), bottom: px(4.6 * u), fontSize: px(3.4 * u), color: mixH(P.paper, P.ink, 0.55) }, "popnum");
    // the camera drifts slowly in over the whole video
    gsap.set(drift, { scale: 1 });
    tl.to(drift, { scale: 1.05, duration: total, ease: "none" }, 0);
    // a leaf turns over the spine at every new beat
    var leaf = div(book, { left: px(L.BW / 2), top: 0, width: px(L.BW / 2), height: px(L.BD), background: P.paper, transformOrigin: "0% 50%", transform: "translateZ(2px) rotateY(0deg)", opacity: 0, borderRadius: "0 " + px(0.8 * u) + " " + px(0.8 * u) + " 0" });
    var leafShade = div(leaf, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(90deg, rgba(0,0,0,0.18), rgba(0,0,0,0) 60%)", opacity: 0.6 });
    var layerZ = 0;
    var card = function (spec, flatForward, css) {
      // hinge line at spec.y (book plane); the card extends up from its hinge when standing
      layerZ += 0.6;
      var c = div(book, Object.assign({ left: px(L.BW / 2 - spec.w / 2), top: px(L.BD / 2 + spec.y - spec.h), width: px(spec.w), height: px(spec.h), transformOrigin: "50% 100%", transformStyle: "preserve-3d", backfaceVisibility: "visible" }, css || {}));
      var down = 0;
      c._down = down;
      c.style.transform = "translateZ(" + layerZ.toFixed(1) + "px) rotateX(" + down + "deg)";
      gsap.set(c, { z: layerZ, rotationX: down });
      return c;
    };
    var shadow = function (spec) {
      var s = div(book, { left: px(L.BW / 2 - spec.w * 0.52), top: px(L.BD / 2 + spec.y - 0.02 * L.BD), width: px(spec.w * 1.04), height: px(0.16 * L.BD), background: "radial-gradient(ellipse at 50% 20%, rgba(0,0,0,0.32), rgba(0,0,0,0) 68%)", transform: "translateZ(0.3px)", opacity: 0 });
      return s;
    };
    var words = function (box, line, fs, color) {
      var tx = div(box, { position: "relative", fontSize: px(fs), color: color }, "popline");
      var spans = [];
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginRight = "0.26em"; return; }
          var s = document.createElement("span");
          s.className = "popword";
          s.textContent = w;
          if (em) s.style.color = P.em;
          tx.appendChild(s);
          spans.push(s);
        });
      });
      return { tx: tx, spans: spans };
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layers = [], shadows = [], spansAll = [];
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var bk = card(L.back, true, { background: "#fbf8f1", borderRadius: px(0.6 * u), boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)" });
        var ph = div(bk, { left: px(2 * u), top: px(2 * u), right: px(2 * u), bottom: px(2 * u), overflow: "hidden", borderRadius: px(0.3 * u) });
        var img = div(ph, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(img);
        bk.setAttribute("data-why", "the photo printed on card at the back of the spread: it swings up as the spread opens and faces the camera square");
        gsap.set(img, { scale: 1 });
        tl.to(img, { scale: 1.05, duration: Math.max(1, (tNext != null ? tNext : endT) - t0), ease: "none" }, t0);
        layers.push(bk); shadows.push(shadow(L.back));
        var hl = card(L.hill, false, {});
        var hh = L.hill.h, hw = L.hill.w;
        hl.innerHTML = '<svg width="' + hw.toFixed(1) + '" height="' + hh.toFixed(1) + '" viewBox="0 0 ' + hw.toFixed(1) + " " + hh.toFixed(1) + '" style="position:absolute;left:0;top:0;overflow:visible"><path d="' + hills(hw, hh * 1.0, 7) + '" transform="translate(0 ' + (hh * 0.18).toFixed(1) + ') scale(1 0.82)" fill="' + P.hill2 + '"/><path d="' + hills(hw, hh, 5) + '" fill="' + P.hill + '"/></svg>';
        layers.push(hl);
        if (line || kick) {
          var fr = card(L.front, false, { background: P.paper, borderRadius: px(1 * u), boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.1)" });
          var pad = 3 * u, fbox = div(fr, { left: px(pad), top: px(pad * 0.7), width: px(L.front.w - 2 * pad), height: px(L.front.h - 1.4 * pad), display: "flex", flexDirection: "column", justifyContent: "center" });
          var room = L.front.h - 1.4 * pad;
          if (kick) {
            var kt = div(fr, { left: px(pad), top: px(-3.6 * u), height: px(4.2 * u), padding: "0 " + px(1.8 * u), lineHeight: px(4.2 * u), background: P.tab, color: P.onTab, fontSize: px(2.4 * u), borderRadius: px(0.8 * u) + " " + px(0.8 * u) + " 0 0" }, "popkick");
            kt.textContent = kick;
          }
          if (line) {
            var fs = Math.max(3.6 * u, fit(line, L.front.w - 2 * pad, room, (L.tall ? 7.6 : 6.4) * u, 3));
            var wd = words(fbox, line, fs, P.ink);
            for (var tries = 0; tries < 8 && wd.tx.offsetHeight > room && fs > 3.2 * u; tries++) { fs *= 0.9; wd.tx.style.fontSize = px(fs); }
            spansAll = wd.spans;
          }
          fr.setAttribute("data-why", "the line on its own paper card at the front: it rises last and faces the camera square, so the words print flat inside the band");
          layers.push(fr); shadows.push(shadow(L.front));
        }
      } else {
        var sc = card(L.stTxt, true, { background: P.paper, borderRadius: px(1 * u), boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.1)" });
        var spad = 4 * u, sbox = div(sc, { left: px(spad), top: px(spad), width: px(L.stTxt.w - 2 * spad), height: px(L.stTxt.h - 2 * spad), display: "flex", flexDirection: "column", justifyContent: "center" });
        if (kick) { var sk = div(sbox, { position: "relative", fontSize: px(2.6 * u), color: P.em, marginBottom: px(1.6 * u) }, "popkick"); sk.textContent = kick; }
        var sroom = L.stTxt.h - 2 * spad - (kick ? 4.4 * u : 0);
        var sfs = Math.max(4 * u, fit(line, L.stTxt.w - 2 * spad, sroom, (L.tall ? 11 : 9) * u, 5));
        var swd = words(sbox, line, sfs, P.ink);
        for (var st = 0; st < 8 && swd.tx.offsetHeight > sroom && sfs > 3.4 * u; st++) { sfs *= 0.9; swd.tx.style.fontSize = px(sfs); }
        spansAll = swd.spans;
        sc.setAttribute("data-why", "a words-only beat: one big paper card swings up with the line printed on it");
        layers.push(sc); shadows.push(shadow(L.stTxt));
        var sh2 = card(L.hill, false, {});
        sh2.innerHTML = '<svg width="' + L.hill.w.toFixed(1) + '" height="' + L.hill.h.toFixed(1) + '" style="position:absolute;left:0;top:0"><path d="' + hills(L.hill.w, L.hill.h, 5) + '" fill="' + P.hill + '"/></svg>';
        gsap.set(sh2, { y: 0.4 * L.BD });
        layers.push(sh2);
      }
      // page numbers turn with the leaf
      [[pnL, 2 * k + 2], [pnR, 2 * k + 3]].forEach(function (q) {
        var n = document.createElement("span");
        n.textContent = String(q[1]);
        n.style.position = "absolute"; n.style.right = q[0] === pnR ? "0" : ""; n.style.left = q[0] === pnL ? "0" : "";
        q[0].appendChild(n);
        if (k > 0) { gsap.set(n, { opacity: 0 }); tl.set(n, { opacity: 1 }, t0 - 0.12); }
        if (tNext != null) tl.set(n, { opacity: 0 }, tNext - 0.12);
      });
      var up = function () { return -L.tilt; };
      if (k === 0) {
        layers.forEach(function (c) { gsap.set(c, { rotationX: up(c) }); });
        shadows.forEach(function (s) { gsap.set(s, { opacity: 1 }); });
      } else {
        layers.forEach(function (c) { gsap.set(c, { opacity: 0 }); });
        // back card swings up with a small paper overshoot; the rest follow
        layers.forEach(function (c, j) {
          var st0 = t0 + 0.04 + j * 0.13;
          var dur = j === 0 ? 0.78 : 0.6;
          tl.fromTo(c, { rotationX: c._down }, { rotationX: up(c), duration: dur, ease: "back.out(1.25)", immediateRender: false }, st0);
          tl.fromTo(c, { opacity: 0 }, { opacity: 1, duration: dur * 0.35, ease: "power1.out", immediateRender: false }, st0);
        });
        shadows.forEach(function (s, j) { tl.to(s, { opacity: 1, duration: 0.5, ease: "power2.out" }, t0 + 0.2 + j * 0.13); });
        if (spansAll.length) { gsap.set(spansAll, { opacity: 0, y: u * 1.4 }); tl.to(spansAll, { opacity: 1, y: 0, duration: 0.38, ease: "power3.out", stagger: 0.045 }, t0 + 0.42); }
      }
      if (tNext != null) {
        // fold flat (front first), then hide under the turning leaf
        var rev = layers.slice().reverse();
        rev.forEach(function (c, j) { tl.to(c, { rotationX: c._down, duration: 0.36, ease: "power2.in" }, tNext - 0.78 + j * 0.08); });
        shadows.forEach(function (s) { tl.to(s, { opacity: 0, duration: 0.25, ease: "power2.in" }, tNext - 0.78); });
        rev.forEach(function (c, j) { tl.to(c, { opacity: 0, duration: 0.16, ease: "power1.in" }, tNext - 0.58 + j * 0.08); });
        tl.set(leaf, { opacity: 1 }, tNext - 0.4);
        tl.fromTo(leaf, { rotationY: 0 }, { rotationY: -180, duration: 0.55, ease: "power2.inOut", immediateRender: false }, tNext - 0.4);
        tl.fromTo(leafShade, { opacity: 0.1 }, { opacity: 0.9, duration: 0.275, ease: "power1.in", immediateRender: false }, tNext - 0.4);
        tl.to(leafShade, { opacity: 0.1, duration: 0.275, ease: "power1.out" }, tNext - 0.125);
        tl.set(leaf, { opacity: 0 }, tNext + 0.16);
      }
    });
  }

  G.PulsePopup = { build: build, palette: palette, layout: layout, project: project, hingeAt: hingeAt, standing: standing, fit: fit, hills: hills };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePopup;
})(typeof window !== "undefined" ? window : globalThis);
