/*
 * Pulse Look part "carton" (Video styles plan section 6.3 "Paper, craft and diorama": cardboard diorama [CC]; ideas
 * only, every shape drawn by us in SVG/CSS).
 *
 * data.lookWorld = "carton" (set by a Look's `world: "carton"`, e.g. look.cardboard-diorama). The whole video plays in
 * ONE open cardboard box seen from the front, like a shoebox stage: corrugated kraft walls and floor drawn in
 * perspective, the cut front edge showing its flutes, one warm lamp from the upper left. Each beat is a little scene in
 * the box: a painted backdrop flat (flat cut shapes in the brand's tones), the owner's photo printed on a STANDEE (a
 * white-bordered print glued on card, its thickness showing, standing on a folded foot that casts a shadow on the floor
 * and the back wall) and the line hand-lettered on a kraft SIGN hanging on two strings from the top of the box.
 * Everything moves the stop-motion way, on twelve steps a second: the standee pops up off the floor in four steps, the
 * sign drops in on its strings and sways, the whole set boils a little (a seeded sub-pixel jitter). Between beats a
 * plain corrugated FLAT is slid across the box opening by hand (stepped), covering the old scene and uncovering the
 * new one. Words-only beats: a bigger sign in the middle of an empty box. 9:16: the sign inside the 288-1248 px band.
 * Deterministic: seeded shapes and jitter, plain seekable tweens on the timeline.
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
  function hash(n, m) { var s = Math.imul((n + 1) * 374761393 + (m + 7) * 668265263, 1274126177) >>> 0; s = Math.imul(s ^ (s >>> 13), 1103515245) >>> 0; return ((s ^ (s >>> 16)) >>> 0) / 4294967296; }

  /** Kraft, ink, paint and the lamp from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var kraft = mixH("#b88a57", dark, 0.12);
    var sign = mixH("#d2aa76", light, 0.18);
    var ink = mixH(dark, "#111111", 0.6);
    for (var i = 0; i < 6 && con(ink, sign) < 7; i++) ink = mixH(ink, "#000000", 0.3);
    var mark = a;
    for (var j = 0; j < 8 && con(mark, sign) < 3; j++) mark = mixH(mark, "#000000", 0.16);
    return {
      kraft: kraft, kraftDark: mixH(kraft, "#2a1a0c", 0.42), kraftLit: mixH(kraft, "#fff2dc", 0.22), flute: mixH(kraft, "#2a1a0c", 0.16),
      sign: sign, ink: ink, mark: mark, paintA: mixH(a, light, 0.18), paintB: mixH(dark, light, 0.3), paintC: mixH(light, a, 0.25),
      paintSky: mixH(light, a, 0.1), print: mixH(light, "#ffffff", 0.7), table: mixH(dark, "#000000", 0.45),
    };
  }

  /** The box, the stage parts and the sign in pixels. 9:16: the sign inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100;
    var L = { tall: tall, wide: wide, u: u };
    // the box opening (front frame) and the back wall inside it
    L.open = tall ? { x: 0.035 * W, y: 0.1 * H, w: 0.93 * W, h: 0.82 * H } : { x: 0.03 * W, y: 0.04 * H, w: 0.94 * W, h: 0.92 * H };
    var o = L.open, d = tall ? 0.085 : 0.075;
    L.back = { x: o.x + d * o.w, y: o.y + d * 0.8 * o.h, w: o.w * (1 - 2 * d), h: o.h * (tall ? 0.66 : 0.68) };
    L.floorY = L.back.y + L.back.h;
    if (tall) {
      L.sign = { x: 0.11 * W, y: 0.16 * H, w: 0.78 * W, h: 0.17 * H };
      L.stand = { x: 0.2 * W, y: 0.37 * H, w: 0.6 * W, h: 0.4 * H };
      L.stSign = { x: 0.1 * W, y: 0.24 * H, w: 0.8 * W, h: 0.36 * H };
    } else if (wide) {
      L.stand = { x: 0.13 * W, y: 0.2 * H, w: 0.4 * W, h: 0.62 * H };
      L.sign = { x: 0.57 * W, y: 0.16 * H, w: 0.33 * W, h: 0.44 * H };
      L.stSign = { x: 0.22 * W, y: 0.18 * H, w: 0.56 * W, h: 0.5 * H };
    } else {
      L.sign = { x: 0.12 * W, y: 0.085 * H, w: 0.76 * W, h: 0.24 * H };
      L.stand = { x: 0.24 * W, y: 0.36 * H, w: 0.52 * W, h: 0.5 * H };
      L.stSign = { x: 0.1 * W, y: 0.2 * H, w: 0.8 * W, h: 0.46 * H };
    }
    L.stand.h = Math.min(L.stand.h, L.floorY + 0.06 * H - L.stand.y);
    return L;
  }

  /** Font size for the sign: at most `lines` lines (bold head about 0.6 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.16)));
    return best;
  }

  /** Stop-motion: a 0..1 progress held for 1/12 s at a time over `seconds`. Pure (tests). */
  function steps12(p, seconds) { var n = Math.max(1, Math.round(seconds * 12)); return Math.floor(p * n + 1e-6) / n; }

  /** The set's boil at frame-step n: a small seeded offset (px) and turn (deg). Pure (tests). */
  function boil(n, u) { return { x: (hash(n, 1) - 0.5) * 0.18 * u, y: (hash(n, 2) - 0.5) * 0.14 * u, r: (hash(n, 3) - 0.5) * 0.16 }; }

  /** One backdrop flat's cut shapes for scene k (three kinds, seeded). Pure (tests). */
  function backdrop(k, w, h) {
    var kind = k % 3, r = function (m) { return hash(k, m); }, out = [];
    if (kind === 0) {
      out.push({ t: "sun", cx: w * (0.18 + 0.12 * r(1)), cy: h * (0.22 + 0.06 * r(2)), r: h * 0.1 });
      out.push({ t: "hill", d: "M0 " + (h * 0.7).toFixed(1) + " Q" + (w * 0.3).toFixed(1) + " " + (h * (0.46 + 0.08 * r(3))).toFixed(1) + " " + (w * 0.62).toFixed(1) + " " + (h * 0.66).toFixed(1) + " T" + w.toFixed(1) + " " + (h * 0.6).toFixed(1) + " V" + h.toFixed(1) + " H0 Z", c: "B" });
      out.push({ t: "hill", d: "M0 " + (h * 0.84).toFixed(1) + " Q" + (w * 0.5).toFixed(1) + " " + (h * 0.7).toFixed(1) + " " + w.toFixed(1) + " " + (h * 0.82).toFixed(1) + " V" + h.toFixed(1) + " H0 Z", c: "A" });
    } else if (kind === 1) {
      for (var i = 0; i < 3; i++) out.push({ t: "cloud", cx: w * (0.18 + 0.32 * i + 0.06 * r(i + 4)), cy: h * (0.18 + 0.14 * r(i + 8)), r: h * (0.06 + 0.02 * r(i + 11)) });
      out.push({ t: "hill", d: "M0 " + (h * 0.78).toFixed(1) + " L" + (w * 0.22).toFixed(1) + " " + (h * 0.56).toFixed(1) + " L" + (w * 0.4).toFixed(1) + " " + (h * 0.72).toFixed(1) + " L" + (w * 0.64).toFixed(1) + " " + (h * 0.5).toFixed(1) + " L" + w.toFixed(1) + " " + (h * 0.76).toFixed(1) + " V" + h.toFixed(1) + " H0 Z", c: "B" });
    } else {
      var n = 7;
      for (var j = 0; j < n; j++) out.push({ t: "stripe", x: (w / n) * j, w: w / n, c: j % 2 ? "C" : "A" });
      out.push({ t: "hill", d: "M0 " + (h * 0.86).toFixed(1) + " H" + w.toFixed(1) + " V" + h.toFixed(1) + " H0 Z", c: "B" });
    }
    return out;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u;
    var P = palette(S.brand);
    var NS = "http://www.w3.org/2000/svg";
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var svgEl = function (tag, at) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (key) { e.setAttribute(key, String(at[key])); }); return e; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.table }, "cartonfx");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var D = Math.max(1, endT);
    var flutes = "repeating-linear-gradient(90deg, rgba(0,0,0,0) 0 " + px(0.55 * u) + ", rgba(60,35,10,0.09) " + px(0.55 * u) + " " + px(0.9 * u) + ")";

    // the box: one SVG (walls, floor, the cut front edge) that boils with the set
    var set = div(host, { left: 0, top: 0, width: px(W), height: px(H), transformOrigin: "50% 80%" });
    var O = L.open, Bk = L.back;
    var box = svgEl("svg", { width: W.toFixed(0), height: H.toFixed(0), style: "position:absolute;left:0;top:0" });
    var defs = svgEl("defs", {});
    var gr = svgEl("linearGradient", { id: "ctLamp", x1: "0", y1: "0", x2: "1", y2: "1" });
    gr.appendChild(svgEl("stop", { offset: "0", "stop-color": P.kraftLit }));
    gr.appendChild(svgEl("stop", { offset: "1", "stop-color": P.kraftDark }));
    defs.appendChild(gr);
    box.appendChild(defs);
    var poly = function (pts, fill, op) { box.appendChild(svgEl("polygon", { points: pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "), fill: fill, opacity: op == null ? 1 : op })); };
    var oy2 = O.y + O.h, ox2 = O.x + O.w, bx2 = Bk.x + Bk.w;
    poly([[O.x, O.y], [ox2, O.y], [bx2, Bk.y], [Bk.x, Bk.y]], P.kraftDark); // ceiling (in shade)
    poly([[O.x, O.y], [Bk.x, Bk.y], [Bk.x, L.floorY], [O.x, oy2]], P.kraftLit); // left wall (lamp side)
    poly([[ox2, O.y], [bx2, Bk.y], [bx2, L.floorY], [ox2, oy2]], P.kraftDark); // right wall
    poly([[Bk.x, L.floorY], [bx2, L.floorY], [ox2, oy2], [O.x, oy2]], P.kraft); // floor
    poly([[Bk.x, Bk.y], [bx2, Bk.y], [bx2, L.floorY], [Bk.x, L.floorY]], P.kraft); // back wall (under the flats)
    set.appendChild(box);
    // corrugated texture over the walls and floor
    div(set, { left: px(O.x), top: px(O.y), width: px(O.w), height: px(O.h), backgroundImage: flutes, opacity: 0.9 });
    // the backdrop flats and scenes live on the back wall
    var stage = div(set, { left: 0, top: 0, width: px(W), height: px(H), clipPath: "inset(" + px(O.y) + " " + px(W - O.x - O.w) + " " + px(H - O.y - O.h) + " " + px(O.x) + ")" });
    // the cut front edge of the box: a thick frame showing its flutes, a lighter cut face
    var edge = 2.2 * u;
    var frame = div(set, { left: px(O.x - edge), top: px(O.y - edge), width: px(O.w + 2 * edge), height: px(O.h + 2 * edge), boxSizing: "border-box", border: px(edge) + " solid " + P.kraftLit, boxShadow: "inset 0 0 0 " + px(0.35 * u) + " " + P.kraftDark + ", 0 " + px(1.2 * u) + " " + px(3 * u) + " rgba(0,0,0,0.45)", zIndex: 40 });
    frame.setAttribute("data-why", "the cut front edge of one cardboard box: the whole video is a little stage built in it");
    div(frame, { left: px(-edge), top: px(-edge), width: px(O.w + 2 * edge), height: px(O.h + 2 * edge), backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0) 0 " + px(0.4 * u) + ", rgba(60,35,10,0.18) " + px(0.4 * u) + " " + px(0.7 * u) + ")", WebkitMask: "linear-gradient(#000,#000) content-box, linear-gradient(#000,#000)", padding: px(edge), boxSizing: "border-box", WebkitMaskComposite: "xor", maskComposite: "exclude" });
    // the lamp from the upper left and a soft vignette over everything
    div(set, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse at 22% 12%, rgba(255,226,170,0.28) 0%, rgba(255,226,170,0) 45%), radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)", zIndex: 41, pointerEvents: "none" });

    // the clock: the set boils, signs sway, all on twelve steps a second
    var drv = { t: 0 }, lastN = -1, swayers = [];
    var tick = function () {
      var n = Math.floor(drv.t * 12 + 1e-6);
      if (n === lastN) return;
      lastN = n;
      var bo = boil(n >> 1, u);
      set.style.transform = "translate(" + bo.x.toFixed(2) + "px, " + bo.y.toFixed(2) + "px) rotate(" + bo.r.toFixed(3) + "deg)";
      swayers.forEach(function (s) { s.style.rotate = (Math.sin((n / 12) * 2.1 + s.__ph) * 1.4).toFixed(2) + "deg"; });
    };
    tick();
    tl.to(drv, { t: D, duration: D, ease: "none", onUpdate: tick }, 0);

    var scenes = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var sc = div(stage, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2 + k });
      sc.setAttribute("data-why", "one little scene in the box per beat: a painted flat, the photo on a standee, the line on a hung sign");
      if (k > 0) gsap.set(sc, { visibility: "hidden" });
      // the painted backdrop flat on the back wall
      var fl = svgEl("svg", { width: Bk.w.toFixed(0), height: (L.floorY - Bk.y).toFixed(0), style: "position:absolute;left:" + Bk.x.toFixed(1) + "px;top:" + Bk.y.toFixed(1) + "px" });
      var fw = Bk.w, fh = L.floorY - Bk.y, col = { A: P.paintA, B: P.paintB, C: P.paintC };
      fl.appendChild(svgEl("rect", { x: 0, y: 0, width: fw, height: fh, fill: P.paintSky }));
      backdrop(k, fw, fh).forEach(function (q) {
        if (q.t === "sun") fl.appendChild(svgEl("circle", { cx: q.cx, cy: q.cy, r: q.r, fill: P.paintA }));
        else if (q.t === "cloud") { [-1, 0, 1].forEach(function (m) { fl.appendChild(svgEl("circle", { cx: q.cx + m * q.r * 0.9, cy: q.cy + Math.abs(m) * q.r * 0.25, r: q.r * (m ? 0.75 : 1), fill: P.print })); }); }
        else if (q.t === "stripe") fl.appendChild(svgEl("rect", { x: q.x, y: 0, width: q.w + 1, height: fh, fill: col[q.c], opacity: 0.55 }));
        else fl.appendChild(svgEl("path", { d: q.d, fill: col[q.c] }));
      });
      sc.appendChild(fl);
      div(sc, { left: px(Bk.x), top: px(Bk.y), width: px(fw), height: px(fh), backgroundImage: flutes, opacity: 0.55 });
      // the photo on a standee
      var standee = null;
      if (photo) {
        var S0 = L.stand, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var thick = 0.7 * u;
        // shadows: on the floor (skewed) and on the back wall (offset to the right, away from the lamp)
        var foot = S0.y + S0.h;
        div(sc, { left: px(S0.x + 0.06 * S0.w), top: px(foot - 1.4 * u), width: px(S0.w * 1.02), height: px(3.6 * u), background: "radial-gradient(ellipse at 40% 40%, rgba(30,15,5,0.55) 0%, rgba(30,15,5,0) 70%)", transform: "skewX(-38deg)", transformOrigin: "0 0" });
        div(sc, { left: px(S0.x + 2.4 * u), top: px(S0.y + 1.6 * u), width: px(S0.w), height: px(S0.h), background: "rgba(30,15,5,0.26)", filter: "blur(" + px(1.4 * u) + ")" });
        standee = div(sc, { left: px(S0.x), top: px(S0.y), width: px(S0.w), height: px(S0.h), transformOrigin: "50% 100%" });
        // the card's cut edge (its thickness) then the print
        div(standee, { left: px(thick), top: px(thick), width: px(S0.w), height: px(S0.h), background: P.kraftDark });
        var card = div(standee, { left: 0, top: 0, width: px(S0.w), height: px(S0.h), background: P.print, boxSizing: "border-box", padding: px(1.6 * u) });
        var im = div(card, { left: px(1.6 * u), top: px(1.6 * u), width: px(S0.w - 3.2 * u), height: px(S0.h - 3.2 * u), overflow: "hidden" });
        var pic = div(im, { left: "-3%", top: "-3%", width: "106%", height: "106%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "saturate(1.05) contrast(1.04)", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        // the lamp's sheen on the print
        div(card, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(125deg, rgba(255,240,210,0.22) 0%, rgba(255,240,210,0) 38%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.12) 100%)" });
        // the folded foot
        div(standee, { left: px(S0.w * 0.3), top: px(S0.h - 0.2 * u), width: px(S0.w * 0.4), height: px(1.8 * u), background: P.kraft, clipPath: "polygon(8% 0, 92% 0, 100% 100%, 0 100%)", boxShadow: "inset 0 " + px(0.4 * u) + " 0 " + P.kraftDark });
        if (kick) {
          var tape = div(standee, { left: px(-1.2 * u), top: px(2.4 * u), padding: px(0.5 * u) + " " + px(1.4 * u), background: "rgba(240,226,190,0.92)", color: P.ink, fontSize: px(Math.max(2.9 * u, 28)), transform: "rotate(-5deg)", boxShadow: "0 1px 3px rgba(0,0,0,0.25)" }, "cartontape");
          tape.textContent = kick;
        }
        // the push-in while held, in stop-motion steps
        var span = Math.max(0.8, (tNext != null ? tNext : endT) - t0);
        var pp = { p: 0 };
        tl.to(pp, { p: 1, duration: span, ease: "none", immediateRender: false, onUpdate: function () { pic.style.transform = "scale(" + (1 + 0.05 * steps12(this.progress(), span)).toFixed(4) + ")"; } }, t0);
        // pops up off the floor: four held drawings
        if (k > 0) {
          gsap.set(standee, { scaleY: 0.06 });
          tl.set(standee, { scaleY: 0.35, rotation: -2 }, t0 + 0.05);
          tl.set(standee, { scaleY: 0.78, rotation: 1.2 }, t0 + 0.05 + 1 / 12);
          tl.set(standee, { scaleY: 1.05, rotation: -0.6 }, t0 + 0.05 + 2 / 12);
          tl.set(standee, { scaleY: 1, rotation: 0 }, t0 + 0.05 + 3 / 12);
        }
      }
      // the hung sign with the line in marker
      if (line || (!photo && kick)) {
        var SB = photo ? L.sign : L.stSign;
        var fs = fit(line, SB.w * 0.86, SB.h * 0.74, (photo ? 7.6 : 10) * u, photo ? 3 : 4);
        var hang = div(sc, { left: px(SB.x), top: px(O.y), width: px(SB.w), height: px(SB.y + SB.h - O.y), transformOrigin: "50% 0%" });
        hang.__ph = k * 1.7;
        swayers.push(hang);
        var sg = div(hang, { left: 0, top: px(SB.y - O.y), width: px(SB.w), height: px(SB.h), background: P.sign, backgroundImage: flutes, clipPath: "polygon(1% 3%, 99% 0, 100% 96%, 0 100%)", boxShadow: "inset 0 0 " + px(2 * u) + " rgba(90,55,20,0.35)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" });
        // two strings to the box ceiling
        [0.16, 0.84].forEach(function (f) { div(hang, { left: px(SB.w * f), top: 0, width: px(Math.max(2, 0.28 * u)), height: px(SB.y - O.y + 1.2 * u), background: "rgba(245,235,215,0.9)", boxShadow: "1px 0 0 rgba(0,0,0,0.25)" }); div(hang, { left: px(SB.w * f - 0.7 * u), top: px(SB.y - O.y + 0.6 * u), width: px(1.6 * u), height: px(1.6 * u), borderRadius: "50%", background: P.kraftDark }); });
        if (kick && !photo) { var sk = div(sg, { position: "relative", fontSize: px(Math.max(2.9 * u, 28)), color: P.ink, marginBottom: px(0.8 * u) }, "cartonkick"); sk.textContent = kick; }
        if (line) {
          var tx = div(sg, { position: "relative", fontSize: px(fs), color: P.ink, maxWidth: px(SB.w * 0.86) }, "cartonline");
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
            var s = document.createElement("span");
            s.textContent = t;
            if (em) Object.assign(s.style, { color: P.mark, backgroundImage: "linear-gradient(" + P.mark + "," + P.mark + ")", backgroundSize: "100% 0.12em", backgroundRepeat: "no-repeat", backgroundPosition: "0 92%" });
            tx.appendChild(s);
          });
          for (var tries = 0; tries < 10 && (tx.offsetHeight > SB.h * 0.82 || tx.scrollWidth > SB.w * 0.9) && fs > 3.2 * u; tries++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        }
        // drops in on its strings, stepped
        if (k > 0) {
          gsap.set(hang, { y: -(SB.y + SB.h - O.y) - 2 * u });
          tl.to(hang, { y: 0, duration: 0.42, ease: "steps(5)", immediateRender: false }, t0 + 0.12);
        }
      }
      // a low cut-out ground row in front of the standee's foot: the diorama's depth (foreground, midground, backdrop)
      var gy = photo ? L.stand.y + L.stand.h - 2.6 * u : L.floorY + 2 * u, gw = O.w * 0.86, gx = O.x + O.w * 0.07, gh = 7 * u;
      var gp = "M0 " + gh.toFixed(1);
      for (var q = 0; q <= 8; q++) gp += " Q" + ((q + 0.5) * gw / 8).toFixed(1) + " " + (gh * (0.05 + 0.3 * hash(k, q + 20))).toFixed(1) + " " + ((q + 1) * gw / 8).toFixed(1) + " " + (gh * (0.45 + 0.2 * hash(k, q + 40))).toFixed(1);
      gp += " V" + gh.toFixed(1) + " Z";
      var row = svgEl("svg", { width: gw.toFixed(0), height: (gh + 2 * u).toFixed(0), style: "position:absolute;left:" + gx.toFixed(1) + "px;top:" + gy.toFixed(1) + "px;overflow:visible" });
      row.appendChild(svgEl("path", { d: gp, fill: "rgba(30,15,5,0.35)", transform: "translate(" + (1.2 * u).toFixed(1) + " " + (0.8 * u).toFixed(1) + ")" }));
      row.appendChild(svgEl("path", { d: gp, fill: P.paintB }));
      row.appendChild(svgEl("rect", { x: 0, y: gh - 0.6 * u, width: gw, height: 2.6 * u, fill: P.kraftDark }));
      sc.appendChild(row);
      scenes.push(sc);
      // the cut: a plain corrugated flat slid across the opening by hand, stepped
      if (tNext != null) {
        var cov = div(stage, { left: px(O.x), top: px(O.y), width: px(O.w), height: px(O.h), background: P.kraft, backgroundImage: flutes + ", linear-gradient(90deg, " + P.kraftLit + ", " + P.kraft + " 40%, " + P.kraftDark + ")", zIndex: 30, boxShadow: "0 0 " + px(2.4 * u) + " rgba(0,0,0,0.5)" });
        cov.setAttribute("data-why", "the stop-motion cut: a cardboard flat slid across the box by hand, stepped");
        div(cov, { left: px(O.w * 0.06), top: px(O.h * 0.47), width: px(O.w * 0.08), height: px(2.2 * u), borderRadius: px(1.1 * u), background: P.kraftDark, opacity: 0.6 });
        gsap.set(cov, { x: O.w + 4 * u });
        tl.to(cov, { x: 0, duration: 0.42, ease: "steps(5)", immediateRender: false }, tNext - 0.44);
        tl.set(sc, { visibility: "hidden" }, tNext);
        tl.to(cov, { x: -O.w - 4 * u, duration: 0.42, ease: "steps(5)", immediateRender: false }, tNext + 0.02);
      }
      if (k > 0) tl.set(sc, { visibility: "visible" }, t0 - 0.01);
    });
  }

  G.PulseCarton = { build: build, palette: palette, layout: layout, fit: fit, steps12: steps12, boil: boil, backdrop: backdrop };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseCarton;
})(typeof window !== "undefined" ? window : globalThis);
