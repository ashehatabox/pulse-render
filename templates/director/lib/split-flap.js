/*
 * Pulse Look part "flap" (Video styles plan §6.3 idea "Word props" family / the queue's "departures board"; after the
 * general grammar of mechanical split-flap boards in old stations and airports: a dark board of hinged flaps, each
 * character on its own two-part flap with a hinge line across its middle, characters riffling through the drum before
 * they settle, a picture panel made of hinged strips that fall one after another; nothing copied: no real board, station,
 * airline, destination, time, gate, number, typeface or logo; every part drawn by us from the brand's colours and fonts,
 * the owner's photos and words).
 *
 * data.lookWorld = "flap" (set by a Look's `world: "flap"`, e.g. look.split-flap). The whole video is ONE split-flap board
 * drawn on one canvas: the kicker on a row of small flaps, the line on rows of large flaps (upper case, the emphasis in
 * the brand colour), each flap riffling through a few seeded characters before it settles, left to right and row by row;
 * the photo on a PICTURE PANEL of hinged strips. Every cut the strips FALL one after another from the top (the old
 * picture's upper half folds down over the hinge to show the next picture) while every character flap riffles to the
 * next line. A words-only beat: the picture strips fall to blank flaps and the line takes more rows. A small status lamp
 * beside the kicker blinks so a held board never freezes. Deterministic: seeded riffles, drawn from timeline time only.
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
  var CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  /** Board, flap faces, letters, brand-colour letters (>= 4.5 on the flap), lamp. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#f2b632"), g = hexOk(brand && brand.ground, "#141414");
    var board = mixH("#0d0d0e", g, 0.18), flapT = mixH("#2a2a2c", g, 0.12), flapB = mixH("#212123", g, 0.12);
    var letter = mixH("#f4f1e8", a, 0.05), emph = a;
    for (var q = 0; q < 10 && con(emph, flapT) < 4.5; q++) emph = mixH(emph, "#ffffff", 0.2);
    var kick = mixH(letter, a, 0.35); for (var q2 = 0; q2 < 8 && con(kick, flapT) < 4.5; q2++) kick = mixH(kick, "#ffffff", 0.25);
    return { board: board, bezel: mixH(board, "#ffffff", 0.08), flapT: flapT, flapB: flapB, hinge: "#060606", letter: letter, emph: emph, kick: kick, lamp: emph, accent: a };
  }

  /** Lay the line out on flap rows: upper case, greedy word wrap into `cols` cells; flags the emphasis. Pure (tests). */
  function rows(line, cols) {
    var words = [];
    // a comma or quote mark written against the marked word belongs to it, or it stands alone ("Thursday ,") and can open the next row
    String(line || "").replace(/([^\s*]*)\*([^*]+)\*([^\s*]*)/g, "*$1$2$3*").split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; var em = /^\*[^*]+\*$/.test(seg); (em ? seg.slice(1, -1) : seg).split(/\s+/).forEach(function (w) { if (w) words.push({ w: w.toUpperCase(), em: em }); }); });
    var out = [], cur = [];
    var len = function (r) { return r.reduce(function (s, c) { return s + c.length; }, 0); };
    words.forEach(function (wd) {
      if (cur.length && len(cur) + 1 + wd.w.length > cols) { out.push(cur); cur = []; }
      if (cur.length) cur.push({ length: 1, ch: [" "], em: [false] });
      var ch = Array.from(wd.w); cur.push({ length: ch.length, ch: ch, em: ch.map(function () { return wd.em; }) });
    });
    if (cur.length) out.push(cur);
    return out.map(function (r) { var ch = [], em = []; r.forEach(function (p) { ch = ch.concat(p.ch); em = em.concat(p.em); }); return { ch: ch, em: em }; });
  }

  /** Fit: the fewest columns (12 → 20 on 9:16) that keep the line within `maxRows` and every word on one row. Pure. */
  function fit(line, minC, maxC, maxRows) {
    for (var c = minC; c <= maxC; c++) { var r = rows(line, c); if (r.length <= maxRows && r.every(function (x) { return x.ch.length <= c; })) return { cols: c, rows: r }; }
    return { cols: maxC, rows: rows(line, maxC).slice(0, maxRows) };
  }

  /** Board geometry in pixels. 9:16: kicker + line inside 288-1248 px, picture panel under it. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    if (tall) {
      L.kick = { x: 0.07 * W, y: 0.155 * H, w: 0.86 * W, h: 0.034 * H };
      L.text = { x: 0.07 * W, y: 0.195 * H, w: 0.86 * W, h: 0.235 * H };
      L.textBig = { x: 0.07 * W, y: 0.2 * H, w: 0.86 * W, h: 0.44 * H };
      L.pic = { x: 0.07 * W, y: 0.455 * H, w: 0.86 * W, h: 0.46 * H };
      L.strips = 6;
    } else {
      L.pic = { x: 0.05 * W, y: 0.08 * H, w: 0.42 * W, h: 0.84 * H };
      L.kick = { x: 0.51 * W, y: 0.16 * H, w: 0.44 * W, h: 0.05 * H };
      L.text = { x: 0.51 * W, y: 0.24 * H, w: 0.44 * W, h: 0.6 * H };
      L.textBig = { x: 0.08 * W, y: 0.24 * H, w: 0.84 * W, h: 0.52 * H };
      L.strips = 7;
    }
    return L;
  }

  /** A seeded riffle: the characters a flap shows on its way to `to`. Pure (tests). */
  function riffle(seed, to) {
    var s = (seed * 2654435761) >>> 0, n = 2 + (s % 4), out = [];
    for (var k = 0; k < n; k++) { s = (s * 1664525 + 1013904223) >>> 0; out.push(CHARS[s % CHARS.length]); }
    out.push(to); return out;
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.board }, "flapx");
    host.setAttribute("data-why", "the whole video one split-flap board: every character on its own hinged flap, the photo on a panel of hinged strips that fall at every cut");
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: px(W), height: px(H) }); host.appendChild(cv);
    var x = cv.getContext("2d");
    var cs = getComputedStyle(document.documentElement), headF = (cs.getPropertyValue("--head") || "").trim() || "sans-serif", bodyF = (cs.getPropertyValue("--body") || "").trim() || "sans-serif";
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // one fixed character grid for the whole video (the board does not change), sized for the longest line
    var allPhoto = shown.every(isPhoto);
    var box = L.text, maxRows = L.tall ? 4 : 6, minC = L.tall ? 11 : 8, maxC = L.tall ? 18 : 12, cols = minC;
    shown.forEach(function (i) { var f = fit(B[i].onScreen || "", minC, maxC, isPhoto(i) ? maxRows : (L.tall ? 7 : 6)); cols = Math.max(cols, f.cols); });
    var gap = 0.22 * u, cw = (box.w - (cols - 1) * gap) / cols, chH = cw * 1.42;
    var rowsPhoto = Math.max(1, Math.floor((box.h + gap) / (chH + gap)));
    var rowsAll = Math.max(rowsPhoto, Math.floor((L.textBig.h + gap) / (chH + gap)));
    if (!L.tall) rowsAll = rowsPhoto;
    var beats = shown.map(function (i, k) {
      var b = B[i], photo = isPhoto(i), f = rows(b.onScreen || "", cols).slice(0, photo ? rowsPhoto : rowsAll);
      var kick = typeof b.kicker === "string" ? b.kicker.trim().toUpperCase() : "";
      var img = photo ? el("bi" + i) : null, fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      return { i: i, k: k, photo: photo, rows: f, kick: kick, img: img, fx: fx, fy: fy, t0: k === 0 ? -0.9 : b.start - 0.3, pic: null };
    });
    // the picture panel's face for each photo, cover-cropped once at the panel's size
    var Pn = L.pic;
    beats.forEach(function (bt) {
      if (!bt.photo) return;
      var go = function () { try { var c = document.createElement("canvas"); c.width = Math.round(Pn.w); c.height = Math.round(Pn.h); var g = c.getContext("2d"), im = bt.img, iw = im.naturalWidth, ih = im.naturalHeight, k2 = Math.max(c.width / iw, c.height / ih), sw = c.width / k2, sh = c.height / k2; g.drawImage(im, Math.max(0, Math.min(iw - sw, bt.fx * iw - sw / 2)), Math.max(0, Math.min(ih - sh, bt.fy * ih - sh / 2)), sw, sh, 0, 0, c.width, c.height); bt.pic = c; draw(clock.t); } catch (e) { /* a blank panel */ } };
      if (bt.img.complete && bt.img.naturalWidth) go(); else bt.img.addEventListener("load", go, { once: true });
    });
    // the cell grid: text cells (rowsAll × cols) and kicker cells
    var klong = 0; shown.forEach(function (i) { var kk = typeof B[i].kicker === "string" ? B[i].kicker.trim().length : 0; klong = Math.max(klong, kk); });
    var kcols = Math.max(L.tall ? 12 : 9, Math.min(L.tall ? 22 : 16, klong + 1)), kgap = 0.25 * u, kw = Math.min((L.kick.w - 4 * u - (kcols - 1) * kgap) / kcols, L.kick.h / 1.3), kh = kw * 1.3;
    var cellAt = function (bt, r, c) { if (!bt) return { ch: " ", em: false }; var row = bt.rows[r]; if (!row) return { ch: " ", em: false }; var off = 0; return { ch: row.ch[c - off] || " ", em: !!row.em[c - off] }; };
    var kickAt = function (bt, c) { return bt && bt.kick ? (Array.from(bt.kick)[c] || " ") : " "; };
    var FL = 0.07; // one flap fall, seconds
    // which characters a flap shows at time t: the riffle of the beat that last reached it
    var flapState = function (t, key, cellOf, delayOf) {
      var cur = 0; for (var k = 0; k < beats.length; k++) if (t >= beats[k].t0 + delayOf(k)) cur = k; else break;
      var bt = beats[cur], prev = cur > 0 ? beats[cur - 1] : null, st = bt.t0 + delayOf(cur);
      var c1 = cellOf(bt), c0 = cellOf(prev);
      if (t < st || (cur === 0 && t < st)) return { a: c0, b: c0, p: 1 };
      if (c1.ch === c0.ch && c1.em === c0.em) return { a: c1, b: c1, p: 1 };
      var seq = riffle(key * 31 + cur * 7 + 1, c1.ch), tt = (t - st) / FL, j = Math.floor(tt);
      if (j >= seq.length) return { a: c1, b: c1, p: 1 };
      var from = j === 0 ? c0 : { ch: seq[j - 1], em: c1.em }, to = { ch: seq[j], em: j === seq.length - 1 ? c1.em : c1.em };
      return { a: from, b: to, p: tt - j };
    };
    var glyph = function (cx, cy, w, h, ch, em, fontPx, fam, half, kickRow) {
      if (!ch || ch === " ") return;
      x.save(); x.beginPath(); if (half === 0) x.rect(cx, cy, w, h / 2); else if (half === 1) x.rect(cx, cy + h / 2, w, h / 2); else x.rect(cx, cy, w, h); x.clip();
      x.fillStyle = kickRow ? P.kick : em ? P.emph : P.letter; x.font = "700 " + fontPx.toFixed(1) + "px " + fam; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(ch, cx + w / 2, cy + h / 2 + fontPx * 0.04); x.restore();
    };
    var flap = function (cx, cy, w, h, s, fontPx, fam, kickRow) {
      var r = Math.max(2, 0.09 * w);
      // the two static halves: top shows the next character, bottom the last one until the falling flap covers it
      x.fillStyle = P.flapT; x.fillRect(cx, cy, w, h / 2); x.fillStyle = P.flapB; x.fillRect(cx, cy + h / 2, w, h / 2);
      glyph(cx, cy, w, h, s.b.ch, s.b.em, fontPx, fam, 0, kickRow);
      glyph(cx, cy, w, h, s.p >= 1 ? s.b.ch : s.a.ch, s.p >= 1 ? s.b.em : s.a.em, fontPx, fam, 1, kickRow);
      if (s.p < 1) {
        var hy = cy + h / 2;
        if (s.p < 0.5) { var f = Math.cos(s.p * Math.PI); x.save(); x.translate(0, hy); x.scale(1, f); x.translate(0, -hy); x.fillStyle = P.flapT; x.fillRect(cx, cy, w, h / 2); glyph(cx, cy, w, h, s.a.ch, s.a.em, fontPx, fam, 0, kickRow); x.restore(); x.fillStyle = "rgba(0,0,0," + (0.45 * (1 - f)).toFixed(3) + ")"; x.fillRect(cx, hy - (h / 2) * f, w, (h / 2) * f); }
        else { var f2 = -Math.cos(s.p * Math.PI); x.save(); x.translate(0, hy); x.scale(1, f2); x.translate(0, -hy); x.fillStyle = P.flapB; x.fillRect(cx, hy, w, h / 2); glyph(cx, cy, w, h, s.b.ch, s.b.em, fontPx, fam, 1, kickRow); x.restore(); x.fillStyle = "rgba(0,0,0," + (0.35 * (1 - f2)).toFixed(3) + ")"; x.fillRect(cx, hy, w, (h / 2) * f2); }
      }
      x.fillStyle = "rgba(0,0,0,0.42)"; x.fillRect(cx, cy + h / 2 - 1, w, Math.max(1.5, 0.014 * h));
      x.fillStyle = "rgba(255,255,255,0.05)"; x.fillRect(cx, cy, w, Math.max(1, 0.02 * h));
      void r;
    };
    // the picture strips: each strip a hinged flap of the panel (top half of the old picture falls over the hinge)
    var NS = L.strips, sg = 0.25 * u, sh = (Pn.h - (NS - 1) * sg) / NS;
    var zoomOf = function (bt, t) { var k = beats.indexOf(bt), tN = beats[k + 1] ? beats[k + 1].t0 : lastAt; return 1 + 0.05 * Math.max(0, Math.min(1, (t - Math.max(0, bt.t0)) / Math.max(1, tN - Math.max(0, bt.t0)))); };
    var NOW = 0;
    // the picture pushes in slowly within its panel (a reason to keep looking: the eye walks in to the subject)
    var face = function (bt, sx, sy, sw2, shh, dx, dy) { if (bt && bt.pic) { var z = zoomOf(bt, NOW), cw2 = bt.pic.width, ch2 = bt.pic.height, ox = (cw2 - cw2 / z) * bt.fx, oy = (ch2 - ch2 / z) * bt.fy; x.drawImage(bt.pic, ox + sx / z, oy + sy / z, sw2 / z, shh / z, dx, dy, sw2, shh); } else { x.fillStyle = P.flapT; x.fillRect(dx, dy, sw2, shh); } };
    var stripState = function (t, s) {
      var delay = function (k) { return beats[k].photo || k > 0 ? 0.04 + s * 0.06 : 0; };
      var cur = 0; for (var k = 0; k < beats.length; k++) if (t >= beats[k].t0 + delay(k)) cur = k; else break;
      var bt = beats[cur], prev = cur > 0 ? beats[cur - 1] : null, st = bt.t0 + delay(cur), p = Math.min(1, Math.max(0, (t - st) / 0.2));
      if (cur === 0) p = 1;
      return { a: prev && prev.photo ? prev : null, b: bt.photo ? bt : null, p: p };
    };
    var drawStrip = function (t, s) {
      var st = stripState(t, s), y0 = Pn.y + s * (sh + sg), oy = s * (sh + sg), hy = y0 + sh / 2, w = Pn.w;
      face(st.b, 0, oy, w, sh / 2, Pn.x, y0);
      face(st.p >= 1 ? st.b : st.a, 0, oy + sh / 2, w, sh / 2, Pn.x, hy);
      if (st.p < 1) {
        if (st.p < 0.5) { var f = Math.cos(st.p * Math.PI); x.save(); x.translate(0, hy); x.scale(1, f); x.translate(0, -hy); face(st.a, 0, oy, w, sh / 2, Pn.x, y0); x.restore(); x.fillStyle = "rgba(0,0,0," + (0.5 * (1 - f)).toFixed(3) + ")"; x.fillRect(Pn.x, hy - (sh / 2) * f, w, (sh / 2) * f); }
        else { var f2 = -Math.cos(st.p * Math.PI); x.save(); x.translate(0, hy); x.scale(1, f2); x.translate(0, -hy); face(st.b, 0, oy + sh / 2, w, sh / 2, Pn.x, hy); x.restore(); x.fillStyle = "rgba(0,0,0," + (0.4 * (1 - f2)).toFixed(3) + ")"; x.fillRect(Pn.x, hy, w, (sh / 2) * f2); }
      }
      x.fillStyle = "rgba(6,6,6,0.55)"; x.fillRect(Pn.x, hy - 1, w, 2);
      x.fillStyle = "rgba(0,0,0,0.1)"; x.fillRect(Pn.x, hy, w, sh * 0.06);
    };
    var lampOn = function (t) { return Math.floor(t * 1.6) % 2 === 0; };
    var draw = function (t) {
      NOW = t;
      x.fillStyle = P.board; x.fillRect(0, 0, W, H);
      // bezel lines framing the rows
      x.fillStyle = P.bezel; x.fillRect(0.04 * W, L.kick.y - 1.6 * u, 0.92 * W, Math.max(2, 0.2 * u));
      // kicker row: small flaps, a status lamp before them
      var kx0 = L.kick.x + 4 * u, ky = L.kick.y + (L.kick.h - kh) / 2;
      x.fillStyle = lampOn(t) ? P.lamp : mixH(P.board, P.lamp, 0.25); x.beginPath(); x.arc(L.kick.x + 1.4 * u, ky + kh / 2, 1.1 * u, 0, Math.PI * 2); x.fill();
      for (var c = 0; c < kcols; c++) { var s = flapState(t, 1000 + c, function (bt) { return { ch: kickAt(bt, c), em: false }; }, function (k) { return 0.02 * c; }); flap(kx0 + c * (kw + kgap), ky, kw, kh, s, kh * 0.62, bodyF, true); }
      // text rows (all rows of the board; on 9:16 a words-only beat uses the rows over the picture panel too)
      var tall = L.tall, nr = tall ? rowsAll : rowsPhoto;
      for (var r = 0; r < nr; r++) {
        var cy = box.y + r * (chH + gap); if (r >= rowsPhoto && !tall) break;
        var overPanel = r >= rowsPhoto;
        for (var c2 = 0; c2 < cols; c2++) {
          (function (r, c2) {
            if (overPanel) { var curB = 0; for (var k = 0; k < beats.length; k++) if (t >= beats[k].t0) curB = k; var bt = beats[curB], pv = curB > 0 ? beats[curB - 1] : null; if (bt.photo && (!pv || pv.photo || t > bt.t0 + 0.6)) return; }
            var s = flapState(t, r * 97 + c2, function (bt) { return cellAt(bt, r, c2); }, function (k) { return 0.035 * c2 + 0.09 * r; });
            flap(box.x + c2 * (cw + gap), cy, cw, chH, s, Math.min(chH * 0.66, cw * 1.02), headF, false);
          })(r, c2);
        }
      }
      // the picture panel under the rows (on 9:16 it gives way to flaps on a words-only beat)
      var curP = 0; for (var k = 0; k < beats.length; k++) if (t >= beats[k].t0) curP = k;
      var bp = beats[curP], pp = curP > 0 ? beats[curP - 1] : null, panelOn = bp.photo || (pp && pp.photo && t < bp.t0 + 0.6) || !tall;
      // a soft sheen travels slowly across the board, as hall light moving on the glass in front of it
      var sp = ((t / 7) % 1) * 1.8 - 0.4, sgx = x.createLinearGradient(sp * W - 0.3 * W, 0, sp * W + 0.3 * W, H * 0.4);
      sgx.addColorStop(0, "rgba(255,255,255,0)"); sgx.addColorStop(0.5, "rgba(255,255,255,0.05)"); sgx.addColorStop(1, "rgba(255,255,255,0)");
      if (panelOn) { x.fillStyle = P.hinge; x.fillRect(Pn.x - 0.6 * u, Pn.y - 0.6 * u, Pn.w + 1.2 * u, Pn.h + 1.2 * u); for (var s3 = 0; s3 < NS; s3++) drawStrip(t, s3); }
      x.fillStyle = sgx; x.fillRect(0, 0, W, H);
    };
    var clock = { t: 0 };
    tl.fromTo(clock, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: function () { draw(clock.t); } }, 0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(clock.t); });
    draw(0);
    cv.setAttribute("data-why", "characters riffle through the drum before they settle, left to right, row by row: the board's own way of saying a new line has arrived");
    tl.set(host, { visibility: "hidden" }, lastAt);
    void allPhoto;
  }

  G.PulseFlap = { build: build, palette: palette, rows: rows, fit: fit, layout: layout, riffle: riffle };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseFlap;
})(typeof window !== "undefined" ? window : globalThis);
