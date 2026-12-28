/*
 * Pulse Look part "tube" (Video styles plan section 6.3, photo treatments: "neon lines and golden neon line" [B, G]; after
 * the general craft of bent-glass neon signs, ideas only; every tube, glow and brick computed by us in canvas from the
 * owner's photo with a fixed hash).
 *
 * data.lookWorld = "tube" (set by a Look's `world: "tube"`, e.g. look.neon-lines). The whole video is ONE dark brick wall
 * at night. Each photo beat the owner's photo (cover crop at the focus) is traced ONCE at build into neon tubes: its
 * outlines (blurred Sobel edges, kept above their own 86th percentile with a weaker band joined to them) become glowing
 * lines in two of the brand's lights — the accent (lifted to a vivid tube colour) where the photo is light, the brand's
 * light tone (white neon) where it is dark — each tube a near-white core with its own coloured halo, and a soft coloured
 * glow on the bricks behind. The sign POWERS ON in three sections (cells of the picture chosen by a fixed hash), the last
 * one stuttering on and off before it holds; while it is looked at one section buzzes once. Every cut is a POWER CUT: the
 * sign switches off (stepped), the wall goes dark for a moment, and the next sign powers on; no dissolve. The line is a
 * neon word sign in the head font (a white core, >= 7:1 on the wall, with a halo), the *emphasis* in the accent tube
 * (>= 4.5:1), the kicker small in spaced capitals; the words flicker on with their sign. 9:16: the sign may rise above the
 * band, the words sit inside 288-1248 px; square: sign on top, words under it; wide: sign left, words right.
 * Deterministic: fixed hashes; plain seekable tweens and sets.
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

  /** A colour pushed to a vivid tube: more saturated and bright. Pure (tests). */
  function vivid(h) {
    var c = rgb(h), mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]);
    if (mx - mn < 24) return mixH(h, "#ffd27a", 0.6);
    var out = c.map(function (v) { return v - mn * 0.5; }), s = 255 / Math.max(1, Math.max(out[0], out[1], out[2])); out = out.map(function (v) { return v * s; });
    return toHex(out[0], out[1], out[2]);
  }

  /** Wall, tube and word colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d99a4e"), g = hexOk(brand && brand.ground, "#33241b"), k = hexOk(brand && brand.ink, "#fbf6ec");
    var dark = lum(g) <= lum(k) ? g : k, light = lum(g) <= lum(k) ? k : g;
    var wall = mixH(mixH(dark, "#3a2a26", 0.4), "#000000", 0.45); for (var i = 0; i < 8 && lum(wall) > 0.02; i++) wall = mixH(wall, "#000000", 0.25);
    var tubeA = vivid(a); for (var j = 0; j < 10 && con(tubeA, wall) < 4.5; j++) tubeA = mixH(tubeA, "#ffffff", 0.15);
    var tubeB = mixH(light, "#ffffff", 0.3); for (var q = 0; q < 6 && lum(tubeB) < 0.7; q++) tubeB = mixH(tubeB, "#ffffff", 0.3);
    var word = mixH(tubeB, "#ffffff", 0.5), emph = mixH(tubeA, "#ffffff", 0.18);
    for (var e = 0; e < 10 && con(emph, wall) < 4.5; e++) emph = mixH(emph, "#ffffff", 0.15);
    return { wall: wall, tubeA: tubeA, tubeB: tubeB, word: word, emph: emph, halo: tubeA, haloB: mixH(tubeB, tubeA, 0.25) };
  }

  /** The wall's parts in pixels. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.sign = { x: 0.05 * W, y: 0.08 * H, w: 0.9 * W, h: 0.45 * H };
      L.kick = { x: 0.1 * W, y: 0.548 * H, w: 0.8 * W, h: 0.026 * H };
      L.line = { x: 0.06 * W, y: 0.578 * H, w: 0.88 * W, h: 0.068 * H };
      L.stLine = { x: 0.1 * W, y: 0.3 * H, w: 0.8 * W, h: 0.3 * H };
    } else if (W < H * 1.3) {
      L.sign = { x: 0.08 * W, y: 0.05 * H, w: 0.84 * W, h: 0.6 * H };
      L.kick = { x: 0.1 * W, y: 0.69 * H, w: 0.8 * W, h: 0.05 * H };
      L.line = { x: 0.07 * W, y: 0.745 * H, w: 0.86 * W, h: 0.19 * H };
      L.stLine = { x: 0.1 * W, y: 0.22 * H, w: 0.8 * W, h: 0.56 * H };
      L.stack = true;
    } else {
      L.sign = { x: 0.04 * W, y: 0.07 * H, w: 0.54 * W, h: 0.86 * H };
      L.kick = { x: 0.61 * W, y: 0.26 * H, w: 0.34 * W, h: 0.06 * H };
      L.line = { x: 0.61 * W, y: 0.35 * H, w: 0.34 * W, h: 0.4 * H };
      L.stLine = { x: 0.12 * W, y: 0.22 * H, w: 0.76 * W, h: 0.56 * H };
    }
    return L;
  }

  /** A fixed hash 0..1. Pure (tests). */
  function hash(i, j, s) { var h = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return h - Math.floor(h); }

  /** Edge strengths of a grey image (Sobel), as a Float32Array. Pure (tests). */
  function sobel(V, w, h) {
    var E = new Float32Array(w * h);
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var p = y * w + x;
      var gx = -V[p - w - 1] - 2 * V[p - 1] - V[p + w - 1] + V[p - w + 1] + 2 * V[p + 1] + V[p + w + 1];
      var gy = -V[p - w - 1] - 2 * V[p - w] - V[p - w + 1] + V[p + w - 1] + 2 * V[p + w] + V[p + w + 1];
      E[p] = Math.sqrt(gx * gx + gy * gy);
    }
    return E;
  }

  /** Which pixels become tube: strong edges, and weaker ones touching them (one hysteresis pass). Pure (tests). */
  function tubes(E, w, h, hiQ, loQ) {
    var s = Array.from(E).sort(function (a, b) { return a - b; }), hi = s[Math.floor(s.length * (hiQ || 0.86))], lo = s[Math.floor(s.length * (loQ || 0.78))];
    var T = new Uint8Array(w * h);
    for (var p = 0; p < w * h; p++) if (E[p] >= hi && hi > 0) T[p] = 2;
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var q = y * w + x; if (T[q] || E[q] < lo || lo <= 0) continue;
      if (T[q - 1] === 2 || T[q + 1] === 2 || T[q - w] === 2 || T[q + w] === 2) T[q] = 1;
    }
    return T;
  }

  /** Which of the three power-on sections a cell of the picture belongs to. Pure (tests). */
  function section(cx, cy, seed) { var h = hash(cx, cy, seed); return h < 0.42 ? 0 : h < 0.76 ? 1 : 2; }

  /** Font size for the head font within `lines` lines. Pure (tests). */
  function fit(text, w, h, base, lines) {
    var plain = String(text || "").replace(/\*/g, ""), longest = 1;
    plain.split(/\s+/).forEach(function (x) { longest = Math.max(longest, x.length); });
    var chars = Math.max(1, plain.length), best = 0;
    for (var n = 1; n <= lines; n++) best = Math.max(best, Math.min(base, w / (longest * 0.64), (w * n) / (chars * 0.6), h / (n * 1.18)));
    return best;
  }

  /** Traces one photo into three section canvases (tube cores + halos), each the sign box's size at half scale. */
  function paintSign(cvs, img, P, fx, fy, seed) {
    try {
      var w = cvs[0].width, h = cvs[0].height;
      if (!img || !img.naturalWidth) return false;
      var sm = document.createElement("canvas"); sm.width = w; sm.height = h;
      var sc = sm.getContext("2d"), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), cw = w / s, ch = h / s;
      var sx = clamp(fx * iw - cw / 2, 0, iw - cw), sy = clamp(fy * ih - ch / 2, 0, ih - ch);
      sc.filter = "blur(" + (w / 170).toFixed(2) + "px)"; sc.drawImage(img, sx, sy, cw, ch, 0, 0, w, h); sc.filter = "none";
      var d = sc.getImageData(0, 0, w, h).data, V = new Float32Array(w * h);
      for (var p = 0; p < w * h; p++) V[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      var T = tubes(sobel(V, w, h), w, h, 0.9, 0.82), cell = Math.max(8, Math.round(w / 9));
      var A = rgb(P.tubeA), Bc = rgb(P.tubeB), core = [], ims = [];
      for (var k = 0; k < 3; k++) {
        var c = document.createElement("canvas"); c.width = w; c.height = h; core.push(c); ims.push(c.getContext("2d").createImageData(w, h));
      }
      var fade = Math.max(4, w / 40);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var q = y * w + x; if (!T[q]) continue;
        var edge = Math.min(x, y, w - 1 - x, h - 1 - y); if (edge < fade && hash(x, y, seed) > edge / fade) continue;
        // a lone speck is no tube: keep pixels with at least two tube neighbours
        var nb = 0; for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) if ((ox || oy) && x + ox >= 0 && y + oy >= 0 && x + ox < w && y + oy < h && T[q + oy * w + ox]) nb++;
        if (nb < 2) continue;
        // the subject round the focus in the accent tube, the rest in white neon
        var ex = (x / w - 0.5) / 0.34, ey = (y / h - 0.5) / 0.36, inF = ex * ex + ey * ey < 1;
        var sec = section(Math.floor(x / cell), Math.floor(y / cell), seed), col = inF ? A : Bc, o = q * 4, D = ims[sec].data, wh = T[q] === 2 ? 0.35 : 0.15;
        D[o] = col[0] + (255 - col[0]) * wh; D[o + 1] = col[1] + (255 - col[1]) * wh; D[o + 2] = col[2] + (255 - col[2]) * wh; D[o + 3] = Math.round((T[q] === 2 ? 255 : 200) * (inF ? 1 : 0.55)); // the background tubes burn dimmer, so the subject leads
      }
      for (var k2 = 0; k2 < 3; k2++) {
        core[k2].getContext("2d").putImageData(ims[k2], 0, 0);
        var out = cvs[k2].getContext("2d");
        // halo: the same tubes blurred wide and near, then the core on top
        out.globalCompositeOperation = "lighter";
        out.filter = "blur(" + (w / 70).toFixed(1) + "px)"; out.globalAlpha = 0.9; out.drawImage(core[k2], 0, 0);
        out.filter = "blur(" + (w / 220).toFixed(1) + "px)"; out.globalAlpha = 1; out.drawImage(core[k2], 0, 0);
        out.filter = "none"; out.drawImage(core[k2], 0, 0);
        out.globalCompositeOperation = "source-over";
      }
      return true;
    } catch (e) { return false; }
  }

  /** The brick wall at night, painted once (half scale). */
  function paintBricks(cv, P, u) {
    var W = cv.width, H = cv.height, ctx = cv.getContext("2d"), im = ctx.createImageData(W, H), O = im.data, Wl = rgb(P.wall);
    var bh = 3.4 * u, bw = 10 * u;
    for (var y = 0; y < H; y++) {
      var row = Math.floor(y / bh), off = (row % 2) * bw * 0.5, ry = y - row * bh;
      for (var x = 0; x < W; x++) {
        var col = Math.floor((x + off) / bw), rx = x + off - col * bw, mortar = ry < 0.35 * u || rx < 0.35 * u;
        var cx = x / W - 0.5, cy = y / H - 0.42, lit = 1.0 + 0.9 * clamp(1 - (cx * cx + cy * cy) * 3, 0, 1);
        var tone = (mortar ? 0.55 : 1 + 0.35 * (hash(col, row, 3) - 0.5) + 0.12 * (hash(x, y, 8) - 0.5)) * lit;
        var o = (y * W + x) * 4; O[o] = Wl[0] * tone + 2; O[o + 1] = Wl[1] * tone + 2; O[o + 2] = Wl[2] * tone + 2; O[o + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.wall }, "tubefx");
    host.setAttribute("data-why", "the whole video one brick wall at night; each photo traced into neon tubes that power on, every cut a power cut");
    var wall = document.createElement("canvas"); wall.width = Math.round(W / 2); wall.height = Math.round(H / 2);
    Object.assign(wall.style, { position: "absolute", left: "0", top: "0", width: px(W), height: px(H) }); host.appendChild(wall);
    try { paintBricks(wall, P, u / 2); } catch (e) { /* the plain wall colour stays */ }
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    // the wall's own glow from whatever sign is on (dims at every power cut)
    var glow = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 1, background: "radial-gradient(ellipse at 50% " + (L.tall ? "33%" : L.stack ? "35%" : "30% 50%") + ", " + P.halo + "40, " + P.halo + "10 45%, rgba(0,0,0,0) 70%)", mixBlendMode: "screen" });
    var dark = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 80, background: "#000", opacity: 0, pointerEvents: "none" });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : (Number.isFinite(o.endAt) ? o.endAt : t0 + 4);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var layer = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 3 + k, visibility: k === 0 ? "visible" : "hidden" });
      layer.setAttribute("data-why", photo ? "one neon sign traced from the photo; it powers on in three sections" : "a words-only beat: one big neon word sign");
      if (k > 0) tl.set(layer, { visibility: "visible" }, t0 - 0.04);
      if (tNext != null) tl.set(layer, { visibility: "hidden" }, tNext - 0.06);
      else if (Number.isFinite(o.endAt)) tl.set(layer, { visibility: "hidden" }, o.endAt + 0.7);
      // power on: section 0 at once, section 1 a beat later, section 2 stutters before it holds (sets only: a sign is on or off)
      var parts = [];
      var steps = [[0, [[0, 1]]], [1, [[0.1, 1]]], [2, [[0.18, 1], [0.24, 0.1], [0.3, 1], [0.36, 0.15], [0.46, 1]]]];
      var hum = 0.9 + 0.6 * hash(i, k, 2);
      var flick = function (node, list, base) {
        list.forEach(function (s) { tl.set(node, { opacity: s[1] }, base + s[0]); });
      };
      if (photo) {
        var SB = L.sign, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var box = div(layer, { left: px(SB.x), top: px(SB.y), width: px(SB.w), height: px(SB.h), transformOrigin: "50% 50%" });
        var cvs = [0, 1, 2].map(function () {
          var c = document.createElement("canvas"); c.width = Math.round(SB.w / 2); c.height = Math.round(SB.h / 2);
          Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: px(SB.w), height: px(SB.h), mixBlendMode: "screen", opacity: k === 0 ? "1" : "0" });
          box.appendChild(c); parts.push(c); return c;
        });
        var img = el("bi" + i);
        (function (cvs, img, fx, fy, seed) {
          var go = function () { paintSign(cvs, img, P, fx, fy, seed); };
          if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
        })(cvs, img, fx, fy, 17 + k * 5);
        if (k > 0) steps.forEach(function (st) { flick(cvs[st[0]], st[1], t0 - 0.02); });
        else { cvs[2].style.opacity = "0.15"; flick(cvs[2], [[0.08, 1], [0.14, 0.2], [0.2, 1]], 0); }
        // one section buzzes once while it is looked at
        if (tEnd - t0 > 2) flick(cvs[1], [[hum, 0.35], [hum + 0.07, 1], [hum + 0.14, 0.5], [hum + 0.2, 1]], t0);
        tl.fromTo(box, { scale: 1 }, { scale: 1.03, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      if (!photo) {
        // a words-only beat: one rounded neon tube frames the word sign
        var fr = L.stLine, ring = div(layer, { left: px(fr.x - 2 * u), top: px(fr.y), width: px(fr.w + 4 * u), height: px(fr.h), borderRadius: px(5 * u), border: px(0.7 * u) + " solid " + mixH(P.tubeA, "#ffffff", 0.35), boxShadow: "0 0 " + px(1.2 * u) + " " + P.halo + ", 0 0 " + px(4 * u) + " " + P.halo + ", inset 0 0 " + px(2.5 * u) + " " + P.halo + "88", zIndex: 4 });
        if (k > 0) { ring.style.opacity = "0"; flick(ring, [[0, 1], [0.08, 0.15], [0.16, 1], [0.22, 0.3], [0.3, 1]], t0 - 0.02); }
        tl.fromTo(ring, { scale: 1 }, { scale: 1.03, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      var wordsOn = function (node, at) {
        if (k === 0) { node.style.opacity = "1"; return; }
        node.style.opacity = "0"; flick(node, [[0, 1], [0.06, 0.2], [0.12, 1]], at);
      };
      if (kick && photo) {
        var KB = L.kick, kc = div(layer, { left: px(KB.x), top: px(KB.y), width: px(KB.w), height: px(KB.h), display: "flex", alignItems: "center", justifyContent: L.tall || L.stack ? "center" : "flex-start", zIndex: 5 });
        var kfs = Math.max(28, Math.min(KB.h * 0.75, 3 * u));
        var kt = div(kc, { position: "relative", color: P.emph, fontSize: px(kfs), textShadow: "0 0 " + px(0.15 * kfs) + " " + P.halo + ", 0 0 " + px(0.5 * kfs) + " " + P.halo }, "tubekick");
        kt.textContent = kick; wordsOn(kt, t0 + 0.05);
      }
      if (line) {
        var LB = photo ? L.line : L.stLine, al = L.tall || L.stack || !photo ? "center" : "left";
        var lb = div(layer, { left: px(LB.x), top: px(LB.y), width: px(LB.w), height: px(LB.h), display: "flex", alignItems: "center", justifyContent: al === "center" ? "center" : "flex-start", zIndex: 5 });
        var fs = fit(line, LB.w, LB.h, (photo ? (L.tall || L.stack ? 7.2 : 6.2) : 11) * u, photo ? (L.tall || L.stack ? 2 : 5) : 3);
        var tx = div(lb, { position: "relative", fontSize: px(fs), color: P.word, textAlign: al, textShadow: "0 0 " + px(0.06 * fs) + " " + P.haloB + ", 0 0 " + px(0.22 * fs) + " " + P.haloB + ", 0 0 " + px(0.5 * fs) + " " + P.haloB + "88" }, "tubeline");
        line.split(/(\*[^*]+\*)/).forEach(function (seg) {
          if (!seg) return;
          if (/^\*[^*]+\*$/.test(seg)) { var c = document.createElement("span"); c.textContent = seg.slice(1, -1); c.style.color = P.emph; c.style.whiteSpace = "nowrap"; c.style.textShadow = "0 0 " + px(0.06 * fs) + " " + P.halo + ", 0 0 " + px(0.25 * fs) + " " + P.halo + ", 0 0 " + px(0.55 * fs) + " " + P.halo; tx.appendChild(c); }
          else tx.appendChild(document.createTextNode(seg));
        });
        for (var t2 = 0; t2 < 12 && (tx.offsetHeight > LB.h || tx.scrollWidth > LB.w + 1) && fs > 3.2 * u; t2++) { fs *= 0.92; tx.style.fontSize = px(fs); }
        wordsOn(tx, t0 + (photo ? 0.22 : 0.02));
        tl.fromTo(lb, { scale: 1 }, { scale: photo ? 1.02 : 1.05, duration: Math.max(0.6, tEnd - t0), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      }
      if (tNext != null) {
        // the power cut: everything on this layer steps off, the wall goes dark, then the next sign comes on
        var offAt = tNext - 0.3;
        tl.set(layer, { opacity: 0.4 }, offAt); tl.set(layer, { opacity: 0.9 }, offAt + 0.06); tl.set(layer, { opacity: 0.12 }, offAt + 0.12); tl.set(layer, { opacity: 0 }, offAt + 0.2);
        tl.set(layer, { opacity: 1 }, tNext + 0.5);
        tl.set(glow, { opacity: 0.2 }, offAt + 0.12); tl.set(glow, { opacity: 1 }, tNext + 0.1);
        tl.set(dark, { opacity: 0.35 }, offAt + 0.2); tl.set(dark, { opacity: 0 }, tNext);
      }
    });
  }

  G.PulseTube = { build: build, palette: palette, layout: layout, hash: hash, sobel: sobel, tubes: tubes, section: section, vivid: vivid, fit: fit };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseTube;
})(typeof window !== "undefined" ? window : globalThis);
