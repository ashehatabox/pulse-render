/*
 * Pulse Look part "memphis" (Video styles plan §6.3, Look "Memphis 80s": flat candy shapes, squiggles and confetti
 * dots, a terrazzo floor, simple geometric parts doing a small dance; all code-drawn SVG, ideas only).
 *
 * data.lookWorld = "memphis" (set by a Look's `world: "memphis"`, e.g. look.memphis-80s). The whole video plays in #fx
 * (z 6), one composition per beat on a flat pastel ground. Colours come from the brand: the accent plus two candy
 * partners turned round the colour wheel from it (hue + 150° and + 210°, same strength), a pale tint of the accent as
 * the ground, the brand's darkest tone as the ink. Each beat: the photo inside a flat geometric window that changes
 * every beat (circle, arch, pill, slanted slab) with a different candy shape set behind it (no borders, no shadows);
 * 7-9 Memphis parts scattered round it from a seed (squiggle, zigzag, triangle, ring, dot grid, half disc, plus,
 * confetti dots), each doing its own small dance (a sine sway and bob, offset phases, never twins); a terrazzo strip at
 * the foot; the line big in the head font in the ink, words tilting a degree or two in turn, *emphasis* on a soft
 * candy pill with a squiggle drawn on under it; the kicker in a candy pill. Between beats a big candy disc swoops in
 * from a corner, covers the frame and rolls off the other way with a triangle chasing it (0.55 s centred on the cut).
 * Frame 0 is the first composition finished. Deterministic: seeded hashes and the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

  function hsl(h) {
    var c = rgb(h).map(function (v) { return v / 255; }), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, d = mx - mn, s = 0, hu = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      hu = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
      hu *= 60; if (hu < 0) hu += 360;
    }
    return [hu, s, l];
  }
  function fromHsl(hu, s, l) {
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hu / 60) % 2) - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (hu < 60) { r = c; g = x; } else if (hu < 120) { r = x; g = c; } else if (hu < 180) { g = c; b = x; } else if (hu < 240) { g = x; b = c; } else if (hu < 300) { r = x; b = c; } else { r = c; b = x; }
    return toHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  /** Seeded value in [0, 1) from two integers. Pure (tests). */
  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Ground, ink and three candy colours from the brand accent. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var dark = lum(g) <= lum(k) ? g : k;
    var A = hsl(a), s = Math.max(0.55, Math.min(0.85, A[1])), l = 0.62;
    var c0 = fromHsl(A[0], s, Math.min(0.6, Math.max(0.5, A[2])));
    var c1 = fromHsl((A[0] + 150) % 360, s * 0.9, l + 0.04);
    var c2 = fromHsl((A[0] + 210) % 360, s * 0.85, l);
    return { ground: fromHsl(A[0], 0.6, 0.93), ground2: fromHsl((A[0] + 150) % 360, 0.45, 0.92), ink: mixH(dark, "#000000", 0.25), candy: [c0, c1, c2], pale: [mixH(c0, "#ffffff", 0.55), mixH(c1, "#ffffff", 0.5), mixH(c2, "#ffffff", 0.5)] };
  }

  /** The photo window shape for beat k: circle, arch, pill or slab. Pure (tests). */
  function shapeOf(k) { return ["arch", "circle", "slab", "pill"][k % 4]; }

  /** Boxes for one beat. 9:16: kicker, line and photo inside the 288-1248 px band; terrazzo below it. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      if (!photo) return { text: { x: 0.12 * W, y: 0.22 * H, w: 0.76 * W, h: 0.5 * H }, floor: 0.86 * H };
      var pw = Math.min(0.44 * W, 0.7 * H);
      return { pic: { x: 0.07 * W, y: (0.86 * H - pw) / 2 + 0.01 * H, w: pw, h: pw }, text: { x: 0.07 * W + pw + 6 * u, y: 0.2 * H, w: W - (0.07 * W + pw + 6 * u) - 0.06 * W, h: 0.54 * H }, floor: 0.86 * H };
    }
    if (!photo) return { text: { x: 9 * u, y: 0.26 * H, w: W - 18 * u, h: 0.36 * H }, floor: 0.78 * H };
    return { text: { x: 8 * u, y: 0.17 * H, w: W - 16 * u, h: 0.175 * H }, pic: { x: 0.14 * W, y: 0.36 * H, w: 0.72 * W, h: 0.285 * H }, floor: 0.78 * H };
  }

  /** Font size: at most `lines` lines, the longest word on one line (bold head font ≈ 0.62 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.66), (w * lines) / (chars * 0.6), h / (lines * 1.15));
  }

  /** A sine ease for a dance: value = amplitude · sin(2π · cycles · p + phase). Pure. */
  function sway(cycles, phase) { return function (p) { return Math.sin(2 * Math.PI * cycles * p + phase); }; }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) { var n = document.createElementNS(SVGNS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }

  /** One Memphis part as an SVG of size s in colour c. */
  function part(kind, s, c, ink) {
    var sv = svgEl("svg", { width: s, height: s, viewBox: "0 0 100 100" });
    sv.style.overflow = "visible";
    var sw = 9;
    if (kind === "squiggle") sv.appendChild(svgEl("path", { d: "M5 50 Q17.5 20 30 50 T55 50 T80 50 T105 50", fill: "none", stroke: c, "stroke-width": sw, "stroke-linecap": "round" }));
    else if (kind === "zigzag") sv.appendChild(svgEl("path", { d: "M5 65 L22 35 L39 65 L56 35 L73 65 L90 35", fill: "none", stroke: c, "stroke-width": sw, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    else if (kind === "triangle") sv.appendChild(svgEl("path", { d: "M50 8 L94 88 L6 88 Z", fill: c }));
    else if (kind === "ring") sv.appendChild(svgEl("circle", { cx: 50, cy: 50, r: 34, fill: "none", stroke: c, "stroke-width": 13 }));
    else if (kind === "half") sv.appendChild(svgEl("path", { d: "M6 62 A44 44 0 0 1 94 62 Z", fill: c }));
    else if (kind === "plus") { sv.appendChild(svgEl("rect", { x: 40, y: 8, width: 20, height: 84, rx: 4, fill: c })); sv.appendChild(svgEl("rect", { x: 8, y: 40, width: 84, height: 20, rx: 4, fill: c })); }
    else if (kind === "dots") { for (var r = 0; r < 4; r++) for (var q = 0; q < 4; q++) sv.appendChild(svgEl("circle", { cx: 14 + q * 24, cy: 14 + r * 24, r: 5.5, fill: ink })); }
    else if (kind === "confetti") { [[20, 30], [62, 18], [44, 62], [82, 70], [14, 80]].forEach(function (p, j) { sv.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: j % 2 ? 7 : 9, fill: j % 2 ? ink : c })); }); }
    return sv;
  }

  /** Where the parts go: seeded spots round the picture, away from the line's box. Pure (tests). */
  function spots(k, W, H, L) {
    var kinds = ["squiggle", "zigzag", "triangle", "ring", "dots", "half", "plus", "confetti"];
    var out = [], tries = 0, u = Math.min(W, H) / 100, n = 8;
    var hit = function (x, y, s, b) { return b && x + s > b.x && x < b.x + b.w && y + s > b.y && y < b.y + b.h; };
    while (out.length < n && tries < 200) {
      tries++;
      var s = (9 + hash(k * 97 + tries, 1) * 9) * u;
      var x = (0.02 + hash(k * 97 + tries, 2) * 0.96) * W - s / 2, y = (0.04 + hash(k * 97 + tries, 3) * (L.floor / H - 0.08)) * H - s / 2;
      if (x < -0.3 * s || x + s > W + 0.3 * s) continue;
      var tb = L.text ? { x: L.text.x - 2 * u, y: L.text.y - 2 * u, w: L.text.w + 4 * u, h: L.text.h + 4 * u } : null;
      if (hit(x, y, s, tb)) continue;
      if (L.pic && hit(x, y, s, { x: L.pic.x + 0.18 * L.pic.w, y: L.pic.y + 0.18 * L.pic.h, w: 0.64 * L.pic.w, h: 0.64 * L.pic.h })) continue;
      if (out.some(function (p) { return Math.hypot(p.x - x, p.y - y) < (p.s + s) * 0.55; })) continue;
      out.push({ kind: kinds[(k * 3 + out.length) % kinds.length], x: x, y: y, s: s, c: out.length % 3, rot: (hash(k * 97 + tries, 4) - 0.5) * 50 });
    }
    return out;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand);
    var host = document.createElement("div");
    host.className = "memphisfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.ground });
    el("fx").appendChild(host);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var terrazzo = function (pg, y, k) {
      var t = document.createElement("div");
      Object.assign(t.style, { position: "absolute", left: 0, top: px(y), width: px(W), height: px(H - y), background: P.pale[(k + 1) % 3], overflow: "hidden", zIndex: 1 });
      var sv = svgEl("svg", { width: W, height: H - y });
      for (var j = 0; j < 70; j++) {
        var cx = hash(k * 131 + j, 41) * W, cy = hash(k * 131 + j, 43) * (H - y), r = (0.5 + hash(k * 131 + j, 47) * 1.3) * u;
        var a = hash(k * 131 + j, 53) * 6.283, pts = [0, 1, 2, 3].map(function (q) { var aa = a + q * 1.57 + hash(j, q) * 0.6, rr = r * (0.6 + hash(j, q + 9) * 0.6); return (cx + Math.cos(aa) * rr).toFixed(1) + "," + (cy + Math.sin(aa) * rr).toFixed(1); });
        sv.appendChild(svgEl("polygon", { points: pts.join(" "), fill: j % 4 === 0 ? P.ink : P.candy[j % 3] }));
      }
      t.appendChild(sv);
      pg.appendChild(t);
      return t;
    };
    var words = function (box, line, fs, centre) {
      var t = document.createElement("div");
      t.className = "memline";
      Object.assign(t.style, { position: "absolute", left: px(box.x), top: px(box.y), width: px(box.w), fontSize: px(fs), color: P.ink, zIndex: 20, textAlign: centre ? "center" : "left" });
      var spans = [], ems = [], n = 0;
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = "0.24em"; return; }
          var s = document.createElement("span");
          s.className = em ? "memword mememph" : "memword";
          s.textContent = w;
          s.style.transform = "rotate(" + (n % 2 ? 1.6 : -1.6) + "deg)";
          if (em) { s.style.background = P.pale[n % 3]; s.style.borderRadius = "0.3em"; s.style.padding = "0 0.14em"; ems.push(s); }
          n++;
          t.appendChild(s);
          spans.push(s);
        });
      });
      return { node: t, spans: spans, ems: ems };
    };
    var pages = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.6, tNext - t0 + 0.4);
      var pg = document.createElement("div");
      pg.className = "memphispage";
      Object.assign(pg.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, background: k % 2 ? P.ground2 : P.ground, overflow: "hidden" });
      host.appendChild(pg);
      pages.push(pg);
      terrazzo(pg, L.floor, k);
      // the scattered parts, each with its own small dance
      spots(k, W, H, L).forEach(function (sp, j) {
        var d = document.createElement("div");
        Object.assign(d.style, { position: "absolute", left: px(sp.x), top: px(sp.y), width: px(sp.s), height: px(sp.s), zIndex: 3 });
        var inner = document.createElement("div");
        Object.assign(inner.style, { width: "100%", height: "100%", transform: "rotate(" + sp.rot.toFixed(1) + "deg)" });
        inner.appendChild(part(sp.kind, sp.s, P.candy[sp.c], P.ink));
        d.appendChild(inner);
        pg.appendChild(d);
        var ph = hash(k * 13 + j, 61) * 6.283, cyc = Math.max(1, Math.round(span / (1.1 + hash(k * 13 + j, 67) * 0.8)));
        tl.fromTo(d, { rotation: 0, y: 0 }, { rotation: 7 + j % 3 * 3, y: (j % 2 ? 1 : -1) * 1.4 * u, duration: span, ease: sway(cyc, ph), immediateRender: k === 0 }, t0 - (k ? 0.3 : 0));
        if (k > 0) tl.fromTo(inner, { scale: 0.55, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.42, ease: "back.out(1.6)", immediateRender: false }, t0 + 0.1 + j * 0.05);
      });
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var sh = shapeOf(k), R = L.pic;
        // the candy shape behind the window: a different shape, offset, never a border or a shadow
        var back = document.createElement("div");
        var bs = Math.max(R.w, R.h) * 0.62;
        Object.assign(back.style, { position: "absolute", left: px(R.x + (k % 2 ? R.w - bs * 0.72 : -bs * 0.28)), top: px(R.y + R.h - bs * 0.7), width: px(bs), height: px(bs), background: P.candy[(k + 1) % 3], borderRadius: k % 2 ? "50%" : "8%", zIndex: 4, transform: "rotate(" + (k % 2 ? 0 : 12) + "deg)" });
        pg.appendChild(back);
        var win = document.createElement("div");
        var br = sh === "circle" ? "50%" : sh === "arch" ? px(R.w / 2) + " " + px(R.w / 2) + " " + px(2 * u) + " " + px(2 * u) : sh === "pill" ? px(Math.min(R.w, R.h) / 2) : px(1.5 * u);
        Object.assign(win.style, { position: "absolute", left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), borderRadius: br, overflow: "hidden", zIndex: 5, background: P.pale[0] });
        if (sh === "circle") { var c = Math.min(R.w, R.h); Object.assign(win.style, { left: px(R.x + (R.w - c) / 2), top: px(R.y + (R.h - c) / 2), width: px(c), height: px(c) }); }
        if (sh === "slab") win.style.clipPath = "polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)";
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        win.appendChild(pic);
        pg.appendChild(win);
        win.setAttribute("data-why", "photo in this beat's Memphis window (" + sh + "), a slow push; the parts dance round it");
        tl.fromTo(pic, { scale: 1.02 }, { scale: 1.08, duration: span, ease: "none", immediateRender: k === 0 }, t0);
        if (k > 0) {
          tl.fromTo(win, { y: 6 * u, rotation: k % 2 ? -4 : 4 }, { y: 0, rotation: 0, duration: 0.6, ease: "back.out(1.3)", immediateRender: false }, t0 + 0.05);
          tl.fromTo(back, { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.5)", immediateRender: false }, t0 + 0.15);
        }
      }
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var box = L.text;
      if (line) {
        var fs = photo ? Math.max((wide ? 4.6 : 6) * u, fit(line, box.w, box.h, (wide ? 8 : 10.5) * u, wide ? 4 : 3)) : Math.max(6 * u, fit(line, box.w, box.h, (wide ? 11 : 13) * u, 4));
        var wd = words(box, line, fs, !photo);
        pg.appendChild(wd.node);
        var th = wd.node.offsetHeight || fs * 2.4;
        var ty = photo ? (wide ? box.y + Math.max(0, (box.h - th) / 2) : box.y + Math.max(0, box.h - th)) : box.y + Math.max(0, (box.h - th) / 2);
        wd.node.style.top = px(ty);
        if (kick) {
          var kp = document.createElement("div");
          kp.className = "memkick";
          kp.textContent = kick;
          var kfs = Math.max(3.4 * u, fs * 0.38);
          Object.assign(kp.style, { position: "absolute", left: px(photo || !true ? box.x : box.x), top: px(ty - kfs * 2.1), fontSize: px(kfs), background: P.candy[k % 3], color: lum(P.candy[k % 3]) > 0.35 ? P.ink : "#ffffff", padding: "0.25em 0.8em", borderRadius: "999px", zIndex: 21 });
          if (!photo) { kp.style.left = px(W / 2); kp.style.transform = "translateX(-50%)"; }
          pg.appendChild(kp);
        }
        // a squiggle drawn on under each emphasis word
        wd.ems.forEach(function (s, j) {
          var r = { x: s.offsetLeft, y: s.offsetTop, w: s.offsetWidth || fs * 3, h: s.offsetHeight || fs };
          var sv = svgEl("svg", { width: r.w, height: fs * 0.32, viewBox: "0 0 100 20", preserveAspectRatio: "none" });
          Object.assign(sv.style, { position: "absolute", left: px(r.x), top: px(r.y + r.h * 0.98), overflow: "visible" });
          var path = svgEl("path", { d: "M2 10 Q14.5 0 27 10 T52 10 T77 10 T98 10", fill: "none", stroke: P.candy[(k + j + 2) % 3], "stroke-width": 5, "stroke-linecap": "round", pathLength: 100 });
          path.style.strokeDasharray = "100 100";
          sv.appendChild(path);
          wd.node.appendChild(sv);
          gsap.set(path, { attr: { "stroke-dashoffset": k === 0 ? 0 : 100 } });
          if (k > 0) tl.to(path, { attr: { "stroke-dashoffset": 0 }, duration: 0.5, ease: "power2.out" }, t0 + 0.6);
        });
        if (k > 0) {
          gsap.set(wd.spans, { opacity: 0, y: fs * 0.4 });
          tl.to(wd.spans, { opacity: 1, y: 0, duration: 0.45, ease: "back.out(1.4)", stagger: 0.06 }, t0 + 0.25);
        }
      }
      if (k === 0) return;
      // the swoop: a big candy disc rolls in from a corner, covers the cut and rolls off; a triangle chases it
      var prev = pages[k - 1];
      var D = Math.hypot(W, H) * 1.15;
      var disc = document.createElement("div");
      Object.assign(disc.style, { position: "absolute", left: px(W / 2 - D / 2), top: px(H / 2 - D / 2), width: px(D), height: px(D), borderRadius: "50%", background: P.candy[k % 3], zIndex: 990 });
      host.appendChild(disc);
      var tri = part("triangle", 30 * u, P.candy[(k + 2) % 3], P.ink);
      var tw = document.createElement("div");
      Object.assign(tw.style, { position: "absolute", left: px(W / 2 - 15 * u), top: px(H / 2 - 15 * u), width: px(30 * u), height: px(30 * u), zIndex: 991 });
      tw.appendChild(tri);
      host.appendChild(tw);
      var sx = k % 2 ? 1 : -1;
      gsap.set(pg, { autoAlpha: 0 });
      gsap.set(disc, { x: sx * -W * 1.1, y: H * 0.7, autoAlpha: 0 });
      gsap.set(tw, { x: sx * -W, y: H * 0.5, rotation: -40, autoAlpha: 0 });
      tl.set(disc, { autoAlpha: 1 }, t0 - 0.3);
      tl.to(disc, { x: 0, y: 0, duration: 0.3, ease: "power2.in" }, t0 - 0.3);
      tl.set(pg, { autoAlpha: 1 }, t0);
      tl.set(prev, { autoAlpha: 0 }, t0 + 0.02);
      tl.to(disc, { x: sx * W * 1.15, y: -H * 0.75, duration: 0.32, ease: "power2.out" }, t0);
      tl.set(disc, { autoAlpha: 0 }, t0 + 0.33);
      tl.set(tw, { autoAlpha: 1 }, t0 - 0.18);
      tl.to(tw, { x: sx * W, y: -H * 0.5, rotation: 160, duration: 0.6, ease: "power1.inOut" }, t0 - 0.18);
      tl.set(tw, { autoAlpha: 0 }, t0 + 0.43);
    });
  }

  G.PulseMemphis = { build: build, palette: palette, layout: layout, fit: fit, spots: spots, shapeOf: shapeOf, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseMemphis;
})(typeof window !== "undefined" ? window : globalThis);
