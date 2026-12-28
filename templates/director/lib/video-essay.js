/*
 * Pulse Look part "essay" (Video styles plan §3, Look 8 "Video-essay collage": one sans-serif, paper ground,
 * map / chart / annotation inserts, circled details).
 *
 * data.lookWorld = "essay" (set by a Look's `world: "essay"`, e.g. look.video-essay). The whole video plays in #fx (z 6)
 * as one frame per beat on a sheet of brand-tinted paper with a faint printed grid (no grain, no shader). Hard cuts:
 * each frame arrives already composed with a short 0.32 s push (scale 1.05 -> 1), then the annotations draw on, in
 * reading order:
 *   - photo beat: the photo as a print with a white border, tilted <= 2 deg, a crisp offset shadow; the line above it
 *     in ONE sans-serif (the brand's body font at 800, dark ink on the paper); a hand-drawn accent loop drawn round
 *     the focus point (stroke-dashoffset, 0.55 s) and, on every second photo beat, a magnifier: a round 2.2x detail of
 *     the focus point pops out beside the print on a drawn leader line (the "circled detail" insert);
 *   - chart beat (beat.chart, owner numbers only: E8 contract): bars / compare grow left to right in reading order,
 *     a line chart draws on, a count shows its figure as written; ONE annotation: the loop round the highlighted item;
 *     the source line small under the chart;
 *   - map beat (beat.map, places named in the material, no coordinates yet): a schematic, never a real map — named
 *     stops on a dashed route drawn in travel order (route), or one circled pin (pin / area); the source line if given;
 *   - statement: the line large on the paper.
 * The emphasis word (*word*) gets a marker band in the accent swept behind it (scaleX 0 -> 1, 0.3 s). Words: only
 * the owner's (kicker, line, chart and map texts from the spec). Deterministic: no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /** Paper and ink from the brand: the paper is the brand's light colour softened toward white, the ink its dark one. Pure. */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#e4572e");
    var light = lum(g) > lum(k) ? g : k, dark = light === g ? k : g;
    return { paper: mix(light, "#ffffff", 0.35), grid: mix(dark, light, 0.86), ink: dark, accent: a, soft: mix(dark, light, 0.45) };
  }

  /** A hand-drawn loop round (cx, cy) with radii rx, ry: one path, slightly open and overlapping, seeded by k. Pure. */
  function loop(cx, cy, rx, ry, k) {
    var s = (k * 9301 + 49297) % 233280 / 233280;
    var pts = [], n = 28, a0 = -1.9 + s * 0.6;
    for (var j = 0; j <= n; j++) {
      var a = a0 + (j / n) * Math.PI * 2.18;
      var w = 1 + 0.05 * Math.sin(a * 3 + s * 6) + 0.06 * (j / n);
      pts.push([cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w]);
    }
    return "M" + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L");
  }

  /** Layout of a frame: the type box and the print box. Pure (tests). */
  function layout(W, H, kind) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (kind === "statement") return { type: { x: 9 * u, y: wide ? 0.24 * H : 0.3 * H, w: W - 18 * u, h: wide ? 0.5 * H : 0.36 * H }, art: null };
    if (wide) return { type: { x: 7 * u, y: 0.07 * H, w: W - 14 * u, h: 0.25 * H }, art: { x: 12 * u, y: 0.36 * H, w: W - 24 * u, h: 0.56 * H } };
    // 9:16: words from 15.5% (298 px of 1920), the art under them, ending at 64% (1229 px) inside the 288-1248 band.
    return { type: { x: 8 * u, y: 0.155 * H, w: W - 16 * u, h: 0.18 * H }, art: { x: 7 * u, y: 0.35 * H, w: W - 14 * u, h: 0.29 * H } };
  }

  /** Bar geometry in reading order: values scaled to the tallest, equal gaps. Pure. */
  function bars(items, w, h) {
    var n = items.length, max = 0;
    items.forEach(function (it) { max = Math.max(max, Math.abs(Number(it.value) || 0)); });
    var gap = w * 0.08, bw = (w - gap * (n + 1)) / Math.max(1, n);
    return items.map(function (it, j) { var v = Math.abs(Number(it.value) || 0); var bh = max ? (v / max) * h : 0; return { x: gap + j * (bw + gap), w: bw, h: bh, y: h - bh }; });
  }

  /**
   * One part of a lineup (chart.scale, S54): a row per thing, its name at the left, its bar from `from` (else nothing) to
   * its value, every part of the lineup drawn to the same scale. Lengths are shares of the bar's own track. Pure.
   */
  function rows(items, scale, h) {
    var n = Math.max(1, items.length), rh = Math.min(h / n, h / 3), top = (h - rh * n) / 2;
    return items.map(function (it, j) {
      var v = Math.max(0, Math.min(scale, Number(it.value) || 0)), f = Math.max(0, Math.min(v, Number(it.from) || 0));
      return { y: top + j * rh, h: rh, x: f / scale, w: (v - f) / scale };
    });
  }

  /** The letters of the longest figure on any part of the lineup. Pure. */
  function figureLetters(beats) {
    return Math.max.apply(null, [3].concat.apply([3], beats.map(function (b) {
      return b && b.chart && Number(b.chart.scale) > 0 && Array.isArray(b.chart.items) ? b.chart.items.map(function (it) { return String((it && it.text) || "").length; }) : [];
    })));
  }

  function words(text, emCls) {
    return String(text || "").split(/\s+/).filter(Boolean).map(function (w) {
      var e = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
      if (e) return '<span class="esw"><span class="esmark ' + emCls + '"></span><span class="esem">' + esc(e[1]) + "</span>" + esc(e[2]) + "</span>";
      return '<span class="esw">' + esc(w) + "</span>";
    }).join(" ");
  }

  /** Whether voice captions run during a beat. Pure (tests). */
  function spokenAt(S, data, from, to) {
    return data.captions !== false && ((S.audio && S.audio.groups) || []).some(function (g) { return g.start < to && g.end > from; });
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el, data = o.data || {};
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var P = palette(S.brand || {});
    var NS = "http://www.w3.org/2000/svg";
    var host = document.createElement("div");
    host.className = "essayfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: P.paper, color: P.ink });
    el("fx").appendChild(host);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line && !b.chart && !b.map) return;
      shown.push(i);
    });
    var photoCount = 0;
    shown.forEach(function (i, k) {
      var b = B[i];
      var chart = b.chart && Array.isArray(b.chart.items) && b.chart.items.length ? b.chart : null;
      var map = !chart && b.map && Array.isArray(b.map.places) && b.map.places.length ? b.map : null;
      var photo = !chart && !map && isPhoto(i);
      var kind = chart ? "chart" : map ? "map" : photo ? "photo" : "statement";
      var L = layout(W, H, kind);
      var fr = document.createElement("div");
      fr.className = "esframe";
      Object.assign(fr.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, backgroundColor: P.paper,
        backgroundImage: "linear-gradient(" + P.grid + " 1px, transparent 1px), linear-gradient(90deg, " + P.grid + " 1px, transparent 1px)",
        backgroundSize: px(6 * u) + " " + px(6 * u), transformOrigin: "50% 45%" });
      host.appendChild(fr);
      var tIn = k === 0 ? 0 : b.start;
      var nx = shown[k + 1];
      var tOut = nx !== undefined ? B[nx].start : (o.endAt != null ? o.endAt : b.start + b.seconds);
      var draws = [];
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("width", W); svg.setAttribute("height", H);
      Object.assign(svg.style, { position: "absolute", left: 0, top: 0, zIndex: 4, overflow: "visible" });
      var addPath = function (d, stroke, sw, dash) {
        var p = document.createElementNS(NS, "path");
        p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", stroke); p.setAttribute("stroke-width", sw);
        p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
        svg.appendChild(p);
        return { p: p, dash: dash };
      };
      // Words: kicker + line, one sans-serif.
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var tb = document.createElement("div");
      tb.className = "estype";
      Object.assign(tb.style, { position: "absolute", left: px(L.type.x), top: px(L.type.y), width: px(L.type.w), zIndex: 5 });
      if (kick) { var kd = document.createElement("div"); kd.className = "eskick"; kd.textContent = kick; kd.style.fontSize = px((wide ? 2.7 : 3) * u); kd.style.color = P.accent; tb.appendChild(kd); }
      var hd = document.createElement("div");
      hd.className = "eshead";
      hd.innerHTML = words(line, "");
      tb.appendChild(hd);
      fr.appendChild(tb);
      var cap = (kind === "statement" ? (wide ? 10 : 13) : (wide ? 7.4 : 9.4)) * u;
      var letters = Math.max(4, line.replace(/\*/g, "").length);
      var rowsWanted = kind === "statement" ? 3 : 2;
      var fs = Math.min(cap, (L.type.w * rowsWanted) / (letters * 0.56));
      hd.style.fontSize = px(Math.max(4.6 * u, fs));
      for (var guard = 0; guard < 8 && tb.offsetHeight > L.type.h && fs > 4.6 * u; guard++) { fs *= 0.9; hd.style.fontSize = px(fs); }
      // A long word stays in the frame (lib/sheet-fit.js).
      window.PulseSheetFit.words(hd, hd.querySelectorAll(".esw"), L.type.w);
      if (kind === "statement") tb.style.top = px(L.type.y + Math.max(0, (L.type.h - tb.offsetHeight) / 2));
      Array.prototype.forEach.call(hd.querySelectorAll(".esmark"), function (m) { m.style.background = mix(P.accent, "#ffffff", 0.45); /* audit 24: the full accent under dark words read about 2.7:1 on a deep red */ draws.push({ mark: m }); });
      var A = L.art;
      if (kind === "photo") {
        photoCount++;
        var tilt = (k % 2 ? 1.6 : -1.4);
        var pr = document.createElement("div");
        pr.className = "esprint";
        var bw = 1.3 * u;
        Object.assign(pr.style, { position: "absolute", left: px(A.x), top: px(A.y), width: px(A.w), height: px(A.h), background: "#fbfaf6", padding: px(bw), boxSizing: "border-box", transform: "rotate(" + tilt + "deg)", boxShadow: px(1.1 * u) + " " + px(1.4 * u) + " 0 " + mix(P.ink, P.ink, 0).replace("rgb", "rgba").replace(")", ", 0.22)"), zIndex: 2 });
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var src = el("bi" + i).getAttribute("src");
        var pic = document.createElement("div");
        Object.assign(pic.style, { width: "100%", height: "100%", backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        pr.appendChild(pic);
        fr.appendChild(pr);
        // Focus point in frame pixels (cover maths on the inner box), approximately: the print's own centre-weighted spot.
        var img = el("bi" + i), iw = img.naturalWidth || 1200, ih = img.naturalHeight || 900;
        var bxw = A.w - 2 * bw, bxh = A.h - 2 * bw, kc = Math.max(bxw / iw, bxh / ih);
        var cx = A.x + bw + (bxw - iw * kc) * fx + fx * iw * kc, cy = A.y + bw + (bxh - ih * kc) * fy + fy * ih * kc;
        cx = Math.min(A.x + A.w * 0.8, Math.max(A.x + A.w * 0.2, cx)); cy = Math.min(A.y + A.h * 0.8, Math.max(A.y + A.h * 0.2, cy));
        var rr = Math.min(A.w, A.h) * 0.2;
        draws.push(addPath(loop(cx, cy, rr * 1.25, rr, k + 1), P.accent, 0.9 * u));
        if (photoCount % 2 === 0) {
          // The magnifier insert: a round 2.2x detail of the focus point beside the print, on a leader line.
          var R = (wide ? 11 : 13) * u, mx = cx < W / 2 ? Math.min(W - R - 4 * u, cx + rr * 1.6 + R) : Math.max(R + 4 * u, cx - rr * 1.6 - R);
          var my = Math.min(A.y + A.h + R * 0.25, H * (wide ? 0.82 : 0.62)), Z = 2.2;
          // With a voice the captions run along the print's lower edge: the magnifier hangs under them, or in a square or
          // wide frame, with no page left below, on the print's upper part.
          if (spokenAt(S, data, tIn, tOut)) my = wide ? A.y + R * 0.8 : H * 0.65 + 2.5 * u + R;
          draws.push(addPath("M" + (cx + (mx > cx ? rr * 1.2 : -rr * 1.2)).toFixed(1) + " " + cy.toFixed(1) + " L" + (mx + (mx > cx ? -R : R)).toFixed(1) + " " + my.toFixed(1), P.ink, 0.45 * u));
          var mg = document.createElement("div");
          mg.className = "esmag";
          Object.assign(mg.style, { position: "absolute", left: px(mx - R), top: px(my - R), width: px(2 * R), height: px(2 * R), borderRadius: "50%", overflow: "hidden", border: px(0.9 * u) + " solid " + P.ink, background: "#fff", zIndex: 6, boxShadow: px(0.8 * u) + " " + px(1 * u) + " 0 rgba(0,0,0,0.2)" });
          var mp = document.createElement("div");
          var bgw = iw * kc * Z, bgh = ih * kc * Z, offx = (cx - (A.x + bw + (bxw - iw * kc) * fx)) * Z, offy = (cy - (A.y + bw + (bxh - ih * kc) * fy)) * Z;
          Object.assign(mp.style, { position: "absolute", left: px(R - offx), top: px(R - offy), width: px(bgw), height: px(bgh), backgroundImage: 'url("' + src + '")', backgroundSize: "100% 100%" });
          if (o.paint) o.paint(mp);
          mg.appendChild(mp);
          fr.appendChild(mg);
          draws.push({ pop: mg });
        }
        gsap.set(pic, { scale: 1.05, transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        tl.to(pic, { scale: 1, duration: Math.max(0.6, tOut - tIn), ease: "sine.out" }, tIn);
      } else if (kind === "chart") {
        var items = chart.items.slice(0, chart.kind === "compare" ? 2 : chart.kind === "count" ? 1 : chart.kind === "line" ? 8 : 6);
        var cw = A.w, ch = A.h * 0.66, ox = A.x, oy = A.y + A.h * 0.12;
        var hi = Number.isInteger(chart.highlight) ? chart.highlight : -1;
        var lineup = chart.kind === "bars" && Number(chart.scale) > 0;
        var base = lineup ? null : addPath("M" + ox.toFixed(1) + " " + (oy + ch).toFixed(1) + " L" + (ox + cw).toFixed(1) + " " + (oy + ch).toFixed(1), P.ink, 0.5 * u);
        if (base) draws.push(base);
        if (lineup) {
          // The rows take the print box down to the line that says where the numbers come from.
          ch = A.h - 5.6 * u; oy = A.y;
          var many = items.length > 4, ff = (many ? 3.4 : 4) * u, nf = (many ? 2.9 : 3.3) * u;
          // Room for the longest figure of the whole lineup, so the track is as long on every part and one bar can be held against another.
          var figW = figureLetters(B) * 4 * u * 0.6 + 1.6 * u;
          var nameW = cw * (wide ? 0.27 : 0.34), track = cw - nameW - 2 * u - figW, tx0 = ox + nameW + 2 * u;
          rows(items, Number(chart.scale), ch).forEach(function (r, j) {
            var thick = Math.min(r.h * 0.5, 5.4 * u);
            var name = document.createElement("div"); name.className = "eslabel"; name.textContent = String(items[j].label || "");
            Object.assign(name.style, { position: "absolute", left: px(ox), top: px(oy + r.y), width: px(nameW), height: px(r.h), display: "flex", alignItems: "center", justifyContent: "flex-end", textAlign: "right", lineHeight: "1.08", fontSize: px(nf) });
            fr.appendChild(name);
            var bar = document.createElement("div");
            Object.assign(bar.style, { position: "absolute", left: px(tx0 + r.x * track), top: px(oy + r.y + (r.h - thick) / 2), width: px(Math.max(0.8 * u, r.w * track)), height: px(thick), background: j === hi ? P.accent : P.ink, transformOrigin: "0% 50%", zIndex: 3 });
            fr.appendChild(bar);
            var fg = document.createElement("div"); fg.className = "esfig"; fg.textContent = String(items[j].text || "");
            Object.assign(fg.style, { position: "absolute", left: px(tx0 + (r.x + r.w) * track + 1.4 * u), top: px(oy + r.y), height: px(r.h), display: "flex", alignItems: "center", whiteSpace: "nowrap", fontSize: px(ff), zIndex: 5 });
            fr.appendChild(fg);
            draws.push({ bar: bar, fig: fg, across: true });
          });
          // Which part of the range this is: one short mark a part, this one in the accent.
          for (var part = 0, parts = Math.min(5, Number(chart.of) || 0); part < parts; part++) {
            var mk = document.createElement("div");
            Object.assign(mk.style, { position: "absolute", left: px(ox + cw - (parts - part) * 7 * u + 1 * u), top: px(oy + A.h - 2.6 * u), width: px(6 * u), height: px(0.8 * u), background: part === chart.n - 1 ? P.accent : P.soft, zIndex: 3 });
            fr.appendChild(mk);
          }
        } else if (chart.kind === "count") {
          var big = document.createElement("div");
          big.className = "esbig";
          big.textContent = String(items[0].text || "");
          Object.assign(big.style, { position: "absolute", left: px(ox), top: px(oy + ch * 0.12), width: px(cw), textAlign: "center", fontSize: px((wide ? 16 : 19) * u), zIndex: 5 });
          fr.appendChild(big);
          var lb = document.createElement("div"); lb.className = "eslabel"; lb.textContent = String(items[0].label || "");
          Object.assign(lb.style, { position: "absolute", left: px(ox), top: px(oy + ch + 2 * u), width: px(cw), textAlign: "center", fontSize: px(3.6 * u) }); fr.appendChild(lb);
          draws.push({ pop: big });
          draws.push(addPath(loop(ox + cw / 2, oy + ch * 0.45, cw * 0.36, ch * 0.32, k + 3), P.accent, 0.9 * u));
        } else if (chart.kind === "line") {
          var n = items.length, max = 0, min = Infinity;
          items.forEach(function (it) { max = Math.max(max, Number(it.value) || 0); min = Math.min(min, Number(it.value) || 0); });
          var span = max - Math.min(0, min) || 1;
          var pts = items.map(function (it, j) { return [ox + cw * (0.06 + 0.88 * j / Math.max(1, n - 1)), oy + ch - ((Number(it.value) || 0) - Math.min(0, min)) / span * ch * 0.92]; });
          draws.push(addPath("M" + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L"), P.ink, 0.8 * u));
          pts.forEach(function (p, j) {
            var t = document.createElement("div"); t.className = "eslabel"; t.textContent = String(items[j].label || "");
            Object.assign(t.style, { position: "absolute", left: px(p[0] - 8 * u), top: px(oy + ch + 1.6 * u), width: px(16 * u), textAlign: "center", fontSize: px(2.8 * u) }); fr.appendChild(t);
          });
          var hj = hi >= 0 && hi < n ? hi : n - 1;
          var ht = document.createElement("div"); ht.className = "esfig"; ht.textContent = String(items[hj].text || "");
          Object.assign(ht.style, { position: "absolute", left: px(pts[hj][0] - 12 * u), top: px(pts[hj][1] - 9 * u), width: px(24 * u), textAlign: "center", fontSize: px(4.4 * u), zIndex: 5 }); fr.appendChild(ht);
          draws.push({ pop: ht });
          draws.push(addPath(loop(pts[hj][0], pts[hj][1], 4.2 * u, 3.6 * u, k + 5), P.accent, 0.8 * u));
        } else {
          var gb = bars(items, cw, ch * 0.86);
          var hj2 = hi >= 0 && hi < items.length ? hi : -1;
          gb.forEach(function (g, j) {
            var bar = document.createElement("div");
            Object.assign(bar.style, { position: "absolute", left: px(ox + g.x), top: px(oy + ch - g.h), width: px(g.w), height: px(Math.max(1, g.h)), background: j === hj2 ? P.accent : P.ink, transformOrigin: "50% 100%", zIndex: 3 });
            fr.appendChild(bar);
            var fg = document.createElement("div"); fg.className = "esfig"; fg.textContent = String(items[j].text || "");
            Object.assign(fg.style, { position: "absolute", left: px(ox + g.x - 4 * u), top: px(oy + ch - g.h - 6.4 * u), width: px(g.w + 8 * u), textAlign: "center", fontSize: px((items.length > 4 ? 3.4 : 4.4) * u), zIndex: 5 });
            fr.appendChild(fg);
            var lb2 = document.createElement("div"); lb2.className = "eslabel"; lb2.textContent = String(items[j].label || "");
            Object.assign(lb2.style, { position: "absolute", left: px(ox + g.x - 3 * u), top: px(oy + ch + 1.4 * u), width: px(g.w + 6 * u), textAlign: "center", fontSize: px((items.length > 4 ? 2.6 : 3.2) * u) });
            fr.appendChild(lb2);
            draws.push({ bar: bar, fig: fg });
          });
          if (hj2 >= 0) { var g2 = gb[hj2]; draws.push(addPath(loop(ox + g2.x + g2.w / 2, oy + ch - g2.h - 3.2 * u, g2.w * 0.62, 5 * u, k + 7), P.accent, 0.8 * u)); }
        }
        if (chart.source) {
          var so = document.createElement("div"); so.className = "essource"; so.textContent = String(chart.source);
          Object.assign(so.style, { position: "absolute", left: px(ox), top: px(lineup ? oy + A.h - 4 * u : oy + ch + (chart.kind === "count" ? 8.4 : 6.4) * u), width: px(lineup ? cw - 7 * u * (Number(chart.of) || 0) - 2 * u : cw), fontSize: px((lineup ? 2.7 : 2.4) * u), color: P.soft }); fr.appendChild(so);
        }
      } else if (kind === "map") {
        var places = map.places.slice(0, map.kind === "route" ? 5 : 1).map(String);
        var m = places.length, sp = [];
        for (var j = 0; j < m; j++) {
          var tx = m === 1 ? 0.5 : 0.1 + 0.8 * j / (m - 1);
          var ty = m === 1 ? 0.45 : 0.3 + 0.36 * ((j % 2) ? 1 : 0) + 0.06 * Math.sin(j * 1.7);
          sp.push([A.x + A.w * tx, A.y + A.h * ty]);
        }
        // Schematic only: a few soft blocks of "land" drawn as a faint rounded patch behind the stops.
        var land = document.createElement("div");
        Object.assign(land.style, { position: "absolute", left: px(A.x - 2 * u), top: px(A.y), width: px(A.w + 4 * u), height: px(A.h), borderRadius: px(6 * u), background: mix(P.ink, P.ink, 0).replace("rgb", "rgba").replace(")", ", 0.06)"), zIndex: 1 });
        fr.appendChild(land);
        if (m > 1) {
          var d = "M" + sp.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L");
          draws.push(addPath(d, P.ink, 0.7 * u));
        } else {
          draws.push(addPath(loop(sp[0][0], sp[0][1], 14 * u, 10 * u, k + 9), P.accent, 0.9 * u));
        }
        sp.forEach(function (p, j) {
          var dot = document.createElement("div");
          Object.assign(dot.style, { position: "absolute", left: px(p[0] - 1.8 * u), top: px(p[1] - 1.8 * u), width: px(3.6 * u), height: px(3.6 * u), borderRadius: "50%", background: j === m - 1 ? P.accent : P.ink, border: px(0.6 * u) + " solid " + P.paper, zIndex: 5 });
          fr.appendChild(dot);
          var nm = document.createElement("div"); nm.className = "esplace"; nm.textContent = places[j];
          var above = m > 1 && j % 2 === 1 ? false : true;
          Object.assign(nm.style, { position: "absolute", left: px(p[0] - 15 * u), top: px(p[1] + (above ? -8.2 * u : 3 * u)), width: px(30 * u), textAlign: "center", fontSize: px((m > 3 ? 3 : 3.8) * u), zIndex: 5 });
          fr.appendChild(nm);
          draws.push({ pop: dot, pin: nm });
        });
        if (map.source) {
          var ms = document.createElement("div"); ms.className = "essource"; ms.textContent = String(map.source);
          Object.assign(ms.style, { position: "absolute", left: px(A.x), top: px(A.y + A.h + 1.6 * u), width: px(A.w), fontSize: px(2.4 * u), color: P.soft }); fr.appendChild(ms);
        }
      }
      fr.appendChild(svg);
      // Paths: measured once, drawn on by dashoffset.
      draws.forEach(function (dr) { if (dr.p) { var Lp = dr.p.getTotalLength(); dr.p.setAttribute("stroke-dasharray", Lp.toFixed(1) + " " + (Lp + 2).toFixed(1)); dr.p.setAttribute("stroke-dashoffset", Lp.toFixed(1)); dr.len = Lp; } });
      // Timing: hard cut in (a short push), the annotations in reading order, out on the next frame's cut.
      gsap.set(fr, { opacity: k === 0 ? 1 : 0, scale: k === 0 ? 1 : 1.05 });
      if (k > 0) { tl.set(fr, { opacity: 1 }, tIn); tl.to(fr, { scale: 1, duration: 0.32, ease: "power3.out" }, tIn); }
      var t = tIn + (k === 0 ? 0.25 : 0.4);
      draws.forEach(function (dr) {
        if (dr.mark) { gsap.set(dr.mark, { scaleX: 0, transformOrigin: "0% 50%" }); tl.to(dr.mark, { scaleX: 1, duration: 0.3, ease: "power2.out" }, t); t += 0.15; }
        else if (dr.p) { tl.to(dr.p, { attr: { "stroke-dashoffset": 0 }, duration: Math.min(0.7, 0.3 + dr.len / (300 * u)), ease: "power2.inOut" }, t); t += 0.3; }
        else if (dr.bar) { gsap.set(dr.bar, dr.across ? { scaleX: 0 } : { scaleY: 0 }); gsap.set(dr.fig, { opacity: 0, y: 1.5 * u }); tl.to(dr.bar, { scaleX: 1, scaleY: 1, duration: 0.45, ease: "power3.out" }, t); tl.to(dr.fig, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, t + 0.3); t += 0.22; }
        else if (dr.pop) { gsap.set(dr.pop, { scale: 0.92, opacity: 0 }); tl.to(dr.pop, { scale: 1, opacity: 1, duration: 0.32, ease: "back.out(1.4)" }, t); if (dr.pin) { gsap.set(dr.pin, { opacity: 0 }); tl.to(dr.pin, { opacity: 1, duration: 0.25 }, t + 0.1); } t += 0.2; }
      });
      if (nx !== undefined) tl.set(fr, { opacity: 0 }, tOut + 0.02);
    });
  }

  G.PulseEssay = { build: build, layout: layout, palette: palette, loop: loop, bars: bars, rows: rows, figureLetters: figureLetters, spokenAt: spokenAt };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseEssay;
})(typeof window !== "undefined" ? window : globalThis);
