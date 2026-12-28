/*
 * Pulse Look part "reel" (Video styles plan §6.3 / scout S12, Look "Poster reel": a new full-frame editorial poster
 * layout for every spoken line, held together by one accent and one type system; ideas only, every layout ours).
 *
 * data.lookWorld = "reel" (set by a Look's `world: "reel"`, e.g. look.poster-reel). The whole video plays in #fx (z 6),
 * one poster per beat. The poster's genre turns every beat through five layouts with different grammar:
 *   swiss   — light paper, a 12-column hairline grid with crosshair marks and a ruler down the side, the photo as a
 *             hard rectangle on the grid, the line set flush left in upper case, one small accent square;
 *   circle  — the accent as one huge disc on the dark tone, the photo in a smaller circle overlapping it off-centre,
 *             the line's first word huge and outlined behind everything, cropped by the frame edges;
 *   cover   — magazine cover: the photo full bleed, the brand name as the masthead across the top, a small
 *             "No. 0k" issue line, the line as the cover line bottom-left on an accent rule;
 *   monolith— the dark tone, the photo as one tall narrow slab, a thin horizon line, the line small and centred
 *             in spaced capitals below it, corner meta;
 *   split   — two blocks (accent above, paper below), the beat number huge and outlined across the seam, the photo
 *             as a wide band in the paper block, the line big in the accent block.
 * Meta text is only the brand name, its web address and the poster's running number ("No. 03"): never invented
 * figures, barcodes or codes. Every poster lands hard on its beat with a smash push-in (1.14 -> 1, 0.28 s expo),
 * words slam in 0.05 s apart, then everything drifts slowly until the next cut. Frame 0 is the first poster finished.
 * Deterministic: the timeline only.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var toHex = function (r, g, b) { return "#" + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); }).join(""); };
  var mixH = function (a, b, t) { var x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

  var GENRES = ["swiss", "circle", "cover", "monolith", "split"];
  /** The poster genre for the k-th poster. Pure (tests). */
  function genreOf(k) { return GENRES[k % GENRES.length]; }

  /** Paper, dark and accent from the brand; a text colour that reads on the accent. Pure (tests). */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    dark = mixH(dark, "#000000", 0.18);
    if (lum(light) < 0.6) light = mixH(light, "#ffffff", 0.7);
    var onA = lum(a) > 0.32 ? dark : "#ffffff";
    return { paper: light, dark: dark, accent: a, onAccent: onA, accentInk: lum(a) > 0.45 ? mixH(a, dark, 0.45) : a };
  }

  /** Two-digit running number. Pure (tests). */
  function num(k) { return (k + 1 < 10 ? "0" : "") + (k + 1); }

  /** Boxes of one poster: pic (null when there is no photo), text, meta lines. 9:16 text inside 288-1248 px. Pure (tests). */
  function layout(genre, W, H, photo) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9, L = { genre: genre };
    var T0 = 0.152 * H + 9.5 * u;
    if (!photo) { L.text = wide ? { x: 0.1 * W, y: 0.2 * H, w: 0.8 * W, h: 0.58 * H } : { x: 9 * u, y: T0 + 4 * u, w: W - 18 * u, h: 0.6 * H - T0 }; return L; }
    if (wide) {
      if (genre === "swiss") { L.pic = { x: 0.52 * W, y: 0.12 * H, w: 0.4 * W, h: 0.6 * H }; L.text = { x: 0.08 * W, y: 0.3 * H, w: 0.4 * W, h: 0.52 * H }; }
      else if (genre === "circle" && W < H * 1.3) { var dq = 0.56 * H; L.text = { x: 8 * u, y: 0.1 * H, w: W - 16 * u, h: 0.26 * H }; L.pic = { x: W - 8 * u - dq, y: 0.39 * H, w: dq, h: dq, round: true }; }
      else if (genre === "circle") { var d = 0.6 * H; L.pic = { x: 0.08 * W, y: 0.2 * H, w: d, h: d, round: true }; L.text = { x: 0.08 * W + d + 5 * u, y: 0.24 * H, w: W - (0.08 * W + d + 5 * u) - 0.06 * W, h: 0.5 * H }; }
      else if (genre === "cover") { L.pic = { x: 0, y: 0, w: W, h: H, bleed: true }; L.text = { x: 0.07 * W, y: 0.56 * H, w: 0.6 * W, h: 0.3 * H }; L.mast = { x: 0.07 * W, y: 0.06 * H, w: 0.86 * W, h: 0.2 * H }; }
      else if (genre === "monolith") { L.pic = { x: 0.5 * W - 0.15 * H, y: 0.1 * H, w: 0.3 * H, h: 0.6 * H }; L.text = { x: 0.15 * W, y: 0.76 * H, w: 0.7 * W, h: 0.14 * H }; }
      else { L.pic = { x: 0.08 * W, y: 0.6 * H, w: 0.84 * W, h: 0.32 * H }; L.text = { x: 0.08 * W, y: 0.1 * H, w: 0.6 * W, h: 0.34 * H }; L.seam = 0.5 * H; }
      return L;
    }
    if (genre === "swiss") { L.text = { x: 8 * u, y: T0, w: W - 16 * u, h: 0.36 * H - T0 }; L.pic = { x: 0.3 * W, y: 0.385 * H, w: 0.62 * W, h: 0.37 * H }; }
    else if (genre === "circle") { var c = 0.62 * W; L.text = { x: 8 * u, y: T0, w: W - 16 * u, h: 0.345 * H - T0 }; L.pic = { x: 0.3 * W, y: 0.4 * H, w: c, h: c, round: true }; }
    else if (genre === "cover") { L.pic = { x: 0, y: 0, w: W, h: H, bleed: true }; L.mast = { x: 6 * u, y: 0.155 * H, w: W - 12 * u, h: 0.08 * H }; L.text = { x: 7 * u, y: 0.47 * H, w: W - 18 * u, h: 0.17 * H }; }
    else if (genre === "monolith") { L.text = { x: 10 * u, y: T0, w: W - 20 * u, h: 0.3 * H - T0 }; L.pic = { x: 0.31 * W, y: 0.32 * H, w: 0.38 * W, h: 0.46 * H }; }
    else { L.seam = 0.42 * H; L.text = { x: 8 * u, y: T0, w: 0.66 * W, h: 0.395 * H - T0 }; L.pic = { x: 8 * u, y: 0.46 * H, w: W - 16 * u, h: 0.3 * H }; }
    return L;
  }

  /** Font size: at most `lines` lines, the longest word on one line (bold upper case ≈ 0.7 em a letter). Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, "").toUpperCase(), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length);
    return Math.min(base, w / (longest * 0.72), (w * lines) / (chars * 0.66), h / (lines * 1.02));
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand), brandName = String((S.brand && S.brand.name) || "").replace(/\s*\(demo\)\s*$/i, "").trim();
    var host = document.createElement("div");
    host.className = "reelfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: P.dark });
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
    var div = function (pg, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); pg.appendChild(d); return d; };
    var meta = function (pg, text, x, y, colour, align) {
      var m = div(pg, { left: px(x), top: px(y), fontSize: px(Math.max(2.9 * u, 30 * (Math.min(W, H) / 1080))), color: colour, zIndex: 30, whiteSpace: "nowrap" }, "reelmeta");
      m.textContent = text;
      if (align === "right") m.style.transform = "translateX(-100%)";
      if (align === "centre") m.style.transform = "translateX(-50%)";
      return m;
    };
    var words = function (pg, box, line, fs, colour, emColour, centre, spaced) {
      var t = div(pg, { left: px(box.x), top: px(box.y), width: px(box.w), fontSize: px(fs), color: colour, zIndex: 25, textAlign: centre ? "center" : "left" }, spaced ? "reelline reelspaced" : "reelline");
      var spans = [];
      line.split(/(\*[^*]+\*)/).forEach(function (seg) {
        if (!seg) return;
        var em = /^\*[^*]+\*$/.test(seg), txt = em ? seg.slice(1, -1) : seg;
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { if (spans.length) spans[spans.length - 1].style.marginInlineEnd = spaced ? "0.5em" : "0.22em"; return; }
          var s = document.createElement("span");
          s.className = "reelword";
          s.textContent = w;
          if (em) s.style.color = emColour;
          t.appendChild(s);
          spans.push(s);
        });
      });
      return { node: t, spans: spans };
    };
    var photoBox = function (pg, R, i, b, z, extra) {
      var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var w = div(pg, Object.assign({ left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h), overflow: "hidden", zIndex: z, borderRadius: R.round ? "50%" : "0" }, extra || {}));
      var pic = document.createElement("div");
      Object.assign(pic.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
      if (o.paint) o.paint(pic);
      w.appendChild(pic);
      return { wrap: w, pic: pic };
    };
    var pages = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), genre = genreOf(k), L = layout(genre, W, H, photo);
      var t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : endT;
      var span = Math.max(0.6, tNext - t0 + 0.3);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var pg = document.createElement("div");
      pg.className = "reelpage";
      var light = photo ? (genre === "swiss" || genre === "split") : k % 2 === 0;
      Object.assign(pg.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, overflow: "hidden", background: light ? P.paper : P.dark });
      host.appendChild(pg);
      pages.push(pg);
      var inner = div(pg, { left: 0, top: 0, width: px(W), height: px(H), transformOrigin: "50% 45%" });
      var fg = light ? P.dark : P.paper;
      var ph = null, drift = [];
      if (!photo) {
        // statement poster: the words ARE the poster; one accent block, the running number outlined
        div(inner, { left: px(light ? 0 : W - 0.34 * W), top: px(wide ? 0.82 * H : 0.86 * H), width: px(0.34 * W), height: px(2.2 * u), background: P.accent, zIndex: 5 });
        var big = div(inner, { left: px(6 * u), width: px(W - 12 * u), textAlign: "right", top: px(wide ? 0.5 * H : 0.66 * H), fontSize: px((wide ? 30 : 40) * u), color: "transparent", WebkitTextStroke: px(0.4 * u) + " " + P.accent, zIndex: 2, lineHeight: 0.8 }, "reelbig");
        big.textContent = num(k);
        drift.push(big);
      } else if (genre === "swiss") {
        var cols = 12, gw = (W - 16 * u) / cols, gx = 8 * u;
        var g = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        g.setAttribute("width", W); g.setAttribute("height", H);
        Object.assign(g.style, { position: "absolute", left: 0, top: 0, zIndex: 1 });
        var hair = mixH(P.dark, P.paper, 0.78), lines = "";
        for (var c = 0; c <= cols; c++) lines += "M" + (gx + c * gw).toFixed(1) + " 0V" + H;
        for (var r = 0; r <= 12; r++) lines += "M0 " + (r * H / 12).toFixed(1) + "H" + W;
        var pth = document.createElementNS("http://www.w3.org/2000/svg", "path");
        pth.setAttribute("d", lines); pth.setAttribute("stroke", hair); pth.setAttribute("stroke-width", Math.max(1, 0.12 * u)); pth.setAttribute("fill", "none");
        g.appendChild(pth);
        var marks = "";
        [[L.pic.x, L.pic.y], [L.pic.x + L.pic.w, L.pic.y], [L.pic.x, L.pic.y + L.pic.h], [L.pic.x + L.pic.w, L.pic.y + L.pic.h]].forEach(function (p) { var m = 2.4 * u; marks += "M" + (p[0] - m) + " " + p[1] + "h" + 2 * m + "M" + p[0] + " " + (p[1] - m) + "v" + 2 * m; });
        for (var t = 0; t < 40; t++) { var yy = t * H / 40; marks += "M" + 2 * u + " " + yy.toFixed(1) + "h" + (t % 5 ? 1.2 : 2.6) * u; }
        var mk = document.createElementNS("http://www.w3.org/2000/svg", "path");
        mk.setAttribute("d", marks); mk.setAttribute("stroke", P.dark); mk.setAttribute("stroke-width", Math.max(1.5, 0.22 * u)); mk.setAttribute("fill", "none");
        g.appendChild(mk);
        inner.appendChild(g);
        ph = photoBox(inner, L.pic, i, b, 4);
        div(inner, { left: px(L.pic.x - 5 * u), top: px(L.pic.y + L.pic.h - 5 * u), width: px(5 * u), height: px(5 * u), background: P.accent, zIndex: 5 });
      } else if (genre === "circle") {
        var D = wide ? 0.9 * H : 0.95 * W;
        var disc = div(inner, { left: px(wide ? L.pic.x - L.pic.w * 0.42 : 0.02 * W), top: px(wide ? (W < H * 1.3 ? L.pic.y + 0.02 * H : L.pic.y - 0.08 * H) : L.pic.y - 0.03 * H), width: px(D), height: px(D), borderRadius: "50%", background: P.accent, zIndex: 2 });
        drift.push(disc);
        var first = line.replace(/\*/g, "").split(/\s+/)[0] || brandName;
        var ghost = div(inner, { left: px(-4 * u), top: px(wide ? 0.58 * H : 0.74 * H), fontSize: px((wide ? 34 : 30) * u), color: "transparent", WebkitTextStroke: px(0.3 * u) + " " + mixH(P.paper, P.dark, 0.45), zIndex: 3, whiteSpace: "nowrap", lineHeight: 0.85 }, "reelbig");
        ghost.textContent = first.toUpperCase();
        drift.push(ghost);
        ph = photoBox(inner, L.pic, i, b, 5);
      } else if (genre === "cover") {
        ph = photoBox(inner, L.pic, i, b, 1);
        div(inner, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, background: coverShade(P.dark, L.text.y / H, (L.text.y + L.text.h) / H) });
        var mast = div(inner, { left: px(L.mast.x), top: px(L.mast.y), width: px(L.mast.w), fontSize: px(Math.min(L.mast.h * 0.95, L.mast.w / Math.max(4, brandName.length * 0.8))), color: P.paper, zIndex: 20, lineHeight: 0.92 }, "reelmast");
        mast.textContent = brandName.toUpperCase();
      } else if (genre === "monolith") {
        div(inner, { left: px(6 * u), top: px(L.pic.y + L.pic.h * 0.72), width: px(W - 12 * u), height: px(Math.max(1.5, 0.15 * u)), background: mixH(P.paper, P.dark, 0.5), zIndex: 2 });
        ph = photoBox(inner, L.pic, i, b, 4);
        div(inner, { left: px(L.pic.x + L.pic.w / 2 - 0.6 * u), top: px(L.pic.y - 3.2 * u), width: px(1.2 * u), height: px(1.2 * u), borderRadius: "50%", background: P.accent, zIndex: 5 });
      } else {
        div(inner, { left: 0, top: 0, width: px(W), height: px(L.seam), background: P.accent, zIndex: 1 });
        var nb = div(inner, { left: px(6 * u), width: px(W - 12 * u), textAlign: "right", top: px(L.seam), fontSize: px((wide ? 26 : 30) * u), color: "transparent", WebkitTextStroke: px(0.35 * u) + " " + P.dark, zIndex: 3, transform: "translateY(-54%)", lineHeight: 0.8 }, "reelbig");
        nb.textContent = num(k);
        drift.push(nb);
        ph = photoBox(inner, L.pic, i, b, 4);
      }
      if (ph) ph.wrap.setAttribute("data-why", "poster " + num(k) + " (" + genre + "): a new layout for this line; the photo drifts until the hard cut");
      // the line
      var onAcc = photo && genre === "split";
      var col = onAcc ? P.onAccent : ((photo && (genre === "cover" || genre === "monolith" || genre === "circle")) || !light) ? P.paper : P.dark;
      var emc = onAcc ? (P.onAccent === "#ffffff" ? P.dark : P.paper) : (photo && (genre === "circle" || genre === "cover") ? mixH(P.accent, P.paper, 0.62) : col === P.paper ? (lum(P.accent) > 0.12 ? P.accent : mixH(P.accent, "#ffffff", 0.4)) : P.accentInk);
      // (audit 24) circle sets its words over the accent disc and cover over the photo: a full-accent word vanished on both, so the emphasis is a pale accent tint there
      var box = L.text, wd = null;
      if (line && box) {
        var spaced = photo && genre === "monolith";
        var base = spaced ? (wide ? 4.2 : 5.2) * u : photo ? (wide ? 8 : genre === "cover" ? 9.5 : 10) * u : (wide ? 12 : 13.5) * u;
        var fs = spaced ? Math.max(3.6 * u, Math.min(base, fit(line, box.w * 0.62, box.h, base, 3))) : Math.max((wide ? 4.6 : 5.6) * u, fit(line, box.w, box.h, base, photo ? 3 : 4));
        wd = words(inner, box, line, fs, col, emc, spaced || (!photo && false), spaced);
        var th = wd.node.offsetHeight || fs * 2.2;
        var ty = genre === "cover" && photo ? box.y : (genre === "split" || genre === "swiss" || genre === "circle") && photo ? box.y + Math.max(0, box.h - th) : box.y + Math.max(0, (box.h - th) / 2);
        wd.node.style.top = px(ty);
        if (kick) {
          var km = meta(inner, kick.toUpperCase(), box.x + (spaced ? box.w / 2 : 0), ty - 4.6 * u, onAcc ? P.onAccent : genre === "cover" && photo ? P.paper : col === P.paper ? mixH(P.accent, P.paper, 0.3) : P.accentInk, spaced ? "centre" : "left");
          km.style.fontWeight = "700";
        }
      }
      // print meta: brand, running number, web address (never invented figures)
      var mc = (photo && genre === "cover") || !light ? mixH(P.paper, P.dark, 0.25) : mixH(P.dark, P.paper, 0.25);
      var topY = wide ? 3.2 * u : 0.152 * H, botY = wide ? H - 6 * u : 0.65 * H - 4.0 * u;
      if (!(photo && genre === "cover")) meta(inner, brandName.toUpperCase(), 8 * u, topY, onAcc || (photo && genre === "split") ? P.onAccent : mc);
      if (!(photo && genre === "cover")) meta(inner, "No. " + num(k), W - 8 * u, topY, onAcc || (photo && genre === "split") ? P.onAccent : mc, "right");
      if (genre === "cover" && photo && L.mast) meta(inner, "No. " + num(k) + " · " + String((S.brand && S.brand.url) || "").replace(/^https?:\/\//, ""), L.mast.x, L.mast.y + L.mast.h + 1.2 * u, mc);
      else if (!(photo && (genre === "swiss" || genre === "split" || genre === "circle" || genre === "monolith"))) { if (S.brand && S.brand.url) meta(inner, String(S.brand.url).replace(/^https?:\/\//, ""), 8 * u, botY, mc); }
      // motion: the smash push-in on the cut, words slamming in, a slow drift after
      if (ph) tl.fromTo(ph.pic, { scale: 1.0 }, { scale: 1.06, duration: span, ease: "none", immediateRender: k === 0 }, t0);
      drift.forEach(function (d, j) { tl.fromTo(d, { x: 0 }, { x: (j % 2 ? 1 : -1) * 3 * u, duration: span, ease: "none", immediateRender: k === 0 }, t0); });
      if (k > 0) {
        gsap.set(pg, { autoAlpha: 0 });
        tl.set(pg, { autoAlpha: 1 }, t0);
        tl.set(pages[k - 1], { autoAlpha: 0 }, t0 + 0.02);
        tl.fromTo(inner, { scale: 1.14 }, { scale: 1, duration: 0.28, ease: "expo.out", immediateRender: false }, t0);
        tl.to(pages[k - 1].firstChild, { scale: 1.05, duration: 0.16, ease: "power2.in" }, t0 - 0.16);
        if (wd) {
          gsap.set(wd.spans, { opacity: 0, scale: 1.35 });
          tl.to(wd.spans, { opacity: 1, scale: 1, duration: 0.22, ease: "power3.out", stagger: 0.05 }, t0 + 0.1);
        }
      }
    });
  }

  /** Audit 26: the cover's shade was only ~0.3 dark where the 9:16 line sits (47–64%), so cream words on a pale photo
   *  were hard to read; the deep part of the shade now starts just above the line wherever the layout puts it. Pure. */
  function coverShade(dark, t0, t1) {
    var p = function (x) { return Math.max(0, Math.min(100, x * 100)).toFixed(1) + "%"; };
    return "linear-gradient(180deg, " + hexA(dark, 0.8) + " 0%, " + hexA(dark, 0.42) + " 22%, " + hexA(dark, 0.18) + " 32%, " + hexA(dark, 0.14) + " " + p(t0 - 0.14) + ", " + hexA(dark, 0.7) + " " + p(t0 - 0.01) + ", " + hexA(dark, 0.78) + " " + p(t1) + ", " + hexA(dark, 0.9) + " 100%)";
  }

  function hexA(h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  G.PulseReel = { build: build, palette: palette, layout: layout, fit: fit, genreOf: genreOf, num: num, GENRES: GENRES, coverShade: coverShade };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseReel;
})(typeof window !== "undefined" ? window : globalThis);
