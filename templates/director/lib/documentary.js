/*
 * Pulse Look part "doc" (Video styles plan §3, Look 9 "Documentary": slow camera moves, one grade across the whole
 * video, minimal lower-thirds, quiet pacing).
 *
 * data.lookWorld = "doc" (set by a Look's `world: "doc"`, e.g. look.documentary). The whole video plays in #fx (z 6):
 * every photo full frame under the Look's one grade (paint), moving very slowly with a stated move that changes in a
 * fixed order — push in (1 -> 1.06 about the focus point), drift (a 3% lateral pan), hold (a 1.015 breath) — never two
 * alike in a row; photos cross-fade over 0.9 s ending on the beat (no wipes, no cuts, no flashes). The words are a
 * minimal lower third: a thin accent rule drawn out from the left (0.5 s), the kicker in small spaced capitals above
 * it, the line under it in the brand's body font at 600 on a soft bottom shade; 9:16: bottom edge at 64% (1229 px of
 * 1920, inside the 288-1248 band), square/wide: 88%. The lower third fades in 0.5 s after the photo settles and out
 * 0.45 s before the next cross-fade; on the first beat it is up from frame 0 (frame 0 is the first photo with its
 * lower third). A statement is a quiet intertitle: the line centred in the brand's head font on the brand ground,
 * faded in and out. No grain, no gate weave, no letterbox, no headline cards. Words: only the owner's.
 * Deterministic: no clock, no unseeded randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  /** The line as HTML: the emphasis word in the accent, and a joined word ("hand-shaped", up to 16 letters) never broken at its hyphen. Pure (tests). */
  var words = function (line, accent) {
    return esc(line).replace(/[^\s*]+-[^\s*]+/g, function (w) { return w.length > 16 ? w : '<span style="white-space:nowrap">' + w + "</span>"; }).replace(/\*([^*]+)\*/g, '<em style="color:' + accent + '">$1</em>');
  };

  var MOVES = ["push", "drift", "hold"];
  /** The move of the k-th photo: push, drift, hold in turn (drift alternates left/right). Pure (tests). */
  function move(k) { return { kind: MOVES[k % 3], dir: Math.floor(k / 3) % 2 ? -1 : 1 }; }

  /** The camera state of a move at progress p (0..1): { scale, x } (x as a share of the frame width). Pure (tests). */
  function camera(m, p) {
    var e = p < 0 ? 0 : p > 1 ? 1 : p;
    var s = e * e * (3 - 2 * e) * 0.5 + e * 0.5;
    if (m.kind === "push") return { scale: 1 + 0.06 * s, x: 0 };
    if (m.kind === "drift") return { scale: 1.06, x: m.dir * (0.015 - 0.03 * s) };
    return { scale: 1.02 + 0.015 * s, x: 0 };
  }

  /** The lower-third box: { x, bottom, w } in frame pixels. Pure (tests). */
  function third(W, H) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    return wide ? { x: 7 * u, bottom: 0.88 * H, w: W * 0.7 } : { x: 8 * u, bottom: 0.64 * H, w: W - 16 * u };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#141414"), accent = hexOk(S.brand.accent, "#d99a4e");
    var host = document.createElement("div");
    host.className = "docfx";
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
    var T = third(W, H), photoK = 0;
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i);
      // A photo comes up over 0.9 s; between two titles there is nothing to dissolve, and 0.9 s of it left each title a second
      // of a 2 s beat, then a black screen (a live plan with three in a row, 2026-12-23).
      var nx = shown[k + 1];
      var after = function (t) { return isPhoto(t) ? 0.9 : 0.3; };
      var lead = k > 0 && !photo && !isPhoto(shown[k - 1]) ? 0.3 : 0.9;
      var tIn = k === 0 ? 0 : b.start - lead;
      var tNext = nx !== undefined ? B[nx].start : (o.endAt != null ? o.endAt : b.start + b.seconds);
      var sc = document.createElement("div");
      sc.className = "docscene";
      Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, background: ground });
      host.appendChild(sc);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (photo) {
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        sc.appendChild(pic);
        var mv = move(photoK++);
        sc.setAttribute("data-why", mv.kind === "push" ? "push in: draw the eye to the detail" : mv.kind === "drift" ? "drift: let the place breathe" : "hold: let the line land");
        var c0 = camera(mv, 0);
        gsap.set(pic, { scale: c0.scale, x: c0.x * W });
        var prox = { p: 0 };
        tl.to(prox, { p: 1, duration: Math.max(0.8, tNext - tIn), ease: "none", onUpdate: function () { var c = camera(mv, prox.p); gsap.set(pic, { scale: c.scale, x: c.x * W }); } }, tIn);
        if (line || kick) {
          var sh = document.createElement("div");
          Object.assign(sh.style, { position: "absolute", left: 0, width: "100%", top: px(T.bottom - 0.34 * H), height: px(H - T.bottom + 0.34 * H), background: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.42) 32%, rgba(0,0,0,0.62) 58%, rgba(0,0,0,0.55) 80%, rgba(0,0,0,0.4))", zIndex: 2 });
          sc.appendChild(sh);
          var lt = document.createElement("div");
          lt.className = "doclt";
          Object.assign(lt.style, { position: "absolute", left: px(T.x), width: px(T.w), zIndex: 3 });
          var html = "";
          if (kick) html += '<div class="dockick" style="font-size:' + px((wide ? 2.4 : 2.9) * u) + '">' + esc(kick) + "</div>";
          html += '<div class="docrule" style="background:' + accent + ";height:" + px(0.45 * u) + ";width:" + px((wide ? 14 : 18) * u) + ";margin:" + px(1.1 * u) + ' 0"></div>';
          if (line) html += '<div class="docline" style="font-size:' + px((wide ? 4.6 : 6) * u) + '">' + words(line, accent) + "</div>";
          lt.innerHTML = html;
          sc.appendChild(lt);
          var ln = lt.querySelector(".docline");
          if (ln) for (var g = 0; g < 6 && ln.offsetHeight > 3.3 * parseFloat(ln.style.fontSize); g++) ln.style.fontSize = px(parseFloat(ln.style.fontSize) * 0.9);
          lt.style.top = px(T.bottom - lt.offsetHeight);
          var rule = lt.querySelector(".docrule");
          var a0 = k === 0 ? 0 : b.start + 0.5, a1 = tNext - (nx !== undefined ? 0.9 : 0.45);
          if (k === 0) gsap.set([lt, sh], { opacity: 1 });
          else {
            gsap.set([lt, sh], { opacity: 0 });
            gsap.set(rule, { scaleX: 0, transformOrigin: "0% 50%" });
            tl.to(sh, { opacity: 1, duration: 0.6, ease: "sine.out" }, a0 - 0.1);
            tl.to(lt, { opacity: 1, duration: 0.6, ease: "sine.out" }, a0);
            tl.to(rule, { scaleX: 1, duration: 0.5, ease: "power2.out" }, a0);
          }
          if (a1 > a0 + 1) tl.to([lt, sh], { opacity: 0, duration: 0.45, ease: "sine.in" }, a1);
        }
      } else {
        var it = document.createElement("div");
        it.className = "doctitle";
        Object.assign(it.style, { position: "absolute", left: px(10 * u), width: px(W - 20 * u), top: px(wide ? 0.3 * H : 0.36 * H), textAlign: "center", fontSize: px((wide ? 6.4 : 7.2) * u), zIndex: 3 });
        it.innerHTML = (kick ? '<div class="dockick" style="font-size:' + px(2.8 * u) + ';margin-bottom:1.2em">' + esc(kick) + "</div>" : "") + words(line, accent);
        sc.appendChild(it);
        it.style.top = px((H - it.offsetHeight) / 2 - (wide ? 0 : 0.04 * H));
        if (k > 0) { gsap.set(it, { opacity: 0 }); tl.to(it, { opacity: 1, duration: 0.5, ease: "sine.out" }, b.start - 0.1); }
        if (nx !== undefined) tl.to(it, { opacity: 0, duration: isPhoto(nx) ? 0.5 : 0.25, ease: "sine.in" }, tNext - after(nx));
      }
      // Quiet cross-fade: the scene fades in over 0.9 s ending on its beat (the first is up from frame 0).
      if (k === 0) gsap.set(sc, { opacity: 1 });
      else { gsap.set(sc, { opacity: 0 }); tl.to(sc, { opacity: 1, duration: lead, ease: "sine.inOut" }, tIn); }
      if (k > 0) { var prev = host.children[k - 1]; tl.set(prev, { opacity: 0 }, b.start + 0.02); }
    });
  }

  G.PulseDoc = { words: words, build: build, move: move, camera: camera, third: third };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseDoc;
})(typeof window !== "undefined" ? window : globalThis);
