/*
 * Pulse Look part "topo" (Video styles plan run notes: "terrain map"; after the general grammar of printed topographic
 * survey sheets: contour lines at an even interval with every fifth one heavier (index contours), layer tints from low
 * to high, a neat line round the map face with a lettered grid along its edges, a north arrow and a scale bar, the title
 * in a legend box in the margin; nothing copied: no real map, survey, place, place name or coordinate; every part drawn by
 * us from the brand's colours, the owner's photos and words).
 *
 * data.lookWorld = "topo" (set by a Look's `world: "topo"`, e.g. look.contour-map). The whole video is ONE long survey
 * sheet: each photo is read ONCE as a relief (its blurred brightness = height) and printed as a contour map of itself —
 * layer tints in seven brand-tinted steps, thin contours between every step of a finer interval, heavier index contours,
 * hachure-free; the map face sits inside a neat line with letters A-F and numerals 1-6 along its edges (grid references,
 * never coordinates or figures). Each beat the contours SURVEY themselves in, ring by ring from the lowest ground to the
 * highest, while the map drifts slowly under the reader's eye; the line sits in the legend box as the sheet's title. Every
 * cut the sheet PANS along to the next map face on the same long sheet (one continuous survey). A words-only beat: the
 * legend box alone, large, on a blank gridded stretch of the sheet. Deterministic: maps painted once, timeline-driven.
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
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /** Sheet, ink, tints (low → high), legend colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b");
    var paper = mixH("#f3eedf", a, 0.04), ink = mixH("#3b2a1e", a, 0.12);
    var lowT = mixH("#dfe8d2", a, 0.06), midT = mixH("#e9d9a8", a, 0.22), highT = mixH(a, "#7a3e22", 0.25);
    var tints = []; for (var k = 0; k < 7; k++) tints.push(k < 4 ? mixH(lowT, midT, k / 3) : mixH(midT, highT, (k - 3) / 3));
    var line = mixH("#8a5a32", a, 0.35); for (var q = 0; q < 6 && con(line, tints[3]) < 2.2; q++) line = mixH(line, ink, 0.3);
    var emph = mixH(a, ink, 0.2); for (var q2 = 0; q2 < 8 && con(emph, paper) < 4.5; q2++) emph = mixH(emph, ink, 0.25);
    return { accent: a, paper: paper, ink: ink, tints: tints, line: line, index: mixH(line, ink, 0.45), grid: mixH(paper, ink, 0.16), words: ink, emph: emph, kick: emph };
  }

  /** Map face, legend box, kicker, in pixels. 9:16: the legend inside 288-1248 px above the map face. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.kick = { x: 0.08 * W, y: 0.155 * H, w: 0.84 * W, h: 0.03 * H };
      L.box = { x: 0.08 * W, y: 0.19 * H, w: 0.84 * W, h: 0.13 * H };
      L.face = { x: 0.08 * W, y: 0.36 * H, w: 0.84 * W, h: 0.52 * H };
      L.textBox = { x: 0.1 * W, y: 0.36 * H, w: 0.8 * W, h: 0.24 * H };
    } else {
      L.face = { x: 0.05 * H, y: 0.06 * H, w: 0.52 * W, h: 0.88 * H };
      L.kick = { x: 0.62 * W, y: 0.2 * H, w: 0.34 * W, h: 0.05 * H };
      L.box = { x: 0.62 * W, y: 0.27 * H, w: 0.34 * W, h: 0.42 * H };
      L.textBox = { x: 0.2 * W, y: 0.3 * H, w: 0.6 * W, h: 0.4 * H };
    }
    return L;
  }

  /** Grid reference labels along the neat line: letters across, numerals down (references, never figures). Pure. */
  function refs(nx, ny) { var a = [], b = []; for (var i = 0; i < nx; i++) a.push(String.fromCharCode(65 + i)); for (var j = 0; j < ny; j++) b.push(String(j + 1)); return { cols: a, rows: b }; }

  /** Height levels: `n` fine contours, every fifth an index contour. Pure (tests). */
  function levels(n) { var out = []; for (var k = 1; k < n; k++) out.push({ v: k / n, index: k % 5 === 0 }); return out; }

  /** Marching squares on a height grid: line segments for one level, in grid units. Pure (tests). */
  function isoSegments(hgt, gw, gh, lv) {
    var seg = [];
    for (var y = 0; y < gh - 1; y++) for (var x = 0; x < gw - 1; x++) {
      var a = hgt[y * gw + x], b = hgt[y * gw + x + 1], c = hgt[(y + 1) * gw + x + 1], d = hgt[(y + 1) * gw + x];
      var code = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0); if (code === 0 || code === 15) continue;
      var T = [x + (lv - a) / (b - a), y], Rr = [x + 1, y + (lv - b) / (c - b)], Bt = [x + (lv - d) / (c - d), y + 1], Lf = [x, y + (lv - a) / (d - a)];
      var pairs = { 1: [Lf, Bt], 2: [Bt, Rr], 3: [Lf, Rr], 4: [T, Rr], 5: [Lf, T, Bt, Rr], 6: [T, Bt], 7: [Lf, T], 8: [Lf, T], 9: [T, Bt], 10: [T, Rr, Lf, Bt], 11: [T, Rr], 12: [Lf, Rr], 13: [Bt, Rr], 14: [Lf, Bt] }[code];
      for (var p = 0; p < pairs.length; p += 2) seg.push(pairs[p][0], pairs[p][1], pairs[p + 1][0], pairs[p + 1][1]);
    }
    return seg;
  }

  /** The photo read once as a relief and printed as a contour map: returns {tint, lines} canvases at face size. */
  function mapPaint(img, w, h, fx, fy, P) {
    var gw = 190, gh = Math.max(20, Math.round((gw * h) / w)), c = document.createElement("canvas"); c.width = gw; c.height = gh; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(gw / iw, gh / ih), sw = gw / k, sh = gh / k;
    x.filter = "blur(1.1px)"; x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, gw, gh); x.filter = "none";
    var d = x.getImageData(0, 0, gw, gh).data, hgt = new Float32Array(gw * gh), lo = 1, hi = 0;
    for (var i = 0; i < gw * gh; i++) { var v = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255; hgt[i] = v; }
    var sorted = Array.prototype.slice.call(hgt).sort(); lo = sorted[Math.floor(sorted.length * 0.02)]; hi = sorted[Math.floor(sorted.length * 0.98)];
    for (var j = 0; j < hgt.length; j++) hgt[j] = clamp((hgt[j] - lo) / Math.max(0.05, hi - lo), 0, 1);
    var sc = w / (gw - 1), sy = h / (gh - 1);
    // layer tints: seven steps, upscaled smooth then posterised
    var T = document.createElement("canvas"); T.width = Math.round(w); T.height = Math.round(h); var tx = T.getContext("2d");
    var small = document.createElement("canvas"); small.width = gw; small.height = gh; var sx = small.getContext("2d"), sd = sx.createImageData(gw, gh);
    for (var q = 0; q < gw * gh; q++) { var g = Math.round(hgt[q] * 255); sd.data[q * 4] = g; sd.data[q * 4 + 1] = g; sd.data[q * 4 + 2] = g; sd.data[q * 4 + 3] = 255; }
    sx.putImageData(sd, 0, 0); tx.imageSmoothingEnabled = true; tx.drawImage(small, 0, 0, T.width, T.height);
    var td = tx.getImageData(0, 0, T.width, T.height), tints = P.tints.map(rgb);
    for (var m = 0; m < T.width * T.height; m++) { var lvl = Math.min(6, Math.floor((td.data[m * 4] / 256) * 7)), cc = tints[lvl]; td.data[m * 4] = cc[0]; td.data[m * 4 + 1] = cc[1]; td.data[m * 4 + 2] = cc[2]; }
    tx.putImageData(td, 0, 0);
    // contours: 35 fine levels, every fifth heavier; also returned grouped by height for the ring-by-ring survey
    var groups = [];
    levels(35).forEach(function (lv) { var s = isoSegments(hgt, gw, gh, lv.v); groups.push({ v: lv.v, index: lv.index, seg: s }); });
    return { tint: T, groups: groups, sc: sc, sy: sy };
  }

  function strokeGroups(cv, M, P, u, upto) {
    var x = cv.getContext("2d"); x.lineCap = "round";
    M.groups.forEach(function (g) {
      if (g.v > upto) return;
      x.strokeStyle = g.index ? P.index : P.line; x.lineWidth = g.index ? 0.34 * u : 0.14 * u; x.beginPath();
      for (var i = 0; i < g.seg.length; i += 4) { x.moveTo(g.seg[i] * M.sc, g.seg[i + 1] * M.sy); x.lineTo(g.seg[i + 2] * M.sc, g.seg[i + 3] * M.sy); }
      x.stroke();
    });
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.paper }, "topox");
    host.setAttribute("data-why", "the whole video one long survey sheet: each photo printed as a contour map of itself, the sheet panning from face to face");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // the long sheet: one panel a beat, side by side; the camera pans along it
    var sheet = div(host, { left: 0, top: 0, width: px(W * Math.max(1, n)), height: px(H), zIndex: 1, backgroundColor: P.paper, backgroundImage: "linear-gradient(" + P.grid + " 1px, transparent 1px), linear-gradient(90deg, " + P.grid + " 1px, transparent 1px)", backgroundSize: px(8 * u) + " " + px(8 * u) });
    var grain = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 2, pointerEvents: "none", opacity: 0.18, background: "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.6), rgba(0,0,0,0) 60%), radial-gradient(circle at 80% 90%, rgba(80,50,20,0.25), rgba(0,0,0,0) 55%)" });
    grain.setAttribute("data-why", "a soft light falling across the sheet on the table: one window, upper left");
    var F = L.face, rf = refs(6, 6);
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start, tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var pane = div(sheet, { left: px(k * W), top: 0, width: px(W), height: px(H) });
      if (photo) {
        // neat line, grid letters, north arrow, scale bar
        var nl = div(pane, { left: px(F.x - 1.2 * u), top: px(F.y - 1.2 * u), width: px(F.w + 2.4 * u), height: px(F.h + 2.4 * u), border: px(0.45 * u) + " solid " + P.ink, boxSizing: "border-box" });
        nl.setAttribute("data-why", "the neat line and lettered grid of a survey sheet frame the map face");
        rf.cols.forEach(function (c, j) { var lb = div(pane, { left: px(F.x + ((j + 0.5) / 6) * F.w - 2 * u), top: px(F.y - 4.4 * u), width: px(4 * u), textAlign: "center", color: P.ink, fontSize: px(2.8 * u) }, "toporef"); lb.textContent = c; });
        rf.rows.forEach(function (r, j) { var lb = div(pane, { left: px(F.x - 4.6 * u), top: px(F.y + ((j + 0.5) / 6) * F.h - 1.6 * u), width: px(3 * u), textAlign: "center", color: P.ink, fontSize: px(2.8 * u) }, "toporef"); lb.textContent = r; });
        var face = div(pane, { left: px(F.x), top: px(F.y), width: px(F.w), height: px(F.h), overflow: "hidden", background: P.tints[0] });
        var drift = div(face, { left: px(-0.03 * F.w), top: px(-0.03 * F.h), width: px(1.06 * F.w), height: px(1.06 * F.h) });
        var tint = document.createElement("canvas"), lines = document.createElement("canvas");
        [tint, lines].forEach(function (cv) { cv.width = Math.round(1.06 * F.w); cv.height = Math.round(1.06 * F.h); Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }); drift.appendChild(cv); });
        var grd = div(face, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: "linear-gradient(90deg, rgba(0,0,0,0) calc(100% - 1px), " + P.index + " 0), linear-gradient(rgba(0,0,0,0) calc(100% - 1px), " + P.index + " 0)", backgroundSize: (100 / 6).toFixed(3) + "% " + (100 / 6).toFixed(3) + "%", opacity: 0.35 });
        grd.setAttribute("data-why", "the reference grid over the map, so A1-F6 name every square");
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var survey = { v: k === 0 ? 1 : 0 }, M = null, drawn = -1;
        var redraw = function () { if (!M) return; var steps = Math.round(survey.v * 35); if (steps === drawn) return; drawn = steps; lines.getContext("2d").clearRect(0, 0, lines.width, lines.height); strokeGroups(lines, M, P, u, steps / 35 + 1e-6); };
        (function () { var go = function () { try { M = mapPaint(img, lines.width, lines.height, fx, fy, P); tint.getContext("2d").drawImage(M.tint, 0, 0); drawn = -1; redraw(); } catch (e) { /* stays a blank face */ } }; if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true }); })();
        // the survey: contours drawn in ring by ring from the lowest ground to the highest (stepped, a level at a time)
        if (k > 0) tl.fromTo(survey, { v: 0 }, { v: 1, duration: Math.min(1.6, 0.45 * (tEnd - t0)), ease: "power1.out", immediateRender: false, onUpdate: redraw }, t0 + 0.05);
        tl.fromTo(tint, { opacity: k === 0 ? 1 : 0 }, { opacity: 1, duration: 0.6, ease: "sine.out", immediateRender: k === 0 }, k === 0 ? 0 : t0);
        drift.setAttribute("data-why", "the map drifts slowly toward the focus point, as a reader's eye follows the contours in to the subject");
        tl.fromTo(drift, { x: 0, y: 0, scale: 1 }, { x: (0.5 - fx) * 0.04 * F.w, y: (0.5 - fy) * 0.04 * F.h, scale: 1.035, duration: tEnd - t0 + 0.6, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        // north arrow and a scale bar without figures
        var na = div(pane, { left: px(F.x + F.w - 7 * u), top: px(F.y + 1.5 * u), width: px(5 * u), height: px(7 * u), zIndex: 3 });
        na.innerHTML = '<svg viewBox="0 0 50 60" width="100%" height="100%"><path d="M25 4 L38 56 L25 46 L12 56 Z" fill="' + P.ink + '"/><path d="M25 4 L25 46 L12 56 Z" fill="' + P.paper + '" stroke="' + P.ink + '" stroke-width="2"/></svg>';
        var nn = div(pane, { left: px(F.x + F.w - 7 * u), top: px(F.y + 8.6 * u), width: px(5 * u), textAlign: "center", color: P.ink, fontSize: px(2.8 * u), zIndex: 3 }, "toporef"); nn.textContent = "N";
        var bar = div(pane, { left: px(F.x + 1.6 * u), top: px(F.y + F.h - 3.4 * u), width: px(18 * u), height: px(1.2 * u), zIndex: 3, border: px(0.25 * u) + " solid " + P.ink, background: "repeating-linear-gradient(90deg, " + P.ink + " 0 25%, " + P.paper + " 25% 50%)" });
        bar.setAttribute("data-why", "a scale bar without figures: the map's grammar, never invented numbers");
      }
      // the legend box: the sheet's title is the line
      var wr = photo ? L.box : L.textBox;
      var wl = div(pane, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 4 }), kb = null, tx = null, lg = null;
      if (kick) { kb = div(wl, { left: px(L.kick.x), top: px(photo ? L.kick.y : wr.y - 5 * u), width: px(L.kick.w), height: px(L.kick.h), display: "flex", alignItems: "center", color: P.kick, fontSize: px(Math.max(30, Math.min(L.kick.h * 0.72, 3.2 * u))) }, "topokick"); kb.textContent = kick; for (var n2 = 0; n2 < 12 && kb.scrollWidth > L.kick.w + 1; n2++) kb.style.fontSize = px(Math.max(30, parseFloat(kb.style.fontSize) * 0.9)); }
      if (line) {
        lg = div(wl, { left: px(wr.x), top: px(wr.y), width: px(wr.w), boxSizing: "border-box", padding: px(1.8 * u) + " " + px(2.2 * u), background: P.paper, border: px(0.45 * u) + " solid " + P.ink, outline: px(0.18 * u) + " solid " + P.ink, outlineOffset: px(0.7 * u) });
        lg.setAttribute("data-why", "the line set as the sheet's title in the legend box, the margin a survey sheet keeps for it");
        tx = div(lg, { position: "relative", color: P.words }, "topoline");
        var fs = (photo ? (L.tall ? 6.8 : 5.4) : (L.tall ? 8.4 : 7)) * u; tx.style.fontSize = px(fs);
        line.split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, fontStyle: "italic", whiteSpace: "nowrap" }); tx.appendChild(s2); } else tx.appendChild(document.createTextNode(seg)); });
        for (var t3 = 0; t3 < 18 && (lg.offsetHeight > wr.h || tx.scrollWidth > wr.w - 4.4 * u) && fs > 3.2 * u; t3++) { fs *= 0.92; tx.style.fontSize = px(fs); }
      }
      [kb, lg].forEach(function (w, j) { if (!w) return; if (k > 0) tl.fromTo(w, { opacity: 0, y: 1.5 * u }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", immediateRender: false }, t0 + 0.2 + j * 0.1); });
      if (!photo) { var cross = div(pane, { left: px(wr.x + wr.w / 2 - 7 * u), top: px(wr.y + wr.h + 4 * u), width: px(14 * u), height: px(14 * u), opacity: 0.7 });
        cross.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="44" fill="none" stroke="' + P.index + '" stroke-width="2.4" stroke-dasharray="9 7"/><circle cx="50" cy="50" r="30" fill="none" stroke="' + P.line + '" stroke-width="1.4"/><path d="M50 0 V100 M0 50 H100" stroke="' + P.index + '" stroke-width="1.6"/><path d="M50 14 L56 30 L44 30 Z" fill="' + P.accent + '"/></svg>'; tl.fromTo(cross, { rotation: 0, scale: 0.85 }, { rotation: 70, scale: 1.15, duration: tEnd - t0, ease: "none", immediateRender: k === 0 }, t0);
        tl.to(sheet, { x: -k * W - 0.05 * W, duration: Math.max(0.5, tEnd - t0 - 0.4), ease: "sine.inOut", immediateRender: false }, t0 + 0.35); cross.setAttribute("data-why", "a survey mark on the blank stretch of sheet, turning slowly so the held words never freeze"); }
      // every cut: the sheet pans along to the next map face
      if (tNext == null) tl.set(pane, { visibility: "hidden" }, lastAt);
      if (tNext != null) tl.to(sheet, { x: -(k + 1) * W, duration: 0.7, ease: "power3.inOut", immediateRender: false }, tNext - 0.35);
    });
  }

  G.PulseTopo = { build: build, palette: palette, layout: layout, levels: levels, isoSegments: isoSegments, refs: refs };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseTopo;
})(typeof window !== "undefined" ? window : globalThis);
