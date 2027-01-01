/*
 * Pulse Look part "sky" (Video styles plan §6.3 "teal-sky cut-out collage"; after the general grammar of surreal magazine
 * collage: things cut out with scissors and a white paper margin, pasted at impossible scale on one flat printed sky; nothing
 * copied: no real collage, magazine, photograph or typeface; every part drawn by us from the brand's colours, fonts, the
 * owner's photos and words).
 *
 * data.lookWorld = "sky" (set by a Look's `world: "sky"`, e.g. look.sky-collage). The whole video is ONE printed sky (#fx z 6):
 * a flat teal sky (deep at the top, pale haze at the horizon, nudged toward the brand colour), a big paper sun in the brand
 * colour, cut-paper clouds at two depths behind the cut-outs (never over the words), a halftone print screen and paper grain over everything. Each photo beat the
 * product, cut out by the worker (src/cutout.js makes one for every photo beat in this world), floats huge in the sky with a
 * thick white scissor margin and a soft shadow, bobbing slowly; a photo without a clean cut-out is cut by "scissors" into an
 * irregular polygon round its focus instead. The line on a cut cream paper panel (head font, ink >= 9:1, the emphasis word on
 * a brand-colour band), the kicker on a small ink strip. Every cut the camera RISES: the scene sinks out below, the clouds
 * pass at their own depths (parallax), the sun sinks, the sky deepens a little, and the next cut-out comes into view from above.
 * A words-only beat: a larger paper panel among the clouds. Deterministic: timeline-driven only, seeded shapes.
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

  /** Sky, sun, paper, ink, emphasis band and kicker colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#b5562b");
    var top = mixH("#0f5e68", a, 0.1), mid = mixH("#2f8f93", a, 0.08), low = mixH("#b9e2d8", "#fff1dc", 0.35);
    var paper = "#fbf4e6", ink = "#1a1714";
    // the emphasis band: the brand colour under whichever of ink or paper reads better, pushed until it reads 4.6:1
    var band = a, bandInk = con(ink, a) >= con(paper, a) ? ink : paper;
    for (var q = 0; q < 20 && con(bandInk, band) < 4.6; q++) band = mixH(band, bandInk === ink ? "#ffffff" : "#120c08", 0.12);
    var sun = a; if (con(sun, mid) < 1.6) sun = mixH(a, lum(a) > lum(mid) ? "#ffffff" : "#2a1406", 0.35);
    return { top: top, mid: mid, low: low, deep: mixH(top, "#06262c", 0.55), sun: sun, paper: paper, ink: ink, band: band, bandInk: bandInk, kick: ink, kickInk: paper, cloud: "#fdfbf6", cloudShade: mixH(low, "#7fa9a8", 0.5) };
  }

  /** Where the cut-out floats and where the words go; 9:16 words inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9) return { tall: true, u: u, obj: { x: 0.07 * W, y: 0.4 * H, w: 0.86 * W, h: 0.46 * H }, panel: { x: 0.08 * W, y: 0.175 * H, w: 0.84 * W, h: 0.185 * H }, kick: { x: 0.1 * W, y: 0.155 * H, h: 0.026 * H }, words: { x: 0.09 * W, y: 0.26 * H, w: 0.82 * W, h: 0.3 * H } };
    var wide = W > H * 1.3;
    return { tall: false, u: u, obj: { x: (wide ? 0.5 : 0.46) * W, y: 0.08 * H, w: (wide ? 0.44 : 0.5) * W, h: 0.84 * H }, panel: { x: 0.05 * W, y: 0.36 * H, w: (wide ? 0.42 : 0.4) * W, h: 0.4 * H }, kick: { x: 0.065 * W, y: 0.3 * H, h: 0.05 * H }, words: { x: 0.14 * W, y: 0.24 * H, w: 0.72 * W, h: 0.5 * H } };
  }

  /** A scissor cut round a rect: n seeded corners, slightly uneven straight edges. Pure (tests). */
  function scissor(x, y, w, h, seed, n) {
    n = n || 9; var pts = [], cx = x + w / 2, cy = y + h / 2;
    for (var i = 0; i < n; i++) {
      var th = (i / n) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.35;
      var c = Math.cos(th), s = Math.sin(th), k = 1 / Math.max(Math.abs(c) / (w / 2), Math.abs(s) / (h / 2));
      var r = k * (0.9 + hash(i, seed + 3) * 0.1);
      pts.push([cx + c * r, cy + s * r]);
    }
    return pts;
  }
  /**
   * Audit 34: the words' panel cut. scissor() puts its corners at even angles, so on a wide, low panel the long diagonals cut
   * off whole corners and ran through the words ("ride", "A dry chain wears"). Here the four corners stay (each nicked in by at
   * most 4% of the short side) and each edge gets one or two uneven straight cuts of at most 2.5%. Pure (tests).
   */
  function panelCut(w, h, seed) {
    var m = Math.min(w, h), pts = [], C = [[0, 0], [w, 0], [w, h], [0, h]];
    for (var e = 0; e < 4; e++) {
      var a = C[e], b = C[(e + 1) % 4], nx = a[1] === b[1] ? 0 : a[0] === 0 ? 1 : -1, ny = a[1] === b[1] ? (a[1] === 0 ? 1 : -1) : 0;
      pts.push([a[0] + (a[0] ? -1 : 1) * hash(e, seed) * 0.04 * m, a[1] + (a[1] ? -1 : 1) * hash(e, seed + 1) * 0.04 * m]);
      var cuts = 1 + (hash(e, seed + 2) > 0.5 ? 1 : 0);
      for (var j = 1; j <= cuts; j++) {
        var t = (j - 0.5 + hash(e * 3 + j, seed + 4) * 0.6) / (cuts + 0.4), d = hash(e * 5 + j, seed + 6) * 0.025 * m;
        pts.push([a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]);
      }
    }
    return pts;
  }
  var poly = function (pts) { return "polygon(" + pts.map(function (p) { return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px"; }).join(",") + ")"; };

  /** How far the camera has risen after k cuts, for a layer of the given depth (1 = the scene's own plane). Pure (tests). */
  function rise(k, H, depth) { return k * H * 1.05 * depth; }

  /** A cut-paper cloud painted once: overlapping round lobes, a shaded underside, a soft shadow. */
  function cloudPaint(w, h, seed, P) {
    var c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); var x = c.getContext("2d");
    var lobes = [], n = 5 + Math.floor(hash(seed, 1) * 3);
    for (var i = 0; i < n; i++) { var t = (i + 0.5) / n; lobes.push([w * (0.12 + 0.76 * t), h * (0.62 - Math.sin(t * Math.PI) * (0.22 + hash(i, seed) * 0.12)), h * (0.2 + Math.sin(t * Math.PI) * 0.16 + hash(i, seed + 5) * 0.06)]); }
    var shape = function (dx, dy) { x.beginPath(); lobes.forEach(function (l) { x.moveTo(l[0] + dx + l[2], l[1] + dy); x.arc(l[0] + dx, l[1] + dy, l[2], 0, Math.PI * 2); }); x.rect(w * 0.12 + dx, h * 0.6 + dy, w * 0.76, h * 0.2); };
    x.fillStyle = "rgba(10,50,55,0.22)"; shape(w * 0.012, h * 0.06); x.fill();
    x.fillStyle = P.cloud; shape(0, 0); x.fill();
    x.save(); shape(0, 0); x.clip(); var g = x.createLinearGradient(0, h * 0.4, 0, h * 0.82); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, P.cloudShade); x.fillStyle = g; x.fillRect(0, 0, w, h);
    // a printed dot screen in the shade
    x.fillStyle = "rgba(40,90,95,0.18)"; var d = Math.max(3, h * 0.035);
    for (var yy = h * 0.5; yy < h; yy += d) for (var xx = ((yy / d) % 2) * d / 2; xx < w; xx += d) { var rr = d * 0.28 * Math.min(1, (yy - h * 0.5) / (h * 0.3)); if (rr > 0.4) { x.beginPath(); x.arc(xx, yy, rr, 0, Math.PI * 2); x.fill(); } }
    x.restore();
    return c.toDataURL("image/png");
  }

  /** The words with *emphasis* on a brand-colour band. */
  function setWords(node, line, P) {
    String(line || "").split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return;
      var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span"); sp.textContent = em ? seg.slice(1, -1) : seg;
      if (em) Object.assign(sp.style, { background: P.band, color: P.bandInk, padding: "0 0.14em", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" });
      node.appendChild(sp);
    });
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), L = layout(W, H), u = L.u;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: "linear-gradient(180deg, " + P.top + " 0%, " + P.mid + " 52%, " + P.low + " 100%)" }, "skyx");
    host.setAttribute("data-why", "one flat printed teal sky; the camera rises through it, one cut-out floating in it per line");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var cutOf = function (i) { var m = el("co" + i); return m && m.tagName === "IMG" && B[i] && B[i].lift ? m : null; };
    var cropOf = function (i) {
      var b = B[i], bx = Array.isArray(b.cutBox) && b.cutBox.length === 4 && b.cutBox.every(function (v) { return Number.isFinite(Number(v)); }) ? b.cutBox.map(Number) : null;
      if (!bx || !cutOf(i)) return null;
      var l = Math.max(0, bx[0]), t = Math.max(0, bx[1]), r = Math.min(1, bx[2]), bt = Math.min(1, bx[3]);
      if (r - l < 0.05 || bt - t < 0.05 || (r - l) * (bt - t) > 0.55) return null; // a tray or a flat lay: scissors instead
      var iw = Number(b.liftW) || cutOf(i).naturalWidth || 1, ih = Number(b.liftH) || cutOf(i).naturalHeight || 1;
      return { l: l, t: t, r: r, b: bt, iw: iw, ih: ih, aspW: (r - l) * iw, aspH: (bt - t) * ih };
    };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    var cutAt = function (k) { return B[shown[k]].start; };
    var CUT = 0.8; // the rise: from 0.75 s before the beat

    // the sky deepens a little with every cut (we are higher up)
    var deep = div(host, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(180deg, " + P.deep + ", rgba(0,0,0,0) 85%)", opacity: 0, zIndex: 1 });
    for (var kd = 1; kd < n; kd++) tl.to(deep, { opacity: Math.min(0.55, kd * 0.14), duration: CUT, ease: "power2.inOut" }, cutAt(kd) - 0.75);
    // the sun: a big flat paper disc in the brand colour, low; it sinks as we rise
    var sunD = (L.tall ? 0.62 : 0.5) * Math.min(W, H) * (L.tall ? 1.15 : 1);
    var sun = div(host, { left: px((L.tall ? 0.6 : 0.24) * W - sunD / 2), top: px((L.tall ? 0.74 : 0.72) * H - sunD / 2), width: px(sunD), height: px(sunD), borderRadius: "50%", background: P.sun, zIndex: 2, boxShadow: "0 0 0 " + px(0.5 * u) + " rgba(255,255,255,0.35)" });
    sun.setAttribute("data-why", "one paper sun in the brand colour, the sky's only light; it sinks below as the camera rises");
    // the clouds: a tall field at two depths, passing at their own speeds at each cut
    var fields = [];
    [{ d: 0.45, z: 3, s: 0.7, o: 0.9 }, { d: 1.35, z: 5, s: 1.15, o: 1 }].forEach(function (lay, li) {
      var f = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: lay.z });
      var span = rise(Math.max(1, n), H, lay.d) + H, count = Math.ceil(span / (H * (li ? 0.6 : 0.45)));
      for (var c = 0; c < count; c++) {
        var cw = (li ? 0.42 : 0.3) * W * lay.s * (0.75 + hash(c, 11 + li) * 0.5), ch = cw * 0.45;
        var cx = (hash(c, 21 + li) * 1.2 - 0.1) * W - cw / 2, cy = H - (c + 0.3 + hash(c, 31 + li) * 0.4) * span / count;
        // keep near clouds off the words' band at rest
        if (li && L.tall && cy > 0.12 * H && cy < 0.38 * H) cy += 0.3 * H;
        var url = null; try { url = cloudPaint(cw, ch, 7 + c * 3 + li * 50, P); } catch (e) { url = null; }
        var cl = div(f, { left: px(cx), top: px(cy), width: px(cw), height: px(ch), opacity: lay.o, backgroundImage: url ? 'url("' + url + '")' : "none", backgroundSize: "100% 100%", background: url ? undefined : "rgba(255,255,255,0.8)", borderRadius: url ? 0 : "50%" });
        cl.style.backgroundImage = url ? 'url("' + url + '")' : "none"; cl.style.backgroundSize = "100% 100%";
        // a slow drift sideways, as clouds do
        tl.fromTo(cl, { x: 0 }, { x: (hash(c, 41 + li) - 0.5) * 6 * u * (li ? 1.6 : 1), duration: lastAt, ease: "none", immediateRender: true }, 0);
      }
      fields.push({ f: f, d: lay.d });
    });
    for (var kc = 1; kc < n; kc++) {
      fields.forEach(function (fl) { tl.to(fl.f, { y: rise(kc, H, fl.d), duration: CUT, ease: "power2.inOut" }, cutAt(kc) - 0.75); });
      tl.to(sun, { y: rise(kc, H, 0.12), duration: CUT, ease: "power2.inOut" }, cutAt(kc) - 0.75);
    }
    // the print screen and paper grain over everything (static, so it never shimmers)
    var dot = Math.max(4, 0.55 * u);
    div(host, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 20, pointerEvents: "none", opacity: 0.12, backgroundImage: "radial-gradient(circle, rgba(10,40,45,0.9) 28%, transparent 31%)", backgroundSize: px(dot) + " " + px(dot) });
    var grain = null; try { var gc = document.createElement("canvas"); gc.width = 256; gc.height = 256; var gx = gc.getContext("2d"), gi = gx.createImageData(256, 256); for (var g = 0; g < 256 * 256; g++) { var v = 128 + (hash(g % 256, Math.floor(g / 256)) - 0.5) * 90; gi.data[g * 4] = v; gi.data[g * 4 + 1] = v; gi.data[g * 4 + 2] = v; gi.data[g * 4 + 3] = 255; } gx.putImageData(gi, 0, 0); grain = gc.toDataURL("image/png"); } catch (e) { grain = null; }
    if (grain) div(host, { left: 0, top: 0, width: "100%", height: "100%", zIndex: 21, pointerEvents: "none", opacity: 0.09, mixBlendMode: "overlay", backgroundImage: 'url("' + grain + '")', backgroundSize: "256px 256px" });

    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var sc = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, visibility: k === 0 ? "visible" : "hidden" });
      var R = function (s) { return hash(k + 1, s); };
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var cr = cropOf(i), ob = L.obj, obj = div(sc, { left: 0, top: 0, width: px(W), height: px(H) });
        var tilt = (k % 2 ? 1 : -1) * (2 + R(3) * 4);
        var margin = Math.max(5, 1.1 * u);
        if (cr) {
          // fit the product into the floating box, at surreal scale
          var s = Math.min(ob.w / cr.aspW, ob.h / cr.aspH), fw = cr.aspW * s, fh = cr.aspH * s, ox = ob.x + (ob.w - fw) / 2, oy = ob.y + (ob.h - fh) / 2;
          var im = div(obj, { left: px(ox - cr.l * cr.iw * s), top: px(oy - cr.t * cr.ih * s), width: px(cr.iw * s), height: px(cr.ih * s), backgroundImage: 'url("' + cutOf(i).getAttribute("src") + '")', backgroundSize: "100% 100%",
            filter: "drop-shadow(0 0 " + px(margin * 0.5) + " #fff) drop-shadow(0 0 " + px(margin * 0.35) + " #fff) drop-shadow(0 0 0.6px #fff) drop-shadow(" + px(1.2 * u) + " " + px(2.2 * u) + " " + px(1.4 * u) + " rgba(8,40,44,0.38))" });
          im.setAttribute("data-why", "the owner's product cut out with a thick white scissor margin, floating huge in the sky");
          gsap.set(obj, { transformOrigin: (ox + fw / 2).toFixed(0) + "px " + (oy + fh / 2).toFixed(0) + "px", rotation: tilt * 0.6 });
        } else {
          // no clean cut-out: the photo cut by scissors into a polygon round its focus, with the same white margin
          var img = el("bi" + i), iw = img.naturalWidth || 4, ih = img.naturalHeight || 3;
          var bw = ob.w * 0.92, bh = Math.min(ob.h * 0.86, bw * (L.tall ? 0.95 : 1.05)), bx0 = ob.x + (ob.w - bw) / 2, by0 = ob.y + (ob.h - bh) / 2;
          var pts = scissor(bx0, by0, bw, bh, 9 + k * 4, 9);
          var wrap = div(obj, { left: 0, top: 0, width: px(W), height: px(H), filter: "drop-shadow(" + px(1.2 * u) + " " + px(2.2 * u) + " " + px(1.4 * u) + " rgba(8,40,44,0.38))" });
          var cx0 = bx0 + bw / 2, cy0 = by0 + bh / 2, grow = function (p) { var dx = p[0] - cx0, dy = p[1] - cy0, d = Math.hypot(dx, dy) || 1; return [p[0] + dx / d * margin, p[1] + dy / d * margin]; };
          div(wrap, { left: 0, top: 0, width: "100%", height: "100%", background: "#fff", clipPath: poly(pts.map(grow)) });
          var ph = div(wrap, { left: 0, top: 0, width: "100%", height: "100%", clipPath: poly(pts) });
          var scl = Math.max(bw / iw, bh / ih), dw = iw * scl, dh = ih * scl;
          div(ph, { left: px(bx0 + (bw - dw) * fx), top: px(by0 + (bh - dh) * fy), width: px(dw), height: px(dh), backgroundImage: 'url("' + img.getAttribute("src") + '")', backgroundSize: "100% 100%", filter: "saturate(1.08) contrast(1.04)" });
          wrap.setAttribute("data-why", "the photo cut by scissors round its subject, a white margin, pasted on the sky");
          gsap.set(obj, { transformOrigin: cx0.toFixed(0) + "px " + cy0.toFixed(0) + "px", rotation: tilt * 0.5 });
        }
        // it floats: a slow bob and sway while it is read
        var bob = Math.max(1, Math.round((tEnd - t0) / 2.2));
        tl.fromTo(obj, { y: -1.2 * u }, { y: 1.2 * u, duration: (tEnd - t0 + 0.8) / bob, ease: "sine.inOut", repeat: bob - 1, yoyo: true, immediateRender: k === 0 }, t0 - (k ? 0.75 : 0));
        tl.fromTo(obj, { rotation: "-=0" }, { rotation: "+=" + (tilt > 0 ? -1.5 : 1.5), duration: tEnd - t0 + 0.8, ease: "sine.inOut", immediateRender: false }, t0 - (k ? 0.75 : 0));
      }
      if (line) {
        var box = photo ? L.panel : L.words, big = !photo;
        var pan = div(sc, { left: px(box.x), top: px(box.y), width: px(box.w), height: px(box.h), zIndex: 4 });
        var pp = panelCut(box.w, box.h, 51 + k * 7);
        div(pan, { left: px(0.7 * u), top: px(1.1 * u), width: "100%", height: "100%", background: "rgba(8,40,44,0.32)", filter: "blur(" + px(0.6 * u) + ")", clipPath: poly(pp) });
        div(pan, { left: 0, top: 0, width: "100%", height: "100%", background: P.paper, clipPath: poly(pp), backgroundImage: "linear-gradient(170deg, rgba(255,255,255,0.4), rgba(150,120,80,0.08))" });
        var pad = (big ? 4 : 3) * u + 0.04 * Math.min(box.w, box.h); // clear of the deepest nick
        var tx = div(pan, { left: px(pad), top: px(pad * 0.7), width: px(box.w - 2 * pad), height: px(box.h - 1.4 * pad), display: "flex", alignItems: "center", justifyContent: L.tall || big ? "center" : "flex-start", textAlign: L.tall || big ? "center" : "left", color: P.ink, fontSize: px((big ? (L.tall ? 9 : 7.5) : (L.tall ? 7.4 : 6)) * u), lineHeight: "1.16" }, "skyline");
        var ti = document.createElement("div"); tx.appendChild(ti); setWords(ti, line, P);
        for (var z = 0; z < 26 && (ti.offsetHeight > parseFloat(tx.style.height) + 1 || ti.scrollWidth > parseFloat(tx.style.width) + 1); z++) tx.style.fontSize = px(parseFloat(tx.style.fontSize) * 0.94);
        pan.setAttribute("data-why", "the line on a scissor-cut paper panel pasted on the sky; the emphasis word on a brand-colour band");
        gsap.set(pan, { rotation: (k % 2 ? 1 : -1) * (0.8 + R(9) * 1.2), transformOrigin: "50% 50%" });
        if (k > 0) tl.fromTo(pan, { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.6)", immediateRender: true }, t0 + 0.05);
        if (big) tl.fromTo(pan, { y: 0 }, { y: -1.2 * u, duration: tEnd - t0, ease: "sine.inOut", immediateRender: false }, t0);
      }
      if (kick) {
        var kb = photo ? L.kick : { x: L.words.x + 2 * u, y: L.words.y - (L.tall ? 0.035 : 0.06) * H, h: L.tall ? 0.026 * H : 0.05 * H };
        var kt = div(sc, { left: px(kb.x), top: px(kb.y), height: px(kb.h), padding: "0 " + px(1.6 * u), display: "flex", alignItems: "center", background: P.kick, color: P.kickInk, fontSize: px(L.tall ? 2.9 * u : 2.7 * u), whiteSpace: "nowrap", zIndex: 5 }, "skykick");
        kt.textContent = kick;
        for (var z3 = 0; z3 < 10 && kt.offsetWidth > 0.8 * W; z3++) kt.style.fontSize = px(parseFloat(kt.style.fontSize) * 0.92);
        gsap.set(kt, { rotation: k % 2 ? -2 : 1.5 });
        kt.setAttribute("data-why", "the kicker on a small ink strip snipped from a magazine");
        if (k > 0) tl.fromTo(kt, { opacity: 0, x: -2 * u }, { opacity: 1, x: 0, duration: 0.26, ease: "power2.out", immediateRender: true }, t0 + 0.2);
      }
      // the rise: this scene comes into view from above as the camera climbs; the last one sinks out below
      if (k > 0) {
        tl.set(sc, { visibility: "visible" }, t0 - 0.76);
        tl.fromTo(sc, { y: -rise(1, H, 1) }, { y: 0, duration: CUT, ease: "power2.inOut", immediateRender: false }, t0 - 0.75);
        sc.setAttribute("data-why", "every cut the camera rises: the old scene sinks out below, clouds pass at their depths, the next rises in");
      }
      if (tNext != null) {
        tl.to(sc, { y: rise(1, H, 1), duration: CUT, ease: "power2.inOut" }, tNext - 0.75);
        tl.set(sc, { visibility: "hidden" }, tNext + 0.1);
      } else tl.set(sc, { visibility: "hidden" }, lastAt);
    });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseSky = { build: build, palette: palette, layout: layout, scissor: scissor, panelCut: panelCut, rise: rise };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSky;
})(typeof window !== "undefined" ? window : globalThis);
