/*
 * Pulse shot layer (Video styles plan E5 + the render side of E11, section 4b).
 *
 * The Director brain (pulse, shot-bible.ts) writes one shot bible per video and one shot per picture beat:
 *   data.shotBible = { stock, light: { setup, side }, air, weather, cadence, realism, weight }
 *   beat.shot      = { size, lens, move, why, cues }
 * Every field is a decision, and this file turns each into a render decision on the free path:
 *   lens    -> how tight the crop is round the focus point (24 = the whole photo … 200 = a tight crop) and, from 85 mm,
 *              a depth blur: a softened copy of the photo whose mask keeps the focus point sharp
 *   move    -> one of the named camera moves (push-in, pull-back, pans, tilts, arc, rack-focus, speed-ramp, scale-reveal,
 *              spotlight, hold…), sized by the lens (a long lens moves less) and kept inside the photo
 *   stock   -> one grade for the whole video (continuity lock: beats can't change it)
 *   light   -> one key side and quality for the whole video: a fixed light/shade layer over every picture (left, right,
 *              top, back, front; split, low-key, blinds, moonlight, gels…), never moving with the camera
 *   air     -> haze 0–3 between the layers: a soft light wash from the lit side, kept off the focus point
 *   cadence -> 24 (the move advances in 1/24 s steps, film cadence; a speed ramp adds motion blur), 30 (smooth), 12 (on twos)
 *   weight  -> heavy: the picture lands with a small overshoot and a camera bump; light: it floats; none: plain
 *   realism -> 0 graphic (still, centred) … 2 documentary (a slow handheld drift and a slightly off-centre frame)
 * Every move has its reason (beat.shot.why); the template writes it onto the wrapper as data-why so a review can read it.
 *
 * Pure planning functions (no DOM) are exported for tests; apply() builds the layers on a drift beat.
 * Deterministic: no Math.random, no clock; everything is a function of the timeline time.
 */
(function (G) {
  "use strict";

  var LENSES = [24, 35, 50, 85, 135, 200];
  var SIZE_LENS = { wide: 24, medium: 50, close: 85, detail: 135, insert: 200 };
  // Crop (scale round the focus point), how far the camera may travel (1 = a wide lens), depth blur in px at 1080 wide.
  var LENS = {
    24: { s: 1.03, amp: 1, blur: 0 },
    35: { s: 1.1, amp: 0.85, blur: 0 },
    50: { s: 1.2, amp: 0.72, blur: 0 },
    85: { s: 1.38, amp: 0.58, blur: 5 },
    135: { s: 1.66, amp: 0.46, blur: 8 },
    200: { s: 1.98, amp: 0.36, blur: 11 },
  };
  var MOVES = ["hold", "push-in", "pull-back", "dolly-zoom", "pan-left", "pan-right", "tilt-up", "tilt-down", "pedestal-up", "arc", "orbit", "crane", "rack-focus", "macro-detail", "speed-ramp", "scale-reveal", "spotlight", "follow", "handheld", "overhead", "drone", "pov"];
  var STOCKS = {
    "tungsten-500": "sepia(0.16) saturate(1.1) contrast(1.06) brightness(0.98) hue-rotate(-5deg)",
    "daylight-250": "saturate(1.06) contrast(1.04)",
    "clean-digital": "none",
    "faded-print": "sepia(0.2) saturate(0.84) contrast(0.86) brightness(1.06)",
    "high-contrast-bw": "grayscale(1) contrast(1.32) brightness(1.02)",
  };
  // How dark the far side falls, and the light's colour (null = neutral).
  var SETUPS = {
    "window-key": { k: 0.4, tint: "255,214,170", ta: 0.1 },
    "practical-warm": { k: 0.46, tint: "255,170,96", ta: 0.14, cool: true },
    rembrandt: { k: 0.5, tint: "255,196,140", ta: 0.1 },
    "low-key": { k: 0.62, tint: null, ta: 0 },
    split: { k: 0.66, tint: null, ta: 0, hard: true },
    rim: { k: 0.5, tint: "255,236,210", ta: 0.12, rim: true },
    backlit: { k: 0.46, tint: "255,206,150", ta: 0.16, rim: true },
    "venetian-blinds": { k: 0.36, tint: "255,196,130", ta: 0.12, blinds: true },
    "golden-hour": { k: 0.34, tint: "255,150,60", ta: 0.18 },
    moonlight: { k: 0.5, tint: "90,130,255", ta: 0.2, all: true },
    firelight: { k: 0.5, tint: "255,128,40", ta: 0.18, flicker: true },
    "sodium-vapor": { k: 0.42, tint: "255,140,30", ta: 0.22, all: true },
    fluorescent: { k: 0.22, tint: "160,255,190", ta: 0.08, all: true },
    "hard-top": { k: 0.48, tint: null, ta: 0 },
    "direct-flash": { k: 0.4, tint: "255,255,255", ta: 0.08, flash: true },
    "coloured-gels": { k: 0.3, tint: "255,120,90", ta: 0.2, gel: "70,140,255" },
    overcast: { k: 0.16, tint: "220,230,240", ta: 0.06 },
    "studio-soft": { k: 0.14, tint: null, ta: 0 },
  };
  var SIDES = ["left", "right", "top", "back", "front"];

  var num = function (v, d) { return typeof v === "number" && isFinite(v) ? v : d; };
  var pick = function (v, list, d) { return list.indexOf(v) >= 0 ? v : d; };

  /** The video-wide decisions, each checked against its list (anything unknown gets the plain default). */
  function bible(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var l = raw.light && typeof raw.light === "object" ? raw.light : {};
    return {
      stock: STOCKS[raw.stock] ? raw.stock : "clean-digital",
      light: { setup: SETUPS[l.setup] ? l.setup : "studio-soft", side: pick(l.side, SIDES, "front") },
      air: Math.max(0, Math.min(3, Math.round(num(raw.air, 0)))),
      weather: typeof raw.weather === "string" ? raw.weather : "none",
      cadence: pick(raw.cadence, [24, 30, 12], 30),
      realism: Math.max(0, Math.min(2, Math.round(num(raw.realism, 0)))),
      weight: pick(raw.weight, ["heavy", "light", "none"], "none"),
    };
  }

  /** One beat's shot: lens from the lens or the size, a named move, its reason. Null when there is no usable shot. */
  function shot(raw) {
    if (!raw || typeof raw !== "object") return null;
    var lens = LENSES.indexOf(raw.lens) >= 0 ? raw.lens : SIZE_LENS[raw.size] || 50;
    var move = MOVES.indexOf(raw.move) >= 0 ? raw.move : "hold";
    // A photo with too few pixels for a macro (the worker says how close it may come) is pushed in on instead.
    var most = num(raw.maxScale, 0);
    if (move === "macro-detail" && lens < 135) {
      if (most) move = "push-in";
      else lens = 135;
    }
    var why = typeof raw.why === "string" && raw.why.trim() ? raw.why.trim().slice(0, 200) : "";
    return { lens: lens, move: move, why: why, size: typeof raw.size === "string" ? raw.size : "", maxScale: most };
  }

  /** How far x may travel (fraction of the frame) for scale s round origin o, keeping the photo over the frame. */
  function room(s, o) {
    return { lo: -(s - 1) * (1 - o), hi: (s - 1) * o };
  }
  var clampTo = function (v, r) { return Math.max(r.lo * 0.9, Math.min(r.hi * 0.9, v)); };

  /**
   * The move as numbers: from/to scale, x/y (percent of the frame), rotation (deg), the ease, and extras
   * (soft = depth blur px, rack = whole-frame blur at the start, ramp = motion blur at the end, spot = spotlight, zoomBg).
   * fx, fy: the focus point (0–1). i: the beat index (alternates the off-centre side).
   */
  function plan(sh, bb, fx, fy, i) {
    var L = LENS[sh.lens];
    var s = L.s;
    var a = L.amp;
    var m = sh.move;
    if (m === "follow") m = i % 2 ? "pan-left" : "pan-right";
    if (m === "overhead" || m === "drone" || m === "pov") m = "push-in";
    var needsRoom = ["pan-left", "pan-right", "tilt-up", "tilt-down", "pedestal-up", "arc", "orbit", "crane"].indexOf(m) >= 0;
    if (needsRoom) s = Math.max(s, 1.14);
    if (bb.realism > 0) s = Math.max(s, 1.06);
    var p = { s0: s, s1: s, x0: 0, x1: 0, y0: 0, y1: 0, r0: 0, r1: 0, ease: bb.weight === "light" ? "sine.inOut" : "power1.inOut", soft: L.blur, rack: 0, ramp: 0, spot: false, zoomBg: 0, move: m };
    var rx = room(s, fx);
    var ry = room(s, fy);
    var tx = Math.min(0.055 * a + 0.012, Math.min(rx.hi, -rx.lo) * 0.85);
    var ty = Math.min(0.045 * a + 0.01, Math.min(ry.hi, -ry.lo) * 0.85);
    if (m === "hold" || m === "handheld") {
      p.s1 = s * 1.004;
      p.ease = "none";
    } else if (m === "push-in") {
      p.s1 = s * (1 + 0.07 * a + 0.025);
    } else if (m === "pull-back") {
      p.s0 = s * (1 + 0.09 * a + 0.03);
    } else if (m === "dolly-zoom") {
      p.s0 = s * 1.1;
      p.zoomBg = 0.14;
      p.soft = Math.max(p.soft, 7);
      p.ease = "power2.inOut";
    } else if (m === "pan-left" || m === "pan-right") {
      var dx = m === "pan-right" ? -tx : tx; // the camera goes right, so the picture slides left
      p.x0 = -dx;
      p.x1 = dx;
    } else if (m === "tilt-up" || m === "tilt-down" || m === "pedestal-up") {
      var dy = m === "tilt-down" ? -ty : ty;
      p.y0 = -dy;
      p.y1 = dy;
      if (m === "pedestal-up") p.s1 = s * 1.02;
    } else if (m === "arc" || m === "orbit") {
      p.x0 = tx * 0.7;
      p.x1 = -tx * 0.7;
      p.r0 = m === "arc" ? -1.1 : -0.7;
      p.r1 = -p.r0;
      p.s0 = s * 1.03;
    } else if (m === "crane") {
      p.y0 = ty;
      p.y1 = 0;
      p.s0 = s * 0.985 > 1.06 ? s * 0.985 : s;
      p.s1 = s * 1.05;
    } else if (m === "rack-focus") {
      p.rack = Math.max(8, p.soft + 3);
      p.soft = Math.max(p.soft, 6);
      p.s1 = s * 1.015;
    } else if (m === "macro-detail") {
      p.s1 = s * 1.02;
      p.ease = "sine.out";
    } else if (m === "speed-ramp") {
      p.s1 = s * (1.12 + 0.06 * a);
      p.ease = "expo.in";
      p.ramp = 3;
    } else if (m === "scale-reveal") {
      p.s0 = Math.max(s, sh.maxScale ? Math.max(1.2, Math.min(1.8, sh.maxScale)) : 1.8);
      p.s1 = 1.03;
      p.y0 = 0.012;
      p.ease = "power2.inOut";
      p.soft = 0;
    } else if (m === "spotlight") {
      p.s1 = s * 1.03;
      p.spot = true;
    }
    // Off-centre framing (REAL tip): a small shift toward one third, alternating sides, inside the photo.
    if (bb.realism > 0 && !needsRoom) {
      var off = 0.012 * bb.realism * (i % 2 ? 1 : -1);
      var r0 = room(Math.min(p.s0, p.s1), fx);
      off = clampTo(off, r0);
      p.x0 += off;
      p.x1 += off;
    }
    p.x0 = clampTo(p.x0, room(p.s0, fx));
    p.x1 = clampTo(p.x1, room(p.s1, fx));
    p.y0 = clampTo(p.y0, room(p.s0, fy));
    p.y1 = clampTo(p.y1, room(p.s1, fy));
    return p;
  }

  /** An ease that advances in steps of 1/fps seconds over a move of `dur` seconds (film cadence); 30 = smooth. */
  function cadenceEase(gsap, ease, dur, fps) {
    var f = gsap.parseEase(ease) || function (x) { return x; };
    if (fps >= 30) return f;
    var n = Math.max(1, Math.round(dur * fps));
    return function (x) { return f(Math.round(x * n) / n); };
  }

  /** Handheld drift (sum of slow sines, seeded by the beat) in % and degrees; 0 when realism is 0. */
  function wobble(t, i, realism) {
    if (!realism) return { x: 0, y: 0, r: 0 };
    var k = realism === 1 ? 1 : 2;
    var ph = i * 1.7;
    return {
      x: k * 0.2 * (Math.sin(t * 0.9 + ph) + 0.5 * Math.sin(t * 2.3 + ph * 2.1)),
      y: k * 0.16 * (Math.sin(t * 1.1 + ph * 1.3) + 0.45 * Math.sin(t * 2.9 + ph * 0.7)),
      r: k * 0.1 * Math.sin(t * 0.7 + ph * 0.9),
    };
  }

  /** Heavy landing: a damped bump (y in %, extra scale), u seconds after the picture lands; exactly 0 after 1.2 s. */
  function settle(u) {
    if (!(u > 0) || u > 1.2) return { y: 0, s: 0 };
    var e = Math.exp(-5.5 * u) * (1 - u / 1.2);
    return { y: 0.75 * e * Math.sin(17 * u), s: 0.014 * e * Math.sin(13 * u + 0.6) };
  }

  /** The fixed light layer for the whole video: CSS backgrounds (shade + tint), as one string. */
  function lightCss(bb) {
    var st = SETUPS[bb.light.setup];
    var side = bb.light.side;
    var dir = { left: "to right", right: "to left", top: "to bottom" }[side];
    var layers = [];
    var dark = "rgba(0,0,0," + st.k + ")";
    if (st.tint && !st.all && dir) layers.push("linear-gradient(" + dir + ", rgba(" + st.tint + "," + st.ta + ") 0%, rgba(" + st.tint + ",0) 62%)");
    if (st.gel && dir) layers.push("linear-gradient(" + dir + ", rgba(" + st.gel + ",0) 40%, rgba(" + st.gel + "," + st.ta + ") 100%)");
    if (st.tint && st.all) layers.push("linear-gradient(rgba(" + st.tint + "," + st.ta + "), rgba(" + st.tint + "," + st.ta + "))");
    if (dir) {
      if (st.hard) layers.push("linear-gradient(" + dir + ", rgba(0,0,0,0) 42%, " + dark + " 58%)");
      else layers.push("linear-gradient(" + dir + ", rgba(0,0,0,0) 8%, rgba(0,0,0," + (st.k * 0.45).toFixed(2) + ") 55%, " + dark + " 100%)");
    } else if (side === "back" || st.rim) {
      // Backlight: a bright rim round the frame's middle, the subject's face falling darker.
      layers.push("radial-gradient(ellipse 60% 48% at 50% 46%, rgba(0,0,0," + (st.k * 0.55).toFixed(2) + ") 0%, rgba(0,0,0,0) 62%)");
      if (st.tint) layers.push("radial-gradient(ellipse 85% 70% at 50% 40%, rgba(" + st.tint + ",0) 55%, rgba(" + st.tint + "," + (st.ta * 1.6).toFixed(2) + ") 100%)");
    } else {
      // Front: even light that falls off at the edges.
      layers.push("radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0," + (st.flash ? 0.48 : st.k).toFixed(2) + ") 100%)");
      if (st.tint && !st.all) layers.push("linear-gradient(rgba(" + st.tint + "," + st.ta + "), rgba(" + st.tint + "," + st.ta + "))");
    }
    return layers.join(", ");
  }

  /**
   * A gobo (venetian blinds): wide soft slat shadows thrown from the lit side, fading out across the frame.
   * Returns { background, mask } or null. W = frame width in px (slats scale with the frame).
   */
  function goboCss(bb, W) {
    var st = SETUPS[bb.light.setup];
    if (!st.blinds) return null;
    var side = bb.light.side;
    var u = Math.max(40, Math.round((W || 1080) * 0.11));
    var ang = side === "right" ? "-58deg" : side === "top" ? "8deg" : "58deg";
    var bg = "repeating-linear-gradient(" + ang + ", rgba(0,0,0,0) 0px, rgba(0,0,0,0) " + Math.round(u * 0.42) + "px, rgba(0,0,0,0.22) " + Math.round(u * 0.6) + "px, rgba(0,0,0,0.22) " + Math.round(u * 0.82) + "px, rgba(0,0,0,0) " + u + "px)";
    var dir = { left: "to right", right: "to left", top: "to bottom" }[side] || "to right";
    return { background: bg, mask: "linear-gradient(" + dir + ", black 0%, rgba(0,0,0,0.75) 45%, transparent 92%)" };
  }

  /** Haze from the lit side (air 1–3); empty for air 0. */
  function hazeCss(bb) {
    if (!bb.air) return "";
    var a = 0.07 * bb.air;
    var side = bb.light.side;
    var dir = { left: "to right", right: "to left", top: "to bottom" }[side] || "to top";
    return "linear-gradient(" + dir + ", rgba(255,246,232," + (a * 1.8).toFixed(3) + ") 0%, rgba(255,246,232," + (a * 0.5).toFixed(3) + ") 55%, rgba(255,246,232," + (a * 0.25).toFixed(3) + ") 100%)";
  }

  /**
   * Builds the shot on one drift beat. ctx: { tl, gsap, pic, i, t0, t1, mStart, mLen, first, leave, fx, fy, bb, sh, plainIn }.
   * plainIn: the picture arrives by the plain dissolve (the extra layers fade with it); otherwise they appear on the beat.
   * Returns the plan (for logs/tests).
   */
  function apply(ctx) {
    var gsap = ctx.gsap, tl = ctx.tl, pic = ctx.pic, i = ctx.i, bb = ctx.bb, sh = ctx.sh;
    var p = plan(sh, bb, ctx.fx, ctx.fy, i);
    var origin = (ctx.fx * 100).toFixed(2) + "% " + (ctx.fy * 100).toFixed(2) + "%";
    var mk = function (cls) {
      var d = document.createElement("div");
      d.className = "layer " + cls;
      d.style.position = "absolute";
      d.style.inset = "0";
      d.style.pointerEvents = "none";
      return d;
    };
    // outer (fixed: light, haze, spotlight) > mover (the camera move + the stock's grade) > wob (handheld, settle) > photo + soft copies
    var outer = mk("shotbox");
    var mover = mk("shotmove");
    var wob = mk("shotwob");
    // No z-index: the box stands where the picture stood. The picture's track index is its beat number, and from the eighth
    // beat on that lifted the photo over the words (z 7).
    outer.setAttribute("data-move", sh.move);
    outer.setAttribute("data-lens", String(sh.lens));
    if (sh.why) outer.setAttribute("data-why", sh.why);
    // A transition may already have wrapped the picture: move its top wrapper under #root.
    var anc = pic;
    while (anc.parentNode && anc.parentNode.id !== "root" && anc.parentNode !== document.body) anc = anc.parentNode;
    anc.parentNode.insertBefore(outer, anc);
    outer.appendChild(mover);
    mover.appendChild(wob);
    wob.appendChild(anc);
    mover.style.overflow = "hidden";
    // The frame clips the camera's crop: a cut that swings or crumples the picture away showed the light on a frame-sized
    // card and the bare, larger photo round it.
    outer.style.overflow = "hidden";
    var grade = STOCKS[bb.stock];
    if (grade && grade !== "none" && !ctx.graded) gsap.set(mover, { filter: grade });
    gsap.set([mover, wob], { transformOrigin: origin });

    var extras = [];
    var src = pic.getAttribute("src");
    var pos = pic.style.objectPosition || "50% 50%";
    var copy = function (cls, blur, mask) {
      var c = mk(cls);
      // Exactly the photo's own box: a larger one drew the photo 6% bigger, and where the two mix every edge stood double.
      c.style.backgroundImage = 'url("' + src + '")';
      c.style.backgroundSize = "cover";
      c.style.backgroundPosition = pos;
      c.style.filter = "blur(" + blur + "px)";
      if (mask) {
        c.style.webkitMaskImage = mask;
        c.style.maskImage = mask;
      }
      wob.appendChild(c);
      return c;
    };
    var focusMask = "radial-gradient(ellipse 58% 44% at " + origin + ", transparent 0%, transparent 50%, black 100%)";
    var soft = p.soft ? copy("shotsoft", p.soft, focusMask) : null;
    var rack = p.rack ? copy("shotrack", p.rack, null) : null;
    var light = mk("shotlight");
    light.style.background = lightCss(bb);
    outer.appendChild(light);
    var gb = goboCss(bb, ctx.width);
    if (gb) {
      var gobo = mk("shotgobo");
      gobo.style.background = gb.background;
      gobo.style.webkitMaskImage = gb.mask;
      gobo.style.maskImage = gb.mask;
      gobo.style.filter = "blur(" + Math.max(2, Math.round((ctx.width || 1080) / 360)) + "px)";
      outer.appendChild(gobo);
      extras.push(gobo);
    }
    var hz = hazeCss(bb);
    var haze = null;
    if (hz) {
      haze = mk("shothaze");
      haze.style.background = hz;
      haze.style.webkitMaskImage = focusMask;
      haze.style.maskImage = focusMask;
      outer.appendChild(haze);
    }
    var spot = null;
    if (p.spot) {
      spot = mk("shotspot");
      spot.style.background = "radial-gradient(ellipse 34% 28% at " + origin + ", rgba(0,0,0,0) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.62) 100%)";
      outer.appendChild(spot);
    }
    if (soft) extras.push(soft);
    extras.push(light);
    if (haze) extras.push(haze);

    // The extra layers appear and leave with the picture.
    var lead = ctx.first ? 0 : ctx.cut ? ctx.t0 : ctx.plainIn ? ctx.mStart : ctx.t0;
    var fadeLen = ctx.first ? 0 : ctx.plainIn ? Math.max(0.35, Math.min(0.7, ctx.t0 - ctx.mStart + 0.15)) : 0.3;
    gsap.set(extras, { opacity: 0 });
    if (rack) gsap.set(rack, { opacity: 0 });
    if (spot) gsap.set(spot, { opacity: 0 });
    if (ctx.first || ctx.cut) tl.set(extras, { opacity: 1 }, lead);
    else tl.fromTo(extras, { opacity: 0 }, { opacity: 1, duration: fadeLen, ease: "power2.out", immediateRender: false }, lead);
    if (rack) {
      // Rack focus: the whole frame starts soft and the focus pulls onto the subject.
      var r0 = ctx.first ? 0 : lead;
      tl.set(rack, { opacity: 1 }, r0);
      tl.to(rack, { opacity: 0, duration: Math.max(0.6, (ctx.t1 - ctx.t0) * 0.42), ease: "power2.inOut" }, ctx.first ? 0.25 : ctx.t0 + 0.15);
    }
    if (spot) tl.fromTo(spot, { opacity: 0 }, { opacity: 1, duration: Math.max(0.5, (ctx.t1 - ctx.t0) * 0.35), ease: "power2.inOut", immediateRender: false }, ctx.t0 + (ctx.t1 - ctx.t0) * 0.22);
    var hideAt = ctx.t1;
    tl.set(extras.concat(rack ? [rack] : [], spot ? [spot] : []), { opacity: 0 }, hideAt);

    // The camera move: one tween on the mover, in the video's cadence.
    var ease = cadenceEase(gsap, p.ease, ctx.mLen, bb.cadence);
    tl.fromTo(mover, { scale: p.s0, xPercent: p.x0 * 100, yPercent: p.y0 * 100, rotation: p.r0 }, { scale: p.s1, xPercent: p.x1 * 100, yPercent: p.y1 * 100, rotation: p.r1, duration: ctx.mLen, ease: ease }, ctx.mStart);
    if (p.zoomBg && soft) tl.fromTo(soft, { scale: 1 }, { scale: 1 + p.zoomBg, duration: ctx.mLen, ease: ease }, ctx.mStart);
    if (p.ramp) {
      // Motion blur where the ramp whips (its last fifth).
      gsap.set(wob, { filter: "blur(0px)" });
      tl.fromTo(wob, { filter: "blur(0px)" }, { filter: "blur(" + p.ramp + "px)", duration: ctx.mLen * 0.2, ease: "power2.in", immediateRender: false }, ctx.mStart + ctx.mLen * 0.8);
    }
    // Handheld drift + the heavy landing, from one clock (quantised to the cadence).
    var land = ctx.first ? 0.2 : ctx.t0 + 0.12;
    var hand = bb.realism > 0 || sh.move === "handheld";
    if (hand || bb.weight === "heavy" || bb.weight === "light") {
      var real = sh.move === "handheld" ? Math.max(1, bb.realism) : bb.realism;
      var fps = bb.cadence;
      var clock = { t: ctx.mStart };
      var pose = function () {
        var t = fps >= 30 ? clock.t : Math.round(clock.t * fps) / fps;
        var w = wobble(t, i, real);
        var st = bb.weight === "heavy" ? settle(t - land) : { y: 0, s: 0 };
        var fl = bb.weight === "light" ? 0.35 * Math.sin((t - ctx.mStart) * 1.3 + i) : 0;
        gsap.set(wob, { xPercent: w.x, yPercent: w.y + st.y + fl, rotation: w.r, scale: 1 + st.s + (real ? 0.012 * real : 0) });
      };
      pose();
      tl.to(clock, { t: ctx.t1, duration: Math.max(0.1, ctx.t1 - ctx.mStart), ease: "none", onUpdate: pose }, ctx.mStart);
    }
    return p;
  }

  var gradeCss = function (stock) { var g = STOCKS[stock]; return g && g !== "none" ? g : ""; };
  var api = { gradeCss: gradeCss, LENSES: LENSES, MOVES: MOVES, STOCKS: Object.keys(STOCKS), SETUPS: Object.keys(SETUPS), SIDES: SIDES, bible: bible, shot: shot, plan: plan, room: room, wobble: wobble, settle: settle, lightCss: lightCss, hazeCss: hazeCss, goboCss: goboCss, cadenceEase: cadenceEase, apply: apply };
  G.PulseShot = api;
})(typeof window !== "undefined" ? window : globalThis);
