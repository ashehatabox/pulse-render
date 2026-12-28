/*
 * Pulse Look part "ink" (Video styles plan §6.3, Look "Ink cartoon": thick uneven black outline, flat fill, long
 * shadows, an 8 + 2 palette, 12 fps; ideas only, nothing copied).
 *
 * data.lookWorld = "ink" (set by a Look's `world: "ink"`, e.g. look.ink-cartoon). The whole video plays in #fx (z 6),
 * one comic panel per beat on a flat ground. The owner's PHOTO ITSELF becomes the cartoon cel (an SVG filter, no
 * drawing over it): smoothed (blur + a morphological opening so texture becomes flat shapes), its brightness mapped
 * onto five flat tones from the brand (ink, ink toward accent, accent, accent toward paper, paper), and the outlines
 * taken from the borders between those flat shapes (a Laplacian of the posterised fills, thresholded, thickened) and
 * pushed by a low-frequency noise so they run uneven; the noise seed changes on twos at 12 fps, so the ink boils like
 * hand-redrawn cels. The panel has a thick ink border with uneven corners and a long flat 45° shadow; the line sits in
 * a caption box (paper, thick border, its own long shadow) in the head font, upper case, *emphasis* on an accent
 * block; the kicker on a tilted ink tag. Everything moves on 12 fps steps (GSAP `steps()` eases): the panel's push,
 * the slam of each new panel (three snapped frames and a squash), the caption box's pop. Between beats three thick
 * speed strokes cross the frame for three frames while the new panel slams in. Statements are a big caption box only.
 * Frame 0 is the first panel finished. Deterministic: seeded hashes and the timeline only.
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

  /** Seeded value in [0, 1) from two integers. Pure (tests). */
  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** The 8 + 2 palette from the brand: five cel tones, ground, shadow, ink and paper. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var light = lum(g) > lum(k) ? g : k, dark = light === g ? k : g;
    var ink = mixH(dark, "#000000", 0.35), paper = mixH(light, "#fff6e0", 0.3);
    var tones = [ink, mixH(ink, a, 0.55), a, mixH(a, paper, 0.55), paper];
    var ground = mixH(paper, a, 0.22);
    return { ink: ink, paper: paper, accent: a, tones: tones, ground: ground, ground2: mixH(paper, a, 0.38), shadow: mixH(ground, ink, 0.3), onAccent: con(ink, a) >= con(paper, a) ? ink : paper };
  }

  /** feFunc tableValues for one channel (0 = R, 1 = G, 2 = B) of the five tones. Pure (tests). */
  function table(tones, ch) { return tones.map(function (t) { return (rgb(t)[ch] / 255).toFixed(3); }).join(" "); }

  /** Boxes for one beat. 9:16: kicker, panel and caption inside the 288-1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      if (!photo) return { cap: { x: 0.16 * W, y: 0.2 * H, w: 0.64 * W, h: 0.5 * H } };
      var ph = 0.7 * H, pw = Math.min((W >= H * 1.2 ? 0.46 : 0.42) * W, ph * 0.95); // audit 26: square gives the line a wider column
      return { panel: { x: 0.05 * W, y: 0.1 * H, w: pw, h: ph }, cap: { x: 0.05 * W + pw + 6 * u, y: 0.3 * H, w: W - (0.05 * W + pw + 6 * u) - 0.05 * W, h: 0.4 * H }, kick: { x: 0.05 * W + pw + 6 * u, y: 0.2 * H } };
    }
    if (!photo) return { cap: { x: 10 * u, y: 0.27 * H, w: W - 22 * u, h: 0.32 * H } };
    return { kick: { x: 8 * u, y: 0.152 * H }, panel: { x: 7 * u, y: 0.18 * H, w: W - 17 * u, h: 0.335 * H }, cap: { x: 9 * u, y: 0.538 * H, w: W - 21 * u, h: 0.105 * H } };
  }

  /** Font size: bold upper case ≈ 0.7 em a letter; at most `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.84), (w * lines) / (chars * 0.76), h / (lines * 1.14));
  }

  /** A flat 45° long shadow as a box-shadow list, `n` px deep. Pure (tests). */
  function longShadow(n, c) { var out = []; for (var j = 1; j <= Math.round(n); j += 1) out.push(j + "px " + j + "px 0 " + c); return out.join(", "); }

  /** The boil seed at time t: three drawings cycling, a new one every 1/12 s (on twos at 24). Pure (tests). */
  function boilSeed(t) { return 1 + (Math.floor(t * 12 + 1e-6) % 3); }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) { var n = document.createElementNS(SVGNS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }

  /** The cel filter: flat brand tones + uneven outlines from the fills' borders. */
  function celFilter(id, P, u) {
    var f = svgEl("filter", { id: id, x: "0", y: "0", width: "1", height: "1", "color-interpolation-filters": "sRGB" });
    var add = function (tag, attrs, kids) { var n = svgEl(tag, attrs); (kids || []).forEach(function (c) { n.appendChild(c); }); f.appendChild(n); return n; };
    var r = Math.max(2, 0.36 * u);
    add("feGaussianBlur", { in: "SourceGraphic", stdDeviation: (0.28 * u).toFixed(2), result: "b0" });
    add("feMorphology", { in: "b0", operator: "erode", radius: r.toFixed(1), result: "b1" });
    add("feMorphology", { in: "b1", operator: "dilate", radius: r.toFixed(1), result: "b" });
    add("feColorMatrix", { in: "b", type: "matrix", values: "0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0", result: "s" });
    add("feComponentTransfer", { in: "s", result: "post" }, [0, 1, 2].map(function (ch) { return svgEl(["feFuncR", "feFuncG", "feFuncB"][ch], { type: "discrete", tableValues: table(P.tones, ch) }); }));
    add("feColorMatrix", { in: "post", type: "matrix", values: "0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0", result: "g" });
    add("feConvolveMatrix", { in: "g", order: "3", kernelMatrix: "-1 -1 -1 -1 8 -1 -1 -1 -1", preserveAlpha: "true", result: "e" });
    add("feColorMatrix", { in: "e", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 0 0 0 -0.2", result: "m" });
    add("feMorphology", { in: "m", operator: "dilate", radius: Math.max(1.2, 0.17 * u).toFixed(1), result: "d" });
    var turb = add("feTurbulence", { type: "fractalNoise", baseFrequency: "0.03", numOctaves: "1", seed: "1", result: "n" });
    add("feDisplacementMap", { in: "d", in2: "n", scale: (0.7 * u).toFixed(1), xChannelSelector: "R", yChannelSelector: "G", result: "dd" });
    add("feFlood", { "flood-color": P.ink, result: "inkc" });
    add("feComposite", { in: "inkc", in2: "dd", operator: "in", result: "lines" });
    add("feMerge", {}, [svgEl("feMergeNode", { in: "post" }), svgEl("feMergeNode", { in: "lines" })]);
    return { node: f, turb: turb };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand);
    var fps = function (d) { return "steps(" + Math.max(1, Math.round(d * 12)) + ")"; };
    var host = document.createElement("div");
    host.className = "inkfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.ground });
    el("fx").appendChild(host);
    var defs = svgEl("svg", { width: 0, height: 0 });
    defs.style.position = "absolute";
    var dd = svgEl("defs", {});
    defs.appendChild(dd);
    host.appendChild(defs);
    // flat background parts with their own long shadows (static)
    var sun = document.createElement("div");
    var sd = (wide ? 0.5 : 0.62) * W;
    Object.assign(sun.style, { position: "absolute", left: px(W - sd * 0.62), top: px(-sd * 0.3), width: px(sd), height: px(sd), borderRadius: "50%", background: P.ground2, zIndex: 1 });
    host.appendChild(sun);
    var band = document.createElement("div");
    Object.assign(band.style, { position: "absolute", left: px(-0.2 * W), top: px((wide ? 0.82 : 0.74) * H), width: px(1.4 * W), height: px((wide ? 0.07 : 0.05) * H), background: P.ground2, transform: "rotate(-8deg)", zIndex: 1 });
    host.appendChild(band);

    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var turbs = [];
    var caption = function (pg, box, line, fs, big) {
      var c = document.createElement("div");
      c.className = "inkcap";
      Object.assign(c.style, { position: "absolute", left: px(box.x), top: px(box.y), width: px(box.w), background: P.paper, color: P.ink, border: px(0.9 * u) + " solid " + P.ink, borderRadius: px(1.2 * u) + " " + px(2 * u) + " " + px(1 * u) + " " + px(1.6 * u), padding: px(1.6 * u) + " " + px(2.4 * u), boxShadow: longShadow((big ? 3.2 : 2.4) * u, P.shadow), fontSize: px(fs), zIndex: 20, textAlign: "center", boxSizing: "border-box" });
      var spans = [];
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = "0.28em"; return; }
          var s = document.createElement("span");
          s.className = "inkword";
          s.textContent = w;
          if (em) { s.style.background = P.accent; s.style.color = P.onAccent; s.style.padding = "0 0.12em"; s.style.borderRadius = "0.12em"; }
          c.appendChild(s);
          spans.push(s);
        });
      });
      pg.appendChild(c);
      // Audit 26: fit() guesses 0.84 em a letter, so one long word ("Saturday's") set a whole line at the floor size.
      // Grow the type (up to 1.45×) while the widest word still fits the box and the card stays inside its height.
      if (!big && spans.length) {
        var inner = box.w - 2 * 2.4 * u - 2 * 0.9 * u, widest = function () { return spans.reduce(function (m, sp) { return Math.max(m, sp.offsetWidth); }, 0); };
        for (var g = 0; g < 8 && widest() > 0; g++) {
          var nf = fs * 1.06;
          if (nf > 1.45 * fs / Math.pow(1.06, g)) break;
          c.style.fontSize = px(nf);
          if (widest() > inner * 0.97 || c.offsetHeight > box.h) { c.style.fontSize = px(fs); break; }
          fs = nf;
        }
      }
      var h = c.offsetHeight || fs * 2.6;
      c.style.top = px(box.y + Math.max(0, (box.h - h) / 2));
      return { node: c, spans: spans };
    };
    var pages = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.6, tNext - t0 + 0.4);
      var first = k === 0;
      var pg = document.createElement("div");
      pg.className = "inkpage";
      Object.assign(pg.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k });
      host.appendChild(pg);
      pages.push(pg);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var R = L.panel, cf = celFilter("inkcel" + k, P, u);
        dd.appendChild(cf.node);
        turbs.push(cf.turb);
        var panel = document.createElement("div");
        Object.assign(panel.style, { position: "absolute", left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), border: px(1.3 * u) + " solid " + P.ink, borderRadius: px(1.4 * u) + " " + px(2.6 * u) + " " + px(1.8 * u) + " " + px(3 * u), background: P.paper, boxShadow: longShadow(3.4 * u, P.shadow), zIndex: 10, boxSizing: "border-box" });
        var clip = document.createElement("div");
        Object.assign(clip.style, { position: "absolute", inset: 0, overflow: "hidden", borderRadius: "inherit" });
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "url(#inkcel" + k + ")" });
        clip.appendChild(pic);
        panel.appendChild(clip);
        pg.appendChild(panel);
        panel.setAttribute("data-why", "the owner's photo as a flat-tone cartoon cel with boiling ink outlines; a push on 12 fps steps");
        tl.fromTo(pic, { scale: 1.0 }, { scale: 1.07, duration: span, ease: fps(span), immediateRender: first }, t0);
        if (!first) {
          gsap.set(panel, { x: (k % 2 ? -1 : 1) * 30 * u, y: 14 * u, rotation: (k % 2 ? -5 : 5), scaleY: 1 });
          tl.to(panel, { x: 0, y: 0, rotation: 0, duration: 0.25, ease: "steps(3)" }, t0);
          tl.fromTo(panel, { scaleY: 0.9, scaleX: 1.04 }, { scaleY: 1, scaleX: 1, duration: 0.17, ease: "steps(2)", immediateRender: false }, t0 + 0.25);
        }
        if (kick) {
          var kp = document.createElement("div");
          kp.className = "inkkick";
          kp.textContent = kick;
          Object.assign(kp.style, { position: "absolute", left: px(L.kick.x), top: px(L.kick.y - 5.2 * u), fontSize: px(3.8 * u), background: P.ink, color: P.paper, padding: "0.2em 0.7em", transform: "rotate(-3deg)", zIndex: 22 });
          pg.appendChild(kp);
          if (!first) { gsap.set(kp, { scale: 0 }); tl.to(kp, { scale: 1, duration: 0.17, ease: "steps(2)" }, t0 + 0.33); }
        }
        if (line) {
          var box = L.cap;
          var fs = Math.max((wide ? 3.8 : 4.6) * u, fit(line, box.w - 5 * u, box.h - 3 * u, (wide ? 6.4 : 6.2) * u, wide ? 4 : 2));
          var cp = caption(pg, box, line, fs, false);
          if (!first) { gsap.set(cp.node, { scale: 0.55, rotation: -3 }); tl.to(cp.node, { scale: 1, rotation: 0, duration: 0.25, ease: "steps(3)" }, t0 + 0.33); }
        }
      } else {
        var cp2 = caption(pg, L.cap, line, Math.max(6 * u, fit(line, L.cap.w - 5 * u, L.cap.h - 3 * u, (wide ? 9 : 10) * u, 4)), true);
        // fit() has a smallest size: a long word stays on the card (lib/sheet-fit.js).
        window.PulseSheetFit.words(cp2.node, cp2.spans, L.cap.w - 2 * 2.4 * u - 2 * 0.9 * u);
        cp2.node.style.top = px(L.cap.y + Math.max(0, (L.cap.h - cp2.node.offsetHeight) / 2));
        cp2.node.style.transform = "rotate(-2deg)";
        if (kick) {
          var kp2 = document.createElement("div");
          kp2.className = "inkkick";
          kp2.textContent = kick;
          Object.assign(kp2.style, { position: "absolute", left: px(L.cap.x), top: px(cp2.node.offsetTop - 6.4 * u), fontSize: px(3.4 * u), background: P.ink, color: P.paper, padding: "0.2em 0.7em", transform: "rotate(-4deg)", zIndex: 22 });
          pg.appendChild(kp2);
        }
        if (!first) { gsap.set(cp2.node, { scale: 0.4, rotation: -8 }); tl.to(cp2.node, { scale: 1, rotation: -2, duration: 0.25, ease: "steps(3)" }, t0 + 0.1); }
        // Audit 31: a words-only page had nothing moving (no-freeze failed for 3.6 s); the card boils like the cels, three
        // held drawings on twos (a tilt and a breath), never moving the words off their place.
        for (var tb = t0 + 0.5, jb = 0; tb < tNext - 0.25; tb += 2 / 12, jb++) tl.set(cp2.node, { rotation: [-2, -1.3, -2.6][jb % 3], scale: [1, 1.012, 0.994][jb % 3] }, tb);
      }
      if (first) return;
      // the cut: three thick speed strokes cross the frame for three 12 fps frames, the old page goes on the slam
      var prev = pages[k - 1];
      var sp = svgEl("svg", { width: W, height: H });
      Object.assign(sp.style, { position: "absolute", left: 0, top: 0, zIndex: 900 });
      [0.3, 0.5, 0.68].forEach(function (yy, j) {
        var y = (yy + (hash(k, j) - 0.5) * 0.08) * H, len = (0.55 + hash(k, j + 7) * 0.3) * W, x0 = (k % 2 ? 0.05 : 0.4) * W;
        sp.appendChild(svgEl("path", { d: "M" + x0.toFixed(0) + " " + y.toFixed(0) + " L" + (x0 + len).toFixed(0) + " " + (y - 0.04 * len).toFixed(0), stroke: P.ink, "stroke-width": (1.6 - j * 0.3) * u, "stroke-linecap": "round" }));
      });
      host.appendChild(sp);
      gsap.set(pg, { autoAlpha: 0 });
      gsap.set(sp, { autoAlpha: 0 });
      tl.set(sp, { autoAlpha: 1 }, t0 - 0.083);
      tl.set(pg, { autoAlpha: 1 }, t0);
      tl.set(prev, { autoAlpha: 0 }, t0 + 0.083);
      tl.set(sp, { autoAlpha: 0 }, t0 + 0.17);
    });
    // the boil: every cel's outline noise changes on twos at 12 fps (three drawings)
    if (turbs.length) {
      var clock = { t: 0 };
      var last = -1;
      tl.fromTo(clock, { t: 0 }, { t: endT, duration: endT, ease: "none", immediateRender: true, onUpdate: function () {
        var s = boilSeed(clock.t);
        if (s === last) return;
        last = s;
        turbs.forEach(function (n) { n.setAttribute("seed", String(s)); });
      } }, 0);
    }
  }

  G.PulseInk = { build: build, palette: palette, table: table, layout: layout, fit: fit, longShadow: longShadow, boilSeed: boilSeed, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseInk;
})(typeof window !== "undefined" ? window : globalThis);
