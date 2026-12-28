/*
 * Pulse Look part "glass" (Video styles plan §3, Look 15 "Liquid glass": frosted panels over a ground, refraction,
 * soft blur).
 *
 * data.lookWorld = "glass" (set by a Look's `world: "glass"`, e.g. look.liquid-glass). The whole video plays in #fx
 * (z 6) over the usual pictures (root class `look-glass` hides them): every beat shows its own photo FULL FRAME with a
 * slow push (1.07 → 1 about the focus point), and the line sits on ONE pane of frosted glass that floats over it. The
 * pane is real glass, not a tinted box: inside it is a second copy of the same photo, blurred, brightened and
 * magnified 1.06× about the pane's centre (the lens), with the brand ground laid thinly over it so the words read, a
 * bright rim lit from the top-left and a dark rim bottom-right, and one specular sheen that crosses it once. A small
 * clear glass bead (an unblurred copy magnified 1.35× about its own centre, with its own rim) rides along the pane's
 * edge, so the refraction is visible. All copies share the photo's push, computed from one clock per beat, so the
 * glass always shows exactly what is behind it.
 *
 * Liquid grammar: frame 0 is the first pane formed with its line up. Between beats the pane FLOWS to its next place
 * (top-left ↔ top-right on 9:16 and square, inside the 288–1248 px safe band) as one drop: it pulls into a pill
 * (narrower, taller corners) on the way and settles back into a pane with a 5% overshoot, while the next photo opens
 * as a drop of liquid spreading from the pane's centre (a circle clip growing to the frame's corner). The words clear
 * like condensation: each word comes in from a 10 px blur, 0.06 s apart, after the pane lands; they blur out before
 * it moves. Line-only beats (statements) show the beat's photo blurred and dimmed as a frosted room with a larger
 * pane in the middle. Words: only the owner's (kicker + line, *emphasis* in the accent). Deterministic: no clock and no
 * random numbers.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgba = function (h, a) { var n = parseInt(h.slice(1), 16); return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + a + ")"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /** The pane's box for beat k: { x, y, w, h, r }. Alternates left/right; statements centred and larger. `at` = [top,
   *  height] in shares of the frame, set where the pane has to stay off a face (src/look-faces.js). Pure (tests). */
  function paneBox(W, H, k, statement, at) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (statement) {
      var sw = W - (wide ? 20 : 14) * u, sh = wide ? 0.42 * H : 0.3 * H;
      return { x: (W - sw) / 2, y: wide ? 0.27 * H : 0.33 * H, w: sw, h: sh, r: 5 * u };
    }
    var w = wide ? 0.66 * W : 0.8 * W, h = wide ? 0.28 * H : 0.205 * H;
    var left = k % 2 === 0;
    var x = left ? (wide ? 6 : 6) * u : W - w - 6 * u;
    var y = wide ? 0.07 * H : 0.165 * H; // 9:16: 317 px down at 1920 (inside the safe band)
    if (at && at.length === 2 && at[0] >= 0 && at[1] > 0.1 && at[0] + at[1] <= 1) { y = at[0] * H; h = at[1] * H; }
    return { x: x, y: y, w: w, h: h, r: 4.2 * u };
  }

  /** Shape of the pane while it flows from box a to box b at progress p (0..1): pulls into a pill mid-way. Pure (tests). */
  function flow(a, b, p) {
    var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // cubic in-out
    var pinch = Math.sin(Math.PI * p); // 0 → 1 → 0
    var lerp = function (x, y) { return x + (y - x) * e; };
    var w = lerp(a.w, b.w) * (1 - 0.42 * pinch), h = lerp(a.h, b.h) * (1 - 0.18 * pinch);
    var cx = lerp(a.x + a.w / 2, b.x + b.w / 2), cy = lerp(a.y + a.h / 2, b.y + b.h / 2) - 0.06 * Math.min(a.h, b.h) * pinch;
    var r = lerp(a.r, b.r) + (Math.min(w, h) / 2 - lerp(a.r, b.r)) * pinch;
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h, r: Math.min(r, Math.min(w, h) / 2) };
  }

  /** The photo's push at local progress q (0..1): scale. Pure (tests). */
  function push(q) { q = Math.max(0, Math.min(1, q)); return 1.07 - 0.07 * Math.sin((q * Math.PI) / 2); }

  function inset(W, H, bx) {
    return "inset(" + px(bx.y) + " " + px(W - bx.x - bx.w) + " " + px(H - bx.y - bx.h) + " " + px(bx.x) + " round " + px(bx.r) + ")";
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), ink = hexOk(S.brand.ink, "#ffffff"), accent = hexOk(S.brand.accent, "#ffcc66");
    // The accent on glass: lifted a little toward the ink so it reads on the tinted pane.
    var lit = (function () { var a = parseInt(accent.slice(1), 16), b2 = parseInt(ink.slice(1), 16), m = function (sh) { return Math.round(((a >> sh) & 255) * 0.78 + ((b2 >> sh) & 255) * 0.22); }; return "rgb(" + m(16) + ", " + m(8) + ", " + m(0) + ")"; })();
    var rawSrc = function (i) { var m = el("bi" + i); return m && m.tagName === "IMG" ? m.getAttribute("src").replace(/"/g, "%22") : ""; };
    // audit 30: a words-only card between photos (no photo of its own) was skipped, so the last photo's pane and line
    // stood over it and its words never showed. It now borrows the nearest photo before it (else after it) as a frosted room.
    var own = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG"); };
    var from = function (i) {
      if (own(i)) return i;
      for (var j = i - 1; j >= 0; j--) if (B[j] && B[j].visual !== "end" && own(j)) return j;
      for (var k2 = i + 1; k2 < B.length; k2++) if (B[k2] && B[k2].visual !== "end" && k2 !== o.endIdx && own(k2)) return k2;
      return -1;
    };
    var srcOf = function (i) { var f = from(i); return f < 0 ? "" : rawSrc(f); };
    var lineOf = function (b) { return typeof b.onScreen === "string" && b.onScreen.trim(); };
    var stmt = function (i) { return !own(i) || o.recipeOf(B[i], i) === "statement"; };
    var host = document.createElement("div");
    host.className = "glassfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: ground, pointerEvents: "none" });
    el("fx").appendChild(host);
    var shown = [];
    B.forEach(function (b, i) { if (b && i !== o.endIdx && b.visual !== "end" && srcOf(i) && (own(i) || lineOf(b))) shown.push(i); });
    var boxes = shown.map(function (i, k) { return paneBox(W, H, k, stmt(i)); });

    // A full-frame copy of a beat's photo (cover-fit, focus point kept), at its natural cover size so transforms are frame-exact.
    var copy = function (i, filter) {
      var b = B[from(i)] || B[i], fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", backgroundImage: 'url("' + srcOf(i) + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: "0 0" });
      if (filter) d.style.filter = filter;
      if (o.paint) o.paint(d);
      return { el: d, fx: fx * W, fy: fy * H };
    };
    // A pane that has to stay off somebody's face stands where the worker put it (src/look-faces.js).
    shown.forEach(function (i, k) { if (B[i].pane && !stmt(i)) boxes[k] = paneBox(W, H, k, false, B[i].pane); });
    // Transform: scale s about (ox, oy), then an extra magnification m about (mx, my).
    var tf = function (s, ox, oy, m, mx, my) {
      var tx = ox - s * ox, ty = oy - s * oy;
      var k = s * m, x2 = mx - m * mx + m * tx, y2 = my - m * my + m * ty;
      return "matrix(" + k.toFixed(5) + ", 0, 0, " + k.toFixed(5) + ", " + x2.toFixed(2) + ", " + y2.toFixed(2) + ")";
    };

    shown.forEach(function (i, k) {
      var b = B[i], st = stmt(i), bx = boxes[k];
      var nx = shown[k + 1];
      var tIn = k === 0 ? 0 : b.start - 0.5;
      var tOut = nx !== undefined ? B[nx].start - 0.5 : null;
      var tEnd = tOut !== null ? tOut + 0.75 : (o.endAt || b.start + b.seconds);
      var life = Math.max(0.6, tEnd - tIn);
      var sc = document.createElement("div");
      sc.className = "glscene";
      Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, overflow: "hidden" });
      host.appendChild(sc);
      // The room: the photo (statements: blurred, dimmed — a frosted room).
      var room = copy(i, st ? "blur(" + px(5 * u) + ") brightness(0.62) saturate(1.15)" : "");
      sc.appendChild(room.el);
      // The pane: a blurred, magnified copy inside a rounded clip, the ground laid thinly over it, rims and a sheen.
      var pane = document.createElement("div");
      Object.assign(pane.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px" });
      var frost = copy(i, "blur(" + px((st ? 3.2 : 2.6) * u) + ") brightness(0.98) saturate(1.35)");
      pane.appendChild(frost.el);
      var tint = document.createElement("div");
      Object.assign(tint.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", background: rgba(ground, st ? 0.5 : 0.62) });
      pane.appendChild(tint);
      var rim = document.createElement("div");
      Object.assign(rim.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px" });
      var rimBox = document.createElement("div");
      Object.assign(rimBox.style, { position: "absolute", left: px(bx.x), top: px(bx.y), width: px(bx.w), height: px(bx.h), borderRadius: px(bx.r), transformOrigin: "50% 50%",
        boxShadow: "inset " + px(0.5 * u) + " " + px(0.6 * u) + " " + px(0.6 * u) + " " + rgba("#ffffff", 0.55) + ", inset " + px(-0.5 * u) + " " + px(-0.7 * u) + " " + px(1 * u) + " " + rgba("#000000", 0.35) + ", inset 0 0 0 " + px(0.18 * u) + " " + rgba("#ffffff", 0.35),
        background: "linear-gradient(160deg, " + rgba("#ffffff", 0.16) + " 0%, " + rgba("#ffffff", 0.03) + " 38%, " + rgba("#ffffff", 0) + " 60%, " + rgba("#ffffff", 0.06) + " 100%)" });
      rim.appendChild(rimBox);
      var sheen = document.createElement("div");
      Object.assign(sheen.style, { position: "absolute", left: px(bx.x - bx.w * 0.5), top: px(bx.y - 4 * u), width: px(bx.w * 0.35), height: px(bx.h + 8 * u), background: "linear-gradient(105deg, " + rgba("#ffffff", 0) + " 0%, " + rgba("#ffffff", 0.26) + " 50%, " + rgba("#ffffff", 0) + " 100%)" });
      pane.appendChild(sheen);
      sc.appendChild(pane);
      sc.appendChild(rim);
      // The words, inside the pane's box.
      var tb = document.createElement("div");
      Object.assign(tb.style, { position: "absolute", left: px(bx.x + 4.5 * u), top: px(bx.y), width: px(bx.w - 9 * u), height: px(bx.h), display: "flex", flexDirection: "column", justifyContent: "center", color: ink, textAlign: st ? "center" : "left", alignItems: st ? "center" : "flex-start" });
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (kick) {
        var kd = document.createElement("div");
        Object.assign(kd.style, { fontFamily: "var(--body)", fontWeight: 700, fontSize: px((wide ? 2.7 : 2.9) * u), letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.86, marginBottom: px(1.2 * u), whiteSpace: "nowrap" });
        kd.textContent = kick;
        tb.appendChild(kd);
      }
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var head = document.createElement("div");
      Object.assign(head.style, { fontFamily: "var(--head)", fontWeight: 700, lineHeight: 1.08, textWrap: "balance", textShadow: "0 " + px(0.2 * u) + " " + px(1.2 * u) + " " + rgba(ground, 0.7) });
      var wordEls = [];
      line.split(/\s+/).filter(Boolean).forEach(function (w, j) {
        var e = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
        if (j) head.appendChild(document.createTextNode(" "));
        var s = document.createElement("span");
        s.style.display = "inline-block";
        if (e) { s.innerHTML = '<span style="color:' + lit + ';font-style:italic">' + esc(e[1]) + "</span>" + esc(e[2]); }
        else s.textContent = w.replace(/\*/g, "");
        head.appendChild(s);
        wordEls.push(s);
      });
      tb.appendChild(head);
      sc.appendChild(tb);
      // Fit once at build: as big as fits the pane (≤ 3 lines).
      var cap = (st ? (wide ? 10.5 : 12) : (wide ? 7.6 : 9.4)) * u;
      var fs = cap;
      head.style.fontSize = px(fs);
      var room2 = bx.h - (kick ? 7 * u : 3.4 * u);
      // The web font may not be loaded when this runs, so also estimate the lines from the letters (head serif bold ≈ 0.6 em a letter).
      var plain = line.replace(/\*/g, ""), tw = bx.w - 9 * u;
      var need = function (f) { var per = Math.max(1, Math.floor(tw / (0.6 * f))), n = 0, cur = 0; plain.split(/\s+/).forEach(function (w) { if (cur && cur + 1 + w.length > per) { n++; cur = w.length; } else cur += (cur ? 1 : 0) + w.length; }); return (n + 1) * 1.1 * f; };
      for (var guard = 0; guard < 24 && (head.offsetHeight > room2 || need(fs) > room2); guard++) { fs *= 0.93; head.style.fontSize = px(fs); }
      // A long word stays on the pane (lib/sheet-fit.js).
      fs = window.PulseSheetFit.words(head, wordEls, tw);
      // The bead: a clear drop riding the pane's lower edge.
      var bead = copy(i, "brightness(1.08) saturate(1.2)");
      var beadRim = document.createElement("div");
      var R = (wide ? 4.2 : 4.6) * u;
      Object.assign(beadRim.style, { position: "absolute", left: 0, top: 0, width: px(2 * R), height: px(2 * R), borderRadius: "50%",
        boxShadow: "inset " + px(0.4 * u) + " " + px(0.5 * u) + " " + px(0.5 * u) + " " + rgba("#ffffff", 0.7) + ", inset " + px(-0.4 * u) + " " + px(-0.6 * u) + " " + px(0.8 * u) + " " + rgba("#000000", 0.4) + ", 0 " + px(0.5 * u) + " " + px(1.4 * u) + " " + rgba("#000000", 0.3) });
      sc.appendChild(bead.el);
      sc.appendChild(beadRim);
      // Not over a person: under a pane above a face it would hang on their brow.
      if (st || b.face || b.pane) { bead.el.style.display = "none"; beadRim.style.display = "none"; }

      // One clock per scene: the push of every copy, the pane's shape (arrival flow from the last pane), the bead.
      var prev = k > 0 ? boxes[k - 1] : null;
      var flowDur = 0.8;
      var pr = { t: 0 };
      var step = function () {
        var t = pr.t * life, s = push(t / life);
        var shape = bx;
        if (prev && t < flowDur) shape = flow(prev, bx, t / flowDur);
        else if (prev && t < flowDur + 0.3) { var q = (t - flowDur) / 0.3, os = 1 + 0.05 * Math.sin(Math.PI * q); shape = { x: bx.x + bx.w * (1 - os) / 2, y: bx.y + bx.h * (1 - os) / 2, w: bx.w * os, h: bx.h * os, r: bx.r }; }
        var mx = shape.x + shape.w / 2, my = shape.y + shape.h / 2;
        room.el.style.transform = tf(s, room.fx, room.fy, 1, 0, 0);
        frost.el.style.transform = tf(s, frost.fx, frost.fy, 1.06, mx, my);
        pane.style.clipPath = inset(W, H, shape);
        rimBox.style.transform = "translate(" + (mx - (bx.x + bx.w / 2)).toFixed(2) + "px, " + (my - (bx.y + bx.h / 2)).toFixed(2) + "px) scale(" + (shape.w / bx.w).toFixed(4) + ", " + (shape.h / bx.h).toFixed(4) + ")";
        if (!st) {
          // The bead rides the pane's lower edge, from 20% to 80% across over the scene's life.
          var a = 0.2 + 0.6 * (t / life);
          var cx = shape.x + shape.w * (k % 2 ? 1 - a : a), cy = shape.y + shape.h + R * 1.05;
          bead.el.style.transform = tf(s, bead.fx, bead.fy, 1.35, cx, cy);
          bead.el.style.clipPath = "circle(" + px(R) + " at " + px(cx) + " " + px(cy) + ")";
          beadRim.style.transform = "translate(" + (cx - R).toFixed(2) + "px, " + (cy - R).toFixed(2) + "px)";
        }
      };
      step();
      tl.to(pr, { t: 1, duration: life, ease: "none", onUpdate: step, immediateRender: false }, tIn);
      // The scene opens as a drop spreading from the old pane's centre (the first scene is up from frame 0).
      if (k > 0) {
        var c0x = prev.x + prev.w / 2, c0y = prev.y + prev.h / 2;
        var far = Math.max(Math.hypot(c0x, c0y), Math.hypot(W - c0x, c0y), Math.hypot(c0x, H - c0y), Math.hypot(W - c0x, H - c0y));
        var dr = { r: 0 };
        sc.style.clipPath = "circle(0px at " + px(c0x) + " " + px(c0y) + ")";
        tl.to(dr, { r: 1, duration: 0.9, ease: "power2.inOut", immediateRender: false, onUpdate: function () { sc.style.clipPath = "circle(" + px(far * dr.r + 0.01) + " at " + px(c0x) + " " + px(c0y) + ")"; } }, tIn);
        tl.set(sc, { clipPath: "none" }, tIn + 0.92);
      }
      // Sheen once on arrival; words clear like condensation after the pane lands; they blur out before it moves.
      gsap.set(sheen, { x: 0 });
      tl.to(sheen, { x: bx.w * 2.1, duration: 1.2, ease: "power2.inOut" }, k === 0 ? 0.25 : tIn + 0.9);
      var wIn = k === 0 ? 0 : tIn + 0.85;
      if (k > 0) {
        gsap.set(wordEls, { opacity: 0, filter: "blur(" + px(1.2 * u) + ")", y: 0.8 * u });
        tl.to(wordEls, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.5, ease: "power3.out", stagger: 0.06 }, wIn);
        if (kd) { gsap.set(kd, { opacity: 0 }); tl.to(kd, { opacity: 0.86, duration: 0.4, ease: "power2.out" }, wIn); }
      }
      if (tOut !== null) {
        var fade = [].concat(wordEls, kd ? [kd] : []);
        tl.to(fade, { opacity: 0, filter: "blur(" + px(1 * u) + ")", duration: 0.28, ease: "power2.in" }, tOut - 0.3);
        tl.set(sc, { display: "none" }, tEnd + 0.2);
      } else if (o.endAt) {
        // Audit 30: the last pane left 0.45 s before the end card and the screen stood empty (no-gaps); it now stays
        // until the end card is in front of it, as the other Look worlds do (gone by endAt + 0.7).
        tl.to(sc, { opacity: 0, duration: 0.45, ease: "power2.in" }, Math.max(tIn + 0.8, o.endAt + 0.25));
      }
    });
  }

  G.PulseGlass = { build: build, paneBox: paneBox, flow: flow, push: push };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseGlass;
})(typeof window !== "undefined" ? window : globalThis);
