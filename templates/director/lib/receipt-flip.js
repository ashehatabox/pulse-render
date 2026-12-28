/*
 * Pulse Look part "receipt" (Video styles plan §4f S20 "Thermal receipt flipbook", a Look 18+; idea from a
 * r/AfterEffects thread on a physical thermal-printer flipbook, ideas only).
 *
 * data.lookWorld = "receipt" (set by a Look's `world: "receipt"`, e.g. look.receipt-flipbook). The whole video plays
 * in #fx (z 6) on the brand's darkest colour as a counter, under one soft pool of light. Each beat is one strip of
 * off-white thermal paper standing in the frame: torn top and bottom edges, a curl shade along both long sides, faint
 * print-head lines across it. Printed on it, top to bottom, in faded thermal black: the brand's name in spaced
 * capitals, a dashed rule, the beat's photo printed 1-bit (grey, a static dot screen, then a hard contrast threshold:
 * a dither, multiplied onto the paper), a dashed rule, the owner's line in mono upper case (*emphasis* reversed out of
 * a black bar), a dashed rule, a row of stars and the brand's own web address. Never a price, total, date, number or
 * anything that could read as a real transaction.
 *
 * FLIPBOOK: the strip is animated on threes, 10 steps a second: at every step the paper shifts by up to ±2.5 px,
 * turns by up to ±0.7°, swaps one of three torn-edge cuts and the print moves by up to 1.5 px (seeded from the step
 * number, never the clock), while the printed picture pushes in one small step at a time (1 -> 1.08). So the whole
 * video looks like a stack of slightly different receipts flipped by hand. Between beats the strip is torn off
 * upward (0.32 s) and the next one feeds up out of the printer slot below in six steps while its print appears line
 * by line from the top (a paper cover shrinking in eight steps, the print head). Statements: the line huge on its own
 * strip. Frame 0 is the first strip printed. Deterministic: no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

  /** Seeded value in [0, 1) from two integers. Pure (tests). */
  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Counter, paper and thermal ink from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var dark = lum(g) <= lum(k) ? g : k;
    return { counter: mix(dark, "#000000", 0.25), pool: mix(a, dark, 0.55), paper: "#f3f0e8", ink: "#2a2a2c", faint: "#8b8a86" };
  }

  /** The jitter of step s (10 steps a second): shift ±2.5 px, turn ±0.7°, print shift ±1.5 px, edge cut 0-2. Pure (tests). */
  function jitter(s, u) {
    var k = u / 10.8;
    return { x: (hash(s, 3) - 0.5) * 5 * k, y: (hash(s, 5) - 0.5) * 5 * k, r: (hash(s, 7) - 0.5) * 1.4, px: (hash(s, 9) - 0.5) * 3 * k, py: (hash(s, 13) - 0.5) * 3 * k, cut: Math.floor(hash(s, 17) * 3) % 3 };
  }

  /** A torn-edge clip for a strip of width w and height h, cut variant v (0-2). Pure (tests). */
  function torn(w, h, v, tooth) {
    var pts = [], n = Math.max(6, Math.round(w / tooth)), x, j;
    for (j = 0; j <= n; j++) { x = (j / n) * w; pts.push(px(x) + " " + px((j % 2 ? tooth * 0.55 : 0) + hash(v * 31 + j, 1) * tooth * 0.5)); }
    for (j = n; j >= 0; j--) { x = (j / n) * w; pts.push(px(x) + " " + px(h - (j % 2 ? tooth * 0.55 : 0) - hash(v * 37 + j, 2) * tooth * 0.5)); }
    return "polygon(" + pts.join(", ") + ")";
  }

  /** The strip's box; on 9:16 the brand, picture and line sit inside the 288-1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      var sw = Math.min(0.5 * W, 0.62 * H);
      return { strip: { x: (W - sw) / 2, y: 0.03 * H, w: sw, h: 0.97 * H }, head: 0.04, pic: photo ? [0.1, 0.5] : null, line: photo ? [0.545, 0.78] : [0.14, 0.78], foot: 0.84 };
    }
    var w = 0.7 * W, y0 = 0.12 * H, h = 0.88 * H;
    var f = function (yy) { return (yy * H - y0) / h; };
    return { strip: { x: (W - w) / 2, y: y0, w: w, h: h }, head: f(0.158), pic: photo ? [f(0.2), f(0.455)] : null, line: photo ? [f(0.485), f(0.64)] : [f(0.2), f(0.64)], foot: f(0.7) };
  }

  /** Font size for the mono line (≈ 0.62 em a letter), at most `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    return Math.min(base, w / (longest * 0.64), (w * lines) / (Math.max(1, plain.length) * 0.66), h / (lines * 1.22));
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand);
    var host = document.createElement("div");
    host.className = "receiptfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.counter });
    el("fx").appendChild(host);
    var pool = document.createElement("div");
    Object.assign(pool.style, { position: "absolute", left: px(-0.3 * W), top: px(0.05 * H), width: px(1.6 * W), height: px(0.9 * H), background: "radial-gradient(closest-side, " + P.pool + ", rgba(0,0,0,0) 100%)", opacity: 0.55, zIndex: 0 });
    host.appendChild(pool);
    // the printer slot at the foot: a dark lip the strips feed out of
    var slot = document.createElement("div");
    var slotY = wide ? 0.985 * H : 0.965 * H;
    Object.assign(slot.style, { position: "absolute", left: px(0.1 * W), width: px(0.8 * W), top: px(slotY), height: px(H), background: "linear-gradient(#0b0b0c, #1a1a1c)", borderTop: px(0.5 * u) + " solid #3a3a3e", zIndex: 800 });
    host.appendChild(slot);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var brandName = String((S.brand && S.brand.name) || "").replace(/\s*\(demo\)\s*/i, "").trim().toUpperCase();
    var url = String((S.brand && S.brand.url) || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
    var mono = "'JetBrains Mono', 'DejaVu Sans Mono', 'Courier New', monospace";
    var dash = function (y, w) { return '<div style="position:absolute;left:6%;width:88%;top:' + px(y) + ";height:" + px(Math.max(1.5, 0.35 * u)) + ";background:repeating-linear-gradient(90deg," + P.ink + " 0 " + px(1.4 * u) + ",transparent " + px(1.4 * u) + " " + px(2.4 * u) + ');opacity:0.75"></div>'; };
    var strips = [];
    var endT = o.endAt != null ? o.endAt : (B.length ? B[B.length - 1].start : 0);
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo), sb = L.strip;
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var outer = document.createElement("div");
      outer.className = "receiptstrip";
      Object.assign(outer.style, { position: "absolute", left: px(sb.x), top: px(sb.y), width: px(sb.w), height: px(sb.h), zIndex: 10 + k, transformOrigin: "50% 40%" });
      host.appendChild(outer);
      strips.push(outer);
      var paper = document.createElement("div");
      var cuts = [0, 1, 2].map(function (v) { return torn(sb.w, sb.h, v + k * 3, 2.2 * u); });
      Object.assign(paper.style, { position: "absolute", inset: 0, background: P.paper, clipPath: cuts[0], overflow: "hidden" });
      outer.appendChild(paper);
      // curl shade on the long sides + faint print-head lines
      paper.innerHTML = '<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,0.16),rgba(0,0,0,0) 9%,rgba(0,0,0,0) 88%,rgba(0,0,0,0.12));z-index:6"></div>' +
        '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,0.035) 0 1px,transparent 1px ' + px(0.55 * u) + ');z-index:6"></div>';
      var print = document.createElement("div");
      Object.assign(print.style, { position: "absolute", inset: 0, zIndex: 2 });
      paper.appendChild(print);
      var Y = function (f) { return f * sb.h; };
      var hfs = (wide ? 2.9 : 3.6) * u;
      var html = '<div class="rcptmono" style="position:absolute;left:0;right:0;top:' + px(Y(L.head)) + ";text-align:center;font-family:" + mono + ";font-weight:700;letter-spacing:0.22em;font-size:" + px(hfs) + ";color:" + P.ink + '"></div>';
      var picTop = L.pic ? Y(L.pic[0]) : Y(L.head) + hfs * 1.8;
      html += dash(picTop - 1.6 * u);
      var lineTop = Y(L.line[0]);
      html += dash(Y(L.line[1]) + 1.2 * u);
      html += '<div class="rcptmono" style="position:absolute;left:0;right:0;top:' + px(Y(L.foot)) + ";text-align:center;font-family:" + mono + ";letter-spacing:0.5em;font-size:" + px(hfs * 0.8) + ";color:" + P.ink + ';opacity:0.8">* * * * *</div>';
      if (url) html += '<div class="rcpturl" style="position:absolute;left:0;right:0;top:' + px(Y(L.foot) + hfs * 1.6) + ";text-align:center;font-family:" + mono + ";letter-spacing:0.08em;font-size:" + px(Math.max(2.7 * u, hfs * 0.78)) + ";color:" + P.ink + ';opacity:0.85"></div>';
      print.innerHTML = html;
      print.firstChild.textContent = brandName;
      if (url) print.lastChild.textContent = url;
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pw = sb.w * 0.86, ph = Y(L.pic[1]) - Y(L.pic[0]);
        var pbox = document.createElement("div");
        Object.assign(pbox.style, { position: "absolute", left: px((sb.w - pw) / 2), top: px(picTop), width: px(pw), height: px(ph), overflow: "hidden", mixBlendMode: "multiply", opacity: 0.9 });
        print.appendChild(pbox);
        // 1-bit print: grey photo + a static dot screen, thresholded by one hard contrast on the wrapper
        var dith = document.createElement("div");
        Object.assign(dith.style, { position: "absolute", inset: 0, filter: "grayscale(1) contrast(7) brightness(1.06)" });
        pbox.appendChild(dith);
        var cam = document.createElement("div");
        Object.assign(cam.style, { position: "absolute", inset: "-3%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.3) brightness(0.98)" });
        dith.appendChild(cam);
        var scr = document.createElement("div");
        Object.assign(scr.style, { position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, rgba(128,128,128,0) 30%, rgba(128,128,128,0.9) 80%)", backgroundSize: px(0.75 * u) + " " + px(0.75 * u), mixBlendMode: "overlay" });
        dith.appendChild(scr);
        pbox.setAttribute("data-why", "flipbook: the printed photo pushes in one step a frame, on threes");
        // the picture steps in, on threes
        var n0 = Math.ceil(t0 * 10), n1 = Math.floor(tNext * 10), span = Math.max(1, n1 - n0);
        gsap.set(cam, { scale: 1 });
        for (var s = n0 + 1; s < n1; s++) tl.set(cam, { scale: 1 + 0.08 * ((s - n0) / span) }, s / 10);
      }
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (line || kick) {
        var lw = sb.w * 0.84, lh = Y(L.line[1]) - lineTop;
        var fs = Math.max((wide ? 3.2 : 4) * u, fit(line || kick, lw, lh - (kick && line ? 3 * u : 0), (photo ? (wide ? 5.4 : 6.8) : (wide ? 8.6 : 10.4)) * u, photo ? 3 : 5));
        var t = document.createElement("div");
        t.className = "rcptline";
        Object.assign(t.style, { position: "absolute", left: px((sb.w - lw) / 2), width: px(lw), top: px(lineTop), fontFamily: mono, fontWeight: 700, color: P.ink, fontSize: px(fs), lineHeight: 1.16, textTransform: "uppercase", letterSpacing: "0.01em", textAlign: photo ? "left" : "center" });
        if (kick) { var kd = document.createElement("div"); kd.textContent = "** " + kick + " **"; Object.assign(kd.style, { fontSize: px(Math.max(2.7 * u, fs * 0.42)), letterSpacing: "0.12em", marginBottom: px(0.8 * u), opacity: 0.85 }); t.appendChild(kd); }
        if (line) {
          var ld = document.createElement("div");
          line.split(/(\*[^*]+\*)/).forEach(function (seg) {
            if (!seg) return;
            if (/^\*[^*]+\*$/.test(seg)) { var e = document.createElement("span"); e.textContent = seg.slice(1, -1); Object.assign(e.style, { background: P.ink, color: P.paper, padding: "0 0.15em", boxDecorationBreak: "clone", webkitBoxDecorationBreak: "clone" }); ld.appendChild(e); }
            else ld.appendChild(document.createTextNode(seg));
          });
          t.appendChild(ld);
        }
        print.appendChild(t);
        // Audit 27: a four-row photo line on square ("STEAM FOR THE FIRST TWENTY MINUTES") ran onto the dashed rule under
        // it; measured once at build, the line steps down until it ends above the rule (never under 2.8 units).
        for (var g = 0; g < 8 && t.offsetHeight > lh && fs > 2.8 * u; g++) {
          fs = Math.max(2.8 * u, fs * 0.92);
          t.style.fontSize = px(fs);
          if (t.firstChild && kick) t.firstChild.style.fontSize = px(Math.max(2.7 * u, fs * 0.42));
        }
        if (!photo) { var th = t.offsetHeight; t.style.top = px(lineTop + Math.max(0, (lh - th) / 2)); }
      }
      // the print head: a paper cover shrinking down in eight steps
      if (k > 0) {
        var cover = document.createElement("div");
        Object.assign(cover.style, { position: "absolute", left: 0, right: 0, top: px(Y(L.head) - 1 * u), bottom: 0, background: P.paper, zIndex: 4, transformOrigin: "50% 100%" });
        paper.appendChild(cover);
        gsap.set(cover, { scaleY: 1 });
        tl.to(cover, { scaleY: 0, duration: 0.8, ease: "steps(8)" }, t0 + 0.05);
      }
      // flipbook jitter, on threes (10 steps a second)
      var a0 = Math.ceil((t0 + (k ? 0.65 : 0)) * 10), a1 = Math.floor((tNext - 0.35) * 10);
      for (var st = a0; st < a1; st++) {
        var j = jitter(st, u);
        tl.set(outer, { x: j.x, y: j.y, rotation: j.r }, st / 10);
        tl.set(print, { x: j.px, y: j.py }, st / 10);
        tl.set(paper, { clipPath: cuts[j.cut] }, st / 10);
      }
      if (k === 0) gsap.set(outer, { autoAlpha: 1 });
      else {
        // feeds up out of the slot in six steps
        gsap.set(outer, { autoAlpha: 0, y: H - sb.y });
        tl.set(outer, { autoAlpha: 1 }, t0 - 0.02);
        tl.to(outer, { y: 0, duration: 0.6, ease: "steps(6)" }, t0);
        // the old strip is torn off upward
        var prev = strips[k - 1];
        tl.to(prev, { y: -1.15 * H, rotation: (k % 2 ? 4 : -4), duration: 0.32, ease: "power2.in" }, t0 - 0.32);
        tl.set(prev, { autoAlpha: 0 }, t0);
      }
    });
  }

  G.PulseReceipt = { build: build, palette: palette, jitter: jitter, torn: torn, layout: layout, fit: fit, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseReceipt;
})(typeof window !== "undefined" ? window : globalThis);
