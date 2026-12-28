/*
 * Pulse Look part "museum" (Video styles plan §3, Look 16 "Museum catalogue": parchment, hairlines, serif, numbered
 * plates; visual rules read from the biennale-yellow and cartesian frame presets of HyperFrames, Apache-2.0, ideas
 * only: no preset file or wording copied; colours and fonts come from the brand).
 *
 * data.lookWorld = "museum" (set by a Look's `world: "museum"`, e.g. look.museum-catalogue). The whole video is a
 * catalogue in #fx (z 6), one page per beat. Each page: parchment (the brand's light colour toward a warm stone), one
 * ink (the brand's darkest tone), one soft accent bloom behind the plate (the only colour statement and the depth
 * layer), and 1 px hairlines as the ONLY border: no shadows, no fills, no rounded corners. A top rail carries the
 * kicker (or the brand name) in spaced capitals and the plate's Roman numeral on the right, over a hairline that draws
 * on. The photo is a plate: inside a hairline frame with a stone mat, unveiled from the bottom up (clip, 0.9 s) and
 * pushed in very slowly (1 -> 1.035 about the focus point). The line is set in the brand's head font at 400, sentence
 * case, *emphasis* in italic; it rises in word by word after the plate. A large, faint Roman numeral (the beat's
 * plate number) sits low on the page as its only ornament; a page number "03 / 06" in small figures at the foot.
 * Statements: the line centred between two hairlines over the numeral. Pages turn like a catalogue: the next page
 * slides in from the right (0.7 s, power3.inOut, centred on the cut) over a hairline edge while the old page drifts
 * a little left. Restraint is the rule. Words: only the owner's. Deterministic: no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };
  var mixA = function (a, b, t, al) { var x = rgb(a), y = rgb(b); return "rgba(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ", " + al + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

  /** Parchment, ink, hairline and bloom from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c9a227");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    return {
      paper: mix(light, "#e9e4d8", 0.55),
      mat: mix(light, "#d9d2c2", 0.7),
      ink: mix(dark, "#000000", 0.2),
      soft: mix(dark, "#e9e4d8", 0.35),
      line: mix(dark, "#e9e4d8", 0.55),
      ghost: mixA(dark, "#e9e4d8", 0.5, 0.3),
      bloom: [0.34, 0.3, 0.22, 0.13, 0.06, 0.02, 0].map(function (al) { return mixA(a, "#ffffff", 0.2, al); }),
      accent: mix(a, dark, 0.35),
    };
  }

  /** Roman numeral for 1-39 (plate numbers). Pure (tests). */
  function roman(n) {
    n = Math.max(1, Math.min(39, Math.round(n)));
    var out = "";
    [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].forEach(function (p) { while (n >= p[0]) { out += p[1]; n -= p[0]; } });
    return out;
  }

  /** Boxes for one page. 9:16 keeps the rail, plate and line inside the 288-1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      var rail = { x: 6 * u, y: 0.055 * H, w: W - 12 * u };
      if (!photo) return { rail: rail, text: { x: 0.14 * W, y: 0.18 * H, w: 0.72 * W, h: 0.46 * H }, num: { x: 0.5 * W, y: 0.8 * H }, foot: { x: W - 6 * u, y: 0.93 * H } };
      var pw = W >= H * 1.2 ? 0.46 : 0.5;
      return { rail: rail, pic: { x: 6 * u, y: 0.14 * H, w: pw * W, h: 0.76 * H }, text: { x: (pw + 0.1) * W, y: 0.3 * H, w: (0.84 - pw) * W, h: 0.44 * H }, num: { x: (pw + 0.33) * W, y: 0.76 * H }, foot: { x: W - 6 * u, y: 0.93 * H } };
    }
    var r = { x: 8 * u, y: 0.155 * H, w: W - 16 * u };
    if (!photo) return { rail: r, text: { x: 9 * u, y: 0.22 * H, w: W - 18 * u, h: 0.4 * H }, num: { x: 0.5 * W, y: 0.81 * H }, foot: { x: W - 8 * u, y: 0.645 * H } };
    return { rail: r, pic: { x: 8 * u, y: 0.19 * H, w: W - 16 * u, h: 0.34 * H }, text: { x: 8 * u, y: 0.548 * H, w: W - 16 * u, h: 0.094 * H }, num: { x: 0.5 * W, y: 0.81 * H }, foot: { x: W - 8 * u, y: 0.645 * H } };
  }

  /** Font size for a line in a box: at most `lines` lines, the longest word on one line. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.56), (w * lines) / (chars * 0.5), h / (lines * 1.2));
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand);
    var HL = Math.max(1, u * 0.12);
    var host = document.createElement("div");
    host.className = "museumfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.paper });
    el("fx").appendChild(host);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var brandName = String((S.brand && S.brand.name) || "").replace(/\s*\(demo\)\s*/i, "").trim();
    var hair = function (pg, x, y, w, k, at) {
      var h = document.createElement("div");
      Object.assign(h.style, { position: "absolute", left: px(x), top: px(y), width: px(w), height: px(HL), background: P.line, zIndex: 4 });
      pg.appendChild(h);
      gsap.set(h, { scaleX: k === 0 ? 1 : 0, transformOrigin: "0% 50%" });
      if (k > 0) tl.to(h, { scaleX: 1, duration: 0.8, ease: "power2.out" }, at);
      return h;
    };
    var words = function (box, line, fs, centre, at, k) {
      var t = document.createElement("div");
      t.className = "museline";
      Object.assign(t.style, { position: "absolute", left: px(box.x), top: px(box.y), width: px(box.w), fontSize: px(fs), color: P.ink, zIndex: 5, textAlign: centre ? "center" : "left" });
      var spans = [];
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = "0.26em"; return; }
          var s = document.createElement("span");
          s.className = em ? "museword museem" : "museword";
          s.textContent = w;
          if (em) s.style.color = P.accent;
          t.appendChild(s);
          spans.push(s);
        });
      });
      if (k > 0 || at > 0) {
        gsap.set(spans, { opacity: 0, y: fs * 0.35 });
        tl.to(spans, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out", stagger: 0.07 }, at);
      }
      return t;
    };
    var pages = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var t0 = k === 0 ? 0 : b.start;
      var pg = document.createElement("div");
      pg.className = "museumpage";
      Object.assign(pg.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, background: P.paper, overflow: "hidden" });
      host.appendChild(pg);
      pages.push(pg);
      // the bloom: one soft accent glow behind the plate (or the statement), off centre, drifting a little
      var bc = photo ? { x: L.pic.x + L.pic.w * (k % 2 ? 0.25 : 0.75), y: L.pic.y + L.pic.h * 0.6 } : { x: W * 0.62, y: L.text.y + L.text.h * 0.5 };
      var br = (wide ? 0.42 : 0.5) * W;
      var bl = document.createElement("div");
      Object.assign(bl.style, { position: "absolute", left: px(bc.x - br), top: px(bc.y - br), width: px(br * 2), height: px(br * 2), borderRadius: "50%", background: "radial-gradient(circle, " + P.bloom.map(function (c, j) { return c + " " + (j * 11.5).toFixed(1) + "%"; }).join(", ") + ")", filter: "blur(" + px(2.5 * u) + ")", zIndex: 1 });
      pg.appendChild(bl);
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : (o.endAt != null ? o.endAt : b.start + b.seconds);
      tl.fromTo(bl, { x: 0 }, { x: (k % 2 ? 1 : -1) * 4 * u, duration: Math.max(0.8, tNext - t0 + 0.4), ease: "sine.inOut", immediateRender: k === 0 }, t0 - (k ? 0.35 : 0));
      // the faint Roman numeral: the plate number
      var num = document.createElement("div");
      num.className = "musenum";
      num.textContent = roman(k + 1);
      var nfs = (wide ? (photo ? 22 : 20) : 44) * u;
      Object.assign(num.style, { position: "absolute", left: px(L.num.x - W), width: px(2 * W), top: px(L.num.y - nfs * 0.55), textAlign: "center", fontSize: px(nfs), color: P.ghost, zIndex: 2, lineHeight: 1 });
      pg.appendChild(num);
      // the rail: kicker (or brand) left, numeral right, hairline under
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : brandName;
      var rl = document.createElement("div");
      rl.className = "muserail";
      Object.assign(rl.style, { position: "absolute", left: px(L.rail.x), top: px(L.rail.y), width: px(L.rail.w), fontSize: px((wide ? 2.3 : 2.7) * u), color: P.soft, zIndex: 5, display: "flex", justifyContent: "space-between" });
      rl.innerHTML = "<span></span><span></span>";
      rl.firstChild.textContent = kick;
      rl.lastChild.textContent = roman(k + 1) + ".";
      pg.appendChild(rl);
      hair(pg, L.rail.x, L.rail.y + (wide ? 4 : 4.6) * u, L.rail.w, k, t0 + 0.2);
      // page number at the foot
      var pn = document.createElement("div");
      pn.className = "musepage";
      pn.textContent = String(k + 1).padStart(2, "0") + " / " + String(shown.length).padStart(2, "0");
      Object.assign(pn.style, { position: "absolute", left: px(L.foot.x - 40 * u), width: px(40 * u), top: px(L.foot.y), textAlign: "right", fontSize: px((wide ? 2 : 2.4) * u), color: P.soft, zIndex: 5, opacity: 0.8 });
      pg.appendChild(pn);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var fr = document.createElement("div");
        Object.assign(fr.style, { position: "absolute", left: px(L.pic.x), top: px(L.pic.y), width: px(L.pic.w), height: px(L.pic.h), border: px(HL) + " solid " + P.line, background: P.mat, boxSizing: "border-box", zIndex: 3 });
        pg.appendChild(fr);
        var m = 1.6 * u;
        var win = document.createElement("div");
        Object.assign(win.style, { position: "absolute", left: px(m), top: px(m), right: px(m), bottom: px(m), overflow: "hidden" });
        fr.appendChild(win);
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        win.appendChild(pic);
        fr.setAttribute("data-why", "plate: the photo unveiled and held, a slow push in on the detail");
        gsap.set(pic, { scale: 1 });
        tl.to(pic, { scale: 1.035, duration: Math.max(0.8, tNext - t0 + 0.35), ease: "none" }, t0);
        if (k > 0) {
          gsap.set(win, { clipPath: "inset(100% 0% 0% 0%)" });
          tl.to(win, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power2.inOut" }, t0 + 0.1);
        }
        if (line) {
          var fs = fit(line, L.text.w, L.text.h, (wide ? 5.6 : 7) * u, wide ? 4 : 2);
          pg.appendChild(words(L.text, line, Math.max((wide ? 3.6 : 4.4) * u, fs), false, k > 0 ? t0 + 0.6 : 0, k));
        }
      } else {
        var sfs = Math.max(5 * u, fit(line, L.text.w, L.text.h, (wide ? 8 : 12) * u, 4));
        var tx = words(L.text, line, sfs, true, k > 0 ? t0 + 0.45 : 0, k);
        pg.appendChild(tx);
        var th = tx.offsetHeight, ty = L.text.y + Math.max(0, (L.text.h - th) / 2);
        tx.style.top = px(ty);
        var hw = Math.min(L.text.w, 30 * u);
        hair(pg, (W - hw) / 2, ty - 4 * u, hw, k, t0 + 0.2);
        hair(pg, (W - hw) / 2, ty + th + 4 * u, hw, k, t0 + 0.3);
      }
      if (k === 0) return;
      // the page turn: the next page slides in from the right, centred on the cut; the old page drifts left
      var prev = pages[k - 1];
      var edge = document.createElement("div");
      Object.assign(edge.style, { position: "absolute", left: 0, top: 0, width: px(HL * 1.5), height: "100%", background: P.line, zIndex: 900 });
      pg.appendChild(edge);
      gsap.set(pg, { x: W });
      tl.to(pg, { x: 0, duration: 0.7, ease: "power3.inOut" }, t0 - 0.35);
      tl.to(prev, { x: -0.22 * W, duration: 0.7, ease: "power3.inOut" }, t0 - 0.35);
      tl.set(prev, { autoAlpha: 0 }, t0 + 0.36);
      tl.set(edge, { autoAlpha: 0 }, t0 + 0.36);
    });
  }

  G.PulseMuseum = { build: build, palette: palette, roman: roman, layout: layout, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseMuseum;
})(typeof window !== "undefined" ? window : globalThis);
