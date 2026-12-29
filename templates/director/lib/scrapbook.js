/*
 * Pulse Look part "scrap" (Video styles plan §6.3 explainer-collage variant "70s scrapbook: tilted prints, stickers, a typed
 * label strip"; after the general grammar of home photo albums of the 1970s: faded warm prints with white rounded borders held
 * by black paper photo corners on yellowed album pages, embossed plastic label tape punched letter by letter, a ballpoint
 * note; nothing copied: no real album, print, label maker, brand or typeface; every part drawn by us from the brand's colours,
 * fonts, the owner's photos and words).
 *
 * data.lookWorld = "scrap" (set by a Look's `world: "scrap"`, e.g. look.scrapbook-70s). The whole video is ONE album page
 * that fills up: each beat a new print (the owner's photo, graded once like a faded 1970s print: lifted blacks, warm cast,
 * cyan-ish shadows, soft grain) with a white rounded border and four black photo corners is laid on the page, tilted, on top
 * of the prints before it (the pile builds; the oldest drop away); the line is PUNCHED onto strips of embossed label tape,
 * one raised letter at a time, the emphasis word on a second tape colour; the kicker is a ballpoint note with a drawn
 * underline. A words-only beat lays a ruled index card on the page with the tape across it. Every cut the last label is
 * peeled off and the next print slides onto the pile. Deterministic: timeline-driven only, seeded tilts.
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
  var hash = function (a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  /** Page, ink, the two label tapes and their letters. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#c0562b"), g = hexOk(brand && brand.ground, "#f3e9d2");
    var page = mixH("#eee0bd", g, lum(g) > 0.5 ? 0.18 : 0.06);
    var ink = "#2b2018"; if (con(ink, page) < 9) ink = "#1d150f";
    // the main tape is the brand colour, deep enough for white raised letters
    var tape = a; for (var q = 0; q < 14 && con("#fbf8f0", tape) < 4.8; q++) tape = mixH(tape, "#1a1210", 0.1);
    // the emphasis tape: a 70s mustard leaned to the brand colour, dark letters on it
    var emTape = mixH("#e2b443", a, 0.12), emLetter = "#21170f";
    for (var q2 = 0; q2 < 8 && con(emLetter, emTape) < 6; q2++) emTape = mixH(emTape, "#f4dc8c", 0.25);
    // if the brand colour is itself a mustard, the emphasis tape goes to a faded olive instead
    if (con(emTape, tape) < 1.6) { emTape = "#8f9a52"; emLetter = "#ffffff"; for (var q3 = 0; q3 < 8 && con(emLetter, emTape) < 4.6; q3++) emTape = mixH(emTape, "#2c3016", 0.2); }
    return { page: page, ink: ink, tape: tape, letter: "#fbf8f0", emTape: emTape, emLetter: emLetter, border: "#f7f2e6", corner: "#151210", card: "#fbf7ea", rule: "#8fb3c9", margin: "#d9826f", shade: mixH(page, "#6a4a22", 0.22) };
  }

  /** Tilt of print k (degrees), alternating side, 2-6 degrees. Pure (tests). */
  function tilt(k) { return (k % 2 ? 1 : -1) * (2 + hash(k, 3) * 4); }

  /** The line as label-tape rows: upper case, whole words, `cols` characters a row at most; em flags per word. Pure (tests). */
  function rows(line, cols) {
    var words = [];
    String(line || "").split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; var em = /^\*[^*]+\*$/.test(seg); (em ? seg.slice(1, -1) : seg).split(/\s+/).forEach(function (w) { if (w) words.push({ w: w.toUpperCase(), em: em }); }); });
    // punctuation alone stays on the word before it
    for (var i = words.length - 1; i > 0; i--) if (/^[—–\-.,;:!?…]+$/.test(words[i].w)) { words[i - 1].w += words[i].w === "—" || words[i].w === "–" ? " " + words[i].w : words[i].w; words.splice(i, 1); }
    var out = [], cur = [], len = 0;
    words.forEach(function (wd) { var l = wd.w.length; if (cur.length && len + 1 + l > cols) { out.push(cur); cur = []; len = 0; } cur.push(wd); len += (cur.length > 1 ? 1 : 0) + l; });
    if (cur.length) out.push(cur);
    return out;
  }

  /** Fewest-row fit: the widest column count that keeps rows <= maxRows; returns {cols, rows}. Pure (tests). */
  function fit(line, minCols, maxCols, maxRows) {
    for (var c = minCols; c <= maxCols; c++) { var r = rows(line, c); if (r.length <= maxRows) return { cols: c, rows: r }; }
    return { cols: maxCols, rows: rows(line, maxCols) };
  }

  /** Layout per size: print box, tape box, kicker. 9:16 words inside 288-1248 px; square and wide end above the voice's captions (they start at 76%). Pure (tests). */
  function layout(W, H) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9) return { tall: true, u: u, kick: { x: 0.12 * W, y: 0.152 * H, w: 0.76 * W, h: 0.034 * H }, tape: { x: 0.07 * W, y: 0.195 * H, w: 0.86 * W, h: 0.21 * H }, pic: { x: 0.16 * W, y: 0.425 * H, w: 0.68 * W, h: 0.43 * H }, card: { x: 0.09 * W, y: 0.2 * H, w: 0.82 * W, h: 0.42 * H } };
    var wide = W > H * 1.3;
    return { tall: false, u: u, pic: { x: (wide ? 0.08 : 0.06) * W, y: 0.11 * H, w: (wide ? 0.38 : 0.47) * W, h: 0.78 * H }, kick: { x: (wide ? 0.52 : 0.57) * W, y: 0.2 * H, w: (wide ? 0.42 : 0.38) * W, h: 0.06 * H }, tape: { x: (wide ? 0.52 : 0.555) * W, y: 0.27 * H, w: (wide ? 0.42 : 0.415) * W, h: 0.475 * H }, card: { x: 0.12 * W, y: 0.14 * H, w: 0.76 * W, h: 0.72 * H } };
  }

  /** A faded 1970s print of the photo (cover-fitted to w×h), painted once. */
  function fadePaint(img, w, h, fx, fy) {
    var cw = Math.round(Math.min(1100, w)), ch = Math.round(cw * h / w);
    var iw = img.naturalWidth, ih = img.naturalHeight, sc = Math.max(cw / iw, ch / ih), dw = iw * sc, dh = ih * sc;
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x = c.getContext("2d");
    x.drawImage(img, (cw - dw) * fx, (ch - dh) * fy, dw, dh);
    var im = x.getImageData(0, 0, cw, ch), d = im.data;
    for (var y = 0; y < ch; y++) for (var xx = 0; xx < cw; xx++) {
      var q = (y * cw + xx) * 4, r = d[q] / 255, g = d[q + 1] / 255, b = d[q + 2] / 255, l = 0.3 * r + 0.59 * g + 0.11 * b;
      // less saturation, a soft S, lifted blacks, warm highlights, cyan-leaning shadows; a little grain
      r = l + (r - l) * 0.78; g = l + (g - l) * 0.78; b = l + (b - l) * 0.78;
      var sh = 1 - l;
      r = 0.1 + r * 0.84 + 0.06 * l - 0.03 * sh; g = 0.09 + g * 0.8 + 0.03 * l; b = 0.1 + b * 0.68 + 0.03 * sh;
      var n = (hash(xx * 0.7, y * 1.3) - 0.5) * 0.05;
      d[q] = (r + n) * 255; d[q + 1] = (g + n) * 255; d[q + 2] = (b + n) * 255;
    }
    x.putImageData(im, 0, 0);
    // light fall-off toward the corners, like an old enlargement
    var gr = x.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.6);
    gr.addColorStop(0, "rgba(60,30,10,0)"); gr.addColorStop(1, "rgba(60,30,10,0.28)"); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
    return c.toDataURL("image/jpeg", 0.9);
  }

  /** The album page: yellowed paper with fibres and darker edges, painted once. */
  function pagePaint(W, H, P) {
    var c = document.createElement("canvas"), s = 0.5; c.width = Math.round(W * s); c.height = Math.round(H * s); var x = c.getContext("2d");
    x.fillStyle = P.page; x.fillRect(0, 0, c.width, c.height);
    var im = x.getImageData(0, 0, c.width, c.height), d = im.data;
    for (var y = 0; y < c.height; y++) for (var xx = 0; xx < c.width; xx++) { var q = (y * c.width + xx) * 4, n = (hash(xx, y) - 0.5) * 10 + (hash(Math.floor(xx / 9), Math.floor(y / 3)) - 0.5) * 6; d[q] += n; d[q + 1] += n; d[q + 2] += n * 0.8; }
    x.putImageData(im, 0, 0);
    var gr = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.3, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) * 0.62);
    gr.addColorStop(0, "rgba(150,100,30,0)"); gr.addColorStop(1, "rgba(150,100,30,0.3)"); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.88);
  }

  /** A five-petal daisy sticker (generic shape), as SVG. */
  function daisy(r, petal, mid) {
    var s = '<svg viewBox="-50 -50 100 100" width="' + (2 * r).toFixed(0) + '" height="' + (2 * r).toFixed(0) + '">';
    for (var i = 0; i < 5; i++) s += '<ellipse cx="0" cy="-26" rx="15" ry="24" fill="' + petal + '" stroke="#2b2018" stroke-width="3" transform="rotate(' + i * 72 + ')"/>';
    return s + '<circle r="15" fill="' + mid + '" stroke="#2b2018" stroke-width="3"/></svg>';
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), L = layout(W, H), u = L.u;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.page }, "scrapx");
    host.setAttribute("data-why", "the whole video one album page that fills up: faded prints piling on, the line punched on label tape");
    var pg = div(host, { left: px(-0.02 * W), top: px(-0.02 * H), width: px(1.04 * W), height: px(1.04 * H), backgroundSize: "100% 100%" });
    try { pg.style.backgroundImage = 'url("' + pagePaint(W, H, P) + '")'; } catch (e) { /* plain page */ }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    tl.fromTo(pg, { x: 0, y: 0 }, { x: -0.012 * W, y: -0.008 * H, duration: lastAt, ease: "none", immediateRender: true }, 0);
    // a sticker that stays on the page (it was there before the prints): breathes a little
    var st = div(host, { left: px(L.tall ? 0.73 * W : 0.86 * W), top: px(L.tall ? 0.86 * H : 0.8 * H), zIndex: 40 });
    st.innerHTML = daisy(L.tall ? 7 * u : 5.5 * u, "#f6efdf", mixH("#e2b443", P.tape, 0.2));
    st.setAttribute("data-why", "one sticker the page already had: the album's own clutter, not a message");
    tl.fromTo(st, { rotation: -8 }, { rotation: 10, duration: lastAt, ease: "none", immediateRender: true }, 0);
    var pile = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var rot = tilt(k), jx = (hash(k, 9) - 0.5) * 3 * u, jy = (hash(k, 4) - 0.5) * 2 * u;
      // the print (or, for a words-only beat, a ruled index card)
      var box = photo ? L.pic : L.card, bw = (photo ? 2.4 : 0) * u;
      var pr = div(host, { left: px(box.x + jx), top: px(box.y + jy), width: px(box.w), height: px(box.h), zIndex: 5 + k, background: photo ? P.border : P.card, borderRadius: px(1.2 * u), boxShadow: "0 " + px(0.5 * u) + " " + px(1.6 * u) + " rgba(40,25,10,0.35)", visibility: k === 0 ? "visible" : "hidden" });
      if (k > 0) tl.set(pr, { visibility: "visible" }, t0 - 0.35);
      if (photo) {
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var iw = box.w - 2 * bw, ih = box.h - 2 * bw - (L.tall ? 0 : 0), url = null;
        try { if (img.complete && img.naturalWidth) url = fadePaint(img, iw, ih, fx, fy); } catch (e) { url = null; }
        var win = div(pr, { left: px(bw), top: px(bw), width: px(iw), height: px(ih), overflow: "hidden", borderRadius: px(1.6 * u), background: "#6b5a44" });
        var ph = div(win, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + (url || img.getAttribute("src")) + '")', backgroundSize: "cover", backgroundPosition: url ? "50% 50%" : (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (!url) ph.style.filter = "sepia(0.35) saturate(0.8) contrast(0.9) brightness(1.04)";
        ph.setAttribute("data-why", "the owner's photo as a faded 1970s print: warm, soft blacks, a white rounded border");
        tl.fromTo(ph, { scale: 1 }, { scale: 1.045, duration: tEnd - t0 + 1, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        // four black paper photo corners
        var cs = 5.2 * u;
        [[0, 0, 0], [1, 0, 90], [1, 1, 180], [0, 1, 270]].forEach(function (c) {
          var cn = div(pr, { left: px(c[0] ? box.w - cs + 0.9 * u : -0.9 * u), top: px(c[1] ? box.h - cs + 0.9 * u : -0.9 * u), width: px(cs), height: px(cs) });
          cn.innerHTML = '<svg viewBox="0 0 10 10" width="100%" height="100%"><path d="M0 0 H10 L0 10 Z" fill="' + P.corner + '" transform="rotate(' + c[2] + ' 5 5)"/><path d="M1.2 1.2 H7.4" stroke="rgba(255,255,255,0.18)" stroke-width="0.5" transform="rotate(' + c[2] + ' 5 5)"/></svg>';
        });
      } else {
        // ruled index card: blue rules, one red margin line
        var s = '<svg width="' + box.w.toFixed(0) + '" height="' + box.h.toFixed(0) + '" style="position:absolute;left:0;top:0">';
        for (var ry = box.h * 0.2; ry < box.h - 2 * u; ry += 4.4 * u) s += '<path d="M0 ' + ry.toFixed(1) + " H" + box.w.toFixed(1) + '" stroke="' + P.rule + '" stroke-width="' + (0.22 * u).toFixed(2) + '"/>';
        s += '<path d="M0 ' + (box.h * 0.13).toFixed(1) + " H" + box.w.toFixed(1) + '" stroke="' + P.margin + '" stroke-width="' + (0.3 * u).toFixed(2) + '"/></svg>';
        pr.innerHTML = s;
        pr.setAttribute("data-why", "a words-only beat: a ruled index card laid on the pile carries the line");
        tl.fromTo(pr, { rotation: rot }, { rotation: rot * 0.7, duration: tEnd - t0, ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      // laid on: it slides onto the pile from below the page edge, turning, and settles
      if (k > 0) {
        var fromX = (k % 2 ? 1 : -1) * 0.5 * W, fromY = 0.55 * H;
        tl.fromTo(pr, { x: fromX, y: fromY, rotation: rot + (k % 2 ? 14 : -14) }, { x: 0, y: 0, rotation: rot, duration: 0.6, ease: "back.out(1.1)", immediateRender: false }, t0 - 0.35);
        pr.setAttribute("data-why", (pr.getAttribute("data-why") || "") + "; every cut the next print is laid on the pile, as a page fills");
      } else gsap.set(pr, { rotation: rot });
      pile.push(pr);
      // the oldest prints leave the pile (only the last two lie under the new one)
      if (pile.length > 3) { var old = pile[pile.length - 4]; tl.set(old, { visibility: "hidden" }, t0 + 0.3); }
      // kicker: a ballpoint note with a drawn underline
      var kb = null;
      if (kick) {
        kb = div(host, { left: px(L.kick.x), top: px(L.kick.y), width: px(L.kick.w), height: px(L.kick.h), zIndex: 30 + k, color: P.ink, fontSize: px(L.tall ? 4.4 * u : 3.6 * u), lineHeight: "1", whiteSpace: "nowrap", display: "flex", alignItems: "flex-end", justifyContent: L.tall ? "center" : "flex-start", visibility: k === 0 ? "visible" : "hidden" }, "scrapkick");
        var ks = document.createElement("span"); ks.textContent = kick; ks.style.position = "relative"; kb.appendChild(ks);
        for (var z = 0; z < 12 && ks.offsetWidth > L.kick.w + 1 && parseFloat(kb.style.fontSize) > 3 * u; z++) kb.style.fontSize = px(Math.max(3 * u, parseFloat(kb.style.fontSize) * 0.9));
        if (ks.offsetWidth > L.kick.w + 1) { kb.style.whiteSpace = "normal"; kb.style.lineHeight = "1.15"; kb.style.height = "auto"; kb.style.top = px(L.kick.y + L.kick.h - 2.3 * parseFloat(kb.style.fontSize)); }
        var ul = document.createElementNS("http://www.w3.org/2000/svg", "svg"); ul.setAttribute("viewBox", "0 0 100 10"); ul.setAttribute("preserveAspectRatio", "none");
        Object.assign(ul.style, { position: "absolute", left: "-4%", width: "108%", top: "100%", height: "0.45em", overflow: "visible" });
        ul.innerHTML = '<path d="M1 6 C 25 2, 55 9, 99 4" fill="none" stroke="' + P.tape + '" stroke-width="2.4" stroke-linecap="round" pathLength="1" stroke-dasharray="1" vector-effect="non-scaling-stroke"/>';
        ks.appendChild(ul);
        var up = ul.querySelector("path"); up.style.strokeWidth = px(0.5 * u);
        tl.fromTo(up, { strokeDashoffset: k === 0 ? 0 : 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out", immediateRender: k === 0 }, k === 0 ? 0 : t0 + 0.3);
        if (k > 0) { tl.set(kb, { visibility: "visible" }, t0 + 0.15); tl.fromTo(kb, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "sine.out", immediateRender: false }, t0 + 0.15); }
        if (tNext != null) tl.to(kb, { opacity: 0, duration: 0.25, ease: "power2.in" }, tNext - 0.45);
        tl.set(kb, { visibility: "hidden" }, tNext != null ? tNext - 0.2 : lastAt);
        kb.setAttribute("data-why", "the kicker as a ballpoint note on the page, underlined by hand");
      }
      // the line: punched on label tape, one raised letter at a time
      if (line) {
        var tb = photo ? L.tape : { x: L.card.x + 0.06 * L.card.w, y: L.card.y + 0.2 * L.card.h, w: 0.88 * L.card.w, h: 0.66 * L.card.h };
        var maxRows = photo ? (L.tall ? 4 : 6) : (L.tall ? 5 : 4), minC = photo ? (L.tall ? 11 : 9) : (L.tall ? 12 : 14), maxC = photo ? (L.tall ? 22 : 18) : 22;
        var F = fit(line, minC, maxC, maxRows);
        var fs = Math.min(tb.w / (F.cols * 0.72 + 1.4), tb.h / (F.rows.length * 1.7)), cap = (L.tall ? 8 : 6.6) * u; fs = Math.min(fs, cap);
        var tg = div(host, { left: px(tb.x), top: px(tb.y), width: px(tb.w), height: px(tb.h), zIndex: 32 + k, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: L.tall || !photo ? "center" : "flex-start", gap: px(0.34 * fs), visibility: k === 0 ? "visible" : "hidden" });
        tg.setAttribute("data-why", "the line punched on embossed label tape, letter by letter; the emphasis word on a second tape colour");
        var letters = [], strips = [];
        F.rows.forEach(function (r, ri) {
          var strip = div(tg, { position: "relative", display: "flex", transform: "rotate(" + ((ri % 2 ? 1.2 : -1.4) + rot * 0.15).toFixed(2) + "deg)", marginLeft: px(L.tall || !photo ? 0 : ri * 1.2 * u), boxShadow: "0 " + px(0.18 * fs) + " " + px(0.3 * fs) + " rgba(30,15,5,0.35)" });
          strips.push({ el: strip, a: letters.length });
          // A word's own tape ends past its last letter: strips lie at an angle, and the next word's tape covered a slice of it.
          r.forEach(function (wd, wi) {
            if (wi > 0) letters.push(null);
            var seg = div(strip, { position: "relative", display: "flex", background: wd.em ? P.emTape : P.tape, padding: "0.16em " + (wi === r.length - 1 ? "0.42em" : "0.14em") + " 0.16em " + (wi === 0 ? "0.42em" : "0.22em"), fontSize: px(fs), lineHeight: "1" }, "scraptape");
            var chars = wd.w.split("");
            chars.forEach(function (ch) {
              var c = document.createElement("span"); c.textContent = ch === " " ? "\u00a0" : ch; c.className = "scrapch";
              Object.assign(c.style, { display: "inline-block", color: wd.em ? P.emLetter : P.letter, textShadow: wd.em ? "0 -0.04em 0 rgba(255,255,255,0.55), 0 0.05em 0 rgba(0,0,0,0.25)" : "0 0.05em 0 rgba(0,0,0,0.45), 0 -0.03em 0 rgba(255,255,255,0.35)" });
              seg.appendChild(c); letters.push(c);
            });
          });
        });
        // the strips can't be taller than the box: shrink until they fit
        for (var z2 = 0; z2 < 16 && (tg.scrollHeight > tb.h + 1 || Array.prototype.some.call(tg.children, function (s) { return s.offsetWidth > tb.w + 1; })); z2++) { fs *= 0.93; Array.prototype.forEach.call(tg.querySelectorAll(".scraptape"), function (s) { s.style.fontSize = px(fs); }); }
        if (k > 0) {
          tl.set(tg, { visibility: "visible" }, t0 + 0.2);
          var step = Math.min(0.035, 0.85 / Math.max(1, letters.length));
          // the tape comes out of the punch as each letter is struck: each strip is uncovered with its letters
          strips.forEach(function (sp, si) {
            var b2 = si + 1 < strips.length ? strips[si + 1].a : letters.length;
            tl.fromTo(sp.el, { clipPath: "inset(-20% 103% -40% -2%)" }, { clipPath: "inset(-20% -2% -40% -2%)", duration: Math.max(0.05, (b2 - sp.a) * step), ease: "none", immediateRender: true }, t0 + 0.3 + sp.a * step);
          });
          letters.forEach(function (c, j) { if (c) tl.fromTo(c, { scaleY: 0.55 }, { scaleY: 1, duration: 0.08, ease: "power2.out", immediateRender: true }, t0 + 0.3 + j * step); });
        }
        // peeled off at the cut
        if (tNext != null) {
          tl.to(tg.children, { y: -1.2 * u, rotation: "+=4", opacity: 0, duration: 0.26, ease: "power2.in", stagger: 0.04 }, tNext - 0.72);
          tl.set(tg, { visibility: "hidden" }, tNext - 0.3);
        } else tl.to(tg, { opacity: 0, duration: 0.3, ease: "power2.in" }, lastAt - 0.6);
      }
      if (tNext == null) tl.set(pr, { visibility: "hidden" }, lastAt);
    });
    pile.forEach(function (p) { tl.set(p, { visibility: "hidden" }, lastAt); });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseScrap = { build: build, palette: palette, tilt: tilt, rows: rows, fit: fit, layout: layout };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseScrap;
})(typeof window !== "undefined" ? window : globalThis);
