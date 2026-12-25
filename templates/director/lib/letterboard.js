/*
 * Pulse Look part "felt" (Video styles plan section 6.3, layout Looks; after the general grammar of a changeable felt
 * letter board: a dark ribbed felt panel in a thin wooden frame on a wall, white plastic letters pressed into its grooves
 * by hand, a few in a colour; nothing copied, no real shop, sign or product; only the owner's own words).
 *
 * data.lookWorld = "felt" (set by a Look's `world: "felt"`, e.g. look.letterboard). The whole video is ONE letter board
 * hung on the brand's wall. Every line is SET in loose plastic letters that pop into the grooves one by one (the key
 * word in the accent colour, the kicker as a small top row), and PULLED at the next cut, the letters dropping out of
 * their grooves. Each photo is an instant print with a white border clipped by a wooden peg above the board (beside it
 * on square and wide frames): at the cut the old print is unclipped and slides away, the next swings in and settles.
 * A words-only beat clips a kraft tag with the kicker in place of the print. Window light drifts across the wall.
 * Deterministic: every letter is an element placed once on a monospaced cell grid; motion only from the timeline;
 * scatter from a seeded hash.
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
  /** Seeded hash in [0, 1). */
  var hash = function (n) { var s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

  /** Wall, felt, letters, accent letters, frame wood, print paper, tag colours. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#e4572e"), g = hexOk(brand && brand.ground, "#f6efe4"), k = hexOk(brand && brand.ink, "#33241b");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    // the wall is the brand's ground (a plaster version of it), the felt a near-black leaned to the brand's dark tone
    var wall = mixH(g, lum(g) > 0.5 ? "#ffffff" : "#000000", 0.08);
    var felt = mixH(dark, "#161515", 0.62); for (var q = 0; q < 8 && lum(felt) > 0.03; q++) felt = mixH(felt, "#000000", 0.25);
    var letter = "#f3f0e8";
    var emph = a; for (var q2 = 0; q2 < 12 && con(emph, felt) < 3.2; q2++) emph = mixH(emph, "#ffffff", 0.12);
    var wood = mixH("#b98a57", a, 0.12); if (con(wood, wall) < 1.5) wood = mixH(wood, lum(wall) > 0.4 ? "#3a2614" : "#e0c29a", 0.45);
    var tag = "#c9a77a", tagInk = "#2a1d12";
    return { wall: wall, felt: felt, groove: mixH(felt, "#000000", 0.55), rib: mixH(felt, "#ffffff", 0.07), letter: letter, emph: emph, wood: wood, woodDark: mixH(wood, "#000000", 0.35), print: "#f7f5ef", tag: tag, tagInk: tagInk, light: light };
  }

  /** Places in pixels. 9:16: the board's letters inside 288-1248 px. Pure (tests). */
  function layout(W, H) {
    var tall = W < H * 0.9, wide = W > H * 1.3, u = Math.min(W, H) / 100, L = { tall: tall, wide: wide, u: u };
    if (tall) {
      L.print = { cx: 0.5 * W, top: 0.06 * H, w: 0.7 * W, h: 0.335 * H };
      L.board = { x: 0.05 * W, y: 0.42 * H, w: 0.9 * W, h: 0.24 * H };
      L.tray = { x: 0.12 * W, y: 0.685 * H, w: 0.76 * W, h: 0.055 * H };
      L.dado = 0.82 * H;
    } else if (!wide) {
      L.print = { cx: 0.27 * W, top: 0.1 * H, w: 0.4 * W, h: 0.62 * H };
      L.board = { x: 0.5 * W, y: 0.16 * H, w: 0.45 * W, h: 0.68 * H };
      L.tray = null;
    } else {
      L.print = { cx: 0.27 * W, top: 0.1 * H, w: 0.34 * W, h: 0.66 * H };
      L.board = { x: 0.48 * W, y: 0.1 * H, w: 0.44 * W, h: 0.8 * H };
      L.tray = null;
    }
    L.frame = Math.max(10, 1.6 * u);
    L.inner = { x: L.board.x + L.frame + 2.2 * u, y: L.board.y + L.frame + 1.6 * u, w: L.board.w - 2 * L.frame - 4.4 * u, h: L.board.h - 2 * L.frame - 3.2 * u };
    return L;
  }

  /**
   * Set a line on the board: greedy word wrap on a monospaced cell grid. Returns { f, cw, pitch, rows: [[{ch, emph}]] }
   * for the biggest letter size that fits `w` x `h` with a kicker row on top (when `kick`). Pure (tests).
   */
  function setLine(text, kick, w, h, maxF) {
    // words as letter lists; punctuation right after an emphasised word stays on that word
    var words = [], glue = false;
    String(text || "").split(/(\*[^*]+\*)/).forEach(function (seg) {
      if (!seg) return; var isE = /^\*[^*]+\*$/.test(seg), s = isE ? seg.slice(1, -1) : seg;
      s.split(/(\s+)/).forEach(function (tok, ti) {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { glue = false; return; }
        var chars = tok.toUpperCase().split("").map(function (ch) { return { ch: ch, e: isE }; });
        if (glue && ti === 0 && words.length) words[words.length - 1] = words[words.length - 1].concat(chars); else words.push(chars);
        glue = true;
      });
    });
    var kk = String(kick || "").toUpperCase().trim();
    for (var f = maxF; f >= 10; f *= 0.94) {
      var cw = f * 0.78, pitch = f * 1.32, cols = Math.floor(w / cw), rows = [], cur = [], len = 0, ok = true;
      words.forEach(function (o) {
        if (!ok) return;
        if (o.length > cols) { ok = false; return; }
        var need = (len ? 1 : 0) + o.length;
        if (len + need > cols) { rows.push(cur); cur = []; len = 0; need = o.length; }
        if (len) cur.push({ ch: " ", e: false });
        for (var c = 0; c < o.length; c++) cur.push(o[c]);
        len += need;
      });
      if (cur.length) rows.push(cur);
      if (!ok) continue;
      var kf = Math.min(f * 0.62, maxF * 0.5), kRows = kk ? 1 : 0, kOk = !kk || kk.length * kf * 0.86 <= w;
      if (!kOk) kf = w / (kk.length * 0.86);
      var total = rows.length * pitch + (kRows ? kf * 1.32 + f * 0.35 : 0);
      if (total <= h && rows.length <= 4) return { f: f, cw: cw, pitch: pitch, rows: rows, kick: kk, kf: kf };
    }
    return { f: 10, cw: 7.8, pitch: 13.2, rows: [], kick: kk, kf: 8 };
  }

  /** A print's sway on its peg (degrees), from the timeline time only. Pure (tests). */
  function sway(t, amp) { return amp * (0.7 * Math.sin(t * 1.1 + 0.4) + 0.3 * Math.sin(t * 2.3 + 1.7)); }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.wall }, "feltx");
    host.setAttribute("data-why", "the whole video one felt letter board on the brand's wall: each line set in plastic letters, each photo a print clipped above it");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.7 : (shown.length ? B[shown[shown.length - 1]].start + 4 : 4);
    var dur = lastAt + 1;
    // the room: plaster wall with a fine noise, window light drifting across it
    var cam = div(host, { left: 0, top: 0, width: px(W), height: px(H), transformOrigin: "50% 45%" });
    cam.setAttribute("data-why", "the camera breathes in slowly on the wall");
    tl.fromTo(cam, { scale: 1.0 }, { scale: 1.035, duration: dur, ease: "none", immediateRender: true }, 0);
    var plaster = div(cam, { left: 0, top: 0, width: px(W), height: px(H), background: "radial-gradient(ellipse at 30% 20%, " + mixH(P.wall, "#ffffff", 0.08) + ", " + P.wall + " 55%, " + mixH(P.wall, "#000000", 0.12) + ")" });
    plaster.setAttribute("data-why", "plaster wall in the brand's ground");
    if (L.dado) {
      // 9:16: a wooden dado rail with darker panelling below it (under the apps' buttons, no words)
      var dado = div(cam, { left: 0, top: px(L.dado), width: px(W), height: px(H - L.dado), zIndex: 1, background: "repeating-linear-gradient(90deg, " + mixH(P.wall, "#000000", 0.16) + " 0 " + px(0.235 * W) + ", " + mixH(P.wall, "#000000", 0.24) + " " + px(0.235 * W) + " " + px(0.25 * W) + ")" });
      dado.setAttribute("data-why", "a dado rail and panelling under the board, so the room reads as a room");
      div(dado, { left: 0, top: 0, width: px(W), height: px(1.6 * u), background: "linear-gradient(180deg, " + mixH(P.wood, "#ffffff", 0.15) + ", " + P.woodDark + ")", boxShadow: "0 " + px(0.6 * u) + " " + px(1.2 * u) + " rgba(0,0,0,0.3)" });
    }
    var sun = div(cam, { left: px(-0.6 * W), top: px(-0.2 * H), width: px(0.7 * W), height: px(1.4 * H), background: "linear-gradient(90deg, rgba(255,250,235,0), rgba(255,248,230,0.16), rgba(255,250,235,0))", transform: "rotate(14deg)", zIndex: 1 });
    sun.setAttribute("data-why", "window light drifting slowly across the wall");
    tl.fromTo(sun, { x: 0 }, { x: 1.9 * W, duration: dur, ease: "none", immediateRender: true }, 0);
    // the board: wooden frame, felt with horizontal ribs and grooves
    var Bd = L.board, fr = L.frame;
    var board = div(cam, { left: px(Bd.x), top: px(Bd.y), width: px(Bd.w), height: px(Bd.h), zIndex: 3, background: P.wood, borderRadius: px(0.6 * u), boxShadow: "0 " + px(1.6 * u) + " " + px(3.2 * u) + " rgba(0,0,0,0.35)" });
    board.setAttribute("data-why", "the letter board: a thin wooden frame round dark ribbed felt");
    var grain = "repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, rgba(255,255,255,0.04) 2px 7px)";
    board.style.backgroundImage = grain + ", linear-gradient(180deg, " + mixH(P.wood, "#ffffff", 0.12) + ", " + P.wood + " 40%, " + P.woodDark + ")";
    var pitchRib = Math.max(6, 0.9 * u);
    var felt = div(board, { left: px(fr), top: px(fr), width: px(Bd.w - 2 * fr), height: px(Bd.h - 2 * fr), overflow: "hidden", background: "repeating-linear-gradient(180deg, " + P.felt + " 0 " + px(pitchRib * 0.62) + ", " + P.groove + " " + px(pitchRib * 0.62) + " " + px(pitchRib * 0.8) + ", " + P.rib + " " + px(pitchRib * 0.8) + " " + px(pitchRib) + ")", boxShadow: "inset 0 " + px(0.6 * u) + " " + px(1.4 * u) + " rgba(0,0,0,0.6)" });
    if (L.tall && L.tray) {
      // 9:16: a little wooden ledge under the board with a few loose letters lying in it (no words; the apps' buttons)
      var T = L.tray, tray = div(cam, { left: px(T.x), top: px(T.y), width: px(T.w), height: px(T.h), zIndex: 2, background: "linear-gradient(180deg, " + mixH(P.wood, "#ffffff", 0.1) + ", " + P.woodDark + ")", borderRadius: px(0.5 * u), boxShadow: "0 " + px(1 * u) + " " + px(2 * u) + " rgba(0,0,0,0.3)" });
      tray.setAttribute("data-why", "a wooden ledge with spare letters lying face down and on their sides, not spelling anything");
      for (var s = 0; s < 9; s++) {
        var sl = div(tray, { left: px(T.w * (0.06 + 0.1 * s + 0.03 * hash(s + 3))), top: px(T.h * (0.18 + 0.3 * hash(s + 9))), width: px(2.6 * u), height: px(3.2 * u), background: s % 4 === 1 ? P.emph : P.letter, borderRadius: px(0.3 * u), opacity: 0.85, transform: "rotate(" + (hash(s + 17) * 140 - 70).toFixed(0) + "deg) scaleY(0.35)", boxShadow: "0 1px 2px rgba(0,0,0,0.4)" });
        sl.setAttribute("data-layout-ignore", "1");
      }
    }
    // the peg and string for the print (the string is fixed; the print hangs from the peg)
    var Pr = L.print, pegY = Pr.top - 1.2 * u;
    var str = div(cam, { left: px(Pr.cx - Pr.w * 0.6), top: px(pegY - 0.25 * u), width: px(Pr.w * 1.2), height: px(Math.max(2, 0.28 * u)), background: mixH(P.wall, "#000000", 0.45), zIndex: 4, borderRadius: "2px" });
    str.setAttribute("data-why", "a string across the wall the prints are pegged to");
    var hook = function (x) { div(cam, { left: px(x - 0.7 * u), top: px(pegY - 0.9 * u), width: px(1.4 * u), height: px(1.4 * u), borderRadius: "50%", background: P.woodDark, zIndex: 4 }); };
    hook(Pr.cx - Pr.w * 0.6); hook(Pr.cx + Pr.w * 0.6);
    var peg = function (par) {
      var pg = div(par, { left: px(Pr.w / 2 - 1.1 * u), top: px(-3.6 * u), width: px(2.2 * u), height: px(6 * u), background: "linear-gradient(90deg, " + P.woodDark + ", " + mixH(P.wood, "#ffffff", 0.2) + " 45%, " + P.wood + ")", borderRadius: px(0.5 * u), zIndex: 3, boxShadow: "0 1px 3px rgba(0,0,0,0.4)" });
      div(pg, { left: px(-0.3 * u), top: px(2.4 * u), width: px(2.8 * u), height: px(0.7 * u), background: "#9aa0a6", borderRadius: px(0.3 * u) });
    };
    var lettersOf = function (par, R, line, kick, maxF) {
      var st = setLine(line, kick, R.w, R.h, maxF), list = [];
      var total = st.rows.length * st.pitch + (st.kick ? st.kf * 1.32 + st.f * 0.35 : 0), y = R.y + (R.h - total) / 2;
      // rows snap to the felt's ribs, so letters sit in grooves
      var snap = function (v) { return Math.round(v / pitchRib) * pitchRib; };
      // each letter a cell-wide piece; the glyph squeezed to 80% (letter-board letters are narrow), so even a W stays in its cell
      var put = function (ch, cx, top, f, cell, color) {
        if (ch === " ") return null;
        var d = div(par, { left: px(cx - cell / 2), top: px(top), width: px(cell), height: px(f * 1.02), color: color, fontSize: px(f), lineHeight: px(f), textAlign: "center", zIndex: 5, textShadow: "0 " + px(f * 0.04) + " " + px(f * 0.06) + " rgba(0,0,0,0.55)" }, "feltch");
        var sp = document.createElement("span"); sp.textContent = ch; Object.assign(sp.style, { display: "inline-block", transform: "scaleX(0.8)" }); d.appendChild(sp);
        list.push(d); return d;
      };
      if (st.kick) {
        var ky = snap(y), kcw = st.kf * 0.86, kx0 = R.x + (R.w - st.kick.length * kcw) / 2;
        for (var c = 0; c < st.kick.length; c++) put(st.kick[c], kx0 + (c + 0.5) * kcw, ky, st.kf, kcw * 0.96, P.emph);
        y = Math.max(y + st.kf * 1.32 + st.f * 0.35, ky + st.kf * 1.1 + pitchRib);
      }
      st.rows.forEach(function (row, r) {
        var ry = snap(y + r * st.pitch), x0 = R.x + (R.w - row.length * st.cw) / 2;
        row.forEach(function (c2, ci) { put(c2.ch, x0 + (ci + 0.5) * st.cw, ry, st.f, st.cw * 0.96, c2.e ? P.emph : P.letter); });
      });
      return list;
    };
    var In = L.inner, boardText = { x: In.x - Bd.x - fr, y: In.y - Bd.y - fr, w: In.w, h: In.h };
    var prev = null;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var tOut = tNext != null ? tNext : lastAt;
      // the line, letter by letter, inside the felt
      var lay = div(felt, { left: 0, top: 0, width: px(Bd.w - 2 * fr), height: px(Bd.h - 2 * fr), zIndex: 2 + k, visibility: k === 0 ? "visible" : "hidden" });
      lay.setAttribute("data-why", "the line set by hand in plastic letters, the key word in the accent colour, the kicker on the top row");
      var box = { x: boardText.x, y: boardText.y, w: boardText.w, h: boardText.h };
      var letters = lettersOf(lay, box, line, kick, (L.tall ? 8.2 : 6.6) * u);
      if (k > 0) tl.set(lay, { visibility: "visible" }, t0);
      tl.set(lay, { visibility: "hidden" }, tOut + 0.45);
      if (k > 0) {
        var step = Math.min(0.03, 0.5 / Math.max(1, letters.length));
        letters.forEach(function (d, j) {
          tl.fromTo(d, { y: 0.5 * u + 0.25 * parseFloat(d.style.fontSize), rotation: (hash(j + 7 * k) - 0.5) * 16, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 0.22, ease: "back.out(2.2)", immediateRender: true }, t0 + 0.12 + j * step);
        });
      }
      // pulled at the next cut: letters drop out of their grooves in a seeded order
      if (tNext != null) {
        letters.forEach(function (d, j) {
          tl.to(d, { y: 4 * u + hash(j + 31 * k) * 6 * u, rotation: (hash(j + 13 * k) - 0.5) * 70, opacity: 0, duration: 0.3, ease: "power2.in", immediateRender: false }, tNext - 0.26 + hash(j + 5 * k) * 0.16);
        });
      }
      // the print (or a kraft tag with the kicker on a words-only beat), hanging from the peg
      var pw = Pr.w, ph = Pr.h;
      var hang = div(cam, { left: px(Pr.cx - pw / 2), top: px(Pr.top), width: px(pw), height: px(ph), zIndex: 4 + (k % 2), transformOrigin: "50% " + px(-1.2 * u), visibility: k === 0 ? "visible" : "hidden" });
      if (photo) {
        hang.setAttribute("data-why", "the photo as an instant print with a white border, clipped by a wooden peg");
        var bw = Math.max(10, 1.6 * u), bb = Math.max(26, 6 * u);
        var card = div(hang, { left: 0, top: 0, width: px(pw), height: px(ph), background: P.print, boxShadow: "0 " + px(1.2 * u) + " " + px(2.6 * u) + " rgba(0,0,0,0.38)" });
        var win = div(card, { left: px(bw), top: px(bw), width: px(pw - 2 * bw), height: px(ph - bw - bb), overflow: "hidden", background: "#222" });
        var img = el("bi" + i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pim = div(win, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: "url(" + (img && img.src ? img.src : "") + ")", backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%", transformOrigin: (fx * 100).toFixed(0) + "% " + (fy * 100).toFixed(0) + "%", filter: "saturate(0.92) contrast(1.04)" });
        if (o.paint) o.paint(pim);
        div(win, { left: 0, top: 0, width: "100%", height: "100%", background: "linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0) 40%, rgba(0,0,0,0.12))" });
        tl.fromTo(pim, { scale: 1.02 }, { scale: 1.09, duration: Math.max(1, tOut - t0 + 0.6), ease: "sine.inOut", immediateRender: k === 0 }, t0);
      } else {
        hang.setAttribute("data-why", "a words-only beat: a kraft tag with the kicker clipped where the print hangs");
        var tg = div(hang, { left: px(pw * 0.12), top: 0, width: px(pw * 0.76), height: px(ph * 0.7), background: "linear-gradient(170deg, " + mixH(P.tag, "#ffffff", 0.1) + ", " + P.tag + ")", borderRadius: px(1.2 * u), boxShadow: "0 " + px(1.2 * u) + " " + px(2.6 * u) + " rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" });
        div(tg, { left: px(pw * 0.38 - 1.4 * u), top: px(2.2 * u), width: px(2.8 * u), height: px(2.8 * u), borderRadius: "50%", background: P.wall, boxShadow: "inset 0 1px 3px rgba(0,0,0,0.5)" });
        var tt = div(tg, { position: "relative", width: px(pw * 0.62), color: P.tagInk, fontSize: px(L.tall ? 9 * u : 6 * u), lineHeight: 1.05, textWrap: "balance" }, "feltkick");
        tt.textContent = kick || "\u2022 \u2022 \u2022";
        for (var n = 0; n < 16 && (tt.scrollWidth > pw * 0.62 + 1 || tt.offsetHeight > ph * 0.5); n++) tt.style.fontSize = px(parseFloat(tt.style.fontSize) * 0.9);
      }
      peg(hang);
      var hold = Math.max(1, tOut - t0);
      if (k > 0) {
        tl.set(hang, { visibility: "visible" }, t0 - 0.05);
        tl.fromTo(hang, { y: -ph - 8 * u, rotation: -9 }, { y: 0, rotation: 0, duration: 0.55, ease: "power3.out", immediateRender: false }, t0 - 0.05);
      }
      // swings gently on its peg while held (never frozen)
      var swing = { t: 0 };
      tl.fromTo(swing, { t: t0 }, { t: t0 + hold, duration: hold, ease: "none", immediateRender: false, onUpdate: function () { if (swing.t >= t0 + 0.5 || k === 0) hang.style.rotate = sway(swing.t, 1.4).toFixed(3) + "deg"; } }, t0);
      if (tNext != null) {
        // unclipped, it drops BEHIND the board (never across the new letters)
        tl.set(hang, { zIndex: 2 }, tNext - 0.1);
        tl.to(hang, { y: H, rotation: 7, duration: 0.42, ease: "power2.in", immediateRender: false }, tNext - 0.1);
        tl.set(hang, { visibility: "hidden" }, tNext + 0.4);
      } else tl.set(hang, { visibility: "hidden" }, lastAt);
      prev = hang;
    });
  }

  G.PulseFelt = { build: build, palette: palette, layout: layout, setLine: setLine, sway: sway };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseFelt;
})(typeof window !== "undefined" ? window : globalThis);
