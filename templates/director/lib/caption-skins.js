/*
 * Pulse caption skins (Video styles plan E4, §6.10 caption skins, scout S6 caption motion numbers).
 *
 * data.captionSkin = one of SKINS' ids (a Look sets it through its `captionSkin` field). Without it the Director keeps
 * its usual dark pill with the spoken word lit (overlay.captions). Every skin:
 *  - sits inside the 9:16 safe band (its bottom edge at 1248 px of 1920, i.e. 35% up from the bottom; 10% on square
 *    and wide), so the platform buttons never cover it, and is sized for phone width (≥ 5.6 units);
 *  - re-splits the voice's caption groups into its own chunks (one word for slam, two for mono, four for accent /
 *    outline / glow, five for chips, six for karaoke), timed from the spoken words;
 *  - states its entry: duration and a custom cubic-Bézier ease (S6: custom Bézier beat stock easing on recall; pop
 *    0.2 s, word-grow 0.3–0.4 s, karaoke fill per word), and exits in 0.08–0.14 s ease-in;
 *  - takes its colours and fonts from the brand (ground, ink, accent, --body, --head), never a fixed palette, except
 *    the outline skin's fallback fill when the brand accent is too dark to read with a black outline;
 *  - marks one word per chunk: the beat's stressed word (beat.stress from the worker's word locks, E13) when it falls
 *    in the chunk, else the chunk's longest word of 5+ letters (accent and slam only).
 * Colour changes are cross-fades of stacked copies (opacity), never colour tweens. Deterministic: no clock, no
 * Math.random; every move is a tween on the main timeline.
 */
(function (G) {
  "use strict";

  /** Skin settings: words per chunk, characters per chunk, entry seconds and Bézier, place. Pure data (tests read it). */
  var SKINS = {
    karaoke: { words: 6, chars: 34, enter: 0.3, ease: [0.22, 1, 0.36, 1], name: "Pill karaoke" },
    slam: { words: 1, chars: 16, enter: 0.2, ease: [0.12, 0.9, 0.25, 1.06], name: "Kinetic slam" },
    accent: { words: 4, chars: 24, enter: 0.4, ease: [0.16, 1, 0.3, 1], name: "Sans with a serif accent word" },
    mono: { words: 2, chars: 16, enter: 0.2, ease: [0.3, 1.25, 0.6, 1], name: "Mono boxed words" },
    outline: { words: 4, chars: 22, enter: 0.3, ease: [0.2, 1.3, 0.4, 1], name: "Bold outline, lower band" },
    glow: { words: 4, chars: 24, enter: 0.36, ease: [0.25, 0.8, 0.25, 1], name: "Neon glow" },
    chips: { words: 5, chars: 30, enter: 0.2, ease: [0.3, 1.3, 0.6, 1], name: "Word chips" },
  };

  /** A cubic-Bézier ease (CSS cubic-bezier(x1, y1, x2, y2)) as a function of progress, for GSAP. Pure. */
  function bezier(x1, y1, x2, y2) {
    var cx = function (t) { var m = 1 - t; return 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t; };
    var cy = function (t) { var m = 1 - t; return 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t; };
    return function (p) {
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      var lo = 0, hi = 1, t = p;
      for (var k = 0; k < 30; k++) {
        t = (lo + hi) / 2;
        if (cx(t) < p) lo = t; else hi = t;
      }
      return cy(t);
    };
  }

  /** The highest value an ease reaches (overshoot check, tests). Pure. */
  function peak(e) {
    var m = 0;
    for (var k = 0; k <= 200; k++) m = Math.max(m, e(k / 200));
    return m;
  }

  /**
   * Caption groups ([{start, end, words: [{w, start, end}]}]) re-split for one skin: at most `words` words and `chars`
   * characters a chunk, never across a group. Each chunk: {start, end, words, group}. `end` stops 0.04 s before the
   * next chunk and at `endAt`. Pure (tests).
   */
  function chunks(groups, skin, endAt) {
    var cfg = SKINS[skin];
    if (!cfg) return [];
    var out = [];
    (groups || []).forEach(function (g, gi) {
      // The fewest chunks that fit, with the words shared out evenly (no lone word left at the end).
      var ws = g.words || [];
      var len = function (xs) { return xs.reduce(function (n, w) { return n + String(w.w).length; }, 0) + Math.max(0, xs.length - 1); };
      var split = function (n) {
        var parts = [], k = 0;
        for (var p = 0; p < n; p++) {
          var take = Math.round((ws.length * (p + 1)) / n) - k;
          parts.push(ws.slice(k, k + take));
          k += take;
        }
        return parts;
      };
      var n = Math.max(1, Math.ceil(ws.length / cfg.words));
      var parts = split(n);
      while (n < ws.length && parts.some(function (x) { return x.length > cfg.words || (x.length > 1 && len(x) > cfg.chars); })) parts = split(++n);
      parts.forEach(function (x) { if (x.length) out.push({ words: x, group: gi, gEnd: g.end }); });
    });
    var stop = typeof endAt === "number" ? endAt : Infinity;
    out.forEach(function (c) { c.start = c.words[0].start; });
    out.forEach(function (c, i) {
      var nx = out[i + 1];
      var last = c.words[c.words.length - 1];
      var tail = nx && nx.group === c.group ? last.end + 0.04 : Math.max(last.end, c.gEnd || last.end) + 0.25;
      c.end = Math.min(tail, nx ? nx.start - 0.04 : Infinity, stop);
      if (c.end < c.start + 0.18) c.end = c.start + 0.18;
    });
    return out.filter(function (c) { return c.start < stop - 0.05; });
  }

  /**
   * When each chunk stands on screen. While the voice runs on, one chunk takes the other's place on the same frame
   * (`next: true`, and `prev: true` on the one that comes): fading one out while the next came in printed two captions
   * over each other, and a short pause inside a line left the picture bare. After a real pause a chunk fades as before.
   * `enter` = the skin's entry seconds. Pure (tests).
   */
  function takeTurns(list, enter) {
    var from = function (c) { return Math.max(0, c.start - 0.06); };
    var on = function (c, nx) { return !!c && !!nx && (nx.group === c.group || from(nx) - c.end <= 0.3); };
    return list.map(function (c, i) {
      var nx = list[i + 1], next = on(c, nx);
      return { at: from(c), until: next ? from(nx) : Math.max(from(c) + enter + 0.05, c.end), prev: on(list[i - 1], c), next: next };
    });
  }

  /** How strong a word that isn't said yet is on the light pill: pale, but 3.2:1 (at 36% it was 2.3:1). Pure (tests). */
  function waiting(dark, light, contrast, mix) {
    var a = 0.44;
    while (a < 0.98 && contrast(mix(light, dark, a), light) < 3.2) a += 0.04;
    return Math.round(a * 100) / 100;
  }

  /**
   * The accent as a word over a photo with a shade: taken toward white until it stands 8:1 off the dark grey, which leaves
   * 3:1 where the shade lies on a bright photo. At 4.5:1 a deep red word was 2.1:1 on a brown one. Pure (tests).
   */
  function lifted(accent, contrast, mix) {
    var lt = accent;
    for (var q = 1; q <= 8 && contrast(lt, "#2a2a2a") < 8; q++) lt = mix(accent, "#ffffff", 0.1 * q);
    return lt;
  }

  /** When a boxed word comes in: as it is said, but never less than 0.35 s before its chunk leaves ("of the" lost its "the"). Pure (tests). */
  function wordAt(w, k, t0, gone) {
    return k === 0 ? t0 : Math.max(t0, Math.min(w.start - 0.04, gone - 0.35));
  }

  /** The marked word of a chunk: the stressed word when it is in the chunk, else the longest word of 5+ letters. Pure. */
  function marked(chunk, stress) {
    var clean = function (s) { return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ""); };
    if (stress && typeof stress.at === "number") {
      for (var k = 0; k < chunk.words.length; k++) {
        var w = chunk.words[k];
        if (Math.abs(w.start - stress.at) < 0.2 && (!stress.w || clean(stress.w) === clean(w.w))) return k;
      }
    }
    var best = -1, bl = 4;
    chunk.words.forEach(function (w, k) { var l = clean(w.w).length; if (l > bl) { bl = l; best = k; } });
    return best;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, caps = o.caps, B = o.B || [];
    var skin = o.skin;
    var cfg = SKINS[skin];
    if (!cfg || !caps) return 0;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var tall = H > W * 1.2;
    var brand = S.brand || {};
    var ground = brand.ground || "#1a1a1a", ink = brand.ink || "#ffffff", accent = brand.accent || "#ffcc33";
    var lum = o.lum, contrast = o.contrast;
    var dark = lum(ground) < 0.2 ? ground : "#141414";
    var light = lum(ink) > 0.6 ? ink : "#fbf6ec";
    var onAccent = contrast(accent, dark) >= contrast(accent, light) ? dark : light;
    var hexA = function (hex, a) {
      var h = String(hex).replace("#", "");
      if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(h, 16);
      return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
    };
    var mix = function (a, b, t) {
      var p = function (hx) { var h = String(hx).replace("#", ""); var n = parseInt(h.length === 3 ? h.split("").map(function (c) { return c + c; }).join("") : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
      var x = p(a), y = p(b);
      return "#" + [0, 1, 2].map(function (i) { var v = Math.round(x[i] + (y[i] - x[i]) * t); return (v < 16 ? "0" : "") + v.toString(16); }).join("");
    };
    // The outline skin's fill: the accent when it is bright enough under a black outline, else a caption yellow.
    var fill = lum(accent) > 0.3 ? mix(accent, "#ffffff", 0.32) : "#f4c543";
    var ease = bezier(cfg.ease[0], cfg.ease[1], cfg.ease[2], cfg.ease[3]);
    var OUT = "power2.in";
    caps.classList.add("skinned", "sk-" + skin);
    var set = function (k, v) { caps.style.setProperty(k, v); };
    set("--sk-dark", dark);
    set("--sk-light", light);
    set("--sk-accent", accent);
    set("--sk-on-accent", onAccent);
    set("--sk-fill", fill);
    set("--sk-dark-a", hexA(dark, 0.84));
    set("--sk-pill", hexA(light, 0.96));
    set("--sk-grey", hexA(dark, waiting(dark, light, contrast, mix)));
    set("--sk-glow", mix(accent, "#ffffff", 0.45));
    set("--sk-accent-lt", lifted(accent, contrast, mix));
    set("--sk-bottom", tall ? "35%" : "10%");

    var list = chunks(o.groups, skin, o.endAt);
    var stressAt = function (t) {
      var b = B.find(function (x) { return t >= x.start && t < x.start + x.seconds; });
      return b && b.stress ? b.stress : null;
    };

    var turns = takeTurns(list, cfg.enter);
    list.forEach(function (c, ci) {
      var d = document.createElement("div");
      d.className = "capsk";
      if (o.RTL) d.dir = "rtl";
      var box = document.createElement("span");
      box.className = "skbox";
      d.appendChild(box);
      // Slam shows one word a chunk, so its mark is chosen over the whole spoken group (one accent word a group).
      var mk = -1;
      if (skin === "accent") mk = marked(c, stressAt(c.start + 0.01));
      else if (skin === "slam") {
        var g = o.groups[c.group];
        var gk = g ? marked({ words: g.words }, stressAt(g.words[0].start + 0.01)) : -1;
        if (gk >= 0 && g.words[gk] === c.words[0]) mk = 0;
      }
      var spans = c.words.map(function (w, k) {
        var s = document.createElement("span");
        s.className = "skw" + (k === mk ? " mk" : "");
        if (skin === "accent") {
          // Each word rises from its own mask.
          var m = document.createElement("span");
          m.className = "skm";
          var inner = document.createElement("span");
          inner.className = "ski";
          inner.textContent = w.w;
          m.appendChild(inner);
          s.appendChild(m);
        } else if (skin === "mono" || skin === "chips") {
          // A dark box (or chip) with an accent copy stacked on it, cross-faded while the word is said.
          var base = document.createElement("span");
          base.className = "skt";
          base.textContent = w.w;
          var lit = document.createElement("span");
          lit.className = "sklit";
          lit.textContent = w.w;
          s.appendChild(base);
          s.appendChild(lit);
        } else if (skin === "karaoke" || skin === "glow") {
          // A dim copy under a lit copy: the lit one fades in when the word is said.
          var dim = document.createElement("span");
          dim.className = "skdim";
          dim.textContent = w.w;
          var on = document.createElement("span");
          on.className = "skon";
          on.textContent = w.w;
          s.appendChild(dim);
          s.appendChild(on);
        } else s.textContent = w.w;
        box.appendChild(s);
        if (k < c.words.length - 1) box.appendChild(document.createTextNode(" "));
        return s;
      });
      caps.appendChild(d);
      var turn = turns[ci], t0 = turn.at, gone = turn.until;
      // It takes the last one's place: there at once, and only its movement plays.
      var here = turn.prev ? 1 : 0;
      /** Off: on the frame the next one comes, or its own short exit when nothing follows. */
      var leave = function (dur) {
        if (turn.next) tl.set(d, { visibility: "hidden" }, gone);
        else tl.to(d, { opacity: 0, duration: dur, ease: OUT }, gone - dur);
      };

      if (skin === "karaoke") {
        tl.fromTo(d, { opacity: here, y: here ? 0.6 * u : 1.2 * u, scale: here ? 0.98 : 0.96 }, { opacity: 1, y: 0, scale: 1, duration: cfg.enter, ease: ease, immediateRender: false }, t0);
        gsap.set(d, { opacity: 0 });
        c.words.forEach(function (w, k) {
          var on = spans[k].querySelector(".skon");
          gsap.set(on, { opacity: 0 });
          tl.to(on, { opacity: 1, duration: Math.min(0.14, Math.max(0.06, (w.end - w.start) * 0.5)), ease: "none" }, Math.max(t0, w.start));
        });
        leave(0.12);
      } else if (skin === "slam") {
        gsap.set(d, { opacity: 0 });
        tl.fromTo(d, { opacity: here, scale: here ? 1.25 : 1.6 }, { opacity: 1, scale: 1, duration: cfg.enter, ease: ease, immediateRender: false }, t0);
        leave(0.08);
      } else if (skin === "accent") {
        gsap.set(d, { opacity: 0 });
        tl.set(d, { opacity: 1 }, t0);
        var inners = spans.map(function (s) { return s.querySelector(".ski"); });
        gsap.set(inners, { yPercent: here ? 30 : 105 });
        tl.to(inners, { yPercent: 0, duration: cfg.enter, ease: ease, stagger: 0.05 }, t0);
        if (!turn.next) tl.to(inners, { yPercent: -105, duration: 0.14, ease: OUT, stagger: 0.02 }, gone - 0.18);
        tl.set(d, { visibility: "hidden" }, gone);
      } else if (skin === "mono" || skin === "chips") {
        gsap.set(d, { opacity: 0 });
        tl.set(d, { opacity: 1 }, t0);
        c.words.forEach(function (w, k) {
          var s = spans[k];
          var lit = s.querySelector(".sklit");
          var at = wordAt(w, k, t0, gone);
          gsap.set(s, { opacity: at <= t0 ? here : 0, scale: skin === "mono" ? 0.82 : 0.7 });
          gsap.set(lit, { opacity: 0 });
          tl.to(s, { opacity: 1, scale: 1, duration: cfg.enter, ease: ease }, at);
          tl.to(lit, { opacity: 1, duration: 0.06, ease: "none" }, Math.max(t0, w.start));
          var nx = c.words[k + 1];
          var litOff = nx ? Math.max(w.start + 0.1, nx.start) : gone - 0.14;
          if (litOff < gone - 0.15) tl.to(lit, { opacity: 0, duration: 0.08, ease: "none" }, litOff);
        });
        leave(0.12);
      } else if (skin === "outline") {
        gsap.set(d, { opacity: 0 });
        tl.set(d, { opacity: 1 }, t0);
        gsap.set(spans, { opacity: here, scale: here ? 0.86 : 0.6 });
        tl.to(spans, { opacity: 1, scale: 1, duration: cfg.enter, ease: ease, stagger: 0.06 }, t0);
        leave(0.12);
      } else if (skin === "glow") {
        gsap.set(d, { opacity: 0 });
        tl.fromTo(d, { opacity: here, filter: "blur(" + ((here ? 0.3 : 0.8) * u).toFixed(1) + "px)" }, { opacity: 1, filter: "blur(0px)", duration: cfg.enter, ease: ease, immediateRender: false }, t0);
        c.words.forEach(function (w, k) {
          var on = spans[k].querySelector(".skon");
          gsap.set(on, { opacity: 0 });
          tl.to(on, { opacity: 1, duration: 0.1, ease: "none" }, Math.max(t0, w.start));
        });
        leave(0.14);
      }
    });
    return list.length;
  }

  G.PulseCaptionSkins = { SKINS: SKINS, bezier: bezier, peak: peak, chunks: chunks, takeTurns: takeTurns, wordAt: wordAt, lifted: lifted, waiting: waiting, marked: marked, build: build };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseCaptionSkins;
})(typeof window !== "undefined" ? window : globalThis);
