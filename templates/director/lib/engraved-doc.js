/*
 * Pulse Look part "engrave" (Video styles plan §6.3, Look "Engraved documentary": old print / engraving scenes on
 * parchment, one red spot colour on the hero only, serif captions, title cards, each scene printed piece by piece;
 * our own build, ideas only: no print, plate or wording copied; ink, paper and spot colour come from the brand).
 *
 * data.lookWorld = "engrave" (set by a Look's `world: "engrave"`, e.g. look.engraved-documentary). The whole video is
 * one book of plates in #fx (z 6), one page per beat, on parchment (the brand's light colour toward an old warm paper)
 * with seeded foxing spots and a faint laid-paper texture. Each photo becomes a LINE ENGRAVING: the grey photo is
 * multiplied by two families of hatching (a slanted one for the mid-tones, a crossing one that only shows in the
 * shadows) and thresholded (CSS contrast), so the lines thicken where the photo is dark; the black lines are then
 * inked in the brand's darkest tone and multiplied onto the paper. The hero (a soft oval round the focus point) is
 * printed a second time in ONE spot colour (a deep red pulled toward the brand accent): the only colour in the video.
 * Plates sit in a double rule with a hatched band between. Captions in the head font at 400 under the plate,
 * *emphasis* italic in the spot colour; the kicker (the owner's words) as a small-capitals title line between two
 * rules. Statements are title cards: the line centred between rules with a drawn diamond.
 * Piece by piece: the next page is printed over the old one in stepped bands (like a press pass), then the plate
 * prints in from the top in finer steps, the caption rises word by word, and the spot colour is printed last (on the
 * stressed word when `beat.stress` gives one). A slow push on the plate (1 -> 1.05 about the focus point).
 * Frame 0 is the first plate fully printed, spot colour included. Words: only the owner's. Deterministic: seeded
 * hashes and the timeline only; no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var hex = function (c) { return "#" + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, k) { return v + (y[k] - v) * t; })); };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

  function hash(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /** Paper, ink, rule and the one spot colour from the brand (all hex). Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#c9a227");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    return {
      paper: mixH(light, "#eadfc4", 0.62),
      fox: mixH(light, "#c9a46a", 0.7),
      ink: mixH(dark, "#120c08", 0.55),
      rule: mixH(dark, "#3a2a1c", 0.4),
      spot: mixH(a, "#a3221c", 0.72),
    };
  }

  /** Boxes for one page; 9:16 keeps every word inside the 288-1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100;
    if (W >= H * 0.9) {
      if (!photo) return { text: { x: 0.16 * W, y: 0.24 * H, w: 0.68 * W, h: 0.52 * H }, u: u };
      var pw = W >= H * 1.2 ? 0.5 : 0.47;
      return { plate: { x: 6 * u, y: 0.09 * H, w: pw * W, h: 0.82 * H }, kick: { x: (pw + 0.04) * W + 6 * u, y: 0.26 * H, w: (0.92 - pw) * W - 8 * u }, text: { x: (pw + 0.04) * W + 6 * u, y: 0.33 * H, w: (0.92 - pw) * W - 8 * u, h: 0.42 * H }, u: u };
    }
    if (!photo) return { text: { x: 0.12 * W, y: 0.27 * H, w: 0.76 * W, h: 0.34 * H }, u: u };
    return { plate: { x: 0.08 * W, y: 0.2 * H, w: 0.84 * W, h: 0.34 * H }, kick: { x: 0.08 * W, y: 0.157 * H, w: 0.84 * W }, text: { x: 0.08 * W, y: 0.555 * H, w: 0.84 * W, h: 0.09 * H }, medal: { x: 0.5 * W, y: 0.8 * H, rx: 0.26 * W, ry: 0.105 * H }, tail: { x: 0.5 * W, y: 0.935 * H }, u: u };
  }

  /** The engraving's hatch layers for a line period p (px): a mid-tone family and a shadow-only crossing one. Pure (tests). */
  function hatch(p) {
    var a = "repeating-linear-gradient(28deg, #ffffff 0px, #808080 " + (p / 2).toFixed(2) + "px, #ffffff " + p.toFixed(2) + "px)";
    var q = p * 1.15;
    var b = "repeating-linear-gradient(-52deg, #ffffff 0px, #cfcfcf " + (q / 2).toFixed(2) + "px, #ffffff " + q.toFixed(2) + "px)";
    return [a, b];
  }

  /** Stepped print-in: the share of a page shown after progress p in n steps. Pure (tests). */
  function stepped(p, n) { return Math.min(1, Math.floor(Math.max(0, p) * n + 1e-6) / n); }

  /** Foxing spots for a page: seeded, off the words. Pure (tests). */
  function foxing(seed, W, H) {
    var out = [];
    for (var j = 0; j < 9; j++) out.push({ x: hash(seed, 40 + j) * W, y: hash(seed, 60 + j) * H, r: (0.02 + hash(seed, 80 + j) * 0.06) * Math.min(W, H), a: 0.05 + hash(seed, 99 + j) * 0.09 });
    return out;
  }

  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.58), (w * lines) / (chars * 0.54), h / (lines * 1.22));
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, wide = W >= H * 0.9;
    var P = palette(S.brand);
    var u = Math.min(W, H) / 100;
    var host = document.createElement("div");
    host.className = "engravefx";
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
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var HL = Math.max(1, 0.2 * u);
    var div = function (parent, st, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, st || {}); parent.appendChild(d); return d; };
    var paperOf = function (page, seed) {
      page.style.background = P.paper;
      div(page, { inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(90,60,30,0.035) 0px, rgba(90,60,30,0.035) 1px, transparent 1px, transparent " + px(0.7 * u) + ")" });
      foxing(seed, W, H).forEach(function (f) { div(page, { left: px(f.x - f.r), top: px(f.y - f.r), width: px(2 * f.r), height: px(2 * f.r), borderRadius: "50%", background: "radial-gradient(circle, " + P.fox + " 0%, transparent 70%)", opacity: f.a.toFixed(3) }); });
      div(page, { inset: 0, background: "radial-gradient(ellipse at 50% 45%, transparent 58%, " + P.fox + " 140%)", opacity: 0.55 });
    };
    // one engraving of a photo, inked in `ink`, into `box` (w x h); multiply onto what is under it
    var engraving = function (parent, src, fx, fy, w, h, ink, lift) {
      var g = div(parent, { left: 0, top: 0, width: px(w), height: px(h), isolation: "isolate", mixBlendMode: "multiply" });
      var thr = div(g, { inset: 0, filter: "contrast(16) grayscale(1)", background: "#ffffff" });
      div(thr, { inset: 0, backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", filter: "grayscale(1) contrast(1.3) brightness(" + (lift || 1.2).toFixed(2) + ")" });
      var hs = hatch(Math.max(6, 0.9 * u));
      div(thr, { inset: 0, backgroundImage: hs[0], mixBlendMode: "multiply" });
      div(thr, { inset: 0, backgroundImage: hs[1], mixBlendMode: "multiply" });
      div(g, { inset: 0, background: ink, mixBlendMode: "lighten" });
      return g;
    };
    var ruleLine = function (parent, x, y, w) { return div(parent, { left: px(x), top: px(y), width: px(w), height: px(HL), background: P.rule }); };
    var diamondAt = function (parent, x, y, s) { return div(parent, { left: px(x - s / 2), top: px(y - s / 2), width: px(s), height: px(s), background: P.rule, transform: "rotate(45deg)" }); };
    var words = function (ln, line, color) {
      var spans = [];
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg);
        (em ? seg.slice(1, -1) : seg).split(/\s+/).filter(Boolean).forEach(function (wd) {
          if (!em && spans.length && /^[.,!?;:\u2026)]+$/.test(wd)) { spans[spans.length - 1].textContent += wd; return; }
          var sp = document.createElement("span");
          sp.className = "engword" + (em ? " engem" : "");
          sp.textContent = wd;
          sp.style.color = em ? P.spot : color;
          ln.appendChild(sp);
          spans.push(sp);
        });
      });
      return spans;
    };
    var z = 10;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var L = layout(W, H, photo);
      var page = div(host, { left: 0, top: 0, width: W + "px", height: H + "px", zIndex: z++, overflow: "hidden" }, "engpage");
      paperOf(page, 7 + i * 13);
      page.setAttribute("data-why", photo ? "a plate printed piece by piece: page, engraving, caption, then the one spot colour on the hero" : "a title card between rules");
      // the next page is printed over the old one in stepped bands
      if (k > 0) {
        var pp = { p: 0 };
        var putP = function () { page.style.clipPath = "inset(0 0 " + ((1 - stepped(pp.p, 7)) * 100).toFixed(2) + "% 0)"; };
        putP();
        tl.to(pp, { p: 1, duration: 0.42, ease: "none", onUpdate: putP, immediateRender: false }, t0 - 0.21);
      }
      tl.set(page, { autoAlpha: 0 }, tNext + 0.3);
      var at = k === 0 ? 0 : t0 + 0.22;
      if (photo) {
        var PL = L.plate, src = el("bi" + i).getAttribute("src");
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        // the plate: double rule with a hatched band between
        var m = 1.6 * u;
        var frame = div(page, { left: px(PL.x), top: px(PL.y), width: px(PL.w), height: px(PL.h), border: px(HL * 2.2) + " solid " + P.rule });
        div(frame, { left: px(m * 0.35), top: px(m * 0.35), right: px(m * 0.35), bottom: px(m * 0.35), backgroundImage: "repeating-linear-gradient(45deg, " + P.rule + " 0px, " + P.rule + " " + px(HL) + ", transparent " + px(HL) + ", transparent " + px(0.55 * u) + ")", opacity: 0.55 });
        var win = div(frame, { left: px(m), top: px(m), right: px(m), bottom: px(m), overflow: "hidden", background: P.paper, border: px(HL) + " solid " + P.rule });
        var iw = PL.w - 2 * m - 2 * HL * 2.2, ih = PL.h - 2 * m - 2 * HL * 2.2;
        var push = div(win, { left: 0, top: 0, width: px(iw), height: px(ih), transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        engraving(push, src, fx, fy, iw, ih, P.ink);
        // the spot colour: the hero oval printed again in red over its own paper
        var spot = div(push, { left: 0, top: 0, width: px(iw), height: px(ih), isolation: "isolate" });
        var sm = "radial-gradient(ellipse " + px(0.3 * iw) + " " + px(0.3 * ih) + " at " + (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%, #000 55%, transparent 100%)";
        Object.assign(spot.style, { maskImage: sm, webkitMaskImage: sm });
        div(spot, { inset: 0, background: P.paper });
        engraving(spot, src, fx, fy, iw, ih, P.spot, 1.5);
        gsap.set(push, { scale: 1 });
        tl.to(push, { scale: 1.05, duration: Math.max(0.5, tNext - t0), ease: "sine.inOut" }, t0);
        if (k > 0) {
          var pq = { p: 0 };
          var putQ = function () { win.style.clipPath = "inset(0 0 " + ((1 - stepped(pq.p, 12)) * 100).toFixed(2) + "% 0)"; };
          putQ();
          tl.to(pq, { p: 1, duration: 0.7, ease: "none", onUpdate: putQ, immediateRender: false }, at);
        }
        var spotAt = b.stress && Number.isFinite(b.stress.at) ? Math.max(at + 0.9, Math.min(tNext - 0.6, b.stress.at)) : at + 1.25;
        if (k === 0) spotAt = 0;
        gsap.set(spot, { autoAlpha: k === 0 ? 1 : 0 });
        if (k > 0) tl.to(spot, { autoAlpha: 1, duration: 0.45, ease: "power2.out" }, spotAt);
        if (kick) {
          var kk = div(page, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), display: "flex", alignItems: "center", gap: px(2 * u), justifyContent: wide ? "flex-start" : "center", color: P.rule }, "engkick");
          kk.style.fontSize = px((wide ? 3 : 3.7) * u);
          var r1 = document.createElement("span"); Object.assign(r1.style, { display: "inline-block", width: px(7 * u), height: px(HL), background: P.rule });
          var tx = document.createElement("span"); tx.textContent = kick;
          var r2 = r1.cloneNode();
          if (!wide) kk.appendChild(r1);
          kk.appendChild(tx); kk.appendChild(r2);
          if (k > 0) { gsap.set(kk, { autoAlpha: 0 }); tl.to(kk, { autoAlpha: 1, duration: 0.3 }, at + 0.15); }
        }
        if (line) {
          var T = L.text;
          var fs = Math.max((wide ? 4.2 : 5.4) * u, fit(line, T.w, T.h, (wide ? 6.2 : 6.6) * u, wide ? 5 : 2));
          var ln = div(page, { left: px(T.x), top: px(T.y), width: px(T.w), height: px(T.h), display: "flex", flexWrap: "wrap", alignContent: wide ? "flex-start" : "center", justifyContent: wide ? "flex-start" : "center", fontSize: px(fs) }, "engline");
          var sp = words(ln, line, P.ink);
          if (k > 0) { gsap.set(sp, { autoAlpha: 0, y: fs * 0.3 }); tl.to(sp, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out", stagger: 0.07 }, at + 0.45); }
          if (wide) ruleLine(page, T.x, T.y - 2.2 * u, 14 * u);
        }
        if (L.medal) {
          // a wordless oval vignette: the hero enlarged, engraved in ink, between two rules
          var M = L.medal;
          var mv = div(page, { left: px(M.x - M.rx), top: px(M.y - M.ry), width: px(2 * M.rx), height: px(2 * M.ry), borderRadius: "50%", overflow: "hidden", background: P.paper, border: px(HL * 2) + " solid " + P.rule });
          var kz = 2.1, zw = iw * kz, zh = ih * kz;
          var mi = div(mv, { left: px(M.rx - fx * zw), top: px(M.ry - fy * zh), width: px(zw), height: px(zh) });
          engraving(mi, src, fx, fy, zw, zh, P.ink);
          div(page, { left: px(M.x - M.rx - 1.6 * u), top: px(M.y - M.ry - 1.6 * u), width: px(2 * M.rx + 3.2 * u), height: px(2 * M.ry + 3.2 * u), borderRadius: "50%", border: px(HL) + " solid " + P.rule, opacity: 0.6 });
          ruleLine(page, 0.1 * W, M.y, M.x - M.rx - 4 * u - 0.1 * W);
          ruleLine(page, M.x + M.rx + 4 * u, M.y, 0.9 * W - (M.x + M.rx + 4 * u));
          if (k > 0) { gsap.set(mv, { autoAlpha: 0 }); tl.to(mv, { autoAlpha: 1, duration: 0.5, ease: "power2.out" }, at + 0.7); }
        }
        if (L.tail) {
          // a wordless tailpiece: a hatched ornament under the caption
          var tw = 30 * u, ty = L.tail.y;
          ruleLine(page, L.tail.x - tw / 2, ty, tw);
          diamondAt(page, L.tail.x, ty + HL / 2, 2.4 * u);
          div(page, { left: px(L.tail.x - tw * 0.32), top: px(ty + 2.6 * u), width: px(tw * 0.64), height: px(3.2 * u), backgroundImage: "repeating-linear-gradient(90deg, " + P.rule + " 0px, " + P.rule + " " + px(HL) + ", transparent " + px(HL) + ", transparent " + px(0.9 * u) + ")", opacity: 0.45, maskImage: "radial-gradient(ellipse at 50% 0%, #000 30%, transparent 70%)", webkitMaskImage: "radial-gradient(ellipse at 50% 0%, #000 30%, transparent 70%)" });
        }
      } else {
        var T2 = L.text;
        var fs2 = Math.max(5 * u, fit(line, T2.w, T2.h * 0.7, (wide ? 9 : 9.6) * u, 4));
        var card = div(page, { left: px(T2.x), top: px(T2.y), width: px(T2.w), height: px(T2.h), display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center" });
        var top = document.createElement("div"); Object.assign(top.style, { width: "60%", height: px(HL), background: P.rule, marginBottom: px(3 * u), position: "relative" }); card.appendChild(top);
        if (kick) { var kc = document.createElement("div"); kc.className = "engkick"; kc.textContent = kick; Object.assign(kc.style, { fontSize: px(3.1 * u), color: P.rule, marginBottom: px(2.4 * u) }); card.appendChild(kc); }
        var ln2 = document.createElement("div"); ln2.className = "engline"; Object.assign(ln2.style, { display: "flex", flexWrap: "wrap", justifyContent: "center", fontSize: px(fs2) }); card.appendChild(ln2);
        var sp2 = words(ln2, line, P.ink);
        var bot = document.createElement("div"); Object.assign(bot.style, { width: "60%", height: px(HL), background: P.rule, marginTop: px(3 * u) }); card.appendChild(bot);
        diamondAt(page, W / 2, T2.y + T2.h + 3 * u, 2.4 * u);
        if (k > 0) { gsap.set(sp2, { autoAlpha: 0, y: fs2 * 0.25 }); tl.to(sp2, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.08 }, at + 0.1); }
      }
    });
  }

  G.PulseEngrave = { build: build, palette: palette, layout: layout, hatch: hatch, stepped: stepped, foxing: foxing, fit: fit, hash: hash };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseEngrave;
})(typeof window !== "undefined" ? window : globalThis);
