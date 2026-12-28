/*
 * Pulse Look part "stage" (Video styles plan §3, Look 7 "3D showcase": product on a plinth — the photo's cut-out as a
 * lit plane with depth — turntable, light sweep, gallery tunnel). Engine: three (Three.js r149, MIT, vendored in
 * vendor/three/, loaded only when a video asks for this world). Every frame is a pure function of the timeline time
 * (a property setter on a GSAP proxy, like lib/gpu-ground.js), so seeking always draws the right frame.
 *
 * data.lookWorld = "stage" (set by a Look's `world: "stage"`, e.g. look.showcase-3d). The whole video plays in #fx
 * (z 6) over the usual pictures (root class `look-stage` hides them). One long gallery hall in the brand's colours,
 * drawn in real 3D: a floor that takes shadows, two side walls with the video's own photos hung as framed prints,
 * ceiling light strips that run into the fog, and one plinth per photo beat down the hall.
 *  - On each plinth stands the beat's product: the worker's cut-out (src/cutout.js makes one for every photo beat in
 *    this world) cropped to its box, as a lit plane with thickness (a stack of darkened copies behind it), casting a
 *    real shadow on the plinth. A photo with no clean cut-out stands there as a framed print instead.
 *  - Turntable: the product turns slowly (±20°) one way while the camera arcs (±11°) the other way (counter motion),
 *    with a slow push-in; the key light sweeps across the product once per beat (one light, warm-white from the
 *    brand's ink colour) and an accent rim light sits behind it.
 *  - Between beats the camera dollies down the hall to the next plinth in 1 s (a rise of a few centimetres on the
 *    way), past the framed prints: the gallery tunnel. Line-only beats (statements) hold a view straight down the
 *    hall with the line large in the middle.
 * Words: only the owner's (kicker + line, *emphasis* in the accent) as a museum wall label at the top, inside the
 * 288–1248 px band on 9:16; they rise word by word after the camera lands and fade before it moves.
 * CSS fallback (no WebGL, or data.stageForce = "css"): the same stations as flat layers — a spotlight, an elliptic
 * plinth, the cut-out standing on it with a slow sway and a light sweep — and a cross-dissolve with a dolly between.
 * Deterministic: no clock and no random numbers.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var rgba = function (h, a) { var c = rgb(h); return "rgba(" + c[0] + ", " + c[1] + ", " + c[2] + ", " + a + ")"; };
  var mixHex = function (a, b, t) { var x = rgb(a), y = rgb(b); return "#" + [0, 1, 2].map(function (k) { return ("0" + Math.round(x[k] + (y[k] - x[k]) * t).toString(16)).slice(-2); }).join(""); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var smooth = function (p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
  var inOut = function (p) { p = Math.max(0, Math.min(1, p)); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };

  var SP = 10; // metres between plinths down the hall
  var TRAVEL = 1.0; // seconds of dolly between plinths
  var LEAD = 0.55; // the dolly starts this long before the next beat
  var XOFF = 1.5; // plinths stand this far left / right of the hall's middle

  /** Timing of each station: [{ i, st, z, a, b }] where a..b is the camera's hold on it. Pure (tests). */
  function plan(B, shown, isStmt, endAt) {
    return shown.map(function (i, k) {
      var nx = shown[k + 1];
      var a = k === 0 ? 0 : B[i].start - LEAD + TRAVEL;
      var b = nx !== undefined ? B[nx].start - LEAD : (endAt || B[i].start + B[i].seconds);
      var st = !!isStmt(i);
      // Plinths stand left and right of the hall's middle in turn, so the dolly passes beside them, never through.
      return { i: i, k: k, st: st, x: st ? 0 : (k % 2 === 0 ? -1 : 1) * XOFF, z: -k * SP, a: a, b: Math.max(a + 0.2, b) };
    });
  }

  /** Camera pose on station s at hold progress q (0..1). Pure. */
  function holdPose(s, q, wide) {
    if (s.st) {
      // Straight down the hall, a little high, a slow push.
      var zz = s.z + 3.2 - 1.2 * smooth(q);
      return { pos: [0, 2.25, zz], look: [0, 1.75, zz - 9] };
    }
    var dir = s.k % 2 === 0 ? 1 : -1;
    var ang = dir * (-0.19 + 0.38 * q); // ±11°
    var r = (wide ? 7.2 : 7.7) - 0.7 * Math.sin((q * Math.PI) / 2);
    return { pos: [s.x + Math.sin(ang) * r, 2.3, s.z + Math.cos(ang) * r], look: [s.x, wide ? 1.75 : 2.05, s.z] };
  }

  /** Camera pose at time t: holds on stations, dollies between them. Pure (tests). */
  function camAt(P, t, wide) {
    if (!P.length) return { pos: [0, 2, 5], look: [0, 1.5, 0] };
    for (var k = 0; k < P.length; k++) {
      var s = P[k];
      if (t <= s.b || k === P.length - 1) {
        if (k > 0 && t < s.a) {
          var p0 = holdPose(P[k - 1], 1, wide), p1 = holdPose(s, 0, wide);
          var e = inOut((t - (s.a - TRAVEL)) / TRAVEL), lift = 0.22 * Math.sin(Math.PI * e);
          var lerp = function (x, y) { return x + (y - x) * e; };
          // Swing out to the side on the way, so the camera passes beside the plinth it leaves, never through it.
          var sgn = s.x ? Math.sign(s.x) : -Math.sign(P[k - 1].x || 1), side = sgn * (s.x ? 1.2 : 1.8) * Math.sin(Math.PI * e), el2 = 1 - (1 - e) * (1 - e);
          return { pos: [lerp(p0.pos[0], p1.pos[0]) + side, lerp(p0.pos[1], p1.pos[1]) + lift, lerp(p0.pos[2], p1.pos[2])], look: [p0.look[0] + (p1.look[0] - p0.look[0]) * el2, p0.look[1] + (p1.look[1] - p0.look[1]) * el2, p0.look[2] + (p1.look[2] - p0.look[2]) * el2], moving: true };
        }
        return holdPose(s, Math.max(0, Math.min(1, (t - s.a) / Math.max(0.2, s.b - s.a))), wide);
      }
    }
    return holdPose(P[P.length - 1], 1, wide);
  }

  /** The product's turn (radians) on station s at time t: opposite to the camera's arc. Pure (tests). */
  function turnAt(s, t) {
    var q = Math.max(0, Math.min(1, (t - (s.a - TRAVEL)) / Math.max(0.2, s.b - s.a + TRAVEL)));
    var dir = s.k % 2 === 0 ? 1 : -1;
    return dir * (0.35 - 0.7 * q);
  }

  /** The station the camera is at (or travelling to) at time t. Pure. */
  function stationAt(P, t) {
    for (var k = 0; k < P.length; k++) if (t <= P[k].b) return k;
    return P.length - 1;
  }

  /** The product plane's size (metres) from the cut box and the image size, kept inside a box. Pure (tests). */
  function fitSize(bw, bh, wide, maxH) {
    var asp = bw / Math.max(1e-3, bh), H = maxH || 2.05, W0 = wide ? 2.7 : 2.05;
    var h = H, w = h * asp;
    if (w > W0) { w = W0; h = w / asp; }
    return { w: w, h: h };
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el, data = o.data || {};
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), ink = hexOk(S.brand.ink, "#ffffff"), accent = hexOk(S.brand.accent, "#ffcc66");
    // The hall needs a deep ground: a light brand ground is pulled toward black (the words stay in the ink colour).
    var lum = (function () { var c = rgb(ground); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; })();
    var hall = lum > 0.35 ? mixHex(ground, "#000000", 0.72) : ground;
    // A dark brand ink in that darkened hall can't be read (audit 29: a cream page with brown ink printed brown on black):
    // the words and the lights then take the brand's own light ground, or a warm white.
    var relL = function (h) { return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, k) { return s + v * [0.2126, 0.7152, 0.0722][k]; }, 0); };
    var ratio = function (a, b) { var x = relL(a), y = relL(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    if (ratio(ink, hall) < 4.5) ink = ratio(ground, hall) >= 4.5 ? ground : "#f4efe6";
    var lit = mixHex(accent, ink, 0.22);
    if (ratio(lit, hall) < 4.5) lit = mixHex(accent, ink, 0.5);
    var imgOf = function (i) { var m = el("bi" + i); return m && m.tagName === "IMG" ? m : null; };
    var cutOf = function (i) { var m = el("co" + i); return m && m.tagName === "IMG" && B[i] && B[i].lift ? m : null; };
    var stmt = function (i) { return o.recipeOf(B[i], i) === "statement"; };
    var shown = [];
    B.forEach(function (b, i) { if (b && i !== o.endIdx && b.visual !== "end" && imgOf(i)) shown.push(i); });
    var P = plan(B, shown, stmt, o.endAt);
    var host = document.createElement("div");
    host.className = "stagefx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: hall, pointerEvents: "none" });
    el("fx").appendChild(host);
    var D = Number(S.durationSeconds) || (o.endAt || 10) + 3;

    // ---- the 3D hall (or the CSS fallback) ----
    var mode = "css", draw = null;
    if (data.stageForce !== "css" && G.THREE) {
      try { draw = build3d(); mode = "webgl"; } catch (e) { draw = null; mode = "css"; }
    }
    if (!draw) draw = buildCss();
    host.setAttribute("data-mode", mode);
    var drv = { _t: 0 };
    Object.defineProperty(drv, "t", { get: function () { return this._t; }, set: function (v) { this._t = v; draw(v); } });
    draw(0);
    tl.to(drv, { t: D, duration: D, ease: "none" }, 0);

    function cropOf(i) {
      var b = B[i], bx = Array.isArray(b.cutBox) && b.cutBox.length === 4 && b.cutBox.every(function (v) { return Number.isFinite(Number(v)); }) ? b.cutBox.map(Number) : null;
      if (!bx) return null;
      var l = Math.max(0, bx[0]), t = Math.max(0, bx[1]), r = Math.min(1, bx[2]), bt = Math.min(1, bx[3]);
      // A cut-out that fills most of its photo is a tray or a flat lay, not an object: it stands as a framed print.
      if (r - l < 0.05 || bt - t < 0.05 || (r - l) * (bt - t) > 0.42) return null;
      var iw = Number(b.liftW) || (cutOf(i) && cutOf(i).naturalWidth) || 1, ih = Number(b.liftH) || (cutOf(i) && cutOf(i).naturalHeight) || 1;
      return { l: l, t: t, r: r, b: bt, aspW: (r - l) * iw, aspH: (bt - t) * ih };
    }

    function build3d() {
      var THREE = G.THREE;
      var RS = Number.isFinite(Number(data.stageScale)) ? Math.max(0.4, Math.min(1, Number(data.stageScale))) : 0.67;
      var SH = data.stageShadows === true;
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(W * RS); canvas.height = Math.round(H * RS);
      Object.assign(canvas.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px" });
      var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: data.stageAA === true, preserveDrawingBuffer: true, alpha: false, powerPreference: "high-performance" });
      if (!renderer.getContext()) throw new Error("no webgl");
      renderer.setPixelRatio(1);
      renderer.setSize(Math.round(W * RS), Math.round(H * RS), false);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.shadowMap.enabled = SH;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      host.appendChild(canvas);
      if (o.paint) o.paint(canvas);
      var col = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
      var scene = new THREE.Scene();
      scene.background = col(hall);
      scene.fog = new THREE.Fog(col(hall), 11, 30);
      var camera = new THREE.PerspectiveCamera(wide ? 33 : 40, W / H, 0.1, 80);
      var hemi = new THREE.HemisphereLight(col(mixHex(ink, accent, 0.25)), col(hall), 0.5);
      scene.add(hemi);
      var key = new THREE.SpotLight(col(mixHex(ink, "#ffffff", 0.4)), 2.2, 18, 0.5, 0.6, 1.1);
      key.castShadow = SH;
      key.shadow.mapSize.set(512, 512);
      key.shadow.bias = -0.0008;
      scene.add(key); scene.add(key.target);
      var rim = new THREE.PointLight(col(accent), 1.6, 6, 1.6);
      scene.add(rim);
      var hallLen = P.length * SP + 30, hz = -hallLen / 2 + 12;
      // Floor, walls, ceiling strips. Lambert/Phong only: the runner draws in software.
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(9, hallLen), new THREE.MeshLambertMaterial({ color: col(mixHex(hall, "#000000", 0.2)) }));
      floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, hz); floor.receiveShadow = SH;
      scene.add(floor);
      var wallM = new THREE.MeshLambertMaterial({ color: col(mixHex(hall, ink, 0.1)) });
      [-1, 1].forEach(function (sd) {
        var w = new THREE.Mesh(new THREE.PlaneGeometry(hallLen, 5), wallM);
        w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 4.2, 2.5, hz);
        scene.add(w);
        var strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, hallLen), new THREE.MeshBasicMaterial({ color: col(mixHex(ink, accent, 0.3)) }));
        strip.position.set(sd * 1.6, 4.6, hz);
        scene.add(strip);
        var base = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, hallLen), new THREE.MeshBasicMaterial({ color: col(accent) }));
        base.position.set(sd * 4.15, 0.03, hz);
        scene.add(base);
      });
      // Textures are made once each picture has loaded: the crop is drawn into a canvas (at most `max` px), so the
      // texture is allocated once at its final size. Until then its materials stay hidden.
      var pend = [];
      var lazy = function (img, crop, max, mats) { pend.push({ img: img, crop: crop, max: max, mats: mats }); };
      var settle = function () {
        pend = pend.filter(function (x) {
          if (!(x.img.complete && x.img.naturalWidth)) return true;
          var iw = x.img.naturalWidth, ih = x.img.naturalHeight, c = x.crop || { l: 0, t: 0, r: 1, b: 1 };
          var sw = (c.r - c.l) * iw, sh = (c.b - c.t) * ih, k = Math.min(1, x.max / Math.max(sw, sh));
          var cv = document.createElement("canvas");
          cv.width = Math.max(2, Math.round(sw * k)); cv.height = Math.max(2, Math.round(sh * k));
          cv.getContext("2d").drawImage(x.img, c.l * iw, c.t * ih, sw, sh, 0, 0, cv.width, cv.height);
          var t = new THREE.CanvasTexture(cv);
          t.encoding = THREE.sRGBEncoding;
          x.mats.forEach(function (m) { m.map = t; m.visible = true; m.needsUpdate = true; });
          return false;
        });
      };
      // Framed prints on the walls: the video's own photos, two a side between plinths.
      var frameM = new THREE.MeshLambertMaterial({ color: col(mixHex(hall, "#000000", 0.45)) });
      var matM = new THREE.MeshLambertMaterial({ color: col(mixHex(ink, hall, 0.1)) });
      var pick = 0;
      for (var g = -1; g < P.length; g++) {
        [0.33, 0.68].forEach(function (f, side) {
          var sd = (g + side) % 2 === 0 ? -1 : 1;
          var i = shown[pick++ % shown.length], img = imgOf(i);
          var real = (img.naturalWidth || 4) / (img.naturalHeight || 3), ar = Math.max(0.7, Math.min(1.45, real));
          var fh = 1.35, fw = fh * ar;
          var crop = real > ar ? { l: (1 - ar / real) / 2, r: 1 - (1 - ar / real) / 2, t: 0, b: 1 } : real < ar ? { l: 0, r: 1, t: (1 - real / ar) / 2, b: 1 - (1 - real / ar) / 2 } : null;
          var grp = new THREE.Group();
          var fr = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.34, fh + 0.34, 0.08), frameM);
          var mat = new THREE.Mesh(new THREE.PlaneGeometry(fw + 0.18, fh + 0.18), matM); mat.position.z = 0.045;
          var pm = new THREE.MeshLambertMaterial({ visible: false });
          lazy(img, crop, 384, [pm]);
          var ph = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), pm); ph.position.z = 0.05;
          grp.add(fr); grp.add(mat); grp.add(ph);
          grp.position.set(sd * 4.12, 2.25, -g * SP - SP * f);
          grp.rotation.y = -sd * Math.PI / 2;
          scene.add(grp);
        });
      }
      // Soft contact shadows (a radial-gradient texture; real shadow maps cost too much in software rendering).
      var blob = (function () { var cv = document.createElement("canvas"); cv.width = cv.height = 128; var c2 = cv.getContext("2d"); var gr = c2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.85)"); gr.addColorStop(0.55, "rgba(0,0,0,0.45)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
      var blobM = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
      var shadowAt = function (x, y, z, w, d) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobM); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };
      // Plinths and products.
      var plM = new THREE.MeshLambertMaterial({ color: col(mixHex(hall, ink, 0.14)) });
      var ringM = new THREE.MeshBasicMaterial({ color: col(accent) });
      var turners = [];
      P.forEach(function (s) {
        if (s.st) { turners.push(null); return; }
        var pl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, 1.0, 48), plM);
        pl.position.set(s.x, 0.5, s.z); pl.receiveShadow = SH;
        scene.add(pl);
        if (!SH) shadowAt(s.x + 0.25, 0.012, s.z - 0.35, 3.4, 2.9);
        var ring = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.02, 6, 72), ringM);
        ring.rotation.x = Math.PI / 2; ring.position.set(s.x, 1.0, s.z);
        scene.add(ring);
        var grp = new THREE.Group();
        grp.position.set(s.x, 1.0, s.z);
        scene.add(grp);
        var cut = cutOf(s.i), crop = cut ? cropOf(s.i) : null;
        if (cut && crop) {
          var sz = fitSize(crop.aspW, crop.aspH, wide);
          var front = new THREE.MeshPhongMaterial({ alphaTest: 0.5, shininess: 14, specular: col("#3a3a3a"), side: THREE.DoubleSide, visible: false });
          var back = new THREE.MeshLambertMaterial({ alphaTest: 0.5, color: new THREE.Color(0.3, 0.28, 0.26), side: THREE.DoubleSide, visible: false });
          var depthM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 });
          lazy(cut, crop, 1024, [front, back, depthM]);
          var geo = new THREE.PlaneGeometry(sz.w, sz.h);
          // The cut box has about 6% padding round the product: sink the plane so the product stands on the plinth.
          var y0 = sz.h / 2 - sz.h * 0.05;
          if (!SH) { var cs = shadowAt(0, 0.012, -0.05, sz.w * 1.05, Math.max(0.5, sz.w * 0.4)); scene.remove(cs); grp.add(cs); cs.position.y = 0.012; }
          [0.06, 0.04, 0.02, 0].forEach(function (dz) {
            var mesh = new THREE.Mesh(geo, dz ? back : front);
            mesh.position.set(0, y0, -dz);
            if (!dz) { mesh.castShadow = SH; mesh.customDepthMaterial = depthM; }
            grp.add(mesh);
          });
        } else {
          // A framed print standing on the plinth.
          var img = imgOf(s.i), ar = Math.max(0.75, Math.min(1.4, (img.naturalWidth || 4) / (img.naturalHeight || 3)));
          var fh = 1.6, fw = fh * ar;
          if (fw > (wide ? 2.4 : 1.75)) { fw = wide ? 2.4 : 1.75; fh = fw / ar; }
          var fr = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.22, fh + 0.22, 0.1), frameM); fr.position.y = fh / 2 + 0.12; fr.castShadow = SH;
          var pm = new THREE.MeshLambertMaterial({ visible: false });
          lazy(img, null, 768, [pm]);
          var ph = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), pm); ph.position.set(0, fh / 2 + 0.12, 0.052);
          grp.add(fr); grp.add(ph);
        }
        turners.push(grp);
      });
      return function (t) {
        if (pend.length) settle();
        var c = camAt(P, t, wide);
        camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
        camera.lookAt(c.look[0], c.look[1], c.look[2]);
        var k = stationAt(P, t), s = P[k];
        P.forEach(function (st, j) { if (turners[j]) turners[j].rotation.y = turnAt(st, t); });
        // The key sweeps across the product once per beat, from the camera's side, high.
        var q = Math.max(0, Math.min(1, (t - (s.a - TRAVEL)) / Math.max(0.2, s.b - s.a + TRAVEL)));
        var sx = (s.k % 2 === 0 ? -1 : 1) * (2.6 - 5.2 * smooth(q));
        key.position.set(s.x + sx, 4.6, s.z + 3);
        key.target.position.set(s.x, 1.4, s.z);
        key.intensity = s.st ? 0.9 : 2.2;
        rim.position.set(s.x, 2.2, s.z - 1.5);
        renderer.render(scene, camera);
      };
    }

    function buildCss() {
      var scenes = P.map(function (s) {
        var sc = document.createElement("div");
        Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", opacity: s.k === 0 ? 1 : 0, transformOrigin: "50% 62%",
          background: "radial-gradient(ellipse 60% 45% at 50% 58%, " + rgba(mixHex(hall, ink, 0.28), 1) + " 0%, " + rgba(hall, 1) + " 75%)" });
        host.appendChild(sc);
        var plY = wide ? 0.78 * H : 0.74 * H, plW = (wide ? 0.5 : 0.7) * W;
        var pl = document.createElement("div");
        Object.assign(pl.style, { position: "absolute", left: px((W - plW) / 2), top: px(plY - 0.03 * H), width: px(plW), height: px(0.2 * H), borderRadius: "50% / 18%", background: "linear-gradient(180deg, " + mixHex(hall, ink, 0.32) + " 0%, " + mixHex(hall, ink, 0.12) + " 30%, " + mixHex(hall, "#000000", 0.3) + " 100%)", boxShadow: "inset 0 " + px(0.4 * u) + " 0 " + accent });
        if (!s.st) sc.appendChild(pl);
        var it = null, sweep = null;
        if (!s.st) {
          var cut = cutOf(s.i), crop = cut ? cropOf(s.i) : null, img = imgOf(s.i);
          var ar = crop ? crop.aspW / crop.aspH : Math.max(0.75, Math.min(1.4, (img.naturalWidth || 4) / (img.naturalHeight || 3)));
          var h = (wide ? 0.5 : 0.36) * H, w = h * ar;
          if (w > (wide ? 0.6 : 0.82) * W) { w = (wide ? 0.6 : 0.82) * W; h = w / ar; }
          it = document.createElement("div");
          var src = (crop ? cut : img).getAttribute("src").replace(/"/g, "%22");
          Object.assign(it.style, { position: "absolute", left: px((W - w) / 2), top: px(plY - h * 0.95), width: px(w), height: px(h), backgroundImage: 'url("' + src + '")', backgroundRepeat: "no-repeat", transformOrigin: "50% 100%", filter: "drop-shadow(0 " + px(1.2 * u) + " " + px(1.6 * u) + " rgba(0,0,0,0.45))" });
          if (crop) {
            var bw = crop.r - crop.l, bh = crop.b - crop.t;
            it.style.backgroundSize = (100 / bw).toFixed(2) + "% " + (100 / bh).toFixed(2) + "%";
            it.style.backgroundPosition = (bw < 1 ? (crop.l / (1 - bw)) * 100 : 0).toFixed(2) + "% " + (bh < 1 ? (crop.t / (1 - bh)) * 100 : 0).toFixed(2) + "%";
          } else { it.style.backgroundSize = "cover"; it.style.backgroundPosition = "50% 50%"; it.style.boxShadow = "0 0 0 " + px(1.2 * u) + " " + mixHex(hall, "#000000", 0.4); }
          sc.appendChild(it);
          sweep = document.createElement("div");
          Object.assign(sweep.style, { position: "absolute", left: 0, top: 0, width: px(0.5 * W), height: H + "px", background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, " + rgba(ink, 0.13) + " 50%, rgba(255,255,255,0) 100%)" });
          sc.appendChild(sweep);
        }
        return { sc: sc, it: it, sweep: sweep };
      });
      return function (t) {
        P.forEach(function (s, k) {
          var x = scenes[k];
          var aIn = k === 0 ? -1 : s.a - TRAVEL, p = k === 0 ? 1 : smooth((t - aIn) / TRAVEL);
          var nx = P[k + 1], pOut = nx ? smooth((t - (nx.a - TRAVEL)) / TRAVEL) : 0;
          x.sc.style.opacity = String(Math.max(0, p - pOut));
          x.sc.style.transform = "scale(" + (0.9 + 0.1 * p + 0.25 * pOut).toFixed(4) + ")";
          if (x.it) x.it.style.transform = "rotate(" + (1.6 * turnAt(s, t)).toFixed(3) + "deg) scaleX(" + (1 - 0.06 * Math.abs(turnAt(s, t))).toFixed(4) + ")";
          if (x.sweep) { var q = Math.max(0, Math.min(1, (t - (s.a - TRAVEL)) / Math.max(0.2, s.b - s.a + TRAVEL))); x.sweep.style.transform = "translateX(" + ((-0.5 + 1.5 * smooth(q)) * W).toFixed(1) + "px)"; }
        });
      };
    }

    // ---- the words: a museum wall label at the top (statements: large in the middle) ----
    var shade = document.createElement("div");
    Object.assign(shade.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: px((wide ? 0.42 : 0.36) * H), background: "linear-gradient(180deg, " + rgba(hall, 0.78) + " 0%, " + rgba(hall, 0.5) + " 55%, " + rgba(hall, 0) + " 100%)" });
    host.appendChild(shade);
    P.forEach(function (s, k) {
      var b = B[s.i];
      var tb = document.createElement("div");
      var top = s.st ? (wide ? 0.3 : 0.36) * H : (wide ? 0.065 : 0.155) * H;
      Object.assign(tb.style, { position: "absolute", left: px((wide ? 7 : 7.5) * u), width: px(W - (wide ? 14 : 15) * u), top: px(top), color: ink, textAlign: s.st ? "center" : "left" });
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      var kd = null, rule = null;
      if (kick) {
        kd = document.createElement("div");
        Object.assign(kd.style, { fontFamily: "var(--body)", fontWeight: 700, fontSize: px((wide ? 2.7 : 2.8) * u), letterSpacing: "0.18em", textTransform: "uppercase", color: lit, whiteSpace: "nowrap" });
        kd.textContent = kick;
        tb.appendChild(kd);
      }
      rule = document.createElement("div");
      Object.assign(rule.style, { width: px(10 * u), height: px(0.32 * u), background: lit, margin: px(1.4 * u) + (s.st ? " auto " : " 0 ") + px(1.6 * u), transformOrigin: s.st ? "50% 50%" : "0 50%" });
      tb.appendChild(rule);
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      var head = document.createElement("div");
      Object.assign(head.style, { fontFamily: "var(--head)", fontWeight: 700, lineHeight: 1.08, textWrap: "balance", textShadow: "0 " + px(0.2 * u) + " " + px(1.4 * u) + " " + rgba(hall, 0.8) });
      var words = [];
      line.split(/\s+/).filter(Boolean).slice(0, 24).forEach(function (w, j) {
        var e = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
        if (j) head.appendChild(document.createTextNode(" "));
        var m = document.createElement("span");
        Object.assign(m.style, { display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.08em", marginBottom: "-0.08em" });
        var s2 = document.createElement("span");
        s2.style.display = "inline-block";
        if (e) s2.innerHTML = '<span style="color:' + lit + ';font-style:italic">' + esc(e[1]) + "</span>" + esc(e[2]);
        else s2.textContent = w.replace(/\*/g, "");
        m.appendChild(s2); head.appendChild(m); words.push(s2);
      });
      tb.appendChild(head);
      if (s.st) {
        var sh2 = document.createElement("div");
        Object.assign(sh2.style, { position: "absolute", left: 0, top: px(top - 0.12 * H), width: W + "px", height: px(0.5 * H), background: "radial-gradient(ellipse 70% 50% at 50% 45%, " + rgba(hall, 0.82) + " 0%, " + rgba(hall, 0.55) + " 55%, " + rgba(hall, 0) + " 100%)", opacity: k === 0 ? 1 : 0 });
        host.appendChild(sh2);
        if (k > 0) tl.to(sh2, { opacity: 1, duration: 0.5, ease: "power2.out" }, s.a - 0.25);
        if (P[k + 1]) tl.to(sh2, { opacity: 0, duration: 0.35, ease: "power2.in" }, P[k + 1].a - TRAVEL - 0.35);
      }
      host.appendChild(tb);
      // Fit once at build (≤ 3 lines, the font may not be loaded yet: also estimate from the letters).
      var fs = (s.st ? (wide ? 9.5 : 11) : (wide ? 7 : 8.6)) * u, maxH = (s.st ? 0.3 : (wide ? 0.24 : 0.17)) * H, tw = W - (wide ? 14 : 15) * u;
      var plain = line.replace(/\*/g, "");
      var need = function (f) { var per = Math.max(1, Math.floor(tw / (0.6 * f))), n = 0, cur = 0; plain.split(/\s+/).forEach(function (w) { if (cur && cur + 1 + w.length > per) { n++; cur = w.length; } else cur += (cur ? 1 : 0) + w.length; }); return (n + 1) * 1.1 * f; };
      head.style.fontSize = px(fs);
      for (var guard = 0; guard < 24 && (head.offsetHeight > maxH || need(fs) > maxH); guard++) { fs *= 0.93; head.style.fontSize = px(fs); }
      var wIn = k === 0 ? 0 : s.a - 0.05;
      if (k > 0) {
        gsap.set(words, { yPercent: 108 });
        if (kd) gsap.set(kd, { opacity: 0 });
        gsap.set(rule, { scaleX: 0 });
        tl.to(rule, { scaleX: 1, duration: 0.45, ease: "power3.out" }, wIn);
        if (kd) tl.to(kd, { opacity: 1, duration: 0.4, ease: "power2.out" }, wIn + 0.05);
        tl.to(words, { yPercent: 0, duration: 0.6, ease: "power4.out", stagger: 0.07 }, wIn + 0.12);
      }
      var nx = P[k + 1];
      if (nx) {
        var outAt = nx.a - TRAVEL - 0.05;
        tl.to(tb, { opacity: 0, y: -1.2 * u, duration: 0.3, ease: "power2.in" }, outAt - 0.3);
        tl.set(tb, { display: "none" }, outAt + 0.05);
      }
    });
    if (o.endAt) tl.to(host, { opacity: 0, duration: 0.45, ease: "power2.in" }, Math.max(0.8, o.endAt - 0.45));
  }

  G.PulseStage = { build: build, plan: plan, camAt: camAt, holdPose: holdPose, turnAt: turnAt, stationAt: stationAt, fitSize: fitSize, SP: SP, TRAVEL: TRAVEL, LEAD: LEAD, XOFF: XOFF };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseStage;
})(typeof window !== "undefined" ? window : globalThis);
