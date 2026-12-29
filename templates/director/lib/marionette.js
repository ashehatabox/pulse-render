/*
 * Pulse Look part "strings" (Video styles plan §6.3 "marionettes / puppet strings"; after the general grammar of string
 * puppet theatre: a dark velvet stage, one spotlight, a wooden control bar held from above, everything on stage hanging on
 * thin strings and moving like a pendulum — dropped in, bouncing on its strings, swinging out and settling; nothing
 * copied: no real theatre, puppet, character or typeface; every part drawn by us from the brand's colours, fonts, the
 * owner's photos and words; no faces, no character).
 *
 * data.lookWorld = "strings" (set by a Look's `world: "strings"`, e.g. look.marionette-stage). The whole video is ONE puppet
 * stage. Each beat is ONE RIG lowered from above on strings: a wooden control bar at the top, a painted wooden SIGN carrying
 * the line (kicker painted small above it) and, hanging from the sign, the photo in a WOODEN FRAME. The rig drops in,
 * bounces on its strings (spring, damping ~0.7) and swings out to rest as a pendulum about a pivot above the frame; while
 * read it sways only a breath. Every cut the rig is pulled up out of the light and the next is let down. A words-only beat
 * lowers the sign alone, larger. Deterministic: timeline-driven only.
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

  /** Velvet, drapes, plank, ink, emphasis, wood. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#a8322d"), g = hexOk(brand && brand.ground, "#1d1418");
    var velvet = mixH(lum(g) < 0.2 ? g : a, "#08060a", 0.72);
    var drape = mixH(a, "#120a0a", 0.45);
    var plank = mixH("#efe2c4", a, 0.07), ink = "#24180f";
    var emph = a; for (var q = 0; q < 12 && con(emph, plank) < 4.5; q++) emph = mixH(emph, ink, 0.16);
    return { velvet: velvet, fold: mixH(velvet, "#000000", 0.45), drape: drape, drapeFold: mixH(drape, "#000000", 0.4), plank: plank, plankEdge: mixH(plank, "#6b4a28", 0.4), ink: ink, kick: mixH(ink, plank, 0.25), emph: emph, wood: "#7a4f2a", woodDark: "#4a2d16", string: "rgba(238,228,206,0.8)", light: "rgba(255,236,196,0.3)" };
  }

  /** The rig's parts per size (photo beat or a words-only sign); 9:16 words inside 288-1248 px. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100, tall = W < H * 0.9, wide = W > H * 1.3;
    var L = { tall: tall, u: u, pivot: { x: W / 2, y: -0.35 * H }, bar: { x: 0.3 * W, y: 0.05 * H, w: 0.4 * W, h: 1.8 * u } };
    if (tall) {
      if (photo) { L.sign = { x: 0.1 * W, y: 0.155 * H, w: 0.8 * W, h: 0.175 * H }; L.board = { x: 0.16 * W, y: 0.365 * H, w: 0.68 * W, h: 0.45 * H }; }
      else L.sign = { x: 0.09 * W, y: 0.24 * H, w: 0.82 * W, h: 0.36 * H };
      L.floor = 0.875 * H;
    } else if (photo) {
      L.board = { x: (wide ? 0.08 : 0.06) * W, y: 0.17 * H, w: (wide ? 0.38 : 0.43) * W, h: 0.74 * H };
      L.sign = { x: (wide ? 0.52 : 0.525) * W, y: 0.24 * H, w: (wide ? 0.4 : 0.42) * W, h: 0.5 * H };
      L.bar = { x: 0.14 * W, y: 0.05 * H, w: 0.72 * W, h: 1.8 * u };
    } else { L.sign = { x: 0.15 * W, y: 0.24 * H, w: 0.7 * W, h: 0.52 * H }; L.bar = { x: 0.25 * W, y: 0.05 * H, w: 0.5 * W, h: 1.8 * u }; }
    return L;
  }

  /** The swing after a drop: degrees at s seconds after landing (damped, ~0.7 s period), plus the breath while read. Pure (tests). */
  function swing(s, k) {
    var dir = k % 2 ? 1 : -1, a = s < 0 ? 0 : 2.6 * dir * Math.exp(-2.6 * s) * Math.cos(2 * Math.PI * s / 0.72);
    return a + 0.35 * Math.sin(2 * Math.PI * (s + k * 0.37) / 3.4);
  }

  /** Strings as an SVG path set: from each top point straight up to the bar's y. */
  function stringsSvg(W, H, segs, col, sw) {
    var s = '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;overflow:visible">';
    segs.forEach(function (g) { s += '<path d="M' + g[0].toFixed(1) + " " + g[1].toFixed(1) + " L" + g[2].toFixed(1) + " " + g[3].toFixed(1) + '" stroke="' + col + '" stroke-width="' + sw.toFixed(2) + '"/>'; });
    return s + "</svg>";
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, gsap = o.gsap;
    var W = S.width, H = S.height, P = palette(S.brand), u = Math.min(W, H) / 100, tall = W < H * 0.9;
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.velvet }, "stringsx");
    host.setAttribute("data-why", "the whole video one puppet stage: every line and photo let down on strings from a control bar, swinging to rest");
    // the velvet backdrop: soft vertical folds
    div(host, { left: 0, top: 0, width: px(W), height: px(H), background: "repeating-linear-gradient(90deg, " + P.velvet + " 0px, " + P.fold + " " + px(3.2 * u) + ", " + P.velvet + " " + px(6.4 * u) + ")", opacity: 0.85 });
    // the one spotlight, from above; it breathes a little (a lamp, not a flicker)
    var spot = div(host, { left: px(-0.2 * W), top: px(-0.25 * H), width: px(1.4 * W), height: px(1.4 * H), background: "radial-gradient(ellipse 34% 40% at 50% 52%, " + P.light + ", rgba(0,0,0,0) 70%)", mixBlendMode: "screen" });
    spot.setAttribute("data-why", "one spotlight from above: the stage's only light, so the rig in it is the only thing to look at");
    var shown = [], isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    B.forEach(function (b, i) { if (!b || i === o.endIdx || b.visual === "end") return; var line = typeof b.onScreen === "string" ? b.onScreen.trim() : ""; if (!isPhoto(i) && !line) return; shown.push(i); });
    var n = shown.length, lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    tl.fromTo(spot, { scale: 1, opacity: 0.9 }, { scale: 1.06, opacity: 1, duration: lastAt, ease: "sine.inOut", immediateRender: true }, 0);
    // a floor edge on tall frames, where the rig's shadow falls
    var shadow = null;
    if (tall) {
      div(host, { left: 0, top: px(0.875 * H), width: px(W), height: px(0.125 * H), background: "linear-gradient(180deg, " + P.woodDark + ", #1a0f08)", boxShadow: "inset 0 " + px(0.4 * u) + " 0 " + mixH(P.wood, "#ffffff", 0.15) });
      shadow = div(host, { left: px(0.25 * W), top: px(0.885 * H), width: px(0.5 * W), height: px(0.03 * H), borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,0.55), rgba(0,0,0,0))" });
      shadow.setAttribute("data-why", "the hanging rig's shadow on the stage floor: it sways with the rig, so the rig reads as hanging, not pasted");
    }
    // side drapes in the brand colour
    [0, 1].forEach(function (s) {
      var dw = (tall ? 0.075 : 0.05) * W, d = div(host, { left: px(s ? W - dw : 0), top: 0, width: px(dw), height: px(H), zIndex: 50, background: "repeating-linear-gradient(90deg, " + P.drape + " 0px, " + P.drapeFold + " " + px(1.6 * u) + ", " + P.drape + " " + px(3.2 * u) + ")", boxShadow: (s ? "-" : "") + px(1.2 * u) + " 0 " + px(2 * u) + " rgba(0,0,0,0.5)" });
      d.setAttribute("data-why", "the theatre's side drapes in the brand colour frame the stage");
    });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo), t0 = k === 0 ? 0 : b.start;
      var tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null, tEnd = tNext != null ? tNext : lastAt;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var rig = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 10 + k, transformOrigin: px(L.pivot.x) + " " + px(L.pivot.y), visibility: k === 0 ? "visible" : "hidden" });
      rig.setAttribute("data-why", "one rig on strings: let down from above, it bounces on its strings and swings out to rest as a pendulum");
      // strings: bar → sign corners; sign → board corners (tall) or bar → board corners (side by side)
      var segs = [], s = L.sign, bd = L.board, by = L.bar.y + L.bar.h / 2;
      segs.push([s.x + 0.12 * s.w, s.y, s.x + 0.12 * s.w, by], [s.x + 0.88 * s.w, s.y, s.x + 0.88 * s.w, by]);
      if (bd) { if (L.tall) segs.push([bd.x + 0.15 * bd.w, bd.y, bd.x + 0.15 * bd.w, s.y + s.h], [bd.x + 0.85 * bd.w, bd.y, bd.x + 0.85 * bd.w, s.y + s.h]); else segs.push([bd.x + 0.15 * bd.w, bd.y, bd.x + 0.15 * bd.w, by], [bd.x + 0.85 * bd.w, bd.y, bd.x + 0.85 * bd.w, by]); }
      var bx0 = Math.min.apply(null, segs.map(function (g) { return g[0]; })) - 3 * u, bx1 = Math.max.apply(null, segs.map(function (g) { return g[0]; })) + 3 * u;
      var st = div(rig, { left: 0, top: 0, width: px(W), height: px(H) }); st.innerHTML = stringsSvg(W, H, segs, P.string, Math.max(1.6, 0.2 * u));
      // the control bar (the puppeteer's cross), with a short cross-piece
      var bar = div(rig, { left: px(bx0), top: px(L.bar.y), width: px(bx1 - bx0), height: px(L.bar.h), borderRadius: px(0.6 * u), background: "linear-gradient(180deg, " + mixH(P.wood, "#ffffff", 0.2) + ", " + P.woodDark + ")", boxShadow: "0 " + px(0.4 * u) + " " + px(0.8 * u) + " rgba(0,0,0,0.5)" });
      div(rig, { left: px((bx0 + bx1) / 2 - 0.9 * u), top: px(L.bar.y - 4 * u), width: px(1.8 * u), height: px(10 * u), borderRadius: px(0.6 * u), background: "linear-gradient(90deg, " + mixH(P.wood, "#ffffff", 0.15) + ", " + P.woodDark + ")" });
      bar.setAttribute("data-why", "the control bar the strings hang from: it tells the viewer someone above is working the stage");
      if (bd) {
        var fr = 2.4 * u, board = div(rig, { left: px(bd.x), top: px(bd.y), width: px(bd.w), height: px(bd.h), borderRadius: px(0.8 * u), background: "linear-gradient(135deg, " + mixH(P.wood, "#ffffff", 0.18) + ", " + P.wood + " 45%, " + P.woodDark + ")", boxShadow: "0 " + px(1.4 * u) + " " + px(3 * u) + " rgba(0,0,0,0.55)" });
        var win = div(board, { left: px(fr), top: px(fr), width: px(bd.w - 2 * fr), height: px(bd.h - 2 * fr), overflow: "hidden", boxShadow: "inset 0 0 " + px(1.2 * u) + " rgba(0,0,0,0.6)", background: "#2a1d14" });
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var ph = div(win, { left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(ph);
        ph.setAttribute("data-why", "the owner's photo in full colour in a wooden frame hanging from the sign");
        tl.fromTo(ph, { scale: 1 }, { scale: 1.045, duration: tEnd - t0 + 0.8, ease: "sine.inOut", immediateRender: k === 0 }, t0);
        // screw eyes where the strings meet the frame
        [0.15, 0.85].forEach(function (f) { div(board, { left: px(f * bd.w - 0.7 * u), top: px(-0.7 * u), width: px(1.4 * u), height: px(1.4 * u), borderRadius: "50%", border: px(0.35 * u) + " solid #b9a789", boxSizing: "border-box" }); });
      }
      // the sign: a painted plank, the kicker small above a painted rule, the line in the brand's head font
      var sg = div(rig, { left: px(s.x), top: px(s.y), width: px(s.w), height: px(s.h), borderRadius: px(1 * u), background: "linear-gradient(180deg, " + P.plank + ", " + mixH(P.plank, P.plankEdge, 0.35) + ")", border: px(0.5 * u) + " solid " + P.plankEdge, boxSizing: "border-box", boxShadow: "0 " + px(1 * u) + " " + px(2.4 * u) + " rgba(0,0,0,0.5)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: px(1.6 * u) + " " + px(2.6 * u), textAlign: "center" });
      sg.setAttribute("data-why", "the line painted on a wooden sign hung on two strings: one thing to read, in the light");
      [0.12, 0.88].forEach(function (f) { div(sg, { left: px(f * s.w - 0.7 * u - 0.5 * u), top: px(-0.7 * u - 0.5 * u), width: px(1.4 * u), height: px(1.4 * u), borderRadius: "50%", border: px(0.35 * u) + " solid #b9a789", boxSizing: "border-box" }); });
      var kb = null, tx = null;
      if (kick) { kb = document.createElement("div"); kb.className = "stringskick"; var kt = document.createElement("span"); kt.textContent = kick; kb.appendChild(kt); Object.assign(kb.style, { color: P.kick, fontSize: px((tall ? 3.2 : 2.9) * u), borderBottom: px(0.3 * u) + " solid " + P.emph, paddingBottom: px(0.4 * u), marginBottom: px(0.9 * u), whiteSpace: "nowrap", maxWidth: "100%" }); sg.appendChild(kb); }
      if (line) {
        tx = document.createElement("div"); tx.className = "stringsline"; Object.assign(tx.style, { color: P.ink, maxWidth: "100%" }); sg.appendChild(tx);
        line.split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; var em = /^\*[^*]+\*$/.test(seg), sp = document.createElement("span"); sp.textContent = em ? seg.slice(1, -1) : seg; if (em) sp.style.color = P.emph; tx.appendChild(sp); });
        var fs = (photo ? (tall ? 6.4 : 5.6) : (tall ? 8.6 : 7.4)) * u; tx.style.fontSize = px(fs);
        var inner = function () { return (kb ? kb.offsetHeight + 0.9 * u : 0) + tx.offsetHeight; };
        for (var z = 0; z < 30 && (inner() > s.h - 3.4 * u || tx.scrollWidth > s.w - 5 * u) && fs > 2.9 * u; z++) { fs *= 0.94; tx.style.fontSize = px(fs); }
        if (kb) for (var z2 = 0; z2 < 14 && kb.firstChild.offsetWidth > s.w - 6 * u; z2++) kb.style.fontSize = px(Math.max(2.8 * u, parseFloat(kb.style.fontSize) * 0.9));
        if (kb && kb.firstChild.offsetWidth > s.w - 6 * u) kb.style.whiteSpace = "normal";
      }
      // let down, bounce, swing; pulled up at the cut
      var land = k === 0 ? 0 : t0 + 0.27, drop = 0.55;
      if (k > 0) {
        tl.set(rig, { visibility: "visible" }, land - drop);
        tl.fromTo(rig, { y: -1.05 * H }, { y: 0, duration: drop, ease: "back.out(1.25)", immediateRender: false }, land - drop);
      }
      var sw = { s: 0 }, upd = function () { var a = swing(sw.s, k); gsap.set(rig, { rotation: a }); if (shadow && bd) gsap.set(shadow, { x: -a * 0.012 * W * 4 }); };
      tl.fromTo(sw, { s: k === 0 ? 1.6 : 0 }, { s: (k === 0 ? 1.6 : 0) + (tEnd - land), duration: tEnd - land, ease: "none", immediateRender: k === 0, onUpdate: upd }, land);
      if (k === 0) upd();
      if (tNext != null) {
        tl.to(rig, { y: -1.05 * H, duration: 0.38, ease: "power2.in", immediateRender: false }, tNext - 0.62);
        tl.set(rig, { visibility: "hidden" }, tNext - 0.22);
      } else { tl.to(rig, { opacity: 0, duration: 0.35, ease: "power2.in", immediateRender: false }, lastAt - 0.55); tl.set(rig, { visibility: "hidden" }, lastAt); }
    });
    tl.set(host, { visibility: "hidden" }, lastAt);
  }

  G.PulseStrings = { build: build, palette: palette, layout: layout, swing: swing };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseStrings;
})(typeof window !== "undefined" ? window : globalThis);
