/*
 * Pulse Look part "stack" (Video styles plan §3, Look 13 "Fast-cut stack": 0.6–0.8 s cuts on beats, three-colour phrase
 * captions, stacked layers, brand-safe).
 *
 * data.lookWorld = "stack" (set by a Look's `world: "stack"`, e.g. look.fast-cut). The whole video plays in #fx (z 6)
 * over the usual pictures. Every photo beat is chopped into hard cuts of 0.6–0.8 s: each cut re-frames the beat's own
 * photo (wide, a tight detail on the focus point, an offset medium, a tighter crop) and lands with a short punch
 * (1.07 → 1 in 0.16 s, no dissolve). On every other cut a second LAYER is stacked over the frame: a framed inset of a
 * contrasting crop (a different photo of the video when there is one) slammed in at a slight tilt in a top or bottom
 * corner, so the frame reads as layers stacked on each other. The beat's line is cut into phrases of one or two words
 * (≤ 14 characters), one phrase per cut, big and bold in the safe band, cycling three brand colours: the light ink, the
 * accent, and the ground colour on a light-ink block. When the worker gives music beats (data.music.beats, seconds,
 * from E3), cuts snap to the nearest beat at least 0.55 s apart; without them the cuts follow a fixed 0.7 / 0.6 / 0.8 s
 * pattern. Statement beats get the same phrase cuts on a solid ground that swaps between the ground and a deeper tone.
 * Frame 0 is the first cut with its first phrase already up. Words: only the owner's. Deterministic: no clock, no
 * Math.random; every move is a set or tween on the main timeline.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var mix = function (a, b, t) {
    var p = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    var x = p(a), y = p(b);
    return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")";
  };

  /** Cut times inside [t0, t1): t0 first, then every 0.6–0.8 s (or the music beats ≥ 0.55 s apart), the last cut ≥ 0.5 s
   * before t1. Pure (tests). */
  function cuts(t0, t1, grid) {
    var out = [t0];
    var beats = Array.isArray(grid) ? grid.filter(function (x) { return Number.isFinite(x); }).sort(function (a, b) { return a - b; }) : [];
    if (beats.length >= 4) {
      beats.forEach(function (x) {
        if (x > out[out.length - 1] + 0.55 && x < t1 - 0.5) out.push(x);
      });
      if (out.length > 1) return out;
    }
    var pat = [0.7, 0.6, 0.8], k = 0, t = t0;
    for (;;) {
      t += pat[k % 3];
      k += 1;
      if (t > t1 - 0.5) break;
      out.push(Math.round(t * 1000) / 1000);
    }
    return out;
  }

  /** The line as phrases of one or two words (≤ 16 characters; three when a small word joins), emphasis words alone (a
   * small word before one joins it); *marks* stripped. Pure (tests). */
  function phrases(text) {
    var words = String(text || "").split(/\s+/).filter(Boolean);
    var out = [], cur = [];
    var len = function (ws) { return ws.join(" ").length; };
    words.forEach(function (w) {
      var em = /^\*.+\*[.,!?;:]*$/.test(w);
      var c = w.replace(/\*/g, "");
      if (em) { if (cur.length) out.push(cur.join(" ")); out.push(c); cur = []; return; }
      if (cur.length && (cur.length >= 2 || len(cur.concat([c])) > 16)) { out.push(cur.join(" ")); cur = []; }
      cur.push(c);
    });
    if (cur.length) out.push(cur.join(" "));
    // Never end a phrase on a small word ("clean the / chain first", "the / tension"): it moves into the next phrase.
    for (var k = 0; k + 1 < out.length; k++) {
      var ws = out[k].split(" "), last = ws[ws.length - 1];
      if (SMALL.test(last)) {
        out[k + 1] = last + " " + out[k + 1];
        ws.pop();
        if (ws.length) out[k] = ws.join(" "); else { out.splice(k, 1); k -= 1; }
      }
    }
    return out;
  }
  var SMALL = /^(a|an|the|to|of|on|in|at|for|and|or|but|with|by|our|your|my|its|is|it's|every|this|that)$/i;

  /** No more phrases than there are cuts to show them: the shortest neighbours are said together, in order. Pure (tests). */
  function fitPhrases(ph, nCuts) {
    var out = ph.slice();
    while (nCuts > 0 && out.length > nCuts) {
      var at = 0;
      for (var k = 1; k + 1 < out.length; k++) if ((out[k] + out[k + 1]).length < (out[at] + out[at + 1]).length) at = k;
      out.splice(at, 2, out[at] + " " + out[at + 1]);
    }
    return out;
  }

  /** Which phrase each cut shows (never more phrases than cuts, see fitPhrases): every phrase at least once, in order, spread over the cuts. Pure (tests). */
  function assign(nCuts, nPhrases) {
    var out = [];
    for (var c = 0; c < nCuts; c++) out.push(nPhrases ? Math.min(nPhrases - 1, Math.floor(c * nPhrases / nCuts)) : -1);
    return out;
  }

  /** The crop of cut c: { scale, ox, oy } (ox/oy shift the focus in % of the frame). Pure (tests). */
  function frame(c) {
    var F = [
      { scale: 1.0, ox: 0, oy: 0 },
      { scale: 1.7, ox: 0, oy: 0 },
      { scale: 1.3, ox: -9, oy: 4 },
      { scale: 2.1, ox: 6, oy: -3 },
      { scale: 1.15, ox: 8, oy: -5 },
    ];
    return F[c % F.length];
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el, data = o.data || {};
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), accent = hexOk(S.brand.accent, "#d99a4e"), ink = hexOk(S.brand.ink, "#ffffff");
    var deep = mix(ground, "#000000", 0.35);
    var grid = data.music && Array.isArray(data.music.beats) ? data.music.beats : Array.isArray(data.beatTimes) ? data.beatTimes : null;
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var photos = [];
    B.forEach(function (b, i) { if (i !== o.endIdx && b && b.visual !== "end" && isPhoto(i)) photos.push(i); });
    var host = document.createElement("div");
    host.className = "stackfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: ground });
    el("fx").appendChild(host);
    var z = 10;
    // With voice captions (bottom band, up to 1248 px on 9:16) the phrases sit higher so the two never overlap.
    var capY = wide ? (o.caps ? 0.56 * H : 0.7 * H) : (o.caps ? 0.44 * H : 0.56 * H);
    var srcOf = function (i) { return el("bi" + i).getAttribute("src"); };

    var photoDiv = function (i, f, w, h) {
      var b = B[i];
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: 0, top: 0, width: px(w), height: px(h), backgroundImage: 'url("' + srcOf(i) + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat",
        backgroundPosition: Math.max(0, Math.min(100, fx * 100 + f.ox)).toFixed(1) + "% " + Math.max(0, Math.min(100, fy * 100 + f.oy)).toFixed(1) + "%",
        transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
      if (o.paint) o.paint(d);
      return d;
    };

    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var photo = isPhoto(i);
      var line = typeof b.onScreen === "string" ? b.onScreen : "";
      if (!photo && !line.trim()) return;
      var t0 = i === 0 ? 0 : b.start;
      var t1 = b.start + b.seconds;
      var cs = cuts(t0, t1, grid);
      var ph = fitPhrases(phrases(line), cs.length);
      var map = assign(cs.length, ph.length);
      var pk = photos.indexOf(i);
      cs.forEach(function (tc, c) {
        var tn = c + 1 < cs.length ? cs[c + 1] : t1;
        var lay = document.createElement("div");
        Object.assign(lay.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", overflow: "hidden", zIndex: z++ });
        host.appendChild(lay);
        if (photo) {
          var f = frame(c + pk);
          var p = photoDiv(i, f, W, H);
          lay.appendChild(p);
          // A deeper band behind the phrase so the light words read on bright photos.
          var band = document.createElement("div");
          Object.assign(band.style, { position: "absolute", left: 0, top: px(capY - 20 * u), width: W + "px", height: px(40 * u), background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.55), rgba(0,0,0,0) 72%)" });
          lay.appendChild(band);
          gsap.set(p, { scale: f.scale });
          if (c > 0 || i > 0) tl.fromTo(p, { scale: f.scale * 1.07 }, { scale: f.scale, duration: 0.16, ease: "power2.out", immediateRender: false }, tc);
          tl.to(p, { scale: f.scale * 1.03, duration: Math.max(0.2, tn - tc - 0.16), ease: "none" }, tc + 0.16);
          // Every other cut stacks a framed layer of a contrasting crop (another photo of the video when there is one).
          if (c % 2 === 1) {
            var other = photos.length > 1 ? photos[(pk + 1 + ((c - 1) >> 1)) % photos.length] : i;
            if (other === i && photos.length > 1) other = photos[(pk + 1) % photos.length];
            var iw = wide ? 0.34 * W : 0.46 * W, ih = wide ? 0.34 * H : 0.24 * H;
            var top = (c >> 1) % 2 === 0;
            var ins = document.createElement("div");
            var ix = top ? W - iw - 6 * u : 6 * u, iy = top ? (wide ? 8 * u : 0.17 * H) : (wide ? H - ih - 8 * u : 0.62 * H + 6 * u);
            if (!wide && !top) iy = Math.min(iy, 1248 / 1920 * H - ih * 0.15);
            Object.assign(ins.style, { position: "absolute", left: px(ix), top: px(iy), width: px(iw), height: px(ih), overflow: "hidden", border: px(0.9 * u) + " solid " + ink, boxShadow: px(1.4 * u) + " " + px(1.4 * u) + " 0 " + deep, zIndex: 3 });
            var ip = photoDiv(other, frame(c + 2), iw, ih);
            gsap.set(ip, { scale: other === i ? 2.2 : 1.25 });
            ins.appendChild(ip);
            lay.appendChild(ins);
            var rot = top ? 3 : -3;
            gsap.set(ins, { rotation: rot, opacity: 0 });
            tl.fromTo(ins, { opacity: 1, scale: 1.35, rotation: rot * 2.4 }, { scale: 1, rotation: rot, duration: 0.18, ease: "power3.out", immediateRender: false }, tc + 0.05);
          }
        } else {
          lay.style.background = c % 2 ? deep : ground;
        }
        var k = map[c];
        if (k >= 0) {
          var capEl = document.createElement("div");
          capEl.className = "stkcap stk" + (k % 3);
          var s = document.createElement("span");
          s.textContent = ph[k];
          capEl.appendChild(s);
          lay.appendChild(capEl);
          // Big: the phrase fills up to 84% of the width, capped (18 units on photos, 22 on statements; less on wide).
          var fs = 10 * u, cap = (photo ? (wide ? 13 : 18) : (wide ? 15 : 22)) * u;
          capEl.style.fontSize = px(fs);
          // Shrink once at build if the phrase is wider than the safe width.
          var sw = s.offsetWidth, mw = 0.84 * W;
          fs = Math.min(cap, fs * mw / Math.max(1, sw));
          capEl.style.fontSize = px(fs); capEl.style.top = px((photo ? capY : 0.46 * H) - fs * 0.6);
          if (c > 0 || i > 0) tl.fromTo(s, { scale: 1.25 }, { scale: 1, duration: 0.14, ease: "power3.out", immediateRender: false }, tc);
        }
        // Hard cut: on at tc, off at the next cut (the next layer sits on top anyway; switching off keeps the DOM light).
        if (c === 0 && i === 0) gsap.set(lay, { opacity: 1 });
        else { gsap.set(lay, { opacity: 0 }); tl.set(lay, { opacity: 1 }, tc); }
        if (tn < t1 || i + 1 !== o.endIdx) tl.set(lay, { opacity: 0 }, tn + 0.04);
      });
    });
  }

  G.PulseStack = { build: build, cuts: cuts, phrases: phrases, fitPhrases: fitPhrases, assign: assign, frame: frame };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseStack;
})(typeof window !== "undefined" ? window : globalThis);
