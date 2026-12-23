/*
 * Pulse Look part "silent" (Video styles plan §6.3, Look "Silent film": toned monochrome, flicker, iris, intertitles,
 * an 18 fps feel; our own build, ideas only, no film footage, title card or wording copied).
 *
 * data.lookWorld = "silent" (set by a Look's `world: "silent"`, e.g. look.silent-film). The whole video plays in #fx
 * (z 6) inside one old projection gate: a frame with soft rounded corners on black (3:4 upright on 9:16, 4:3 on square
 * and wide), its own vignette, a gentle gate weave, flicker, dust and the odd scratch, all stepped 18 times a second
 * from the timeline time (never the clock). Grammar of a silent film: every line is an INTERTITLE first, a dark card
 * with a double hairline border and four small corner diamonds, the owner's line centred in the brand's head font
 * (the kicker, or the brand name on the first card, in spaced capitals above it), *emphasis* in the brand accent; then
 * the PICTURE: a hard cut to black and an iris opening from a small circle on the focus point, the photo in toned
 * monochrome (grey + a brand-toned colour wash), pushed in on steps (18 a second); before the next card the iris
 * closes on the focus point. Statements are cards only. Frame 0 is the first intertitle, readable at once.
 * Deterministic: everything comes from the timeline time and seeded hashes; no clock, no unseeded randomness.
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

  /** Card, ink, tone and accent from the brand: the tone is a sepia pulled toward the brand's own warmth. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c9a227");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    return {
      black: "#0a0908",
      card: mix(dark, "#0a0908", 0.72),
      ink: mix(light, "#efe6d2", 0.4),
      line: mix(light, "#efe6d2", 0.4),
      tone: mix(a, "#8a6a42", 0.55),
      accent: mix(a, "#efe6d2", 0.25),
    };
  }

  /** The 18 fps step at time t, and its seeded flicker, weave, scratch and dust. Pure (tests). */
  function step(t, u) {
    var s = Math.floor(t * 18 + 1e-6);
    return {
      s: s,
      flicker: 0.035 + hash(s, 3) * 0.06,
      wx: (hash(s, 5) - 0.5) * 0.3 * u,
      wy: (hash(s, 7) - 0.5) * 0.4 * u,
      scratch: hash(s, 11) < 0.28 ? hash(s, 13) : -1,
      dust: [0, 1, 2].map(function (j) { return hash(s, 17 + j) < 0.45 ? { x: hash(s, 23 + j), y: hash(s, 29 + j), r: 0.15 + hash(s, 31 + j) * 0.35 } : null; }),
    };
  }

  /** The gate: 3:4 upright on 9:16 (words inside the 288-1248 px band), 4:3 on square and wide. Pure (tests). */
  function layout(W, H) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      var gh = Math.min(0.9 * H, 0.94 * W * 0.75), gw = gh / 0.75;
      return { gate: { x: (W - gw) / 2, y: (H - gh) / 2, w: gw, h: gh }, text: { x: (W - gw) / 2 + 0.14 * gw, y: (H - gh) / 2 + 0.2 * gh, w: 0.72 * gw, h: 0.6 * gh }, u: u };
    }
    var w = 0.9 * W, h = Math.min(1.333 * w, 0.66 * H), y = 0.16 * H;
    return { gate: { x: (W - w) / 2, y: y, w: w, h: h }, text: { x: (W - w) / 2 + 0.12 * w, y: 0.245 * H, w: 0.76 * w, h: 0.395 * H }, u: u };
  }

  /** How long a beat's card holds: 1.2 s + 0.25 s per word past three, at most half the beat (statements: all). Pure (tests). */
  function cardSeconds(line, seconds, photo) {
    if (!photo) return seconds;
    var n = String(line || "").replace(/\*/g, "").split(/\s+/).filter(Boolean).length;
    if (!n) return 0;
    return Math.max(1.1, Math.min(seconds * 0.5, 1.2 + 0.25 * Math.max(0, n - 3)));
  }

  /** Font size for the card's line: at most `lines` lines, the longest word on one line. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.6), (w * lines) / (chars * 0.55), h / (lines * 1.25));
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, wide = W >= H * 0.9;
    var L = layout(W, H), u = L.u, GT = L.gate;
    var P = palette(S.brand);
    var HL = Math.max(1, u * 0.18);
    var host = document.createElement("div");
    host.className = "silentfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.black });
    el("fx").appendChild(host);
    // the gate: everything inside weaves together
    var gate = document.createElement("div");
    Object.assign(gate.style, { position: "absolute", left: px(GT.x), top: px(GT.y), width: px(GT.w), height: px(GT.h), overflow: "hidden", borderRadius: px(3.2 * u), background: P.black });
    host.appendChild(gate);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var brandName = String((S.brand && S.brand.name) || "").replace(/\s*\(demo\)\s*/i, "").trim();
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var layer = function (z) {
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", zIndex: z });
      gate.appendChild(d);
      return d;
    };
    var diamond = function (card, x, y) {
      var d = document.createElement("div");
      var s = 1.6 * u;
      Object.assign(d.style, { position: "absolute", left: px(x - s / 2), top: px(y - s / 2), width: px(s), height: px(s), background: P.line, transform: "rotate(45deg)" });
      card.appendChild(d);
    };
    var makeCard = function (line, kick, big) {
      var card = layer(30);
      card.className = "silentcard";
      card.style.background = "radial-gradient(ellipse at 50% 45%, " + mix(hexOk(S.brand && S.brand.ground, "#222222"), P.card, 0.55) + ", " + P.card + " 75%)";
      var m1 = 4.2 * u, m2 = 5.6 * u;
      [m1, m2].forEach(function (m, j) {
        var f = document.createElement("div");
        Object.assign(f.style, { position: "absolute", left: px(m), top: px(m), right: px(m), bottom: px(m), border: px(j ? HL : HL * 1.8) + " solid " + P.line, opacity: j ? 0.7 : 0.95 });
        card.appendChild(f);
      });
      [[m1, m1], [GT.w - m1, m1], [m1, GT.h - m1], [GT.w - m1, GT.h - m1]].forEach(function (p) { diamond(card, p[0], p[1]); });
      var tx = document.createElement("div");
      tx.className = "silentline";
      var bx = { x: L.text.x - GT.x, y: L.text.y - GT.y, w: L.text.w, h: L.text.h };
      var fs = Math.max((wide ? 4.4 : 5.4) * u, fit(line, bx.w, bx.h * 0.8, (big ? (wide ? 10 : 11.5) : (wide ? 8.6 : 9.6)) * u, wide ? 4 : 5));
      Object.assign(tx.style, { position: "absolute", left: px(bx.x), width: px(bx.w), top: px(bx.y), height: px(bx.h), display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", color: P.ink, zIndex: 2 });
      if (kick) {
        var k = document.createElement("div");
        k.className = "silentkick";
        k.textContent = kick;
        Object.assign(k.style, { fontSize: px(Math.max(2.6 * u, fs * 0.34)), marginBottom: px(fs * 0.5), opacity: 0.85 });
        tx.appendChild(k);
        var rule = document.createElement("div");
        Object.assign(rule.style, { width: px(10 * u), height: px(HL), background: P.line, marginBottom: px(fs * 0.45), opacity: 0.8 });
        tx.appendChild(rule);
      }
      var ln = document.createElement("div");
      ln.style.fontSize = px(fs);
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg);
        var sp = document.createElement("span");
        sp.textContent = em ? seg.slice(1, -1) : seg;
        if (em) { sp.className = "silentem"; sp.style.color = P.accent; }
        ln.appendChild(sp);
      });
      tx.appendChild(ln);
      card.appendChild(tx);
      return card;
    };
    // the iris: a circle clip driven from a proxy (GSAP does not interpolate circle() strings)
    var iris = function (node, fx, fy, from, to, at, dur, ease) {
      var R = Math.hypot(GT.w, GT.h);
      var p = { r: from };
      var put = function () { node.style.clipPath = "circle(" + px(Math.max(0, p.r) * R) + " at " + (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%)"; };
      tl.to(p, { r: to, duration: dur, ease: ease, onUpdate: put, onStart: put, immediateRender: false }, at);
    };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.5, tNext - t0);
      var cs = cardSeconds(line, span, photo);
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : k === 0 ? brandName : "";
      if (cs > 0 && line) {
        var card = makeCard(line, kick, k === 0);
        gsap.set(card, { autoAlpha: k === 0 ? 1 : 0 });
        if (k > 0) tl.set(card, { autoAlpha: 1 }, t0);
        tl.set(card, { autoAlpha: 0 }, t0 + cs);
      }
      if (!photo) return;
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var pl = layer(10 + k);
      var pic = document.createElement("div");
      Object.assign(pic.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.18) brightness(1.03)" });
      pl.appendChild(pic);
      var tone = document.createElement("div");
      Object.assign(tone.style, { position: "absolute", inset: 0, background: P.tone, mixBlendMode: "color", opacity: 0.62 });
      pl.appendChild(tone);
      pl.setAttribute("data-why", "the picture after its title card: an iris opens on the detail, a slow stepped push, the iris closes before the next card");
      var pOn = t0 + cs, pOff = tNext;
      gsap.set(pl, { autoAlpha: 0 });
      tl.set(pl, { autoAlpha: 1 }, pOn);
      tl.set(pl, { autoAlpha: 0 }, pOff);
      var pushDur = Math.max(0.6, pOff - pOn);
      gsap.set(pic, { scale: 1.02 });
      tl.to(pic, { scale: 1.09, duration: pushDur, ease: "steps(" + Math.max(4, Math.round(pushDur * 18)) + ")" }, pOn);
      var open = Math.min(0.6, pushDur * 0.3);
      if (cs > 0 || k > 0) { pl.style.clipPath = "circle(0px at 50% 50%)"; iris(pl, fx, fy, 0.03, 0.75, pOn, open, "power2.out"); }
      var nextIsCard = shown[k + 1] !== undefined;
      if (nextIsCard && pushDur > 1.6) iris(pl, fx, fy, 0.75, 0.0, pOff - 0.45, 0.45, "power2.in");
    });
    // the film: vignette, flicker, dust, scratches and gate weave, stepped 18 times a second from the timeline time
    var vig = layer(800);
    vig.style.background = "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.55) 100%)";
    var flick = layer(801);
    flick.style.background = "#fff8e8";
    flick.style.mixBlendMode = "overlay";
    var dust = [0, 1, 2].map(function () {
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", width: px(u), height: px(u), borderRadius: "50%", background: "#000", zIndex: 802, opacity: 0 });
      gate.appendChild(d);
      return d;
    });
    var scr = document.createElement("div");
    Object.assign(scr.style, { position: "absolute", top: 0, width: px(Math.max(1.5, 0.16 * u)), height: "100%", background: "rgba(245,240,225,0.55)", zIndex: 803, opacity: 0 });
    gate.appendChild(scr);
    var clock = { t: 0 };
    var draw = function () {
      var st = step(clock.t, u);
      flick.style.opacity = st.flicker.toFixed(3);
      gate.style.transform = "translate(" + px(st.wx) + ", " + px(st.wy) + ")";
      st.dust.forEach(function (d, j) {
        if (!d) { dust[j].style.opacity = 0; return; }
        Object.assign(dust[j].style, { opacity: 0.75, left: px(d.x * GT.w), top: px(d.y * GT.h), transform: "scale(" + (d.r * 2.2).toFixed(2) + ")" });
      });
      if (st.scratch < 0) scr.style.opacity = 0;
      else { scr.style.opacity = 0.6; scr.style.left = px((0.08 + st.scratch * 0.84) * GT.w); }
    };
    draw();
    tl.to(clock, { t: endT, duration: Math.max(0.1, endT), ease: "none", onUpdate: draw, immediateRender: false }, 0);
  }

  G.PulseSilent = { build: build, palette: palette, layout: layout, step: step, cardSeconds: cardSeconds, fit: fit, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSilent;
})(typeof window !== "undefined" ? window : globalThis);
