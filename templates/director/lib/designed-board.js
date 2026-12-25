/*
 * Pulse Look part "board" (Video styles plan §3, Look 17 "Designed board"; method from cinematic-skill, MIT,
 * github.com/Moh4696/cinematic-skill — rules and ideas ported, no code copied).
 *
 * data.lookWorld = "board" (set by a Look's `world: "board"`, e.g. look.designed-board). The whole video is ONE
 * continuous camera over ONE designed board in #fx (z 6) over the usual pictures. There are no cuts:
 *   - every photo beat is a "station": its photo pinned to the board as a print (cream border, a pin, a tilt, a hard
 *     offset shadow), its line on an index card beside it, its kicker (when the owner gives one) as an ink stamp that
 *     slams onto the print's corner with a small camera shake;
 *   - a statement beat is a station with one big index card;
 *   - the stations sit on the board in a snake (2 columns on 9:16, 3 on square / wide), so the camera always travels
 *     a short way, and a string (the brand accent) is drawn pin to pin as the camera travels along it;
 *   - while the camera holds on a station it drifts a little toward the next one; a spotlight fixed to the frame dims
 *     everything but the station in view, and stations already visited dim a little;
 *   - the last station ends on a pull-back to the whole board (the payoff: everything read so far, as one composed
 *     board), when its beat is long enough.
 * Word locks (E13, beat.locks): the card's words come in as they are said; the stamp lands on its kicker word when it
 * is heard (a lock from "kicker"), else on the beat's first number / accent lock, else just after the camera arrives.
 * Boards (data.board, or the Look's `board`): cork (default), slate, blueprint, paper — all tinted by the brand ground.
 * Frame 0 is the first station finished (print, card and stamp in place). Words: only the owner's (onScreen, kicker).
 * Deterministic: a seeded LCG for the layout, no clock, no Math.random.
 */
(function (G) {
  "use strict";

  var KINDS = ["cork", "slate", "blueprint", "paper"];
  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgbOf = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mixA = function (a, b, t) { var x = rgbOf(a), y = rgbOf(b); return x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }); };
  var css = function (c, a) { return a == null ? "rgb(" + c.join(", ") + ")" : "rgba(" + c.join(", ") + ", " + a + ")"; };
  var hex = function (c) { return "#" + c.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); };
  var lum = function (h) { var c = rgbOf(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  function lcg(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /** The board kind: data.board if valid, else the Look's, else cork. Pure (tests). */
  function kindOf(v) { return KINDS.indexOf(v) >= 0 ? v : "cork"; }

  /**
   * Station origins (top-left, board pixels) in a snake, plus the board size. Pure (tests). Square/wide rows sit a full
   * frame apart (audit 23: a four-line card from the row above hung into the next station at 0.92 H).
   * n stations, W × H frame. Returns { pos: [{x, y}], BW, BH, cols }.
   */
  function stations(n, W, H, seed) {
    var wide = W >= H * 0.9;
    var cols = Math.max(1, Math.min(n, wide ? 3 : 2));
    var SX = (wide ? 0.97 : 0.98) * W, SY = (wide ? 1.02 : 0.66) * H, M = 0.1 * Math.min(W, H);
    var r = lcg(seed || 17);
    var pos = [];
    for (var k = 0; k < n; k++) {
      var row = Math.floor(k / cols), c = k % cols;
      if (row % 2) c = cols - 1 - c;
      pos.push({ x: M + c * SX + (r() - 0.5) * 0.03 * W, y: M + row * SY + (r() - 0.5) * 0.06 * H });
    }
    var rows = Math.ceil(n / cols);
    var BW = 2 * M + (cols - 1) * SX + W + 0.03 * W, BH = 2 * M + (rows - 1) * SY + H + 0.03 * H;
    // Keep every station inside the board after the jitter.
    pos.forEach(function (p) { p.x = Math.max(0, Math.min(BW - W, p.x)); p.y = Math.max(0, Math.min(BH - H, p.y)); });
    return { pos: pos, BW: BW, BH: BH, cols: cols };
  }

  /** Station-local boxes: { print: {x,y,w,h} | null, card: {x,y,w,h}, stamp: {x,y} | null }. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (!photo) return wide ? { print: null, card: { x: 12 * u, y: 0.2 * H, w: W - 24 * u, h: 0.56 * H }, stamp: null }
      : { print: null, card: { x: 9 * u, y: 0.24 * H, w: W - 18 * u, h: 0.38 * H }, stamp: null };
    if (wide) {
      // Square / wide: a big print top-left, the card overlapping its lower right, the stamp on the print's left corner.
      var pw = 0.58 * W, ph = 0.54 * H;
      return { print: { x: 0.07 * W, y: 0.08 * H, w: pw, h: ph }, card: { x: 0.4 * W, y: 0.6 * H, w: 0.53 * W, h: 0.3 * H }, stamp: { x: 0.07 * W + pw * 0.3, y: 0.08 * H + ph * 0.84 } };
    }
    // 9:16: the print in the top of the safe band, the card under it, both above 1248 px of 1920.
    return { print: { x: 0.1 * W, y: 0.155 * H, w: 0.8 * W, h: 0.305 * H }, card: { x: 0.085 * W, y: 0.485 * H, w: 0.83 * W, h: 0.16 * H }, stamp: { x: 0.1 * W + 0.8 * W * 0.58, y: 0.155 * H + 0.305 * H * 0.78 } };
  }

  /** The beat's stamp time: its heard kicker word, else its first number/accent lock, else `dflt`. Pure (tests). */
  function stampAt(beat, kicker, dflt) {
    var ls = beat && Array.isArray(beat.locks) ? beat.locks : [];
    var WL = G.PulseWordLocks;
    var n = function (w) { return WL ? WL.norm(w) : String(w || "").toLowerCase(); };
    var kw = String(kicker || "").split(/\s+/).map(n).filter(Boolean);
    var best = null;
    ls.forEach(function (l) {
      if (!l || typeof l.at !== "number") return;
      if (l.from === "kicker" && kw.indexOf(n(l.text || l.w)) >= 0 && (best === null || l.at < best)) best = l.at;
    });
    if (best !== null) return best;
    ls.forEach(function (l) {
      if (!l || typeof l.at !== "number" || best !== null) return;
      if (l.kind === "number" || l.kind === "accent") best = l.at;
    });
    return best !== null ? best : dflt;
  }

  function surface(kind, ground, ink, u) {
    var dark = lum(ground) < lum(ink) ? ground : ink, light = dark === ground ? ink : ground;
    var g = { position: "absolute", left: 0, top: 0 };
    if (kind === "slate") {
      var base = mixA(dark, "#2a2e31", 0.45);
      g.backgroundColor = css(base);
      g.backgroundImage = "radial-gradient(circle at 30% 40%, rgba(255,255,255,0.05) 0, rgba(255,255,255,0) 22%), radial-gradient(circle at 70% 65%, rgba(255,255,255,0.04) 0, rgba(255,255,255,0) 25%), radial-gradient(rgba(255,255,255,0.05) 0.6px, transparent 1.2px)";
      g.backgroundSize = (60 * u) + "px " + (60 * u) + "px, " + (75 * u) + "px " + (75 * u) + "px, " + (1.1 * u) + "px " + (1.1 * u) + "px";
    } else if (kind === "blueprint") {
      var bb = mixA(dark, "#1c4a80", 0.55);
      g.backgroundColor = css(bb);
      g.backgroundImage = "linear-gradient(rgba(255,255,255,0.14) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(255,255,255,0.14) 1.5px, transparent 1.5px), linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)";
      g.backgroundSize = (10 * u) + "px " + (10 * u) + "px, " + (10 * u) + "px " + (10 * u) + "px, " + (2 * u) + "px " + (2 * u) + "px, " + (2 * u) + "px " + (2 * u) + "px";
    } else if (kind === "paper") {
      var pb = mixA(light, "#efe7d4", 0.5);
      g.backgroundColor = css(pb);
      g.backgroundImage = "radial-gradient(" + css(rgbOf(dark), 0.16) + " 1px, transparent 1.6px)";
      g.backgroundSize = (3.2 * u) + "px " + (3.2 * u) + "px";
    } else {
      var cb = mixA(dark, "#a2774a", 0.6);
      g.backgroundColor = css(cb);
      g.backgroundImage = "radial-gradient(" + css(mixA(hex(cb), "#000000", 0.35), 0.7) + " 0.7px, transparent 1.5px), radial-gradient(" + css(mixA(hex(cb), "#ffffff", 0.3), 0.55) + " 0.8px, transparent 1.6px), radial-gradient(" + css(mixA(hex(cb), "#000000", 0.25), 0.5) + " 1.2px, transparent 2.4px)";
      g.backgroundSize = "7px 9px, 11px 8px, 17px 19px";
      g.backgroundPosition = "0 0, 3px 4px, 6px 2px";
    }
    return g;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el, data = o.data || {};
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), ink = hexOk(S.brand.ink, "#ffffff"), accent = hexOk(S.brand.accent, "#d0563b");
    var kind = kindOf(data.board);
    var dark = lum(ground) < lum(ink) ? ground : ink, light = dark === ground ? ink : ground;
    var cardBg = css(mixA(light, "#ffffff", 0.35)), cardInk = css(mixA(dark, "#000000", 0.15));
    var stampInk = lum(accent) > 0.45 ? css(mixA(accent, "#000000", 0.45)) : accent;
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    if (!shown.length) return;
    var seed = 0;
    String(S.brand.name || "board").split("").forEach(function (ch) { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
    var R = lcg(seed + shown.length);
    var ST = stations(shown.length, W, H, seed);

    var host = document.createElement("div");
    host.className = "boardfx board-" + kind;
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: css(mixA(dark, "#000000", 0.3)) });
    var shake = document.createElement("div");
    Object.assign(shake.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px" });
    var cam = document.createElement("div");
    cam.className = "bdcam";
    Object.assign(cam.style, { position: "absolute", left: 0, top: 0, width: px(ST.BW), height: px(ST.BH), transformOrigin: "0 0" });
    var surf = document.createElement("div");
    Object.assign(surf.style, surface(kind, ground, ink, u), { width: px(ST.BW), height: px(ST.BH) });
    cam.appendChild(surf);
    shake.appendChild(cam);
    host.appendChild(shake);
    var spot = document.createElement("div");
    Object.assign(spot.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", pointerEvents: "none", zIndex: 3,
      background: "radial-gradient(ellipse " + (wide ? "62% 62%" : "70% 50%") + " at 50% " + (wide ? "48%" : "41%") + ", rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)" });
    host.appendChild(spot);
    el("fx").appendChild(host);
    var strings = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    strings.setAttribute("width", ST.BW.toFixed(0));
    strings.setAttribute("height", ST.BH.toFixed(0));
    Object.assign(strings.style, { position: "absolute", left: 0, top: 0, zIndex: 50, overflow: "visible" });

    var info = [];
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), P = ST.pos[k], L = layout(W, H, photo);
      var st = document.createElement("div");
      st.className = "bdst";
      Object.assign(st.style, { position: "absolute", left: px(P.x), top: px(P.y), width: W + "px", height: H + "px", zIndex: 10 + k });
      cam.appendChild(st);
      var pin = null, stampEl = null;
      if (photo && L.print) {
        var rot = (R() - 0.5) * 6;
        var pr = document.createElement("div");
        pr.className = "bdprint";
        Object.assign(pr.style, { position: "absolute", left: px(L.print.x), top: px(L.print.y), width: px(L.print.w), height: px(L.print.h), transform: "rotate(" + rot.toFixed(2) + "deg)", padding: px(1.6 * u), paddingBottom: px(4.2 * u), boxSizing: "border-box", background: cardBg, boxShadow: px(1.2 * u) + " " + px(1.8 * u) + " 0 rgba(0,0,0,0.38)" });
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pic = document.createElement("div");
        Object.assign(pic.style, { width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        pr.appendChild(pic);
        st.appendChild(pr);
        pin = { x: P.x + L.print.x + L.print.w / 2, y: P.y + L.print.y + 1.2 * u };
        var pd = document.createElement("i");
        pd.className = "bdpin";
        Object.assign(pd.style, { left: px(L.print.x + L.print.w / 2 - 1.6 * u), top: px(L.print.y - 0.8 * u), width: px(3.2 * u), height: px(3.2 * u) });
        st.appendChild(pd);
        var kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
        if (kick && L.stamp) {
          stampEl = document.createElement("div");
          stampEl.className = "bdstamp";
          stampEl.textContent = kick;
          Object.assign(stampEl.style, { left: px(L.stamp.x), top: px(L.stamp.y), fontSize: px((wide ? 4.4 : 5.2) * u), color: stampInk, borderColor: stampInk });
          st.appendChild(stampEl);
          // Centre the stamp on its point once measured; keep it inside the frame.
          var sw = stampEl.offsetWidth, sh = stampEl.offsetHeight;
          var sx = Math.min(W - 5 * u - sw, Math.max(5 * u, L.stamp.x - sw / 2));
          stampEl.style.left = px(sx);
          stampEl.style.top = px(L.stamp.y - sh / 2);
        }
      } else {
        pin = { x: P.x + L.card.x + L.card.w / 2, y: P.y + L.card.y + 1.2 * u };
      }
      // The index card: the line in the brand's head font, dark on cream, a ruled margin in the accent.
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var words = [];
      var card = null;
      if (line) {
        card = document.createElement("div");
        card.className = "bdcard" + (photo ? "" : " bdbig");
        var crot = (R() - 0.5) * (photo ? 3 : 2.4);
        Object.assign(card.style, { left: px(L.card.x), top: px(L.card.y), width: px(L.card.w), background: cardBg, color: cardInk, borderLeftColor: accent, transform: "rotate(" + crot.toFixed(2) + "deg)", boxShadow: px(1 * u) + " " + px(1.4 * u) + " 0 rgba(0,0,0,0.34)" });
        var tx = document.createElement("div");
        tx.className = "bdtext";
        line.split(/\s+/).filter(Boolean).forEach(function (w, j) {
          if (j) tx.appendChild(document.createTextNode(" "));
          var m = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
          var s = document.createElement("span");
          s.className = "bdw";
          if (m) { var e = document.createElement("em"); e.textContent = m[1]; e.style.color = stampInk; s.appendChild(e); if (m[2]) s.appendChild(document.createTextNode(m[2])); }
          else s.textContent = w;
          tx.appendChild(s);
          words.push(s);
        });
        card.appendChild(tx);
        if (!photo) {
          var kk = typeof b.kicker === "string" ? b.kicker.trim() : "";
          if (kk) { var kd = document.createElement("div"); kd.className = "bdkick"; kd.textContent = kk; kd.style.color = stampInk; card.insertBefore(kd, tx); }
        }
        st.appendChild(card);
        // Fit once: the biggest size whose text fits the card box (9:16 photo cards ≤ 8.5u, statements ≤ 11u).
        var cap = (photo ? (wide ? 7.6 : 8.5) : (wide ? 9.5 : 11)) * u, lo = 4.6 * u, fs = cap;
        tx.style.fontSize = px(fs);
        var maxH = photo ? (wide ? L.card.h : 0.645 * H - L.card.y) : L.card.h;
        while (fs > lo && card.offsetHeight > maxH) { fs -= 0.25 * u; tx.style.fontSize = px(fs); }
        // The card's own padding, and a long word stays on the card (lib/sheet-fit.js).
        var cs = getComputedStyle(card);
        window.PulseSheetFit.words(tx, words, card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
        if (!photo) card.style.top = px(L.card.y + Math.max(0, (L.card.h - card.offsetHeight) / 2));
      }
      // Dim veils on the pinned things only (never the board), faded in once the camera has left this station.
      var dim = [];
      [st.querySelector(".bdprint"), card, stampEl].forEach(function (n) {
        if (!n) return;
        var v = document.createElement("div");
        Object.assign(v.style, { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, background: "#000", opacity: 0, pointerEvents: "none", borderRadius: "inherit" });
        n.appendChild(v);
        dim.push(v);
      });
      info.push({ i: i, b: b, P: P, pin: pin, card: card, words: words, stamp: stampEl, dim: dim, photo: photo });
    });
    cam.appendChild(strings);

    // Timing: the camera travels from station k−1 to k from 0.6 s before beat k starts (0.95 s, power2.inOut).
    var TRAVEL = 0.95, LEADT = 0.6;
    var last = info[info.length - 1];
    var lastEnd = last.b.start + last.b.seconds;
    var pullD = last.b.seconds >= 3.4 ? 1.4 : last.b.seconds >= 2.8 ? 1.0 : 0;
    var pullAt = lastEnd - pullD - 0.1;
    var camAt = function (k) { return { x: -info[k].P.x, y: -info[k].P.y }; };
    gsap.set(cam, { x: camAt(0).x, y: camAt(0).y, scale: 1 });
    info.forEach(function (s, k) {
      var b = s.b;
      var arrive = k === 0 ? 0 : b.start - LEADT + TRAVEL;
      var leave = k + 1 < info.length ? info[k + 1].b.start - LEADT : (pullD ? pullAt : lastEnd);
      // Hold: drift a little toward the next station (or a slow push left/up on the last one).
      var here = camAt(k), nx = k + 1 < info.length ? camAt(k + 1) : { x: here.x - W, y: here.y };
      var dx = nx.x - here.x, dy = nx.y - here.y, dl = Math.max(1, Math.hypot(dx, dy));
      var drift = 1.6 * u;
      if (leave - arrive > 0.3) tl.to(cam, { x: here.x + dx / dl * drift, y: here.y + dy / dl * drift, duration: leave - arrive, ease: "sine.inOut" }, arrive);
      if (k + 1 < info.length) {
        tl.to(cam, { x: nx.x, y: nx.y, duration: TRAVEL, ease: "power2.inOut" }, leave);
        // The string from this pin to the next one, drawn on as the camera travels along it.
        var a = s.pin, c = info[k + 1].pin;
        var mx = (a.x + c.x) / 2, my = Math.max(a.y, c.y) + 0.08 * Math.hypot(c.x - a.x, c.y - a.y);
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + c.x.toFixed(1) + " " + c.y.toFixed(1));
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", accent);
        path.setAttribute("stroke-width", (0.55 * u).toFixed(2));
        path.setAttribute("stroke-linecap", "round");
        strings.appendChild(path);
        var len = path.getTotalLength();
        path.setAttribute("stroke-dasharray", len.toFixed(1) + " " + (len + 10).toFixed(1));
        path.setAttribute("stroke-dashoffset", len.toFixed(1));
        tl.to(path, { attr: { "stroke-dashoffset": 0 }, duration: TRAVEL * 0.9, ease: "power2.inOut" }, leave);
        // Visited stations dim a little once the camera has left them.
        if (s.dim.length) tl.to(s.dim, { opacity: 0.45, duration: 0.5, ease: "power1.inOut" }, leave + 0.3);
      }
      // The card's words: as they are said (word locks), else a gentle stagger after the camera lands.
      var w0 = k === 0 ? 0 : arrive - 0.2;
      if (s.words.length && k > 0) {
        var WL = G.PulseWordLocks, plan = null;
        if (WL && data.wordLocks !== false) {
          var texts = s.words.map(function (w) { return w.textContent; });
          var reading = 1 + Math.max(0, texts.length - 3) * 0.25;
          plan = WL.plan({ texts: texts, beat: b, w0: w0, step: 0.07, last: leave - reading });
        }
        gsap.set(s.words, { opacity: 0, y: 1.2 * u });
        tl.to(s.words, { opacity: 1, y: 0, duration: 0.32, ease: "power3.out", stagger: WL ? WL.stagger(plan, 0.07) : 0.07 }, w0);
        gsap.set(s.card, { rotation: "-=4", y: 2 * u, opacity: 0 });
        tl.to(s.card, { rotation: "+=4", y: 0, opacity: 1, duration: 0.42, ease: "back.out(1.3)" }, w0 - 0.12);
      }
      if (s.stamp) {
        var dflt = k === 0 ? 0.55 : arrive + 0.35;
        var sa = Math.min(Math.max(stampAt(b, b.kicker, dflt) - 0.12, k === 0 ? 0.4 : arrive), leave - 1.0);
        gsap.set(s.stamp, { opacity: 0, scale: 1.7, rotation: -9 });
        tl.to(s.stamp, { opacity: 1, scale: 1, duration: 0.16, ease: "power3.in" }, sa);
        tl.fromTo(shake, { x: 0.7 * u, y: -0.45 * u }, { x: 0, y: 0, duration: 0.34, ease: "elastic.out(1, 0.35)", immediateRender: false }, sa + 0.16);
      }
    });
    // Frame 0 is the hook: the first station's print and card are in place; its stamp lands at ≈ 0.4–0.55 s (the first hit).
    // Payoff: pull back to the whole board (everything read so far as one designed board).
    if (pullD) {
      var sp = Math.min(W / ST.BW, H / ST.BH) * 0.94;
      tl.to(cam, { x: (W - sp * ST.BW) / 2, y: (H - sp * ST.BH) / 2, scale: sp, duration: pullD, ease: "power3.inOut" }, pullAt);
      tl.to(spot, { opacity: 0, duration: pullD * 0.8, ease: "power1.inOut" }, pullAt);
      info.forEach(function (s, k) { if (k + 1 < info.length && s.dim.length) tl.to(s.dim, { opacity: 0.12, duration: pullD, ease: "power1.inOut" }, pullAt); });
    }
  }

  G.PulseBoard = { build: build, stations: stations, layout: layout, stampAt: stampAt, kindOf: kindOf, KINDS: KINDS };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseBoard;
})(typeof window !== "undefined" ? window : globalThis);
