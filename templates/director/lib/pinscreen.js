/*
 * Pulse Look part "pins" (Video styles plan section 6.3, photo treatments: "pinscreen (depth map -> pin shadows)"
 * [FFFF]; after the general craft of the pinscreen and the pin-art toy, ideas only; every pin computed by us in canvas).
 *
 * data.lookWorld = "pins" (set by a Look's `world: "pins"`, e.g. look.pinscreen). The whole video is ONE pinscreen: a
 * field of a few thousand round steel pins in a dark bezel, lit by one low lamp from the upper left. Each photo beat
 * the owner's photo (cover crop at the focus) becomes a HEIGHT for every pin (its own light, stretched to its 3-97
 * percentiles): light parts push their pins out towards the lamp (bright heads, long shadows), dark parts sink in. The
 * picture is made only of pin heads and their shadows. Every cut is a PRESS: a ring wave runs out from the next
 * photo's focus through the SAME pins, each pin bumping out as the wave passes and settling at its new height, so one
 * picture turns into the next without a dissolve. Between cuts the lamp drifts a little (the shadows swing) and the
 * board pushes in slowly. Words-only beats: the pins sink flat and dim, the words large on the board. The line is set
 * in the head font in the brand's light tone on the dark board (>= 7:1), the *emphasis* in the lamp's colour (the
 * accent lifted to >= 4.5:1), the kicker as a stamped steel plate. 9:16: kicker, field and line inside 288-1248 px;
 * square/wide: field left, words right. Deterministic: the pins are drawn from the timeline's own time in one proxy
 * tween's onUpdate (no clock, no random); maps computed once at build.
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
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (p) { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); };

  /** Board, steel, lamp and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#1c1c1c"), k = hexOk(brand && brand.ink, "#f2f2f2");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) > lum(k) ? g : k;
    var board = mixH(mixH(dark, "#1d2024", 0.55), "#000000", 0.35);
    var lamp = mixH(a, "#ffffff", 0.62);
    var word = mixH(light, "#ffffff", 0.1); for (var i = 0; i < 8 && con(word, board) < 7; i++) word = mixH(word, "#ffffff", 0.25);
    var emph = mixH(a, "#ffffff", 0.08); for (var j = 0; j < 14 && con(emph, board) < 4.5; j++) emph = mixH(emph, "#ffffff", 0.12);
    return { board: board, bezel: mixH(board, "#9aa3ab", 0.28), bezelHi: mixH(board, "#d6dde3", 0.5), well: mixH(board, "#000000", 0.55), steelLo: "#3c4148", steelHi: "#e9edf0", lamp: lamp, word: word, emph: emph, plate: mixH(board, "#aab2b9", 0.55), plateInk: mixH(board, "#000000", 0.4) };
  }

  /** The board's parts in pixels, and the pin pitch. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.kick = { x: 0.3 * W, y: 0.152 * H, w: 0.4 * W, h: 0.03 * H };
      L.pic = { x: 0.07 * W, y: 0.196 * H, w: 0.86 * W, h: 0.33 * H };
      L.line = { x: 0.07 * W, y: 0.548 * H, w: 0.86 * W, h: 0.1 * H };
      L.stLine = { x: 0.08 * W, y: 0.24 * H, w: 0.84 * W, h: 0.24 * H };
      L.cols = 84;
    } else {
      L.pic = { x: 0.05 * W, y: 0.09 * H, w: 0.5 * W, h: 0.82 * H };
      L.kick = { x: 0.6 * W, y: 0.27 * H, w: 0.3 * W, h: 0.055 * H };
      L.line = { x: 0.6 * W, y: 0.35 * H, w: 0.36 * W, h: 0.4 * H };
      L.stLine = { x: 0.1 * W, y: 0.22 * H, w: 0.8 * W, h: 0.56 * H };
      L.cols = W > H * 1.3 ? 70 : 54;
    }
    L.pitch = L.pic.w / L.cols;
    L.rows = Math.floor(L.pic.h / L.pitch);
    return L;
  }

  /** Heights 0..1 from light values: stretched to the 3-97 percentiles, a gentle curve. Pure (tests). */
  function heights(values) {
    var s = Array.prototype.slice.call(values).sort(function (a, b) { return a - b; });
    var lo = s[Math.floor(s.length * 0.03)], hi = s[Math.min(s.length - 1, Math.floor(s.length * 0.97))];
    var span = Math.max(1e-6, hi - lo), out = new Float32Array(values.length);
    for (var i = 0; i < values.length; i++) out[i] = Math.pow(clamp((values[i] - lo) / span, 0, 1), 0.85);
    return out;
  }

  /** How far the press wave has got at a pin: 0 before it, 1 once settled. d = distance from the focus (0..~1.4). Pure. */
  function press(t, tc, d) { return smooth((t - (tc - 0.5) - d * 0.55) / 0.32); }
  /** The bump a pin makes as the wave passes it. Pure (tests). */
  function bump(p) { return 0.32 * Math.sin(Math.PI * clamp(p, 0, 1)); }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.62), (w * n) / (chars * 0.58), h / (n * 1.18)));
    return best;
  }

  /** A sprite sheet of pin heads at 24 brightness levels (steel tinted towards the lamp). */
  function sprites(P, r) {
    var n = 24, s = Math.ceil(r * 2 + 4), c = document.createElement("canvas"); c.width = s * n; c.height = s;
    var x = c.getContext("2d"), lo = rgb(P.steelLo), hi = rgb(P.steelHi), la = rgb(P.lamp);
    for (var i = 0; i < n; i++) {
      var f = i / (n - 1), cx = i * s + s / 2, cy = s / 2;
      var m = function (k) { return Math.round(lo[k] * 0.35 + (hi[k] * 0.68 + la[k] * 0.32 - lo[k] * 0.35) * f); };
      var gr = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.08, cx, cy, r);
      gr.addColorStop(0, "rgb(" + Math.min(255, m(0) + 70) + "," + Math.min(255, m(1) + 70) + "," + Math.min(255, m(2) + 70) + ")");
      gr.addColorStop(0.45, "rgb(" + m(0) + "," + m(1) + "," + m(2) + ")");
      gr.addColorStop(1, "rgb(" + Math.round(m(0) * 0.45) + "," + Math.round(m(1) * 0.45) + "," + Math.round(m(2) * 0.45) + ")");
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    }
    return { c: c, s: s, n: n };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "radial-gradient(120% 90% at 30% 25%, " + mixH(P.board, "#ffffff", 0.07) + ", " + P.board + " 60%, " + mixH(P.board, "#000000", 0.4) + ")" }, "pinsfx");
    host.setAttribute("data-why", "the whole video on one pinscreen; each photo pressed into the same pins as their heights, every cut a press wave from the next focus");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var C = L.cols, R = L.rows, N = C * R, pitch = L.pitch, FB = L.pic;
    var fw = Math.round(C * pitch), fh = Math.round(R * pitch), ox = FB.x + (FB.w - fw) / 2, oy = FB.y + (FB.h - fh) / 2;
    // the bezel: a bevelled steel frame round a deep well
    var bz = Math.max(6, 1.3 * u);
    div(host, { left: px(ox - bz * 2), top: px(oy - bz * 2), width: px(fw + bz * 4), height: px(fh + bz * 4), background: "linear-gradient(145deg, " + P.bezelHi + ", " + P.bezel + " 45%, " + mixH(P.bezel, "#000000", 0.45) + ")", borderRadius: px(bz * 0.8), boxShadow: "0 " + px(1.4 * u) + " " + px(3 * u) + " rgba(0,0,0,0.55)" });
    var wrap = div(host, { left: px(ox), top: px(oy), width: px(fw), height: px(fh), overflow: "hidden", background: P.well, boxShadow: "inset 0 0 " + px(2 * u) + " rgba(0,0,0,0.9)" });
    var cv = document.createElement("canvas"); cv.width = fw; cv.height = fh;
    Object.assign(cv.style, { position: "absolute", left: "0", top: "0", width: px(fw), height: px(fh), transformOrigin: "50% 50%" }); wrap.appendChild(cv);
    var dim = div(wrap, { left: 0, top: 0, width: "100%", height: "100%", background: "#000", opacity: 0 });
    var ctx = cv.getContext("2d"), r = pitch * 0.4, SP = sprites(P, r);
    // per beat a height map (flat until its photo has loaded) and its focus
    var maps = shown.map(function () { var f = new Float32Array(N); f.fill(0.12); return f; });
    var foc = shown.map(function (i) { var b = B[i]; return [Number.isFinite(b.focusX) ? b.focusX : 0.5, Number.isFinite(b.focusY) ? b.focusY : 0.5]; });
    var dist = shown.map(function (_, k) { var d = new Float32Array(N), fx = foc[k][0] * C, fy = foc[k][1] * R, sc = Math.max(C, R); for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) d[y * C + x] = Math.hypot(x - fx, y - fy) / sc; return d; });
    shown.forEach(function (i, k) {
      if (!isPhoto(i)) return;
      var img = el("bi" + i), fx = foc[k][0], fy = foc[k][1];
      var go = function () {
        try {
          var sm = document.createElement("canvas"); sm.width = C; sm.height = R;
          var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(C / iw, R / ih), cw = C / s, ch = R / s;
          var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
          sc.drawImage(img, sx, sy, cw, ch, 0, 0, C, R);
          var d = sc.getImageData(0, 0, C, R).data, V = new Float32Array(N);
          for (var p = 0; p < N; p++) V[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
          maps[k] = heights(V);
          draw(lastT);
        } catch (e) { /* keep the flat map */ }
      };
      if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
    });
    var flat = new Float32Array(N); flat.fill(0.06);
    var starts = shown.map(function (i, k) { return k === 0 ? -0.35 : B[i].start; });
    var target = function (k) { return isPhoto(shown[k]) ? maps[k] : flat; };
    var Hh = new Float32Array(N), lastT = 0;
    function draw(t) {
      lastT = t;
      // which press is running or last ran
      var k = 0; for (var q = 0; q < starts.length; q++) if (t >= starts[q] - 0.5) k = q;
      var A = k > 0 ? target(k - 1) : flat, Bm = target(k), D = dist[k], tc = starts[k];
      for (var p = 0; p < N; p++) { var pr = press(t, tc, D[p]); Hh[p] = A[p] + (Bm[p] - A[p]) * pr + (pr > 0 && pr < 1 ? bump(pr) : 0); }
      // the lamp drifts a little: shadows swing
      var ang = 0.82 + 0.12 * Math.sin(t * 0.45), sl = pitch * 1.05, dx = Math.cos(ang) * sl, dy = Math.sin(ang) * sl;
      ctx.fillStyle = P.well; ctx.fillRect(0, 0, fw, fh);
      // shadows first (each pin's shadow falls away from the lamp, longer the further it stands out)
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) {
        var h = Hh[y * C + x], cx = (x + 0.5) * pitch, cy = (y + 0.5) * pitch, rr = r * (0.9 + 0.2 * h);
        ctx.moveTo(cx + dx * h + rr, cy + dy * h); ctx.arc(cx + dx * h, cy + dy * h, rr, 0, Math.PI * 2);
      }
      ctx.fill();
      // heads: brightness from height and from the slope towards the lamp; nearer pins a touch bigger
      var n1 = SP.n - 1, ss = SP.s;
      for (var y2 = 0; y2 < R; y2++) for (var x2 = 0; x2 < C; x2++) {
        var o2 = y2 * C + x2, h2 = Hh[o2];
        var up = Hh[Math.max(0, y2 - 1) * C + Math.max(0, x2 - 1)], dn = Hh[Math.min(R - 1, y2 + 1) * C + Math.min(C - 1, x2 + 1)];
        var br = clamp(0.12 + 0.78 * h2 + 1.3 * (h2 - (up + dn) / 2) + 0.9 * (up - dn) * -0.35, 0, 1);
        var sz = ss * (0.86 + 0.24 * h2), cx2 = (x2 + 0.5) * pitch - dx * 0.18 * h2, cy2 = (y2 + 0.5) * pitch - dy * 0.18 * h2;
        ctx.drawImage(SP.c, Math.round(br * n1) * ss, 0, ss, ss, cx2 - sz / 2, cy2 - sz / 2, sz, sz);
      }
    }
    var clock = { t: 0 }, endT = Number.isFinite(o.endAt) ? o.endAt : (B.length ? B[B.length - 1].start + 3 : 20);
    draw(0);
    tl.to(clock, { t: endT, duration: endT, ease: "none", immediateRender: false, onUpdate: function () { draw(clock.t); } }, 0);
    // the board pushes in slowly within each beat
    shown.forEach(function (i, k) {
      var b = B[i], t0 = k === 0 ? 0 : b.start, tN = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      tl.fromTo(cv, { scale: 1 }, { scale: 1.035, duration: Math.max(0.5, tN - t0), ease: "none", immediateRender: k === 0 }, t0);
      if (!isPhoto(i)) { tl.to(dim, { opacity: 0.55, duration: 0.4, ease: "power1.out", immediateRender: false }, t0); tl.to(dim, { opacity: 0, duration: 0.35, ease: "power1.in", immediateRender: false }, Math.max(t0 + 0.5, tN - 0.35)); }
    });
    // the words, one block per beat
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start, tN = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var nodes = [];
      if (kick && photo) {
        var kc = div(host, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", justifyContent: L.tall ? "center" : "flex-start", zIndex: 4 });
        var pl = div(kc, { position: "relative", padding: px(0.5 * u) + " " + px(1.6 * u), background: "linear-gradient(180deg, " + mixH(P.plate, "#ffffff", 0.25) + ", " + P.plate + ")", color: P.plateInk, borderRadius: px(0.4 * u), boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.35), 0 2px 6px rgba(0,0,0,0.5)", fontSize: px(Math.max(30, Math.min(L.kick.h * 0.66, 3.3 * u))) }, "pinskick");
        pl.textContent = kick; for (var kq = 0; kq < 12 && pl.offsetWidth > (L.tall ? 0.8 * W : L.kick.w) + 1; kq++) { if (!kq) pl.style.letterSpacing = "0.06em"; else pl.style.fontSize = px(parseFloat(pl.style.fontSize) * 0.93); } // beside the picture there is room for about ten letters
        nodes.push(kc);
      }
      if (line) {
        var LB = photo ? L.line : L.stLine, al = L.tall || !photo ? "center" : "left";
        var lb = div(host, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 4 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 7.4 : 6.2) : 11) * u, photo ? (L.tall ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.word, textAlign: al, textShadow: "0 2px 0 rgba(0,0,0,0.6)" }, "pinsline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.emph; c.style.whiteSpace = "nowrap"; c.style.textShadow = "0 0 " + px(1.6 * u) + " " + P.emph.replace(/^#/, "#") + "55, 0 2px 0 rgba(0,0,0,0.6)"; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        nodes.push(lb);
      }
      nodes.forEach(function (n) {
        if (k > 0) { gsap.set(n, { opacity: 0, y: 0.8 * u }); tl.to(n, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", immediateRender: false }, t0 - 0.05); }
        if (tN != null) tl.to(n, { opacity: 0, duration: 0.24, ease: "power2.in", immediateRender: false }, tN - 0.3);
      });
    });
  }

  G.PulsePins = { build: build, palette: palette, layout: layout, heights: heights, press: press, bump: bump, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePins;
})(typeof window !== "undefined" ? window : globalThis);
