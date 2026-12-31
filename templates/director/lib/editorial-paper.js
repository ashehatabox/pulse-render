/*
 * Pulse Look part "folio" (Video styles plan section 6.3 "3D and layout Looks": editorial paper motion — cream paper
 * with a dot grid, one big black serif word, one accent pill, print marks, cut-out objects that split or slide; the
 * how-to variant's mono kicker, bold sans line over a serif accent and hairline rule; ideas only, every layout ours).
 *
 * data.lookWorld = "folio" (set by a Look's `world: "folio"`, e.g. look.editorial-paper). ONE sheet of cream paper for
 * the whole video (a fine dot grid, four crop marks, a seeded barcode as the only print mark) laid out on one fixed
 * editorial grid that never changes: a mono strip (brand · kicker on an accent pill, the running "02 / 05" counter),
 * a hairline rule, ONE big serif word (the beat's *emphasis* word, else its longest word) in the brand's darkest tone,
 * the whole line in a bold sans with the emphasis in italic serif in the accent, and the photo in a rounded media panel.
 * Motion is smooth and eased (expo), never stepped or spun: at every beat the old photo panel SPLITS down the middle
 * and its halves slide apart off the grid while the new one rises into its slot behind a clip; the big word slides up
 * out of its mask and the next slides up in; the line's words rise one by one; the pill grows from its left edge; the
 * counter rolls; the rule redraws. Words-only beats: the big word and the line take the panel's room. 9:16: strip, big
 * word and line inside the 288-1248 px band (photo panel below). Deterministic: seeded barcode, the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  /** In the big word's own size: how far it stands above the foot of its place, and the room its mask leaves for a tail (p, g) and an accent (É). */
  var BIG_FOOT = 0.12, BIG_TAIL = 0.07, BIG_HEAD = 0.12;
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var con = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  function hash(n, m) { var s = Math.imul((n + 1) * 374761393 + (m + 7) * 668265263, 1274126177) >>> 0; s = Math.imul(s ^ (s >>> 13), 1103515245) >>> 0; return ((s ^ (s >>> 16)) >>> 0) / 4294967296; }

  /** Paper, ink, accent (pill and italic) from the brand. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e0a040");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var paper = mixH(mixH(light, "#f3efe6", 0.65), dark, 0.02);
    var ink = mixH(dark, "#0c0c0c", 0.75);
    var em = a;
    for (var i = 0; i < 10 && con(em, paper) < 4.5; i++) em = mixH(em, "#000000", 0.14);
    var pill = a, pillInk = con(ink, a) >= con(paper, a) ? ink : paper;
    return { paper: paper, ink: ink, soft: mixH(paper, ink, 0.55), dot: mixH(paper, ink, 0.2), rule: mixH(paper, ink, 0.8), em: em, pill: pill, pillInk: pillInk, panel: mixH(paper, ink, 0.08) };
  }

  /** The fixed grid in pixels. 9:16: strip, big word and line inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100;
    var L = { tall: tall, wide: wide, u: u, m: tall ? 7 * u : 5 * u };
    if (tall) {
      var x = 0.08 * W, w = 0.84 * W;
      L.strip = { x: x, y: 0.155 * H, w: w, h: 0.022 * H };
      L.rule = { x: x, y: 0.184 * H, w: w };
      L.big = { x: x, y: 0.195 * H, w: w, h: 0.115 * H };
      L.line = { x: x, y: 0.318 * H, w: w, h: 0.12 * H };
      L.panel = { x: x, y: 0.455 * H, w: w, h: 0.37 * H };
      L.stBig = { x: x, y: 0.22 * H, w: w, h: 0.2 * H };
      L.stLine = { x: x, y: 0.44 * H, w: w, h: 0.2 * H };
      L.code = { x: 0.92 * W - 22 * u, y: 0.85 * H, w: 22 * u, h: 4.4 * u };
    } else {
      var cw = wide ? 0.4 * W : 0.44 * W, x0 = wide ? 0.07 * W : 0.06 * W;
      L.strip = { x: x0, y: 0.08 * H, w: W - 2 * x0, h: 0.04 * H };
      L.rule = { x: x0, y: 0.135 * H, w: W - 2 * x0 };
      L.big = { x: x0, y: 0.17 * H, w: cw, h: 0.24 * H };
      L.line = { x: x0, y: 0.43 * H, w: cw, h: 0.3 * H };
      L.panel = { x: x0 + cw + 0.04 * W, y: 0.17 * H, w: W - 2 * x0 - cw - 0.04 * W, h: 0.73 * H };
      L.stBig = { x: x0, y: 0.18 * H, w: W - 2 * x0, h: 0.32 * H };
      L.stLine = { x: x0, y: 0.54 * H, w: W - 2 * x0, h: 0.26 * H };
      L.code = { x: x0, y: 0.84 * H, w: 18 * u, h: 4.4 * u };
    }
    return L;
  }

  /** The beat's big word: its *emphasis* word, else its longest word (punctuation off). Pure (tests). */
  function bigWord(line) {
    var s = String(line || ""), m = s.match(/\*([^*]+)\*/);
    var pick = m ? m[1] : s.replace(/\*/g, "").split(/\s+/).reduce(function (a, b) { return b.replace(/[^\p{L}\p{N}'-]/gu, "").length > a.replace(/[^\p{L}\p{N}'-]/gu, "").length ? b : a; }, "");
    return pick.trim().split(/\s+/).slice(0, 2).join(" ").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  }

  /** Font size of one word set in a box (serif, about 0.56 em a letter). Pure (tests). */
  function fitWord(word, w, h) { return Math.max(1, Math.min(h * 0.9, w / (Math.max(3, String(word).length) * 0.56))); }

  /** Font size for the sans line: at most `lines` lines (bold sans about 0.56 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.6), (w * n) / (chars * 0.56), h / (n * 1.12)));
    return best;
  }

  /** The barcode: bar widths (in units of one thin bar), seeded; it encodes nothing. Pure (tests). */
  function barcode(seed, n) { var out = []; for (var i = 0; i < n; i++) out.push(1 + Math.floor(hash(seed, i) * 3)); return out; }

  /** The running counter "02 / 05". Pure (tests). */
  function counter(k, n) { var z = function (v) { return (v < 10 ? "0" : "") + v; }; return z(k + 1) + " / " + z(n); }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper, backgroundImage: "radial-gradient(circle, " + P.dot + " 0 " + px(0.16 * u) + ", rgba(0,0,0,0) " + px(0.2 * u) + ")", backgroundSize: px(2.6 * u) + " " + px(2.6 * u), backgroundPosition: px(1.3 * u) + " " + px(1.3 * u) }, "foliofx");
    host.setAttribute("data-why", "one sheet of editorial paper on one fixed grid for the whole video");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var endT = o.endAt != null ? o.endAt : (shown.length ? B[shown[shown.length - 1]].start + B[shown[shown.length - 1]].seconds : 0);
    var name = String((S.brand && S.brand.name) || "").trim();
    var url = String((S.brand && S.brand.url) || "").trim();
    var EX = "expo.inOut";

    // print marks: four crop marks and a barcode (encodes nothing), fixed
    var cm = 3.2 * u, ins = 2.4 * u;
    [[ins, ins, 1, 1], [W - ins, ins, -1, 1], [ins, H - ins, 1, -1], [W - ins, H - ins, -1, -1]].forEach(function (c) {
      div(host, { left: px(c[2] > 0 ? c[0] : c[0] - cm), top: px(c[1] - 0.5), width: px(cm), height: "1px", background: P.rule });
      div(host, { left: px(c[0] - 0.5), top: px(c[3] > 0 ? c[1] : c[1] - cm), width: "1px", height: px(cm), background: P.rule });
    });
    var bc = barcode(7 + shown.length, 34), tot = bc.reduce(function (a, b) { return a + b; }, 0) + bc.length, unit = L.code.w / tot, bx = 0;
    var code = div(host, { left: px(L.code.x), top: px(L.code.y), width: px(L.code.w), height: px(L.code.h) });
    // In a square or wide frame the voice captions run over this corner, and the bars showed through them.
    if (o.caps && !L.tall) code.style.display = "none";
    bc.forEach(function (wd, m) { if (m % 2 === 0) div(code, { left: px(bx), top: 0, width: px(wd * unit), height: "100%", background: P.ink }); bx += (wd + 1) * unit; });
    // the hairline rule, redrawn at every beat
    var rule = div(host, { left: px(L.rule.x), top: px(L.rule.y), width: px(L.rule.w), height: px(Math.max(1.5, 0.16 * u)), background: P.rule, transformOrigin: "0 50%" });
    // the mono strip: brand · pill(kicker) on the left, counter on the right
    var mfs = Math.max(28, Math.min(L.strip.h * 0.92, 2.6 * u));
    var brandTag = div(host, { left: px(L.strip.x), top: px(L.strip.y), height: px(L.strip.h), display: "flex", alignItems: "center", fontSize: px(mfs), color: P.ink }, "foliomono");
    brandTag.textContent = name + (url && !L.tall ? "  ·  " + url : "");
    var tagW = brandTag.offsetWidth || name.length * mfs * 0.62;
    // the longest kicker's pill must fit beside the brand and the counter; else the strip carries the pill alone
    var longK = shown.reduce(function (m, i) { return Math.max(m, String(B[i].kicker || "").trim().length); }, 0);
    if (longK && tagW + 1.6 * u + longK * mfs * 0.68 + 3.2 * u + 16 * u > L.strip.w) { brandTag.style.display = "none"; tagW = -1.6 * u; }
    var cnt = div(host, { left: px(L.strip.x + L.strip.w - 14 * u), top: px(L.strip.y), width: px(14 * u), height: px(L.strip.h), overflow: "hidden", fontSize: px(mfs), color: P.ink }, "foliomono");
    var cntIn = div(cnt, { left: 0, top: 0, width: "100%", textAlign: "right" });
    cntIn.style.position = "relative";
    shown.forEach(function (_, k) { var r = document.createElement("div"); r.textContent = counter(k, shown.length); r.style.height = px(L.strip.h); r.style.lineHeight = px(L.strip.h); cntIn.appendChild(r);
      // Only the number showing and the one rolling in: the rest wait below the strip, where the check read them as text under the photo.
      if (_ !== shown[0]) { gsap.set(r, { visibility: "hidden" }); tl.set(r, { visibility: "visible" }, B[_].start - 0.15); }
      tl.set(r, { visibility: "hidden" }, k + 1 < shown.length ? B[shown[k + 1]].start + 0.45 : endT + 0.6);
    });
    tl.set(brandTag, { visibility: "hidden" }, endT + 0.6);

    var prev = null;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var tEnd = tNext != null ? tNext : endT;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var cur = { all: [] };
      // the accent pill with the kicker, beside the brand
      if (kick) {
        var pill = div(host, { left: px(L.strip.x + tagW + 1.6 * u), top: px(L.strip.y - 0.25 * L.strip.h), height: px(L.strip.h * 1.5), padding: "0 " + px(1.6 * u), borderRadius: px(L.strip.h), background: P.pill, color: P.pillInk, display: "flex", alignItems: "center", fontSize: px(mfs), transformOrigin: "0 50%", maxWidth: px(L.strip.w - tagW - 18 * u), overflow: "hidden" }, "foliomono");
        pill.textContent = kick;
        cur.pill = pill;
        cur.all.push(pill);
      }
      // the big serif word in its mask
      var word = bigWord(line) || (photo ? "" : kick);
      var BB = photo ? L.big : L.stBig;
      if (word) {
        var mask = div(host, { left: px(BB.x), width: px(BB.w), overflow: "hidden" });
        var wfs = fitWord(word, BB.w, BB.h);
        var wd = div(mask, { left: 0, fontSize: px(wfs), color: P.ink, whiteSpace: "nowrap" }, "foliobig");
        wd.textContent = word;
        for (var tr = 0; tr < 8 && wd.scrollWidth > BB.w; tr++) { wfs *= 0.92; wd.style.fontSize = px(wfs); }
        Object.assign(mask.style, { top: px(BB.y - BIG_HEAD * wfs), height: px(BB.h + (BIG_HEAD + BIG_TAIL) * wfs) });
        wd.style.bottom = px((BIG_FOOT + BIG_TAIL) * wfs);
        cur.big = wd;
        cur.all.push(mask);
      }
      // the line: bold sans, emphasis in italic serif in the accent
      var LB = photo ? L.line : L.stLine, spans = [];
      if (line) {
        var lfs = fit(line, LB.w, LB.h, (photo ? (L.tall ? 7.8 : 7.4) : 7.6) * u, photo ? 3 : 4);
        var lx = div(host, { left: px(LB.x), top: px(LB.y), width: px(LB.w), fontSize: px(lfs), color: P.ink }, "folioline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          var em = /^\*[^*]+\*$/.test(seg), t = em ? seg.slice(1, -1) : seg;
          t.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { lx.appendChild(document.createTextNode(" ")); return; }
            var m = document.createElement("span");
            m.style.display = "inline-block";
            // Room for the tails of g, p and y and for a leaning last letter: the bare box cut them off ("dough", "shaped").
            Object.assign(m.style, { overflow: "hidden", padding: "0.08em 0.12em 0.16em 0.05em", margin: "-0.08em -0.12em -0.16em -0.05em" });
            m.style.verticalAlign = "bottom";
            var s = document.createElement("span");
            s.textContent = w;
            s.style.display = "inline-block";
            if (em) { s.className = "folioem"; s.style.color = P.em; }
            m.appendChild(s);
            lx.appendChild(m);
            spans.push(s);
          });
        });
        for (var t2 = 0; t2 < 10 && (lx.offsetHeight > LB.h || lx.scrollWidth > LB.w + 1) && lfs > 3.2 * u; t2++) { lfs *= 0.92; lx.style.fontSize = px(lfs); }
        cur.line = lx;
        cur.all.push(lx);
      }
      // the photo panel: two halves that can split apart, one picture across both
      if (photo) {
        var PN = L.panel, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var src = el("bi" + i).getAttribute("src"), rad = 2.2 * u;
        var holder = div(host, { left: px(PN.x), top: px(PN.y), width: px(PN.w), height: px(PN.h), zIndex: 3 + k });
        holder.setAttribute("data-why", "the photo in one rounded media panel; at the cut it splits down the middle and slides apart");
        var halves = [0, 1].map(function (h) {
          var hw = PN.w / 2;
          var half = div(holder, { left: px(h * hw), top: 0, width: px(hw), height: px(PN.h), overflow: "hidden", borderRadius: h ? "0 " + px(rad) + " " + px(rad) + " 0" : px(rad) + " 0 0 " + px(rad), background: P.panel });
          var pic = div(half, { left: px(-h * hw - PN.w * 0.03), top: px(-PN.h * 0.03), width: px(PN.w * 1.06), height: px(PN.h * 1.06), backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (PN.w * 0.53).toFixed(1) + "px " + (PN.h * 0.53).toFixed(1) + "px" });
          return { half: half, pic: pic };
        });
        tl.to(halves.map(function (q) { return q.pic; }), { scale: 1.05, duration: Math.max(0.8, tEnd - t0), ease: "none" }, t0);
        cur.holder = holder;
        cur.halves = halves;
        if (k > 0) {
          gsap.set(holder, { clipPath: "inset(100% 0% 0% 0% round " + px(rad) + ")", y: 6 * u });
          tl.to(holder, { clipPath: "inset(0% 0% 0% 0% round " + px(rad) + ")", y: 0, duration: 0.8, ease: "expo.out", immediateRender: false }, t0 - 0.2);
        }
      }
      // entrances (the first beat is already set)
      if (k > 0) {
        // Waiting words are clipped by their masks, yet they lay under the photo on screen: the check of the finished video read them as covered text and failed it.
        cur.all.forEach(function (n) { gsap.set(n, { visibility: "hidden" }); tl.set(n, { visibility: "visible" }, t0 - 0.1); });
        if (cur.big) { gsap.set(cur.big, { yPercent: 150 }); tl.to(cur.big, { yPercent: 0, duration: 0.75, ease: "expo.out", immediateRender: false }, t0 - 0.05); }
        if (spans.length) { gsap.set(spans, { yPercent: 130 }); tl.to(spans, { yPercent: 0, duration: 0.6, ease: "expo.out", stagger: 0.05, immediateRender: false }, t0 + 0.1); }
        if (cur.pill) { gsap.set(cur.pill, { scaleX: 0, opacity: 0 }); tl.to(cur.pill, { scaleX: 1, opacity: 1, duration: 0.55, ease: EX, immediateRender: false }, t0 + 0.05); }
        tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: EX, immediateRender: false }, t0 - 0.1);
        tl.to(cntIn, { y: -k * L.strip.h, duration: 0.5, ease: EX }, t0 - 0.1);
      }
      // exits, before the next beat
      if (tNext != null) {
        var ex = tNext - 0.42;
        if (cur.big) tl.to(cur.big, { yPercent: -150, duration: 0.42, ease: "expo.in" }, ex);
        if (spans.length) tl.to(spans, { yPercent: -130, duration: 0.36, ease: "expo.in", stagger: 0.015 }, ex);
        if (cur.pill) tl.to(cur.pill, { scaleX: 0, opacity: 0, duration: 0.36, ease: "expo.in" }, ex);
        if (cur.halves) {
          tl.to(cur.halves[0].half, { x: -(L.panel.w * 0.5 + L.panel.x + 4 * u), duration: 0.62, ease: "expo.in" }, ex - 0.12);
          tl.to(cur.halves[1].half, { x: W - L.panel.x - L.panel.w * 0.5 + 4 * u, duration: 0.62, ease: "expo.in" }, ex - 0.12);
        }
        cur.all.forEach(function (n) { tl.set(n, { visibility: "hidden" }, tNext + 0.3); });
      } else cur.all.forEach(function (n) { tl.set(n, { visibility: "hidden" }, endT + 0.6); });
      prev = cur;
    });
  }

  G.PulseFolio = { build: build, palette: palette, layout: layout, bigWord: bigWord, fitWord: fitWord, fit: fit, barcode: barcode, counter: counter };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseFolio;
})(typeof window !== "undefined" ? window : globalThis);
