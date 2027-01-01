/*
 * Pulse Look part "led" (after the general grammar of outdoor LED message boards: a black panel of round lamps in modules,
 * the picture made of coarse coloured dots that glow, a finer message field above it, every new picture written over the
 * old one row by row in a refresh scan; nothing copied: no real sign, maker, venue or typeface; every lamp drawn by us
 * from the brand's colours and fonts, the owner's photos and words).
 *
 * data.lookWorld = "led" (set by a Look's `world: "led"`, e.g. look.led-board). The whole video is ONE LED BOARD (#fx z 6):
 * a black panel of round lamps with faint module seams. The PICTURE FIELD shows the owner's photo resampled every frame
 * into coarse dots (each lamp one colour, a dark lamp still visible as an unlit dot, a soft bloom round bright ones), the
 * photo panning slowly toward its focus so the dots shimmer as edges cross them. The MESSAGE FIELD above (9:16) or beside
 * it (square, wide) writes the line in finer lamps: the brand's head font seen through a dot mask, pale, the emphasis word
 * in the brand colour lifted to read on black, lit column by column in steps, held still while read, switched off in two
 * steps. The kicker in small lamps in the brand colour. Every cut the next picture is WRITTEN OVER the last one row by
 * row from the top (a stepped refresh scan with a bright scan row). A words-only beat writes the line large across the
 * picture field. Deterministic: timeline-driven only.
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

  /** Panel, lamp and word colours. Words are lit lamps on black, so they are checked against the panel. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#e4572e"), i = hexOk(brand && brand.ink, "#fbf6ec"), g = hexOk(brand && brand.ground, "#101010");
    var panel = "#07080a", off = "#1b1d22";
    var light = lum(i) > lum(g) ? i : g;
    var words = mixH(light, "#fff8ec", 0.5); for (var q0 = 0; q0 < 12 && con(words, panel) < 12; q0++) words = mixH(words, "#ffffff", 0.2);
    var em = a; for (var q = 0; q < 24 && con(em, panel) < 5.5; q++) em = mixH(em, "#ffffff", 0.12);
    return { panel: panel, off: off, seam: "#121418", words: words, em: em, kick: em, scan: mixH(em, "#ffffff", 0.6) };
  }

  /** Field places and lamp pitches. 9:16: message field inside 288-1248 px above the picture. `caps`: voice captions play. Pure (tests). */
  function layout(W, H, caps) {
    var u = Math.min(W, H) / 100;
    if (W < H * 0.9) {
      var pitch = W / 64;
      return { tall: true, u: u, pitch: pitch, tpitch: pitch / 2, pic: { x: 0.045 * W, y: 0.37 * H, w: 0.91 * W, h: 0.58 * H }, msg: { x: 0.045 * W, y: 0.155 * H, w: 0.91 * W, h: 0.195 * H }, kick: { h: 4.8 * u } };
    }
    var wide = W > H * 1.3, p2 = Math.min(W, H) / 96;
    return { tall: false, u: u, pitch: p2, tpitch: p2 / 2, pic: { x: 0.025 * W, y: 0.05 * H, w: (wide ? 0.5 : 0.52) * W, h: 0.9 * H }, msg: { x: (wide ? 0.55 : 0.57) * W, y: 0.16 * H, w: (wide ? 0.42 : 0.405) * W, h: (caps ? 0.5 : 0.62) * H }, kick: { h: 4.2 * u } };
  }

  /** Which rows of a field of `rows` lamps are written at scan progress p (0..1): stepped, whole rows only. Pure (tests). */
  function scanRows(p, rows, step) { var s = step || 3; return Math.min(rows, Math.floor(Math.max(0, Math.min(1, p)) * Math.ceil(rows / s)) * s); }

  /** Lamp brightness curve: a lamp's colour pushed the way LEDs look (dark ends stay dim, mid tones lift). Pure (tests). */
  function lamp(v) { var x = Math.max(0, Math.min(1, (v / 255 - 0.05) / 0.9)); x = x * x * (3 - 2 * x) * 0.55 + x * 0.45; return Math.round(255 * Math.pow(x, 1.05)); }

  /** A CSS dot mask of pitch p (a round lamp per cell), anchored at the field's corner. */
  var dots = function (p, r) { return { WebkitMaskImage: "radial-gradient(circle, #000 " + (r * 100).toFixed(0) + "%, rgba(0,0,0,0) " + (r * 100 + 6).toFixed(0) + "%)", maskImage: "radial-gradient(circle, #000 " + (r * 100).toFixed(0) + "%, rgba(0,0,0,0) " + (r * 100 + 6).toFixed(0) + "%)", WebkitMaskSize: px(p) + " " + px(p), maskSize: px(p) + " " + px(p), WebkitMaskPosition: "0 0", maskPosition: "0 0" }; };

  function setWords(node, line, col) {
    String(line || "").split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return;
      var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span"); sp.textContent = em ? seg.slice(1, -1) : seg;
      if (em) sp.style.color = col;
      node.appendChild(sp);
    });
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), caps = (!o.data || o.data.captions !== false) && !!(S.audio && S.audio.groups && S.audio.groups.length), L = layout(W, H, caps), u = L.u;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.panel }, "ledx");
    host.setAttribute("data-why", "the whole video one LED board: the picture in coarse lamps, the words in finer lamps above it");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // fields: unlit lamps, module seams
    var field = function (f, p, why) {
      var cols = Math.floor(f.w / p), rows = Math.floor(f.h / p), fw = cols * p, fh = rows * p;
      var box = div(host, { left: px(f.x + (f.w - fw) / 2), top: px(f.y + (f.h - fh) / 2), width: px(fw), height: px(fh), overflow: "hidden" });
      div(box, Object.assign({ left: 0, top: 0, width: "100%", height: "100%", background: P.off }, dots(p, 0.36)));
      var mod = 16 * p;
      div(box, { left: 0, top: 0, width: "100%", height: "100%", background: "repeating-linear-gradient(90deg, rgba(0,0,0,0) 0 " + px(mod - 1) + ", " + P.seam + " " + px(mod - 1) + " " + px(mod) + "), repeating-linear-gradient(0deg, rgba(0,0,0,0) 0 " + px(mod - 1) + ", " + P.seam + " " + px(mod - 1) + " " + px(mod) + ")", opacity: 0.9 });
      box.setAttribute("data-why", why);
      return { box: box, cols: cols, rows: rows, p: p, w: fw, h: fh };
    };
    var PF = field(L.pic, L.pitch, "the picture field: coarse lamps in modules, dark lamps still visible as unlit dots");
    var MF = field(L.msg, L.tpitch, "the message field: finer lamps for the words");
    var clock = { t: 0 }, painters = [];
    // one picture layer per photo beat: a canvas of lamps repainted from the photo every frame while it is up
    var picLayer = function (i, b, k, t0, tEnd) {
      var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var wrap = div(PF.box, { left: 0, top: 0, width: px(PF.w), height: px(PF.h), zIndex: 10 + k, visibility: k === 0 ? "visible" : "hidden" });
      var cv = document.createElement("canvas"); cv.width = Math.round(PF.w); cv.height = Math.round(PF.h); Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: px(PF.w), height: px(PF.h) }); wrap.appendChild(cv);
      var glow = document.createElement("canvas"); glow.width = PF.cols; glow.height = PF.rows; Object.assign(glow.style, { position: "absolute", left: 0, top: 0, width: px(PF.w), height: px(PF.h), filter: "blur(" + px(PF.p * 0.7) + ")", opacity: 0.26, mixBlendMode: "screen" }); wrap.appendChild(glow);
      wrap.setAttribute("data-why", "the owner's photo resampled into lamps every frame, panning slowly toward its focus");
      var small = document.createElement("canvas"); small.width = PF.cols; small.height = PF.rows;
      var sx = small.getContext("2d", { willReadFrequently: true }), cx = cv.getContext("2d"), gx = glow.getContext("2d"), last = -1;
      var iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
      var paint = function (t) {
        var s = Math.max(0, Math.min(1, (t - t0) / Math.max(0.5, tEnd - t0))), key = Math.round(s * 400);
        if (key === last) return; last = key;
        // cover-fit the field, then zoom 1 -> 1.12 toward the focus
        var sc = Math.max(PF.cols / iw, PF.rows / ih) * (1 + 0.12 * s), dw = iw * sc, dh = ih * sc;
        var ox = (PF.cols - dw) * fx, oy = (PF.rows - dh) * fy;
        sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = "high";
        sx.clearRect(0, 0, PF.cols, PF.rows);
        try { sx.drawImage(img, ox, oy, dw, dh); } catch (e) { return; }
        var d; try { d = sx.getImageData(0, 0, PF.cols, PF.rows).data; } catch (e2) { return; }
        cx.clearRect(0, 0, cv.width, cv.height);
        var out = gx.createImageData(PF.cols, PF.rows), od = out.data, r = PF.p * 0.4, TAU = Math.PI * 2;
        for (var y = 0; y < PF.rows; y++) for (var x = 0; x < PF.cols; x++) {
          var q = (y * PF.cols + x) * 4, R = lamp(d[q]), Gc = lamp(d[q + 1]), Bc = lamp(d[q + 2]);
          if (R + Gc + Bc < 30) continue;
          R = Math.round(R * 0.92); Gc = Math.round(Gc * 0.92); Bc = Math.round(Bc * 0.92);
          cx.fillStyle = "rgb(" + R + "," + Gc + "," + Bc + ")"; cx.beginPath(); cx.arc((x + 0.5) * PF.p, (y + 0.5) * PF.p, r, 0, TAU); cx.fill();
          cx.fillStyle = "rgba(255,255,255," + (0.1 + 0.25 * (R + Gc + Bc) / 765).toFixed(3) + ")"; cx.beginPath(); cx.arc((x + 0.42) * PF.p, (y + 0.42) * PF.p, r * 0.42, 0, TAU); cx.fill();
          od[q] = R; od[q + 1] = Gc; od[q + 2] = Bc; od[q + 3] = 255;
        }
        gx.putImageData(out, 0, 0);
      };
      painters.push({ t0: k === 0 ? 0 : t0 - 0.6, t1: tEnd + 0.1, paint: paint });
      if (img.complete && img.naturalWidth) paint(t0);
      return wrap;
    };
    // the words: real text in the brand's head font seen through a lamp mask, a soft bloom behind
    var lamps = function (par, f, p, line, size, align, why) {
      var grp = div(par, { left: 0, top: px(f.y || 0), width: px(f.w), height: px(f.h) });
      var mk = function (extra) {
        var d = div(grp, Object.assign({ left: 0, top: 0, width: px(f.w), height: px(f.h), display: "flex", alignItems: "center", justifyContent: align === "left" ? "flex-start" : "center", textAlign: align, color: P.words, fontSize: px(size), lineHeight: "1.06", padding: "0 " + px(1.5 * p), boxSizing: "border-box" }, extra), "ledline");
        var inner = document.createElement("div"); inner.style.maxWidth = px(f.w - 3 * p); d.appendChild(inner); setWords(inner, line, P.em); return { d: d, inner: inner };
      };
      var face = mk(dots(p, 0.5)); grp.style.filter = "drop-shadow(0 0 " + px(p * 0.9) + " rgba(255,236,214,0.42))";
      for (var z = 0; z < 40 && (face.inner.offsetHeight > f.h - 1.6 * p || face.inner.scrollWidth > f.w - 3 * p + 2); z++) { size *= 0.94; face.d.style.fontSize = px(size); }
      grp.setAttribute("data-why", why);
      return grp;
    };
    var lit = function (grp, at, dur, sw) {
      var pr = { p: 0 }, steps = sw || 14;
      var pt = function () { var c = Math.ceil(pr.p * steps) / steps; grp.style.clipPath = "inset(0px " + (100 - 100 * c).toFixed(2) + "% 0px 0px)"; };
      pr.p = 0; pt();
      tl.to(pr, { p: 1, duration: dur, ease: "none", onUpdate: pt, immediateRender: false }, at);
      return { p: pr, pt: pt };
    };
    var prevPic = null;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer;
      if (photo) layer = picLayer(i, b, k, t0, tEnd);
      else {
        layer = div(PF.box, { left: 0, top: 0, width: px(PF.w), height: px(PF.h), zIndex: 10 + k, background: P.panel, visibility: k === 0 ? "visible" : "hidden" });
        div(layer, Object.assign({ left: 0, top: 0, width: "100%", height: "100%", background: P.off }, dots(PF.p, 0.36)));
        lamps(layer, { w: PF.w, h: PF.h }, PF.p * 0.62, line, (L.tall ? 13 : 9.5) * u, "center", "a words-only beat: the line written large across the picture field");
      }
      // every cut the new layer is written over the old one row by row from the top
      if (k > 0) {
        var sc = { p: 0 }, rows = PF.rows, bar = div(PF.box, { left: 0, top: 0, width: px(PF.w), height: px(PF.p), zIndex: 60, visibility: "hidden", background: P.scan, opacity: 0.55 }), ts = t0 - 0.55;
        Object.assign(bar.style, dots(PF.p, 0.42));
        var sp = function () { var r = scanRows(sc.p, rows, 3); layer.style.clipPath = "inset(0px 0px " + px(PF.h - r * PF.p) + " 0px)"; bar.style.transform = "translate(0px," + px(Math.min(rows - 1, r) * PF.p) + ")"; };
        sc.p = 0; sp();
        tl.set([layer, bar], { visibility: "visible" }, ts);
        tl.to(sc, { p: 1, duration: 0.5, ease: "none", onUpdate: sp, immediateRender: false }, ts);
        tl.set(bar, { visibility: "hidden" }, ts + 0.52);
        if (prevPic) tl.set(prevPic, { visibility: "hidden" }, ts + 0.55);
      }
      prevPic = layer;
      // the line in the message field (photo beats)
      if (line && photo) {
        var kt = kick ? Math.ceil((L.kick.h + 0.5 * MF.p) / MF.p) * MF.p : 0;
        var g2 = lamps(MF.box, { y: kt, w: MF.w, h: MF.h - kt }, MF.p, line, (L.tall ? 9.6 : 8) * u, L.tall ? "center" : "left", "the line in fine lamps: the brand's head font seen through a lamp mask; the emphasis word in the brand colour");
        g2.style.zIndex = 20;
        if (k > 0) { g2.style.visibility = "hidden"; tl.set(g2, { visibility: "visible" }, t0 + 0.02); lit(g2, t0 + 0.02, 0.42, 14); }
        if (tNext != null) { tl.to(g2, { opacity: 0.35, duration: 0.067, ease: "steps(1)" }, tNext - 0.82); tl.set(g2, { visibility: "hidden" }, tNext - 0.7); }
        else tl.set(g2, { visibility: "hidden" }, lastAt - 0.5);
      }
      if (kick) {
        var kf = photo ? MF : PF, kh = L.kick.h;
        var kb = div(kf.box, Object.assign({ left: px(kf.p * 1.5), top: px(photo ? 0 : kf.p), height: px(Math.max(kh, 6 * kf.p * (photo ? 1 : 0.5))), display: "flex", alignItems: "center", color: P.kick, fontSize: px(kh * 0.95), whiteSpace: "nowrap", zIndex: 30, visibility: k === 0 ? "visible" : "hidden", letterSpacing: "0.08em" }, dots(kf.p * (photo ? 1 : 0.5), 0.5)), "ledkick");
        kb.textContent = kick;
        for (var z = 0; z < 12 && kb.offsetWidth > kf.w * 0.9; z++) kb.style.fontSize = px(parseFloat(kb.style.fontSize) * 0.92);
        kb.setAttribute("data-why", "the kicker in small lamps in the brand colour");
        if (k > 0) tl.set(kb, { visibility: "visible" }, t0 + 0.02);
        if (tNext != null) tl.set(kb, { visibility: "hidden" }, tNext - 0.7); else tl.set(kb, { visibility: "hidden" }, lastAt - 0.5);
      }
    });
    // one clock repaints whichever pictures are up (pure function of timeline time)
    tl.fromTo(clock, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: function () { var t = clock.t; painters.forEach(function (p) { if (t >= p.t0 && t <= p.t1) p.paint(t); }); } }, 0);
    // a faint refresh band rolling down the board, the way a camera sees a lamp panel
    var band = div(host, { left: 0, top: 0, width: px(W), height: px(0.18 * H), zIndex: 80, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.035) 50%, rgba(255,255,255,0) 100%)" });
    tl.fromTo(band, { y: -0.2 * H }, { y: 1.05 * H, duration: 3.2, ease: "none", repeat: Math.max(0, Math.ceil(lastAt / 3.2) - 1), immediateRender: true }, 0);
    tl.set(host, { visibility: "hidden" }, lastAt);
    void gsap;
  }

  G.PulseLed = { build: build, palette: palette, layout: layout, scanRows: scanRows, lamp: lamp };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseLed;
})(typeof window !== "undefined" ? window : globalThis);
