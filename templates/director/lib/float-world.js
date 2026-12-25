/*
 * Pulse Look part "float" (Video styles plan §3, Look 6 "Shader worlds": photos and cards floating over a
 * brand-tinted moving ground).
 *
 * data.lookWorld = "float" (set by a Look's `world: "float"`, e.g. look.shader-worlds). The Look also sets a WebGL
 * ground (data.ground: "silk" or "glowfield", lib/gpu-ground.js, with its CSS fallback), which is the only backdrop:
 * the usual full-frame pictures are hidden (root class `look-float`), and every photo beat shows its photo as ONE
 * floating card in #fx (z 6) — rounded corners, a thin ink edge, a soft contact shadow — under the headline. The card
 * rises into place out of depth (scale 0.9 → 1, 10 units up, a small alternating tilt, 0.8 s expo.out), then floats
 * (a slow bob of 1.2 units and ±0.6° on a 4.2 s sine, pure in time) while its photo pushes in very slowly
 * (1.08 → 1). One soft light sheen crosses each card once on arrival. When the next card arrives the old one
 * recedes INTO the ground: it shrinks to 0.84, drifts 22 units to the side it tilts toward and 6 up, and fades out
 * over 0.9 s while the new one rises in front — two depths on screen for a moment, never a cut. Line-only beats show
 * the line over the moving ground alone. Frame 0 is the first card in place over the ground. Words: the Director's
 * own headline cards (the Look adds no words). Deterministic: no clock, no random numbers.
 */
(function (G) {
  "use strict";

  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgba = function (h, a) {
    var m = /^#([0-9a-f]{6})$/i.exec(String(h || ""));
    var n = m ? parseInt(m[1], 16) : 0xffffff;
    return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + a + ")";
  };

  /** The card's box for a frame: 9:16 under the headline, square lower half, wide on the right. Pure (tests). */
  function cardBox(W, H) {
    if (W >= H * 1.2) { var hw = 0.78 * H, ww = hw * 0.8; return { x: 0.74 * W - ww / 2, y: 0.12 * H, w: ww, h: hw }; }
    if (W >= H * 0.9) { var h2 = 0.48 * H, w2 = h2 * 0.84; return { x: (W - w2) / 2, y: 0.45 * H, w: w2, h: h2 }; }
    var w = 0.66 * W, h = w * 1.25;
    return { x: (W - w) / 2, y: 0.305 * H, w: w, h: h };
  }

  /** Audit 28: the card moves down (and shrinks, keeping its shape) until it starts 2 units under the headline's last
   *  row, so a three-row line on square never prints over the photo. `bottom` = the headline's bottom in frame px
   *  (0 = unknown). Never smaller than 0.28 H. Pure (tests). */
  function fitBelow(C, bottom, W, H, u) {
    if (!(bottom > 0) || W >= H * 1.2 || bottom + 2 * u <= C.y) return C;
    var y = bottom + 2 * u, h = Math.max(0.28 * H, Math.min(C.h, 0.965 * H - y)), w = (h * C.w) / C.h;
    return { x: C.x + (C.w - w) / 2, y: y, w: w, h: h };
  }

  /** The headline's bottom (frame px, layout only, transforms ignored) of the card whose words are `text`; 0 if none. */
  function headBottom(text) {
    var key = String(text || "").replace(/\*/g, "").replace(/\s+/g, "");
    if (!key || typeof document === "undefined") return 0;
    var cards = document.querySelectorAll("#cards .card .head");
    for (var j = 0; j < cards.length; j++) {
      var hd = cards[j];
      if (String(hd.textContent || "").replace(/\*/g, "").replace(/\s+/g, "") !== key) continue;
      var y = hd.offsetHeight, n = hd, root = document.getElementById("cards");
      while (n && n !== root && n !== document.body) { y += n.offsetTop; n = n.offsetParent; }
      return y;
    }
    return 0;
  }

  /** Float offset at local time t for card k: { y (units), r (degrees) }. Pure (tests). */
  function bob(t, k) {
    var w = (2 * Math.PI) / 4.2;
    return { y: 1.2 * Math.sin(w * t + k * 1.3), r: 0.6 * Math.sin(w * t * 0.8 + k * 2.1) };
  }

  var hx = function (h, fb) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? String(h) : fb; };
  var chans = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mixH = function (a, b, t) { var x = chans(a), y = chans(b); return "#" + x.map(function (v, k) { return ("0" + Math.round(v + (y[k] - v) * t).toString(16)).slice(-2); }).join(""); };
  var relL = function (h) { return chans(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (t, v, k) { return t + v * [0.2126, 0.7152, 0.0722][k]; }, 0); };
  var ratio = function (a, b) { var x = relL(a), y = relL(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** Dark words for a pale silk (a light brand ground), or null when the ground is dark and the white headline reads. Pure (tests). */
  function paleWords(ground, ink, accent) {
    var g = hx(ground, "#101820"), a = hx(accent, "#f2b84b"), k = hx(ink, "#ffffff");
    if (relL(g) < 0.35) return null;
    // The silk's mid-tone: the ground with the accent's crests laid over about a third of it.
    var page = mixH(g, a, 0.35);
    var words = ratio(k, page) >= 4.5 ? k : mixH(g, "#000000", 0.85);
    var em = mixH(a, "#000000", 0.8);
    for (var f = 0; f <= 0.8; f += 0.1) { var c = f ? mixH(a, "#000000", f) : a; if (ratio(c, page) >= 3.5) { em = c; break; } }
    return { words: words, em: em, page: page };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var ink = /^#[0-9a-f]{6}$/i.test(String(S.brand.ink || "")) ? S.brand.ink : "#ffffff";
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    // Audit 30: on a light brand ground (cream, white) the silk is pale and the Director's white headline was nearly
    // invisible on it. The words then take the brand's dark ink (or a dark ground), the emphasis a darkened accent.
    var pale = paleWords(S.brand.ground, S.brand.ink, S.brand.accent);
    if (pale && typeof document !== "undefined") {
      var rootEl = document.getElementById("root");
      if (rootEl) rootEl.classList.add("float-pale");
      document.documentElement.style.setProperty("--float-ink", pale.words);
      document.documentElement.style.setProperty("--float-em", pale.em);
    }
    var host = document.createElement("div");
    host.className = "floatfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", pointerEvents: "none" });
    el("fx").appendChild(host);
    var C = cardBox(W, H);
    var shown = [];
    B.forEach(function (b, i) { if (b && i !== o.endIdx && b.visual !== "end" && isPhoto(i)) shown.push(i); });
    shown.forEach(function (i, k) {
      var b = B[i];
      var side = k % 2 ? 1 : -1;
      var outer = document.createElement("div");
      outer.className = "flcard";
      var Cb = fitBelow(C, headBottom(b.onScreen), W, H, u);
      outer.dataset.fit = Cb === C ? "box" : "below";
      Object.assign(outer.style, { position: "absolute", left: px(Cb.x), top: px(Cb.y), width: px(Cb.w), height: px(Cb.h), zIndex: 10 + k, transformOrigin: "50% 60%" });
      var inner = document.createElement("div");
      Object.assign(inner.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", borderRadius: px(3 * u), overflow: "hidden",
        boxShadow: "0 " + px(2.4 * u) + " " + px(6 * u) + " rgba(0, 0, 0, 0.42), 0 0 0 " + px(0.22 * u) + " " + rgba(ink, 0.3) });
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var pic = document.createElement("div");
      Object.assign(pic.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src").replace(/"/g, "%22") + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
      if (o.paint) o.paint(pic);
      var sheen = document.createElement("div");
      Object.assign(sheen.style, { position: "absolute", left: "-60%", top: 0, width: "60%", height: "100%", background: "linear-gradient(100deg, " + rgba(ink, 0) + " 0%, " + rgba(ink, 0.22) + " 50%, " + rgba(ink, 0) + " 100%)" });
      inner.appendChild(pic);
      inner.appendChild(sheen);
      outer.appendChild(inner);
      host.appendChild(outer);
      var nx = shown[k + 1];
      var tIn = k === 0 ? 0 : b.start - 0.35;
      // The card recedes as the next beat starts: into the next card, or before a line-only beat or the end card.
      var tOut = i + 1 < B.length ? B[i + 1].start - 0.35 : null;
      var tEnd = tOut !== null ? tOut + 0.9 : b.start + b.seconds;
      var tilt = side * 1.2;
      if (k === 0) gsap.set(outer, { opacity: 1, y: 0, scale: 1, rotation: tilt });
      else {
        gsap.set(outer, { opacity: 0, y: 10 * u, scale: 0.9, rotation: side * 3 });
        tl.to(outer, { opacity: 1, y: 0, scale: 1, rotation: tilt, duration: 0.8, ease: "expo.out" }, tIn);
      }
      gsap.set(sheen, { x: 0 });
      tl.to(sheen, { x: Cb.w * 2.7, duration: 1.1, ease: "power2.inOut" }, k === 0 ? 0.3 : tIn + 0.35);
      gsap.set(pic, { scale: 1.08 });
      tl.to(pic, { scale: 1, duration: Math.max(0.8, tEnd - tIn), ease: "sine.out" }, tIn);
      // The bob lives on the inner box (its own transform), so it never fights the outer box's tweens.
      var pr = { p: 0 }, life = Math.max(0.6, tEnd - tIn);
      var step = function () { var f = bob(pr.p * life, k); inner.style.transform = "translateY(" + (f.y * u).toFixed(2) + "px) rotate(" + f.r.toFixed(3) + "deg)"; };
      step();
      tl.to(pr, { p: 1, duration: life, ease: "none", onUpdate: step, immediateRender: false }, tIn);
      if (tOut !== null) {
        tl.to(outer, { opacity: 0, scale: 0.84, x: -side * 22 * u, y: -6 * u, duration: 0.9, ease: "power2.inOut" }, tOut);
        tl.set(outer, { display: "none" }, tOut + 0.92);
      } else if (o.endAt) {
        tl.to(outer, { opacity: 0, scale: 0.92, duration: 0.4, ease: "power2.in" }, Math.max(tIn + 0.8, o.endAt - 0.4));
      }
    });
  }

  G.PulseFloat = { build: build, cardBox: cardBox, bob: bob, fitBelow: fitBelow, paleWords: paleWords };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseFloat;
})(typeof window !== "undefined" ? window : globalThis);
