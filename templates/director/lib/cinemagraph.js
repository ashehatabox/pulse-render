/*
 * Pulse Look part "still" (Video styles plan §3, Look 14 "Cinemagraph calm": one still with a single moving region,
 * a loop, almost no words).
 *
 * data.lookWorld = "still" (set by a Look's `world: "still"`, e.g. look.cinemagraph). The whole video plays in #fx
 * (z 6): every photo full frame under the Look's one grade (paint) and LOCKED: the camera never moves. One region
 * lives: a soft round window round the focus point (radius 0.24 of the short side, a static radial mask) holds a copy
 * of the photo that flows (12 horizontal bands sliding on a travelling sine, up to 0.45 u, like heat or water) and
 * breathes (1 -> 1.018 -> 1 about the focus point, lifting 0.25 u), a slow soft glint that crosses
 * the region once a cycle, and a few seeded light motes drifting up through it. Every motion is a whole number of
 * cycles of sin(2 pi n t / beat), so each beat loops cleanly and the last frame equals the first. The words are one
 * quiet line in the head font (small, lower left, a faint shade), with the kicker in tiny spaced capitals, fading in
 * 0.6 s after the beat starts and out 0.6 s before the next; on the first beat up from frame 0. Statements: the line
 * centred on the brand ground, slow fades. Beats change by a 1.2 s cross-fade ending on the beat. No grain, no
 * letterbox, no cuts, no headline cards. Words: only the owner's. Deterministic: no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var hash = function (a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

  /** How many whole breaths fit a beat (one every ~2.6 s, at least 1). Pure (tests). */
  function cycles(seconds) { return Math.max(1, Math.round(seconds / 2.6)); }

  /** The loop state at time t of a beat lasting `len` seconds with n cycles: { scale, lift, glint 0..1 }. Pure (tests). */
  function loop(t, len, n) {
    var ph = (2 * Math.PI * n * t) / len;
    var b = 0.5 - 0.5 * Math.cos(ph);
    var g = ((n * t) / len) % 1;
    return { scale: 1 + 0.018 * b, lift: -b, glint: g < 0 ? g + 1 : g };
  }

  /** The quiet line's box: { x, bottom, w } in frame pixels (9:16: bottom at 63%, inside the band). Pure (tests). */
  function quiet(W, H) {
    var u = Math.min(W, H) / 100;
    return W >= H * 0.9 ? { x: 7 * u, bottom: 0.9 * H, w: W * 0.62 } : { x: 8 * u, bottom: 0.63 * H, w: W - 16 * u };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#141414"), accent = hexOk(S.brand.accent, "#d99a4e");
    var host = document.createElement("div");
    host.className = "stillfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: ground });
    el("fx").appendChild(host);
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var Q = quiet(W, H), scenes = [];
    var emph = function (s) { return esc(s).replace(/\*([^*]+)\*/g, '<em style="color:' + accent + '">$1</em>'); };
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      var tIn = k === 0 ? 0 : b.start - 1.2;
      var nx = shown[k + 1];
      var tNext = nx !== undefined ? B[nx].start : (o.endAt != null ? o.endAt : b.start + b.seconds);
      var sc = document.createElement("div");
      sc.className = "stillscene";
      Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, background: ground });
      host.appendChild(sc);
      scenes.push(sc);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var src = el("bi" + i).getAttribute("src");
        var pos = (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%";
        var still = document.createElement("div");
        Object.assign(still.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos });
        if (o.paint) o.paint(still);
        sc.appendChild(still);
        // Where the focus point lands in the frame (cover crop), for the live region.
        var img = el("bi" + i), iw = img.naturalWidth || W, ih = img.naturalHeight || H, kc = Math.max(W / iw, H / ih);
        var cx = (W - iw * kc) * fx + fx * iw * kc, cy = (H - ih * kc) * fy + fy * ih * kc;
        var R = 24 * u;
        var region = document.createElement("div");
        var mask = "radial-gradient(circle " + px(R) + " at " + px(cx) + " " + px(cy) + ", #000 55%, rgba(0,0,0,0) 100%)";
        Object.assign(region.style, { position: "absolute", inset: 0, overflow: "hidden", webkitMaskImage: mask, maskImage: mask, zIndex: 2 });
        sc.appendChild(region);
        var live = document.createElement("div");
        Object.assign(live.style, { position: "absolute", inset: 0, transformOrigin: px(cx) + " " + px(cy) });
        region.appendChild(live);
        // The region flows: NB horizontal bands of the photo, each a copy clipped to its band, sliding sideways on a
        // travelling sine (a slow ripple, like heat over a road or water under a breeze).
        var NB = 12, bands = [], bh = (2 * R) / NB;
        for (var q0 = 0; q0 < NB; q0++) {
          var bd = document.createElement("div"), top = cy - R + q0 * bh;
          Object.assign(bd.style, { position: "absolute", inset: 0, backgroundImage: 'url("' + src + '")', backgroundSize: "cover", backgroundPosition: pos, clipPath: "inset(" + px(Math.max(0, top - 1)) + " 0 " + px(Math.max(0, H - top - bh - 1)) + " 0)" });
          if (o.paint) o.paint(bd);
          live.appendChild(bd);
          bands.push(bd);
        }
        var glint = document.createElement("div");
        Object.assign(glint.style, { position: "absolute", left: px(cx - 1.6 * R), top: px(cy - 1.6 * R), width: px(3.2 * R), height: px(3.2 * R), background: "linear-gradient(115deg, rgba(255,255,255,0) 40%, rgba(255,246,226,0.55) 50%, rgba(255,255,255,0) 60%)", mixBlendMode: "screen" });
        region.appendChild(glint);
        var motes = [];
        for (var m = 0; m < 9; m++) {
          var d = document.createElement("div"), sz = (0.55 + 0.7 * hash(i, m)) * u;
          Object.assign(d.style, { position: "absolute", left: px(cx - R * 0.8 + 1.6 * R * hash(m, i + 3) - sz / 2), top: px(cy + R * 0.5 - sz / 2), width: px(sz), height: px(sz), borderRadius: "50%", background: "radial-gradient(circle, rgba(255,248,232,0.9), rgba(255,248,232,0) 70%)" });
          region.appendChild(d);
          motes.push({ el: d, off: hash(m + 11, i), amp: 0.06 + 0.06 * hash(i + 5, m) });
        }
        var len = Math.max(1, tNext - b.start), n = cycles(len), t0 = k === 0 ? 0 : b.start;
        var span = tNext - tIn;
        sc.setAttribute("data-why", "locked camera: one region breathes in " + n + " whole cycle" + (n > 1 ? "s" : "") + " so the still loops");
        var prox = { t: tIn - t0 };
        var apply = function () {
          var L = loop(prox.t, len, n);
          gsap.set(live, { scale: L.scale, y: L.lift * 0.25 * u });
          var ph = (2 * Math.PI * n * prox.t) / len;
          bands.forEach(function (bd, q1) { gsap.set(bd, { x: Math.sin(ph * 2 + q1 * 0.75) * 0.45 * u }); });
          gsap.set(glint, { x: (L.glint - 0.5) * 2.4 * R, y: (L.glint - 0.5) * 1.1 * R });
          motes.forEach(function (q) {
            var p = ((n * prox.t) / len + q.off) % 1; if (p < 0) p += 1;
            gsap.set(q.el, { y: -p * 1.1 * R, x: Math.sin(p * Math.PI * 2) * q.amp * R, opacity: Math.sin(p * Math.PI) * 0.85 });
          });
        };
        apply();
        tl.to(prox, { t: tNext - t0, duration: Math.max(0.5, span), ease: "none", onUpdate: apply }, tIn);
        if (line || kick) {
          var sh = document.createElement("div");
          Object.assign(sh.style, { position: "absolute", left: 0, width: "100%", top: px(Q.bottom - 0.22 * H), height: px(0.22 * H + (wide ? 0.1 * H : 0.08 * H)), background: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.6) 45%, rgba(0,0,0,0.6) 75%, rgba(0,0,0,0))", zIndex: 4 });
          sc.appendChild(sh);
          var q = document.createElement("div");
          q.className = "stillline";
          Object.assign(q.style, { position: "absolute", left: px(Q.x), width: px(Q.w), zIndex: 5 });
          q.innerHTML = (kick ? '<div class="stillkick" style="font-size:' + px((wide ? 2.2 : 2.6) * u) + '">' + esc(kick) + "</div>" : "") + '<div class="stilltext" style="font-size:' + px((wide ? 5.4 : 7) * u) + '">' + emph(line) + "</div>";
          sc.appendChild(q);
          q.style.top = px(Q.bottom - q.offsetHeight);
          // audit 25: the line held only ~0.3 s on a 3.6 s beat; it now arrives as the cross-fade settles and leaves as the next one starts
          var a0 = k === 0 ? 0 : b.start + 0.25, a1 = tNext - (nx !== undefined ? 0.7 : 0) - 0.6;
          if (k === 0) gsap.set([q, sh], { opacity: 1 });
          else { gsap.set([q, sh], { opacity: 0, y: 0 }); tl.to(sh, { opacity: 1, duration: 0.9, ease: "sine.out" }, a0 - 0.2); tl.fromTo(q, { opacity: 0, y: 1.2 * u }, { opacity: 1, y: 0, duration: 0.7, ease: "sine.out", immediateRender: false }, a0); }
          if (a1 > a0 + 1.2) tl.to([q, sh], { opacity: 0, duration: 0.6, ease: "sine.in" }, a1);
        }
      } else {
        var it = document.createElement("div");
        it.className = "stilltitle";
        Object.assign(it.style, { position: "absolute", left: px(12 * u), width: px(W - 24 * u), textAlign: "center", fontSize: px((wide ? 6 : 7) * u), zIndex: 3 });
        it.innerHTML = (kick ? '<div class="stillkick" style="font-size:' + px(2.6 * u) + ';margin-bottom:1.1em">' + esc(kick) + "</div>" : "") + emph(line);
        sc.appendChild(it);
        it.style.top = px((H - it.offsetHeight) / 2 - (wide ? 0 : 0.05 * H));
        if (k > 0) { gsap.set(it, { opacity: 0 }); tl.to(it, { opacity: 1, duration: 0.7, ease: "sine.out" }, b.start + 0.1); }
        if (nx !== undefined) tl.to(it, { opacity: 0, duration: 0.6, ease: "sine.in" }, tNext - 0.7 - 0.6);
      }
      if (k === 0) gsap.set(sc, { opacity: 1 });
      else { gsap.set(sc, { opacity: 0 }); tl.to(sc, { opacity: 1, duration: 1.2, ease: "sine.inOut" }, tIn); tl.set(scenes[k - 1], { opacity: 0 }, b.start + 0.02); }
    });
  }

  G.PulseStill = { build: build, cycles: cycles, loop: loop, quiet: quiet };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseStill;
})(typeof window !== "undefined" ? window : globalThis);
