/*
 * Pulse Look part "riso" (Video styles plan §3, Look 12 "Risograph": two-colour print, halftone, misregistration,
 * grid paper; visual rules read from the HyperFrames cobalt-grid frame preset, Apache-2.0, and the Lemo-Opuscar
 * risograph style map (MIT data), ideas only: no preset file or wording copied).
 *
 * data.lookWorld = "riso" (set by a Look's `world: "riso"`, e.g. look.risograph). The whole video plays in #fx (z 6)
 * as one printed sheet per beat: brand-tinted paper with a faint grid in the dark ink and four registration marks.
 * Exactly two inks: ink A = the brand's accent, ink B = the brand's darkest tone pushed toward black. Every photo is
 * printed, not shown: plate A (the accent, mid-tones and shadows) and plate B (the dark ink, only the deep shadows),
 * each a grey copy of the photo tinted by a `screen` layer (black -> the ink, white -> paper) and multiplied onto the paper, with a static halftone dot
 * screen over the plates. Plate B sits out of register by 4-7 px (a seeded offset per sheet) and wobbles by up to
 * 1.5 px six times a second (seeded from the step number, never the clock). The line is printed in ink B, heavy and
 * upper-case, with an ink A copy 0.06 em down-right (overprint); *emphasis* sits on a flat ink A block. Statements are
 * the line huge over a flat ink A plane. Cuts: a flat ink A plane sweeps across the frame (0.24 s in, 0.3 s out) and
 * the sheet changes behind it; the new sheet's plate B lands into register in 0.3 s. Inside a sheet the print pushes
 * in slowly (1 -> 1.045 about the focus point). Frame 0 is the first sheet printed. Words: only the owner's.
 * Deterministic: no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /** Seeded value in [0, 1) from two integers (a small integer hash). Pure (tests). */
  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Two inks and the paper from the brand. Pure (tests). */
  function inks(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#ff48b0");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    return { a: a, b: mix(dark, "#000000", 0.3), paper: mix(light, "#ffffff", 0.45), grid: mix(dark, "#ffffff", 0.82) };
  }

  /** Plate B's offset for sheet k (4-7 px at 1080 wide, any direction). Pure (tests). */
  function reg(k, u) {
    var ang = hash(k, 7) * Math.PI * 2, r = (4 + 3 * hash(k, 11)) * u / 10.8;
    return { x: Math.cos(ang) * r, y: Math.sin(ang) * r };
  }

  /** The wobble of plate B at timeline step s (six steps a second), up to 1.5 px at 1080 wide. Pure (tests). */
  function wobble(s, u) { return { x: (hash(s, 3) - 0.5) * 3 * u / 10.8, y: (hash(s, 5) - 0.5) * 3 * u / 10.8 }; }

  /** Break a line into rows of at most `max` letters (emphasis kept on each word). Pure (tests). */
  function rows(text, max) {
    var words = String(text || "").replace(/\*([^*]+)\*/g, function (m, g) { return g.split(/\s+/).map(function (w) { return "*" + w + "*"; }).join(" "); }).split(/\s+/).filter(Boolean).slice(0, 14), out = [], cur = "";
    words.forEach(function (w) {
      var plain = w.replace(/\*/g, "");
      if (cur && (cur.replace(/\*/g, "") + " " + plain).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    });
    if (cur) out.push(cur);
    return out;
  }

  /** Boxes for one sheet; on 9:16 the words and the print sit inside the 288-1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 1.2) return photo ? { type: { x: 6 * u, y: 0.16 * H, w: 0.4 * W, h: 0.66 * H }, pic: { x: 0.5 * W, y: 0.1 * H, w: 0.44 * W, h: 0.8 * H } } : { type: { x: 0.12 * W, y: 0.18 * H, w: 0.76 * W, h: 0.64 * H }, pic: null };
    if (W >= H * 0.9) return photo ? { type: { x: 7 * u, y: 0.075 * H, w: 0.86 * W, h: 0.27 * H }, pic: { x: 7 * u, y: 0.38 * H, w: 0.86 * W, h: 0.54 * H } } : { type: { x: 9 * u, y: 0.2 * H, w: 0.82 * W, h: 0.6 * H }, pic: null };
    return photo ? { type: { x: 8 * u, y: 0.155 * H, w: W - 16 * u, h: 0.2 * H }, pic: { x: 8 * u, y: 0.375 * H, w: W - 16 * u, h: 0.27 * H }, foot: { x: 8 * u, y: 0.685 * H, w: W - 16 * u, h: 0.2 * H } } : { type: { x: 8 * u, y: 0.2 * H, w: W - 16 * u, h: 0.42 * H }, pic: null, foot: { x: 8 * u, y: 0.685 * H, w: W - 16 * u, h: 0.2 * H } };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var I = inks(S.brand);
    var host = document.createElement("div");
    host.className = "risofx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: I.paper });
    el("fx").appendChild(host);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var grid = "repeating-linear-gradient(0deg, " + I.grid + " 0 1px, transparent 1px " + px(6 * u) + "), repeating-linear-gradient(90deg, " + I.grid + " 0 1px, transparent 1px " + px(6 * u) + ")";
    var dots = "radial-gradient(circle, rgba(0,0,0,0) 38%, " + I.paper + " 72%)";
    var marks = function (sc) {
      [[4, 4], [96, 4], [4, 96], [96, 96]].forEach(function (p) {
        var m = document.createElement("div");
        m.className = "risomark";
        var d = 3.4 * u;
        Object.assign(m.style, { position: "absolute", left: px(p[0] / 100 * W - d / 2), top: px(p[1] / 100 * H - d / 2), width: px(d), height: px(d), border: px(0.22 * u) + " solid " + I.b, borderRadius: "50%", opacity: 0.55, zIndex: 4 });
        m.innerHTML = '<i style="position:absolute;left:50%;top:-30%;bottom:-30%;width:' + px(0.22 * u) + ";margin-left:" + px(-0.11 * u) + ";background:" + I.b + '"></i><i style="position:absolute;top:50%;left:-30%;right:-30%;height:' + px(0.22 * u) + ";margin-top:" + px(-0.11 * u) + ";background:" + I.b + '"></i>';
        sc.appendChild(m);
      });
    };
    var printType = function (box, line, kick, big) {
      var t = document.createElement("div");
      t.className = "risotype";
      Object.assign(t.style, { position: "absolute", left: px(box.x), top: px(box.y), width: px(box.w), zIndex: 5, color: I.b });
      var plainLen = line.replace(/\*/g, "").length;
      var maxRow = big ? Math.max(7, Math.min(12, Math.ceil(Math.sqrt(plainLen * 2.2)))) : Math.max(9, Math.min(16, Math.ceil(plainLen / 2) + 1));
      var rs = rows(line, maxRow), longest = 1;
      rs.forEach(function (r) { longest = Math.max(longest, r.replace(/\*/g, "").length); });
      var fs = Math.min((big ? 15 : 10.5) * u, box.w / (longest * 0.64), box.h / (rs.length * 1.04 + (kick ? 0.7 : 0)));
      var html = kick ? '<div class="risokick" style="font-size:' + px(Math.max(2.4 * u, fs * 0.3)) + ";border:" + px(0.25 * u) + " solid " + I.b + '">' + esc(kick) + "</div>" : "";
      rs.forEach(function (r) {
        html += '<div class="risorow" style="font-size:' + px(fs) + ";text-shadow:" + px(fs * 0.06) + " " + px(fs * 0.06) + " 0 " + I.a + '">' +
          r.split(" ").map(function (w) { var e = /^\*(.+)\*([.,!?;:]*)$/.exec(w); return e ? '<span class="risoem" style="background:' + I.a + '">' + esc(e[1]) + "</span>" + esc(e[2]) : esc(w); }).join(" ") + "</div>";
      });
      t.innerHTML = html;
      return t;
    };
    // The rows share one size: the longest one, second ink and all, stays in its box (lib/sheet-fit.js).
    var rowsFit = function (t, box) {
      var rs = Array.prototype.slice.call(t.querySelectorAll(".risorow"));
      var fs = Math.min.apply(null, rs.map(function (r) { return window.PulseSheetFit.words(r, [r], box.w - 0.7 * u); }));
      rs.forEach(function (r) { r.style.fontSize = px(fs); });
      return t;
    };
    var sheets = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var nx = shown[k + 1];
      var tNext = nx !== undefined ? B[nx].start : (o.endAt != null ? o.endAt : b.start + b.seconds);
      var t0 = k === 0 ? 0 : b.start;
      var sc = document.createElement("div");
      sc.className = "risosheet";
      Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, background: I.paper, backgroundImage: grid, isolation: "isolate" });
      host.appendChild(sc);
      sheets.push(sc);
      marks(sc);
      if (L.foot) {
        var ft = document.createElement("div");
        ft.className = "risofoot";
        var even = k % 2 === 0;
        Object.assign(ft.style, { position: "absolute", left: px(L.foot.x), top: px(L.foot.y), width: px(L.foot.w), height: px(L.foot.h), zIndex: 1, background: I.a, mixBlendMode: "multiply",
          webkitMaskImage: "radial-gradient(circle, #000 " + px(0.42 * u) + ", rgba(0,0,0,0) " + px(0.5 * u) + "), linear-gradient(" + (even ? "0deg" : "180deg") + ", #000 35%, rgba(0,0,0,0) 36%)",
          maskImage: "radial-gradient(circle, #000 " + px(0.42 * u) + ", rgba(0,0,0,0) " + px(0.5 * u) + "), linear-gradient(" + (even ? "0deg" : "180deg") + ", #000 35%, rgba(0,0,0,0) 36%)",
          webkitMaskSize: px(1.2 * u) + " " + px(1.2 * u) + ", 100% 100%", maskSize: px(1.2 * u) + " " + px(1.2 * u) + ", 100% 100%" });
        sc.appendChild(ft);
        var rl = document.createElement("div");
        Object.assign(rl.style, { position: "absolute", left: px(L.foot.x), top: px(L.foot.y - 2 * u), width: px(L.foot.w * 0.42), height: px(0.6 * u), background: I.b, zIndex: 1 });
        sc.appendChild(rl);
        if (k > 0) { gsap.set(rl, { scaleX: 0, transformOrigin: "0% 50%" }); tl.to(rl, { scaleX: 1, duration: 0.5, ease: "power2.out" }, b.start + 0.15); }
      }
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var src = el("bi" + i).getAttribute("src");
        var box = document.createElement("div");
        Object.assign(box.style, { position: "absolute", left: px(L.pic.x), top: px(L.pic.y), width: px(L.pic.w), height: px(L.pic.h), overflow: "hidden", zIndex: 2, isolation: "isolate" });
        sc.appendChild(box);
        var cam = document.createElement("div");
        Object.assign(cam.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        box.appendChild(cam);
        var plate = function (filter, ink) {
          var p = document.createElement("div");
          Object.assign(p.style, { position: "absolute", left: "-2%", top: "-2%", width: "104%", height: "104%", mixBlendMode: "multiply", isolation: "isolate" });
          p.innerHTML = '<div style="position:absolute;inset:0;background-image:url(&quot;' + esc(src) + '&quot;);background-size:cover;background-position:' + (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%;filter:" + filter + '"></div><div style="position:absolute;inset:0;background:' + ink + ';mix-blend-mode:screen"></div>';
          cam.appendChild(p);
          return p;
        };
        plate("grayscale(1) contrast(1.35) brightness(1.08)", I.a);
        var pb = plate("grayscale(1) contrast(2.3) brightness(1.42)", I.b);
        var screen = document.createElement("div");
        Object.assign(screen.style, { position: "absolute", inset: 0, backgroundImage: dots, backgroundSize: px(1.05 * u) + " " + px(1.05 * u), opacity: 0.6, zIndex: 3, mixBlendMode: "lighten" });
        box.appendChild(screen);
        var R = reg(k, u);
        sc.setAttribute("data-why", "print: two inks out of register, the plates push in slowly on the detail");
        gsap.set(pb, { x: k === 0 ? R.x : R.x + 9 * u / 10.8, y: k === 0 ? R.y : R.y - 7 * u / 10.8 });
        if (k > 0) tl.to(pb, { x: R.x, y: R.y, duration: 0.3, ease: "power2.out" }, t0);
        var s0 = Math.ceil((t0 + 0.35) * 6), s1 = Math.floor(tNext * 6);
        for (var s = s0; s < s1; s += 1) { var w = wobble(s, u); tl.set(pb, { x: R.x + w.x, y: R.y + w.y }, s / 6); }
        gsap.set(cam, { scale: 1 });
        tl.to(cam, { scale: 1.045, duration: Math.max(0.8, tNext - t0), ease: "none" }, t0);
        if (line || kick) rowsFit(sc.appendChild(printType(L.type, line || "", kick, false)), L.type);
      } else {
        var pl = document.createElement("div");
        var bx = L.type;
        Object.assign(pl.style, { position: "absolute", left: px(bx.x - 3 * u), top: px(bx.y + bx.h * 0.18), width: px(bx.w + 6 * u), height: px(bx.h * 0.64), background: I.a, mixBlendMode: "multiply", zIndex: 2, transform: "rotate(-2.2deg)" });
        sc.appendChild(pl);
        var t = printType(bx, line, kick, true);
        rowsFit(sc.appendChild(t), bx);
        t.style.top = px(bx.y + (bx.h - t.offsetHeight) / 2);
        var th = t.offsetHeight;
        pl.style.top = px(bx.y + (bx.h - th) / 2 + th * 0.12);
        pl.style.height = px(th * 0.8);
        gsap.set(pl, { scaleX: k === 0 ? 1 : 0, transformOrigin: "0% 50%" });
        if (k > 0) tl.to(pl, { scaleX: 1, duration: 0.42, ease: "power3.out" }, t0 + 0.12);
      }
      if (k === 0) gsap.set(sc, { autoAlpha: 1 });
      else { gsap.set(sc, { autoAlpha: 0 }); tl.set(sc, { autoAlpha: 1 }, t0); }
      if (k > 0) {
        var prev = sheets[k - 1];
        tl.set(prev, { autoAlpha: 0 }, t0 + 0.02);
        // The cut: a flat ink A plane sweeps across the frame; the sheet changes behind it.
        var sw = document.createElement("div");
        Object.assign(sw.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", background: I.a, zIndex: 900 });
        host.appendChild(sw);
        var dir = k % 2 ? 1 : -1;
        gsap.set(sw, { x: -dir * W * 1.02 });
        tl.to(sw, { x: 0, duration: 0.24, ease: "power2.in" }, t0 - 0.24);
        tl.to(sw, { x: dir * W * 1.02, duration: 0.3, ease: "power2.out" }, t0);
      }
    });
  }

  G.PulseRiso = { build: build, inks: inks, reg: reg, wobble: wobble, rows: rows, layout: layout, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseRiso;
})(typeof window !== "undefined" ? window : globalThis);
