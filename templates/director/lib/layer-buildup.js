/*
 * Pulse template.layer-buildup (Video styles plan §6.4 "Layer build-up"; reel notes §4d A in claude/free-video-styles-log.md).
 *
 * data.pattern = "layer-buildup". One photo is built up from raw to finished in front of the viewer, one layer per beat,
 * so any Look can explain itself: the hook (beat 0, no b.layer) shows the raw photo and the finished one side by side
 * across a hard divider; then every beat with b.layer switches one more layer on over the same frame, under a pill with
 * the step's order and name and one line saying why (b.why, the plan's or owner's words); a segmented bar fills one
 * segment per step; the beat right after the last step (when it is not the end card) is the recap: the finished frame
 * dims and every step lands as a list (the beat's own headline can carry the owner's question). The 3D "from here to
 * here" build-up reels (a rainy alley built in 8 numbered steps), recreated as our own on the owner's photo, $0.
 *
 * Layers (b.layer, each at most once, in the order the beats give):
 *   crop      the lens: from the whole photo to a tighter crop round the focus point
 *   grade     one grade: more contrast and colour, a slight warm stock
 *   light     one key light from one side (data.buildup.light "left" | "right", else data.shotBible.light.side, else left):
 *             a warm wash on the lit side, the far side falling to dark
 *   haze      air: a soft warm haze rising from the bottom and a light cone from the lit side
 *   vignette  the corners fall off
 *   grain     film grain (a static tiled texture that jumps 12 times a second, seeded: the same frame every render)
 *   glow      a soft bloom on the highlights
 * Default step names are these words in capitals-first form ("Crop", "Grade", …); b.layerLabel (≤ 16 characters)
 * replaces one. data.buildup = { labels: [raw, finished] (default "Raw" / "Finished"), numbers: true (the step order
 * only, never a figure), light }.
 *
 * Needs a hook beat ≥ 2 s (optional) then 2–7 step beats ≥ 1.8 s (≥ 2.6 s with a why line) in a row, all on the same
 * photo (the first pattern beat's picture is used for every step). No stickers, recipes or other whole-video patterns
 * on these beats. Deterministic: no clock, no Math.random.
 */
(function (G) {
  "use strict";

  var KINDS = ["crop", "grade", "light", "haze", "vignette", "grain", "glow"];
  var NAMES = { crop: "Crop", grade: "Grade", light: "Light", haze: "Haze", vignette: "Vignette", grain: "Grain", glow: "Glow" };
  var GRADE0 = "contrast(1) saturate(1) sepia(0) brightness(1)";
  var GRADE1 = "contrast(1.24) saturate(1.38) sepia(0.2) brightness(1.02)";
  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var rgba = function (h, a) { return "rgba(" + rgb(h).join(", ") + ", " + a + ")"; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };

  /** The hook beat (or -1), the steps [{ i, layer, label, why }] and the recap beat (or -1). Pure (tests). */
  function plan(beats, endIdx, endAt) {
    var i = 0, hook = -1, steps = [], seen = {};
    var ok = function (k) { return k < beats.length && k !== endIdx && beats[k].start < endAt; };
    if (ok(0) && !beats[0].layer && beats[0].seconds >= 2) { hook = 0; i = 1; }
    for (; ok(i) && steps.length < 7; i++) {
      var b = beats[i];
      var L = typeof b.layer === "string" ? b.layer.trim().toLowerCase() : "";
      if (KINDS.indexOf(L) < 0 || seen[L]) break;
      var why = typeof b.why === "string" ? b.why.trim().slice(0, 60) : "";
      if (!(b.seconds >= (why ? 2.6 : 1.8))) break;
      var lab = typeof b.layerLabel === "string" && b.layerLabel.trim() && b.layerLabel.trim().length <= 16 ? b.layerLabel.trim() : NAMES[L];
      seen[L] = 1;
      steps.push({ i: i, layer: L, label: lab, why: why });
    }
    if (steps.length < 2) return null;
    var recap = ok(i) && !beats[i].layer && beats[i].seconds >= 2.4 ? i : -1;
    return { hook: hook, steps: steps, recap: recap };
  }

  /** Frame places (fractions of H) for the pill, the why line, the bar and the recap list. Pure (tests). */
  function places(W, H) {
    var wide = W >= H * 0.9;
    return wide ? { wide: true, pill: 0.66, why: 0.745, bar: 0.86, recapTop: 0.4, recapBot: 0.93 } : { wide: false, pill: 0.545, why: 0.6, bar: 0.675, recapTop: 0.29, recapBot: 0.64 };
  }

  var GRAIN = "url(\"data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  1.4 1.4 1.4 0 -1.6"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>') + "\")";

  /** One full-frame stack of the photo with every layer; returns the parts so they can be switched on. */
  function stack(doc, gsap, o) {
    var W = o.W, H = o.H, u = Math.min(W, H) / 100;
    var root = doc.createElement("div");
    Object.assign(root.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", overflow: "hidden" });
    var cam = doc.createElement("div");
    Object.assign(cam.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" });
    root.appendChild(cam);
    var img = doc.createElement("div");
    Object.assign(img.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + o.src + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: o.pos, filter: GRADE0 });
    cam.appendChild(img);
    var glow = doc.createElement("div");
    Object.assign(glow.style, { position: "absolute", left: "-3%", top: "-3%", width: "106%", height: "106%", backgroundImage: 'url("' + o.src + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: o.pos, filter: "blur(" + px(1.8 * u) + ") brightness(1.35) contrast(1.3)", mixBlendMode: "screen" });
    cam.appendChild(glow);
    gsap.set(cam, { transformOrigin: (o.fx * 100).toFixed(1) + "% " + (o.fy * 100).toFixed(1) + "%" });
    var L = o.side === "right";
    var warm = mix(o.acc, "#fff4e0", 0.45);
    var lit = doc.createElement("div");
    Object.assign(lit.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", mixBlendMode: "screen", background: "radial-gradient(ellipse 70% 58% at " + (L ? "8%" : "92%") + " 30%, " + warm + ", rgba(0,0,0,0) 70%)" });
    var shade = doc.createElement("div");
    Object.assign(shade.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", mixBlendMode: "multiply", background: "linear-gradient(" + (L ? "90deg" : "270deg") + ", rgba(255,255,255,1) 18%, rgba(48,38,34,1) 100%)" });
    var haze = doc.createElement("div");
    Object.assign(haze.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", mixBlendMode: "screen", background: "linear-gradient(0deg, " + rgba("#e9e2d6", 0.6) + " 0%, " + rgba("#e9e2d6", 0.24) + " 45%, rgba(0,0,0,0) 75%)" });
    var cone = doc.createElement("div");
    Object.assign(cone.style, { position: "absolute", left: L ? "-30%" : "30%", top: "-20%", width: "100%", height: "120%", mixBlendMode: "screen", background: "linear-gradient(" + (L ? "118deg" : "242deg") + ", rgba(0,0,0,0) 30%, " + rgba(hexOkWarm(warm), 0.45) + " 46%, rgba(0,0,0,0) 62%)", filter: "blur(" + px(2.4 * u) + ")" });
    haze.appendChild(cone);
    var vig = doc.createElement("div");
    Object.assign(vig.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", background: "radial-gradient(ellipse 80% 72% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%)" });
    var grain = doc.createElement("div");
    Object.assign(grain.style, { position: "absolute", left: "-8%", top: "-8%", width: "116%", height: "116%", backgroundImage: GRAIN, backgroundSize: px(2.2 * 240 * W / 1080 / 2) + " auto", mixBlendMode: "overlay", opacity: 0 });
    [lit, shade, haze, vig, grain].forEach(function (d) { root.appendChild(d); });
    var parts = { root: root, cam: cam, img: img, glow: glow, lit: lit, shade: shade, haze: haze, vig: vig, grain: grain };
    // Everything starts off (the raw photo); on(layer, tl, at, dur) or set(layer) switches a layer on.
    gsap.set([glow, lit, shade, haze, vig, grain], { opacity: 0 });
    return parts;
  }
  function hexOkWarm(rgbStr) { var m = /rgb\((\d+), (\d+), (\d+)\)/.exec(rgbStr); return m ? "#" + [m[1], m[2], m[3]].map(function (v) { return (+v).toString(16).padStart(2, "0"); }).join("") : "#fff0d8"; }

  var TARGET = { glow: 0.42, lit: 0.55, shade: 0.85, haze: 1, vig: 1, grain: 0.5 };
  function targets(layer) {
    if (layer === "light") return [["lit", TARGET.lit], ["shade", TARGET.shade]];
    if (layer === "haze") return [["haze", TARGET.haze]];
    if (layer === "vignette") return [["vig", TARGET.vig]];
    if (layer === "grain") return [["grain", TARGET.grain]];
    if (layer === "glow") return [["glow", TARGET.glow]];
    return [];
  }
  var CROP = 1.24;
  function setOn(gsap, p, layer) {
    if (layer === "crop") gsap.set(p.cam, { scale: CROP });
    else if (layer === "grade") gsap.set(p.img, { filter: GRADE1 });
    else targets(layer).forEach(function (t) { gsap.set(p[t[0]], { opacity: t[1] }); });
  }
  function tweenOn(tl, p, layer, at, dur) {
    if (layer === "crop") tl.fromTo(p.cam, { scale: 1 }, { scale: CROP, duration: dur, ease: "power2.inOut", immediateRender: false }, at);
    else if (layer === "grade") tl.fromTo(p.img, { filter: GRADE0 }, { filter: GRADE1, duration: dur, ease: "power1.inOut", immediateRender: false }, at);
    else targets(layer).forEach(function (t) { tl.fromTo(p[t[0]], { opacity: 0 }, { opacity: t[1], duration: dur, ease: "power1.inOut", immediateRender: false }, at); });
  }

  /** Builds the pattern on the main timeline. ctx = { tl, gsap, S, B, el, endIdx, endAt, data }. */
  function build(ctx) {
    var data = ctx.data, S = ctx.S, B = ctx.B, el = ctx.el, tl = ctx.tl, gsap = ctx.gsap;
    // the Look's picture world (stock grade + treatment) on the pattern's own photo stacks (the img's filter is tweened by the grade step, so it goes on the stack root)
    var paint = typeof ctx.paint === "function" ? ctx.paint : function () {};
    if (data.pattern !== "layer-buildup") return null;
    var P = plan(B, ctx.endIdx, ctx.endAt);
    if (!P) return null;
    var i0 = P.hook >= 0 ? P.hook : P.steps[0].i;
    var m = el("bi" + i0);
    if (!m || m.tagName !== "IMG") return null;
    var opt = data.buildup && typeof data.buildup === "object" ? data.buildup : {};
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, pl = places(W, H);
    var gr = hexOk(S.brand.ground, "#33241b"), ink = hexOk(S.brand.ink, "#fbf6ec"), acc = hexOk(S.brand.accent, "#d99a4e");
    var side = opt.light === "right" || opt.light === "left" ? opt.light : (data.shotBible && data.shotBible.light && data.shotBible.light.side === "right" ? "right" : "left");
    var fx = Number.isFinite(B[i0].focusX) ? B[i0].focusX : 0.5, fy = Number.isFinite(B[i0].focusY) ? B[i0].focusY : 0.5;
    var o = { W: W, H: H, src: m.getAttribute("src"), pos: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", fx: fx, fy: fy, side: side, acc: acc };
    var numbers = opt.numbers !== false;
    var host = document.createElement("div");
    host.className = "buildupfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: gr });
    el("fx").appendChild(host);
    var main = stack(document, gsap, o);
    paint(main.root);
    host.appendChild(main.root);
    // A soft top shade so the beat's own headline reads over a bright photo (static, under the pattern's own words).
    var topShade = document.createElement("div");
    Object.assign(topShade.style, { position: "absolute", left: 0, top: 0, width: "100%", height: (pl.wide ? 50 : 34) + "%", background: "linear-gradient(180deg, " + rgba(gr, 0.78) + " 0%, " + rgba(gr, 0.45) + " 55%, rgba(0,0,0,0) 100%)" });
    var n = P.steps.length;
    var last = P.steps[n - 1];
    var tailBeat = P.recap >= 0 ? P.recap : last.i;
    var tail = Math.min(ctx.endAt, tailBeat + 1 < B.length ? B[tailBeat + 1].start : ctx.endAt);
    var startAt = function (k) { return k === 0 && P.hook < 0 ? 0 : B[P.steps[k].i].start; };

    // Grain jumps on twos at 12 fps (seeded), only while it is on.
    var gOn = -1;
    P.steps.forEach(function (s, k) { if (s.layer === "grain") gOn = startAt(k); });
    var jitter = function (p, from, to) {
      var seed = 9173;
      for (var t = from; t < to; t += 1 / 12) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        var a = seed / 2147483648;
        seed = (seed * 1103515245 + 12345) % 2147483648;
        var b2 = seed / 2147483648;
        tl.set(p.grain, { x: (a - 0.5) * 6 * u, y: (b2 - 0.5) * 6 * u }, t);
      }
    };
    if (gOn >= 0) jitter(main, gOn, tail);

    // The hook: raw | finished across a hard divider, then the divider slides away and the build starts.
    if (P.hook >= 0) {
      var fin = stack(document, gsap, o);
      paint(fin.root);
      P.steps.forEach(function (s) { setOn(gsap, fin, s.layer); });
      host.appendChild(fin.root);
      if (P.steps.some(function (s) { return s.layer === "grain"; })) jitter(fin, 0, B[P.steps[0].i].start);
      var pr = { p: 0.5 };
      var clip = function () { fin.root.style.clipPath = "inset(0 0 0 " + (pr.p * 100).toFixed(2) + "%)"; div.style.transform = "translateX(" + (pr.p * W - 0.3 * u).toFixed(1) + "px)"; };
      var div = document.createElement("div");
      Object.assign(div.style, { position: "absolute", left: 0, top: 0, width: px(0.6 * u), height: H + "px", background: ink, boxShadow: "0 0 " + px(1.6 * u) + " rgba(0,0,0,0.5)" });
      host.appendChild(div);
      clip();
      var labs = (Array.isArray(opt.labels) && opt.labels.length === 2 ? opt.labels : ["Raw", "Finished"]).map(function (t, z) {
        var l = document.createElement("div");
        l.textContent = String(t).slice(0, 14);
        Object.assign(l.style, { position: "absolute", top: px(pl.pill * H - 3 * u), padding: px(0.9 * u) + " " + px(2.2 * u), borderRadius: px(4 * u), fontFamily: "var(--head)", fontWeight: 700, fontSize: px(4.2 * u), lineHeight: 1.1, whiteSpace: "nowrap", background: z ? acc : rgba(gr, 0.85), color: z ? gr : ink });
        if (z) l.style.left = px(W / 2 + 2.4 * u); else l.style.right = px(W / 2 + 2.4 * u);
        host.appendChild(l);
        return l;
      });
      var T1 = B[P.steps[0].i].start;
      tl.fromTo(pr, { p: 0.5 }, { p: 1, duration: 0.6, ease: "power3.in", immediateRender: false, onUpdate: clip }, T1 - 0.6);
      tl.to(labs, { opacity: 0, duration: 0.25, ease: "power2.in" }, T1 - 0.6);
      tl.set([fin.root, div], { display: "none" }, T1 + 0.02);
      tl.fromTo(fin.cam, { scale: 1 }, { scale: 1.03, duration: Math.max(0.5, T1 - 0.6), ease: "none", immediateRender: false }, 0);
    }

    host.appendChild(topShade);
    // The segmented bar: one segment per step.
    var barW = (pl.wide ? 0.5 : 0.62) * W, sh = 0.9 * u, sg = 0.9 * u, sw = (barW - sg * (n - 1)) / n;
    var bar = document.createElement("div");
    Object.assign(bar.style, { position: "absolute", left: px((W - barW) / 2), top: px(pl.bar * H), width: px(barW), height: px(sh) });
    host.appendChild(bar);
    var barBack = document.createElement("div");
    Object.assign(barBack.style, { position: "absolute", left: px(-1.4 * u), top: px(-1.1 * u), width: px(barW + 2.8 * u), height: px(sh + 2.2 * u), borderRadius: px(1.6 * u), background: rgba(gr, 0.78) });
    bar.appendChild(barBack);
    var segs = [];
    for (var k = 0; k < n; k++) {
      var back = document.createElement("div"), fill = document.createElement("div");
      [back, fill].forEach(function (d, z) {
        Object.assign(d.style, { position: "absolute", left: px(k * (sw + sg)), top: 0, width: px(sw), height: px(sh), borderRadius: px(sh / 2), background: z ? acc : rgba(ink, 0.3) });
        bar.appendChild(d);
      });
      gsap.set(fill, { scaleX: 0, transformOrigin: "0% 50%" });
      segs.push(fill);
    }
    if (P.hook >= 0) gsap.set(bar, { opacity: 0 });

    // Each step: the layer switches on, the pill (order + name) and the why line arrive and leave with the beat.
    P.steps.forEach(function (s, k) {
      var T = startAt(k);
      var next = k + 1 < n ? startAt(k + 1) : (P.recap >= 0 ? B[P.recap].start : tail);
      if (k === 0 && P.hook >= 0) tl.fromTo(bar, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, T);
      tweenOn(tl, main, s.layer, T + 0.15, s.layer === "crop" ? 1.1 : 0.8);
      tl.fromTo(segs[k], { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power2.inOut", immediateRender: false }, T + 0.15);
      var pill = document.createElement("div");
      Object.assign(pill.style, { position: "absolute", left: "50%", top: px(pl.pill * H), display: "flex", alignItems: "center", gap: px(1.6 * u), padding: px(1 * u) + " " + px(2.8 * u) + " " + px(1 * u) + " " + px(1.2 * u), borderRadius: px(5 * u), background: acc, color: gr, fontFamily: "var(--head)", fontWeight: 700, fontSize: px(5 * u), lineHeight: 1, whiteSpace: "nowrap", boxShadow: "0 " + px(0.6 * u) + " " + px(2.4 * u) + " rgba(0,0,0,0.4)" });
      if (numbers) {
        var nb = document.createElement("div");
        nb.textContent = String(k + 1);
        Object.assign(nb.style, { width: px(6.4 * u), height: px(6.4 * u), borderRadius: "50%", background: gr, color: ink, display: "flex", alignItems: "center", justifyContent: "center", fontSize: px(3.8 * u) });
        pill.appendChild(nb);
      } else pill.style.paddingLeft = px(2.8 * u);
      var nm = document.createElement("div");
      nm.textContent = s.label;
      pill.appendChild(nm);
      host.appendChild(pill);
      gsap.set(pill, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.88 });
      var leave = next - 0.3;
      tl.fromTo(pill, { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.15)", immediateRender: false }, T + 0.05);
      var parts = [pill];
      if (s.why) {
        var w = document.createElement("div");
        w.textContent = s.why;
        var wmax = (pl.wide ? 0.7 : 0.78) * W;
        Object.assign(w.style, { position: "absolute", left: "50%", top: px(pl.why * H), maxWidth: px(wmax), padding: px(1 * u) + " " + px(2.2 * u), borderRadius: px(1.6 * u), background: rgba(gr, 0.82), color: ink, fontFamily: "var(--body)", fontSize: px(3.6 * u), lineHeight: 1.25, textAlign: "center", textWrap: "balance", boxSizing: "border-box" });
        host.appendChild(w);
        gsap.set(w, { xPercent: -50, opacity: 0, y: 1.5 * u });
        tl.fromTo(w, { opacity: 0, y: 1.5 * u }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", immediateRender: false }, T + 0.35);
        parts.push(w);
      }
      tl.to(parts, { opacity: 0, duration: 0.25, ease: "power2.in" }, leave);
    });
    // A slow push on the main stack's camera for life (on the root, so the crop's scale stays its own).
    tl.fromTo(main.root, { scale: 1 }, { scale: 1.04, duration: Math.max(0.5, tail), ease: "none", immediateRender: false }, 0);

    // The recap: the finished frame dims and every step lands as a list.
    if (P.recap >= 0) {
      var R = B[P.recap].start;
      var dim = document.createElement("div");
      Object.assign(dim.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", background: rgba(gr, 0.72) });
      host.appendChild(dim);
      gsap.set(dim, { opacity: 0 });
      tl.fromTo(dim, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out", immediateRender: false }, R + 0.05);
      tl.to(bar, { opacity: 0, duration: 0.25, ease: "power2.in" }, R - 0.05);
      var list = document.createElement("div");
      var fs = (pl.wide ? 4.6 : 4.6) * u;
      Object.assign(list.style, { position: "absolute", left: "50%", top: px(pl.recapTop * H), display: "flex", flexDirection: "column", gap: px(fs * 0.5), alignItems: "flex-start" });
      host.appendChild(list);
      var rows = P.steps.map(function (s, k) {
        var r = document.createElement("div");
        Object.assign(r.style, { display: "flex", alignItems: "center", gap: px(fs * 0.5), fontFamily: "var(--head)", fontWeight: 700, fontSize: px(fs), lineHeight: 1.1, color: ink, whiteSpace: "nowrap" });
        var c = document.createElement("div");
        Object.assign(c.style, { width: px(fs * 1.35), height: px(fs * 1.35), borderRadius: "50%", background: acc, color: gr, display: "flex", alignItems: "center", justifyContent: "center", fontSize: px(fs * 0.62) });
        if (numbers) c.textContent = String(k + 1);
        var t = document.createElement("div");
        t.textContent = s.label;
        r.appendChild(c); r.appendChild(t);
        list.appendChild(r);
        return r;
      });
      var room = (pl.recapBot - pl.recapTop) * H;
      var sc = Math.min(1, room / Math.max(1, list.offsetHeight));
      gsap.set(list, { xPercent: -50, y: Math.max(0, (room - list.offsetHeight * sc) / 2), scale: sc, transformOrigin: "50% 0%" });
      rows.forEach(function (r, k) {
        gsap.set(r, { opacity: 0, x: -2.4 * u });
        tl.fromTo(r, { opacity: 0, x: -2.4 * u }, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, R + 0.25 + 0.14 * k);
      });
    }
    // Before the end card the panel holds until the card's ground has covered the frame (no flash of the beat's photo);
    // before any other beat it fades out (0.4 s).
    if (tail >= ctx.endAt - 0.01 && ctx.endIdx >= 0) tl.set(host, { display: "none" }, tail + 0.6);
    else {
      tl.to(host, { opacity: 0, duration: 0.4, ease: "power2.in" }, tail - 0.4);
      tl.set(host, { display: "none" }, tail + 0.02);
    }
    return { hook: P.hook, steps: n, recap: P.recap, tail: tail };
  }

  var api = { KINDS: KINDS, plan: plan, places: places, build: build };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  G.PulseBuildup = api;
})(typeof window !== "undefined" ? window : globalThis);
