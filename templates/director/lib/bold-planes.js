/*
 * Pulse Look part "planes" (Video styles plan §3, Look 5 "Bold minimal": solid brand planes, oversized type,
 * shared-axis pushes, one accent).
 *
 * data.lookWorld = "planes" (set by a Look's `world: "planes"`, e.g. look.bold-minimal). The whole video plays in #fx
 * (z 6) over the usual pictures, as one scene per beat on a solid plane of the brand ground (planes alternate between the
 * ground and a slightly lifted tone of it: no texture, no gradient, no grain). A photo beat shows its photo in one
 * hard-edged window (9:16 and square: under the type; wide: the right half beside it) that pushes in very
 * slowly (1.06 → 1). The line is set OVERSIZED and left-aligned in the brand's body font at 800 (fit once at build to
 * the column: up to 18 units on 9:16 photo beats, 21 on statements), one to three words a row, rows rising out of
 * their own masks 0.06 s apart. The ONE accent: the emphasis word in the accent and a small accent square by the kicker;
 * nothing else is coloured. Between beats the scenes move on one shared axis (Material's shared-axis X pattern): the
 * old scene slides 14 units left and fades in 0.24 s (power2.in) ending on the cut, then the new one slides in from 14 units
 * right in 0.46 s (power3.out) — the same direction every time, so the video reads as one calm sideways system. Frame 0 is the first
 * scene finished. Words: only the owner's. Deterministic: no clock, no Math.random.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var mix = function (a, b, t) {
    var p = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    var x = p(a), y = p(b);
    return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")";
  };

  /** The line split into rows of one to three words (≤ `max` characters), an emphasis word may share a row. Pure (tests). */
  function rows(text, max) {
    max = max || 10;
    var words = String(text || "").split(/\s+/).filter(Boolean).slice(0, 24);
    var len = function (ws) { return ws.join(" ").replace(/\*/g, "").length; };
    var pack = function (mx, per) {
      var out = [], cur = [];
      words.forEach(function (w) {
        if (cur.length && (len(cur.concat([w])) > mx || cur.length >= per)) { out.push(cur); cur = []; }
        cur.push(w);
      });
      if (cur.length) out.push(cur);
      return out;
    };
    // Audit 33: past five rows the rest was merged into the last row, so a long statement's last row ran off the right edge
    // at the type floor ("is still setting and a knife now t"); the rows now widen (more words a row) until five hold it.
    var out = pack(max, 3);
    for (var mx = max + 2; out.length > 5 && mx <= max * 4; mx += 2) out = pack(mx, 8);
    while (out.length > 5) { var a = out.pop(); out[out.length - 1] = out[out.length - 1].concat(a); }
    return out;
  }

  /** Layout boxes for a scene: { type: {x, y, w, h}, win: {x, y, w, h} | null }. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (!photo) return { type: { x: 8 * u, y: wide ? 0.14 * H : 0.2 * H, w: W - 16 * u, h: wide ? 0.72 * H : 0.46 * H }, win: null };
    if (W >= H * 1.2) return { type: { x: 7 * u, y: 0.14 * H, w: 0.46 * W - 7 * u, h: 0.72 * H }, win: { x: 0.52 * W, y: 0.1 * H, w: 0.42 * W, h: 0.8 * H } };
    // Square: type over a wide window, like 9:16 but shorter.
    if (wide) return { type: { x: 7 * u, y: 0.08 * H, w: W - 14 * u, h: 0.36 * H }, win: { x: 7 * u, y: 0.49 * H, w: W - 14 * u, h: 0.44 * H } };
    // 9:16: type in the top of the safe band (288 px of 1920 down), the window under it, ending at the band's bottom.
    return { type: { x: 8 * u, y: 0.155 * H, w: W - 16 * u, h: 0.31 * H }, win: { x: 8 * u, y: 0.485 * H, w: W - 16 * u, h: 0.36 * H } };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), ink = hexOk(S.brand.ink, "#ffffff");
    var lifted = mix(ground, ink, 0.07);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var host = document.createElement("div");
    host.className = "planesfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: ground });
    el("fx").appendChild(host);
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var photo = isPhoto(i);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!photo && !line) return;
      shown.push(i);
    });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var L = layout(W, H, photo);
      var sc = document.createElement("div");
      sc.className = "plscene";
      Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", background: k % 2 ? lifted : ground, zIndex: 10 + k });
      host.appendChild(sc);
      var win = null, pic = null;
      if (photo && L.win) {
        win = document.createElement("div");
        Object.assign(win.style, { position: "absolute", left: px(L.win.x), top: px(L.win.y), width: px(L.win.w), height: px(L.win.h), overflow: "hidden" });
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        win.appendChild(pic);
        sc.appendChild(win);
      }
      var tb = document.createElement("div");
      tb.className = "pltype";
      Object.assign(tb.style, { position: "absolute", left: px(L.type.x), top: px(L.type.y), width: px(L.type.w) });
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (kick) {
        var kd = document.createElement("div");
        kd.className = "plkick";
        kd.innerHTML = '<i class="plsq"></i>';
        kd.appendChild(document.createTextNode(kick));
        kd.style.fontSize = px((wide ? 2.6 : 3.1) * u);
        tb.appendChild(kd);
      }
      var line = typeof b.onScreen === "string" ? b.onScreen : "";
      var side = W >= H * 1.2;
      var rs = rows(line, photo && side ? 9 : 11);
      var head = document.createElement("div");
      head.className = "plhead";
      var rowEls = rs.map(function (ws) {
        var m = document.createElement("div");
        m.className = "plmask";
        var r = document.createElement("div");
        r.className = "plrow";
        ws.forEach(function (w, j) {
          var e = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
          if (j) r.appendChild(document.createTextNode(" "));
          if (e) { var s = document.createElement("em"); s.textContent = e[1]; r.appendChild(s); if (e[2]) r.appendChild(document.createTextNode(e[2])); }
          else r.appendChild(document.createTextNode(w));
        });
        m.appendChild(r);
        head.appendChild(m);
        return r;
      });
      tb.appendChild(head);
      sc.appendChild(tb);
      if (!kick && rowEls.length) {
        var sq = document.createElement("i");
        sq.className = "plsq plsolo";
        tb.insertBefore(sq, head);
      }
      // Fit once at build: the widest row fills the column, the rows fit the type box's height.
      var cap = (photo ? (side ? 13 : wide ? 15 : 18) : (wide ? 17 : 21)) * u;
      head.style.fontSize = px(10 * u);
      var widest = 1;
      rowEls.forEach(function (r) { widest = Math.max(widest, r.scrollWidth); });
      var fs = 10 * u * L.type.w / widest;
      var hBudget = L.type.h - (kick ? 6 * u : 4 * u);
      fs = Math.max(rs.length >= 5 ? 4.5 * u : 6 * u, Math.min(cap, fs, hBudget / (rs.length * 0.98)));
      head.style.fontSize = px(fs);
      if (!photo) {
        var th = tb.offsetHeight;
        tb.style.top = px(L.type.y + Math.max(0, (L.type.h - th) / 2));
      } else if (side) {
        var th2 = tb.offsetHeight;
        tb.style.top = px(L.type.y + Math.max(0, (L.type.h - th2) / 2));
      }
      // Timing: the scene is in from its beat's start (the first from frame 0) until the next scene pushes it out.
      var tIn = k === 0 ? 0 : b.start;
      var nx = shown[k + 1];
      var tOut = nx !== undefined ? B[nx].start : null;
      var tEnd = tOut !== null ? tOut : b.start + b.seconds;
      if (k === 0) gsap.set(sc, { opacity: 1, x: 0 });
      else {
        // Shared axis X, in sequence: the old scene is gone by the cut, the new one comes in from the right after it.
        gsap.set(sc, { opacity: 0, x: 14 * u });
        tl.to(sc, { opacity: 1, x: 0, duration: 0.46, ease: "power3.out" }, tIn);
        gsap.set(rowEls, { yPercent: 105 });
        tl.to(rowEls, { yPercent: 0, duration: 0.55, ease: "power4.out", stagger: 0.06 }, tIn + 0.06);
      }
      if (pic) {
        gsap.set(pic, { scale: 1.06 });
        tl.to(pic, { scale: 1, duration: Math.max(0.6, tEnd - tIn), ease: "sine.out" }, tIn);
      }
      if (tOut !== null) {
        tl.to(sc, { opacity: 0, x: -14 * u, duration: 0.24, ease: "power2.in" }, tOut - 0.24);
      }
    });
  }

  G.PulsePlanes = { build: build, rows: rows, layout: layout };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePlanes;
})(typeof window !== "undefined" ? window : globalThis);
