/*
 * Pulse E16 "Drawn scenes" (Video styles plan §6.1 E16, render side). Our own art; ideas only from the reels in the
 * plan's brackets (C, H, Y, RR, EEEE, finetoon.ai, clipcat.app, r/AfterEffects 1yn0024). No code copied.
 *
 * beat.scene = {
 *   layout:    "desk" | "window" | "street" | "stage"        the set (which props sit on which depth layer)
 *   time:      "day" | "night"                               sky, window and lamp light
 *   props:     [{ kind, x, y, size, depth, number, text }]  extra props, or replace the layout's with `only: true`
 *   character: { pose, expr, action, x, look, size } | false the doodle character (parts sheet with pivots)
 *   camera:    { move, why }                                 a named virtual-camera move with its reason
 *   boil:      true                                          redraw the lines 12×/s (seeded), the hand-drawn life
 * }
 * A scene covers the beat's picture (in #fx, z 6, under the headline cards at z 7) from the beat's start until the next
 * beat starts. It is built in five DEPTH LAYERS — sky, far, mid, near, foreground — so the virtual camera has real
 * parallax: a push-in scales the back layers less than the front ones, a truck moves the foreground fastest, and fog
 * sits between the layers, thicker toward the back. Moving things live on their own layers (steam, the plant's sway,
 * the character) while the set stays still.
 *
 * Prop kit (SVG, brand-tinted: lines in the brand's dark colour, fills in its light colour, the accent once or twice):
 *   desk, laptop, calendar (shows `number` — only a number the owner gives), cup (with steam), clock (flip clock, shows
 *   `text` — only the owner's), window (sun or moon), lamp (with a light cone at night), plant, chart (bars, no numbers),
 *   phone, box, arrow, bubble (speech bubble with the owner's `text`), shelf, door, tree, hill, building, cloud, grass.
 *   Words on props are only the owner's; a prop without its words shows none.
 * Doodle character: a parts sheet (head, torso, two-part arms with elbow pivots, two-part legs with knee pivots, hands,
 *   feet, a scarf) assembled into poses: stand, wave, point, cheer, think, shrug, hips. Loops (`action`): idle (a breath
 *   that also lifts the scarf on each inhale), walk (across, in step), wave, talk, turn (turns to look straight into the
 *   lens as a payoff). Expressions (`expr`, 16): happy, smile, laugh, surprised, think, wink, sad, worried, determined,
 *   sleepy, love (heart eyes), star (star eyes), angry, calm, shocked, proud. One look line + one motion line per
 *   character (rules from the plan). Never a living person or a copied character.
 * Camera moves (`camera.move`): hold (default; a valid choice), push-in, pull-back, truck-left, truck-right, rise,
 *   settle. Every move carries its reason in data-why.
 * Deterministic: seeded LCG; every pose is a pure function of the beat's local time.
 *
 * Scene Looks (run 88, data.sceneStyle from a Look's `scene` field). A Look sets the whole video in the drawn world:
 * every beat without its own scene gets one from autoScene(), and the owner's photo sits INSIDE that world (a "photo"
 * prop: a taped print on the wall, or the glass of a lit window), so the Look works for any Format and any content.
 *   "doodle"      POV doodle: flat two-tone paper set inside a thick-ruled comic panel, a solid caption box at the top,
 *                 heavier boil, the character animated on twos (12 poses a second) and the camera snapping between three
 *                 held framings instead of gliding; an optional hand-lettered counter tag ("DAY 100") from the beat's
 *                 own `count` number (only the owner's number; the label word is `countLabel`, default "Day").
 *   "silhouette"  Neon silhouette lo-fi: always night; every prop and the character a flat black silhouette with no inner
 *                 lines and no face, one neon rim line in the brand accent on the lit side; the owner's photo glows in
 *                 the window as the only light, with a light pool on the floor; slow camera, no boil, quiet.
 *   "pixel"       Pixel-art world (run 89): a daylight side-scroller. The whole set — sky, hills, the owner's photo on a
 *                 framed billboard, the walking character, even the headline box — is drawn through one fixed pixel grid
 *                 (an SVG filter: a limited brand-tinted palette by posterize, then one sample per block of 0.75 units,
 *                 ≈ 8 px at 1080) on the scene's own frame, so camera moves step across the grid instead of gliding;
 *                 the camera and the character run at 8 frames a second (sticky holds); the camera trucks with the
 *                 walker like a side-scrolling game, each move with its reason; the line sits in a quest dialogue box
 *                 (stepped corners, a two-block border, a blinking caret). No boil, no fog. Our own art.
 */
(function (G) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var rgbOf = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgbOf(a), y = rgbOf(b); return "#" + x.map(function (v, k) { return ("0" + Math.round(v + (y[k] - v) * t).toString(16)).slice(-2); }).join(""); };
  var lum = function (h) { var c = rgbOf(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  function lcg(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var DEPTHS = { sky: 0.12, far: 0.35, mid: 0.65, near: 1.0, fg: 1.5 };
  var LAYERS = ["sky", "far", "mid", "near", "fg"];
  var MOVES = ["hold", "push-in", "pull-back", "truck-left", "truck-right", "rise", "settle"];
  var POSES = ["stand", "wave", "point", "cheer", "think", "shrug", "hips"];
  var ACTIONS = ["idle", "walk", "wave", "talk", "turn"];
  var EXPRS = ["happy", "smile", "laugh", "surprised", "think", "wink", "sad", "worried", "determined", "sleepy", "love", "star", "angry", "calm", "shocked", "proud"];
  var PROPS = ["desk", "laptop", "calendar", "cup", "clock", "window", "lamp", "plant", "chart", "phone", "box", "arrow", "bubble", "shelf", "door", "tree", "hill", "building", "cloud", "grass", "photo"];

  // Layout sets: each prop at (x, y) = its base point as a fraction of the frame, `size` = its width as a fraction of
  // the frame's short side, on a depth layer. The character stands at the layout's `stand` point.
  var LAYOUTS = {
    desk: { floor: 0.66, stand: { x: 0.3, y: 0.655 }, props: [
      { kind: "window", x: 0.66, y: 0.36, size: 0.36, depth: "far" },
      { kind: "shelf", x: 0.2, y: 0.3, size: 0.34, depth: "far" },
      { kind: "lamp", x: 0.86, y: 0.5, size: 0.16, depth: "mid" },
      { kind: "desk", x: 0.62, y: 0.66, size: 0.62, depth: "near" },
      { kind: "laptop", x: 0.58, y: 0.505, size: 0.22, depth: "near" },
      { kind: "cup", x: 0.79, y: 0.505, size: 0.08, depth: "near" },
      { kind: "plant", x: 0.08, y: 0.68, size: 0.18, depth: "fg" }
    ] },
    window: { floor: 0.67, stand: { x: 0.36, y: 0.665 }, props: [
      { kind: "window", x: 0.5, y: 0.42, size: 0.58, depth: "far" },
      { kind: "lamp", x: 0.82, y: 0.66, size: 0.2, depth: "mid" },
      { kind: "plant", x: 0.14, y: 0.66, size: 0.2, depth: "mid" },
      { kind: "grass", x: 0.5, y: 0.98, size: 1.2, depth: "fg" }
    ] },
    street: { floor: 0.68, stand: { x: 0.42, y: 0.675 }, props: [
      { kind: "cloud", x: 0.25, y: 0.2, size: 0.3, depth: "sky" },
      { kind: "cloud", x: 0.78, y: 0.26, size: 0.22, depth: "sky" },
      { kind: "hill", x: 0.5, y: 0.6, size: 1.4, depth: "far" },
      { kind: "building", x: 0.2, y: 0.665, size: 0.3, depth: "mid" },
      { kind: "building", x: 0.8, y: 0.665, size: 0.26, depth: "mid" },
      { kind: "door", x: 0.2, y: 0.665, size: 0.1, depth: "mid" },
      { kind: "tree", x: 0.66, y: 0.69, size: 0.3, depth: "near" },
      { kind: "grass", x: 0.5, y: 0.99, size: 1.2, depth: "fg" }
    ] },
    stage: { floor: 0.66, stand: { x: 0.5, y: 0.655 }, props: [] }
  };

  /* ---------- pure helpers (tests) ---------- */

  function layoutOf(name) { return LAYOUTS[name] ? name : "desk"; }
  function moveOf(m) { return MOVES.indexOf(m) >= 0 ? m : "hold"; }
  function exprOf(e) { return EXPRS.indexOf(e) >= 0 ? e : "smile"; }
  function poseOf(p) { return POSES.indexOf(p) >= 0 ? p : "stand"; }
  function actionOf(a) { return ACTIONS.indexOf(a) >= 0 ? a : "idle"; }
  var STYLES = ["doodle", "silhouette", "pixel"];
  function styleOf(v) { return STYLES.indexOf(v) >= 0 ? v : ""; }

  /**
   * Pure: the scene a scene Look gives beat i when the beat has none. Photo beats put the beat's photo inside the set
   * (prop kind "photo"); line-only beats get the character alone. The cycle is fixed by i, so it repeats exactly.
   */
  function autoScene(style, b, i) {
    style = styleOf(style);
    if (!style || !b || typeof b !== "object") return null;
    var photo = !!b.media && b.visual !== "statement" && b.recipe !== "statement";
    var k = i % 3;
    var count = b.count != null && /^\d{1,4}$/.test(String(b.count)) ? String(b.count) : "";
    if (style === "doodle") {
      var poses = ["point", "think", "cheer"], exprs = ["happy", "think", "star"];
      var side = k === 1 ? 0.76 : 0.22;
      // A line-only beat is a title panel: the caption box fills the wall down to the floor (no character).
      var props = photo ? [{ kind: "photo", x: 0.5 + (k === 1 ? -0.1 : 0.1), y: 0.645, size: 0.52, depth: "far" }] : [];
      props.push([{ kind: "plant", x: 0.92, y: 0.69, size: 0.16, depth: "fg" }, { kind: "cup", x: 0.1, y: 0.69, size: 0.09, depth: "fg" }, { kind: "lamp", x: 0.9, y: 0.66, size: 0.12, depth: "mid" }][k]);
      return { layout: "stage", only: true, props: props, title: !photo, character: photo ? { pose: poses[k], action: "idle", expr: exprs[k], x: side, look: side < 0.5 ? 1 : -1, size: 0.3 } : false,
        camera: { move: ["push-in", "truck-right", "pull-back"][k], why: ["snap in on the picture the line is about", "snap along to follow where the character points", "snap out to show the whole moment"][k] },
        count: count, countLabel: typeof b.countLabel === "string" ? b.countLabel.slice(0, 8) : "" };
    }
    if (style === "pixel") {
      // A side-scroller: sky, clouds, a hill, the photo on a billboard in the middle distance, a tree on one side, grass
      // in front; the character walks toward the billboard while the camera trucks with it. A line-only beat keeps the
      // sky and the hill and the character cheering in the middle (the dialogue box carries the line).
      var pprops = [{ kind: "cloud", x: [0.22, 0.74, 0.5][k], y: 0.2, size: 0.26, depth: "sky" }, { kind: "cloud", x: [0.8, 0.2, 0.12][k], y: 0.26, size: 0.18, depth: "sky" },
        { kind: "hill", x: 0.5, y: 0.62, size: 1.5, depth: "far" }];
      if (photo) pprops.push({ kind: "photo", x: k === 0 ? 0.57 : 0.43, y: 0.635, size: 0.5, depth: "mid" });
      pprops.push({ kind: "tree", x: k === 0 ? 0.92 : 0.08, y: 0.7, size: 0.26, depth: "near" }, { kind: "grass", x: 0.5, y: 0.99, size: 1.3, depth: "fg" });
      var walker = k === 0 ? 0.16 : 0.84;
      return { layout: "street", only: true, pixel: true, title: !photo, props: pprops,
        character: photo ? { pose: ["stand", "point", "wave"][k], action: k === 2 ? "idle" : "walk", expr: ["happy", "determined", "star"][k], x: walker, look: walker < 0.5 ? 1 : -1, size: 0.26 } : { pose: "cheer", action: "idle", expr: "laugh", x: 0.5, look: 0, size: 0.26 },
        camera: photo ? { move: [k === 1 ? "truck-left" : "truck-right", k === 1 ? "truck-left" : "truck-right", "push-in"][k], why: ["scroll with the walker, like a side-scrolling game, toward the picture", "scroll with the walker the other way, so the world keeps opening up", "step in on the picture: the walker has arrived"][k] }
          : { move: "hold", why: "hold still: the dialogue box carries the line" },
        boil: false };
    }
    var x = [0.3, 0.72, 0.36][k];
    return { layout: "window", time: "night", only: true,
      // The window sits under the headline (top ≈ 29% on 9:16); a line-only beat has no window and no figure:
      // the glow on the dark wall and one prop, so the line has the wall to itself.
      props: (photo ? [{ kind: "photo", x: 0.5, y: 0.64, size: 0.56, depth: "far" }] : []).concat([
        [{ kind: "lamp", x: 0.86, y: 0.69, size: 0.16, depth: "mid" }], [{ kind: "plant", x: 0.12, y: 0.69, size: 0.18, depth: "mid" }], [{ kind: "cup", x: 0.84, y: 0.69, size: 0.08, depth: "near" }]][k]),
      character: photo ? { pose: ["stand", "think", "hips"][k], action: "idle", expr: "calm", x: x, look: x < 0.5 ? 1 : -1, size: 0.36 } : false,
      camera: { move: ["push-in", "settle", "hold"][k], why: ["push in slowly: the light in the window is the subject", "settle on the figure as the thought lands", "hold still: a quiet line needs nothing moving"][k] },
      boil: false };
  }
  /** Pure: POV doodle's camera snaps between three held framings (a short 0.12-of-the-beat snap into each). */
  function snapP(p) {
    var steps = 3, seg = Math.min(steps - 1, Math.floor(p * steps)), q = (p * steps) - seg;
    var e = Math.min(1, q / 0.12); e = 1 - Math.pow(1 - e, 3);
    return Math.min(1, (seg + e) / steps);
  }

  /** The props a scene draws: the layout's (unless `only`) plus the beat's own, each with a valid kind and depth. */
  function propsOf(scene) {
    var sc = scene || {}, L = LAYOUTS[layoutOf(sc.layout)];
    var own = Array.isArray(sc.props) ? sc.props : [];
    var list = (sc.only ? [] : L.props.slice()).concat(own);
    return list.filter(function (p) { return p && PROPS.indexOf(p.kind) >= 0; }).map(function (p) {
      return { kind: p.kind, x: num(p.x, 0.5), y: num(p.y, L.floor), size: num(p.size, 0.2), depth: DEPTHS[p.depth] != null ? p.depth : "mid", number: p.number, text: p.text };
    });
  }
  function num(v, d) { return typeof v === "number" && isFinite(v) ? v : d; }

  /**
   * Camera state per depth factor at progress p (0..1): { x, y, s } in frame fractions / scale.
   * The layer at depth factor f moves f × the base move (so near things move most), about the frame centre.
   */
  function camera(move, p, f) {
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // ease in-out
    var s = 1, x = 0, y = 0;
    if (move === "push-in") s = 1 + 0.14 * e * f;
    else if (move === "pull-back") s = 1 + 0.14 * (1 - e) * f;
    else if (move === "truck-left") x = 0.07 * (e - 0.5) * f;
    else if (move === "truck-right") x = -0.07 * (e - 0.5) * f;
    else if (move === "rise") y = 0.06 * (e - 0.5) * f;
    else if (move === "settle") { s = 1 + 0.05 * (1 - e) * f; y = -0.02 * (1 - e) * f; }
    return { x: x, y: y, s: s };
  }

  // Pose angles (degrees, SVG clockwise): aL/aR shoulders, eL/eR elbows, hL/hR hips, kL/kR knees, head tilt, bob (px
  // in character units), lift (scarf), turn (0..1, looking at the lens).
  var BASE = {
    stand: { aL: 10, eL: -8, aR: -10, eR: 8 },
    wave: { aL: 10, eL: -8, aR: -150, eR: -25 },
    point: { aL: 10, eL: -8, aR: -88, eR: 0 },
    cheer: { aL: 150, eL: 18, aR: -150, eR: -18 },
    think: { aL: 28, eL: 70, aR: -18, eR: -150 },
    shrug: { aL: 34, eL: 92, aR: -34, eR: -92 },
    hips: { aL: 46, eL: -76, aR: -46, eR: 76 }
  };
  /** Pure: the character's angles at local time t for a pose + action. */
  function pose(name, action, t) {
    var b = BASE[poseOf(name)], a = actionOf(action);
    var o = { aL: b.aL, eL: b.eL, aR: b.aR, eR: b.eR, hL: 0, hR: 0, kL: 0, kR: 0, head: 0, bob: 0, lift: 0, turn: 0, x: 0, mouth: 0 };
    var br = Math.sin(t * 2 * Math.PI / 3.2); // one breath every 3.2 s
    o.bob = -1.2 * Math.max(0, br);
    o.lift = Math.max(0, br);
    o.head = 1.5 * Math.sin(t * 2 * Math.PI / 4.1);
    o.aL += 2 * br; o.aR -= 2 * br;
    if (a === "walk") {
      var ph = t * 2 * Math.PI * 1.6; // 1.6 steps a second per leg pair
      o.hL = 16 * Math.sin(ph); o.hR = -16 * Math.sin(ph);
      o.kL = 14 * Math.max(0, -Math.sin(ph)); o.kR = 14 * Math.max(0, Math.sin(ph));
      if (name === "stand" || !BASE[name]) { o.aL = 10 - 18 * Math.sin(ph); o.aR = -10 - 18 * Math.sin(ph); }
      o.bob = -2.4 * Math.abs(Math.sin(ph));
      o.x = t;
    } else if (a === "wave") {
      o.aR = -150; o.eR = -25 + 26 * Math.sin(t * 2 * Math.PI * 2.2);
    } else if (a === "talk") {
      o.mouth = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 4.5);
      o.eR += 10 * Math.sin(t * 2 * Math.PI * 0.9);
    } else if (a === "turn") {
      var q = Math.min(1, Math.max(0, (t - 0.6) / 0.6));
      o.turn = q * q * (3 - 2 * q);
    }
    return o;
  }

  /* ---------- SVG drawing ---------- */

  function propSvg(kind, P, opt) {
    var L = P.line, F = P.fill, A = P.accent, S2 = P.soft, D = P.deep, sw = 3;
    var st = ' stroke="' + L + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"';
    var night = P.night;
    switch (kind) {
      case "desk": return { w: 200, h: 70, svg: '<rect x="4" y="2" width="192" height="12" rx="3" fill="' + S2 + '"' + st + '/><path d="M18 14 L22 68 M182 14 L178 68 M150 14 L150 56 L182 56"' + st + ' fill="none"/><rect x="150" y="22" width="32" height="14" fill="' + F + '"' + st + '/><circle cx="166" cy="29" r="2" fill="' + L + '"/>' };
      case "laptop": return { w: 100, h: 64, svg: '<rect x="14" y="2" width="72" height="48" rx="4" fill="' + D + '"' + st + '/><rect x="21" y="9" width="58" height="34" rx="2" fill="' + (night ? A : mix(A, F, 0.55)) + '" opacity="0.9"/><path d="M28 20 H62 M28 28 H54 M28 36 H58" stroke="' + F + '" stroke-width="3" stroke-linecap="round" opacity="0.8"/><path d="M2 50 H98 L92 60 H8 Z" fill="' + S2 + '"' + st + '/>' };
      case "calendar": { var n = opt.number != null && /^\d{1,4}$/.test(String(opt.number)) ? String(opt.number) : ""; return { w: 80, h: 90, svg: '<rect x="4" y="10" width="72" height="76" rx="6" fill="' + F + '"' + st + '/><path d="M4 30 H76 V16 Q76 10 70 10 H10 Q4 10 4 16 Z" fill="' + A + '"' + st + '/><path d="M22 4 V18 M58 4 V18"' + st + '/>' + (n ? '<text x="40" y="72" text-anchor="middle" font-family="var(--head)" font-weight="700" font-size="' + (n.length > 2 ? 26 : 36) + '" fill="' + L + '">' + esc(n) + '</text>' : '<path d="M18 46 H62 M18 58 H52 M18 70 H58" stroke="' + S2 + '" stroke-width="4" stroke-linecap="round"/>') }; }
      case "cup": return { w: 60, h: 70, steam: true, svg: '<path d="M8 22 H46 L42 64 Q41 68 37 68 H17 Q13 68 12 64 Z" fill="' + A + '"' + st + '/><path d="M46 30 Q58 30 56 42 Q54 52 44 50" fill="none"' + st + '/><path d="M12 40 H44" stroke="' + F + '" stroke-width="4" opacity="0.7"/>' };
      case "clock": { var tx = typeof opt.text === "string" ? opt.text.slice(0, 5) : ""; return { w: 110, h: 70, svg: '<rect x="4" y="6" width="102" height="60" rx="8" fill="' + D + '"' + st + '/><rect x="12" y="14" width="40" height="44" rx="4" fill="' + F + '"/><rect x="58" y="14" width="40" height="44" rx="4" fill="' + F + '"/>' + (tx ? '' : '<path d="M12 36 H98" stroke="' + D + '" stroke-width="2"/>') + (tx ? (function () { var parts = tx.indexOf(":") > 0 ? [tx.slice(0, tx.indexOf(":")), tx.slice(tx.indexOf(":") + 1)] : [tx.slice(0, Math.ceil(tx.length / 2)), tx.slice(Math.ceil(tx.length / 2))]; var fs = Math.max(parts[0].length, parts[1].length) > 2 ? 20 : 28; return '<text x="32" y="' + (36 + fs * 0.36) + '" text-anchor="middle" font-family="var(--head)" font-weight="700" font-size="' + fs + '" fill="' + L + '">' + esc(parts[0]) + '</text><text x="78" y="' + (36 + fs * 0.36) + '" text-anchor="middle" font-family="var(--head)" font-weight="700" font-size="' + fs + '" fill="' + L + '">' + esc(parts[1]) + '</text>'; })() : '') }; }
      case "window": { var sky = night ? mix(P.dark, "#0e1838", 0.5) : mix(P.light, "#bfe0ef", 0.55); var orb = night ? '<circle cx="72" cy="30" r="12" fill="' + mix(P.light, "#fff6d8", 0.5) + '"/><circle cx="77" cy="26" r="11" fill="' + sky + '"/><circle cx="28" cy="20" r="1.6" fill="#fff"/><circle cx="46" cy="44" r="1.2" fill="#fff"/><circle cx="20" cy="56" r="1.3" fill="#fff"/>' : '<circle cx="72" cy="30" r="12" fill="' + mix(A, "#ffd76a", 0.5) + '"/><path d="M14 70 Q34 52 52 66 Q70 54 90 70 V92 H10 Z" fill="' + mix(P.light, "#9dc98a", 0.5) + '"/>'; return { w: 100, h: 110, svg: '<rect x="6" y="6" width="88" height="88" fill="' + sky + '"/>' + orb + '<g' + (night ? ' stroke="' + S2 + '"' : '') + '><rect x="6" y="6" width="88" height="88" fill="none"' + (night ? st.replace(' stroke="' + L + '"', '') : st) + '/><path d="M50 6 V94 M6 50 H94"' + (night ? st.replace(' stroke="' + L + '"', '') : st) + '/></g><rect x="0" y="94" width="100" height="10" rx="2" fill="' + S2 + '"' + st + '/>' }; }
      case "lamp": return { w: 70, h: 140, cone: true, svg: '<path d="M14 4 H56 L66 36 H4 Z" fill="' + A + '"' + st + '/><path d="M35 36 V128"' + st + '/><path d="M16 136 Q35 124 54 136 Z" fill="' + D + '"' + st + '/>' };
      case "plant": return { w: 80, h: 120, sway: true, svg: '<g class="dsway"><path d="M40 82 Q36 50 20 30 Q38 36 42 62 Q46 30 64 18 Q54 44 46 82" fill="' + mix(P.light, "#5f9b5a", 0.6) + '"' + st + '/><path d="M40 82 Q28 60 8 58 Q26 52 40 70" fill="' + mix(P.light, "#4c8a4b", 0.6) + '"' + st + '/></g><path d="M18 82 H62 L56 116 H24 Z" fill="' + A + '"' + st + '/>' };
      case "chart": return { w: 110, h: 90, svg: '<rect x="4" y="4" width="102" height="82" rx="6" fill="' + F + '"' + st + '/><rect x="20" y="52" width="14" height="22" fill="' + S2 + '"' + st + '/><rect x="42" y="40" width="14" height="34" fill="' + S2 + '"' + st + '/><rect x="64" y="26" width="14" height="48" fill="' + A + '"' + st + '/><path d="M16 74 H94"' + st + '/>' };
      case "phone": return { w: 50, h: 90, svg: '<rect x="4" y="2" width="42" height="84" rx="8" fill="' + D + '"' + st + '/><rect x="9" y="10" width="32" height="64" rx="3" fill="' + mix(A, F, 0.4) + '"/><circle cx="25" cy="80" r="2.4" fill="' + F + '"/>' };
      case "box": return { w: 100, h: 80, svg: '<path d="M6 24 L50 8 L94 24 L50 40 Z" fill="' + mix(S2, F, 0.3) + '"' + st + '/><path d="M6 24 V64 L50 78 V40 Z" fill="' + S2 + '"' + st + '/><path d="M94 24 V64 L50 78 V40 Z" fill="' + mix(S2, D, 0.25) + '"' + st + '/><path d="M28 16 L72 32" stroke="' + A + '" stroke-width="6"/>' };
      case "arrow": return { w: 100, h: 50, svg: '<path d="M6 30 Q40 6 80 22" fill="none" stroke="' + A + '" stroke-width="7" stroke-linecap="round"/><path d="M66 10 L84 22 L66 36" fill="none" stroke="' + A + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' };
      case "bubble": { var bt = typeof opt.text === "string" ? opt.text.slice(0, 24) : ""; return { w: 140, h: 80, svg: '<path d="M10 8 H130 Q136 8 136 14 V52 Q136 58 130 58 H40 L22 74 L26 58 H10 Q4 58 4 52 V14 Q4 8 10 8 Z" fill="' + F + '"' + st + '/>' + (bt ? '<text x="70" y="41" text-anchor="middle" font-family="var(--head)" font-weight="700" font-size="' + (bt.length > 12 ? 14 : 20) + '" fill="' + L + '">' + esc(bt) + '</text>' : '<path d="M28 33 H112" stroke="' + S2 + '" stroke-width="5" stroke-linecap="round"/>') }; }
      case "shelf": return { w: 120, h: 60, svg: '<rect x="8" y="10" width="12" height="38" fill="' + A + '"' + st + '/><rect x="22" y="16" width="10" height="32" fill="' + S2 + '"' + st + '/><rect x="34" y="6" width="12" height="42" fill="' + D + '"' + st + '/><path d="M60 48 Q66 30 76 48" fill="' + mix(P.light, "#5f9b5a", 0.6) + '"' + st + '/><rect x="88" y="26" width="22" height="22" rx="3" fill="' + S2 + '"' + st + '/><rect x="2" y="48" width="116" height="8" rx="2" fill="' + D + '"' + st + '/>' };
      case "door": return { w: 50, h: 100, svg: '<rect x="4" y="4" width="42" height="94" rx="3" fill="' + A + '"' + st + '/><rect x="11" y="12" width="28" height="30" rx="2" fill="none"' + st + '/><circle cx="37" cy="58" r="3" fill="' + L + '"/>' };
      case "tree": return { w: 100, h: 150, sway: true, svg: '<path d="M44 148 L48 86 M56 148 L52 86 M50 104 L34 88"' + st + ' fill="none"/><g class="dsway"><path d="M50 8 Q84 12 88 46 Q98 70 76 86 Q60 100 40 92 Q12 92 10 62 Q4 30 30 18 Q38 8 50 8 Z" fill="' + mix(P.light, "#5f9b5a", 0.55) + '"' + st + '/><path d="M36 44 Q46 36 58 44 M54 64 Q64 58 72 64" fill="none"' + st + '/></g>' };
      case "hill": return { w: 300, h: 80, svg: '<path d="M0 80 Q60 6 130 40 Q200 0 300 54 V80 Z" fill="' + mix(P.light, "#9dc98a", 0.45) + '" stroke="' + L + '" stroke-width="2.5" opacity="0.92"/>' };
      case "building": return { w: 100, h: 140, svg: '<rect x="6" y="20" width="88" height="118" fill="' + S2 + '"' + st + '/><path d="M2 20 L50 2 L98 20 Z" fill="' + D + '"' + st + '/>' + [0, 1, 2].map(function (r) { return [0, 1].map(function (c) { return '<rect x="' + (20 + c * 40) + '" y="' + (34 + r * 30) + '" width="20" height="18" fill="' + (night ? mix(A, "#ffe08a", 0.5) : F) + '"' + st + '/>'; }).join(""); }).join("") };
      case "cloud": return { w: 120, h: 50, svg: '<path d="M18 44 Q2 44 6 30 Q10 18 26 22 Q32 4 54 8 Q72 0 82 16 Q104 12 108 30 Q118 44 100 44 Z" fill="' + mix(P.light, "#ffffff", 0.6) + '" stroke="' + L + '" stroke-width="2.5"/>' };
      case "photo": {
        // The owner's photo inside the drawn world: a taped print (doodle) or a lit window's glass (silhouette, night).
        if (P.silh) return { w: 100, h: 110, photo: { x: 6, y: 6, w: 88, h: 88 }, svg: '<rect x="6" y="6" width="88" height="88" fill="none" stroke="' + A + '" stroke-width="1.6" opacity="0.9"/><path d="M50 6 V94 M6 50 H94" stroke="' + L + '" stroke-width="3.4"/><rect x="2" y="2" width="96" height="96" fill="none" stroke="' + L + '" stroke-width="6"/><rect x="0" y="96" width="100" height="10" rx="2" fill="' + L + '"/>' };
        return { w: 100, h: 78, photo: { x: 5, y: 5, w: 90, h: 68 }, svg: '<rect x="2" y="2" width="96" height="74" rx="2" fill="none" stroke="' + L + '" stroke-width="4.5"/><path d="M38 -2 L58 4 L56 11 L36 5 Z M80 66 L98 72 L95 80 L77 74 Z" fill="' + A + '" stroke="' + L + '" stroke-width="2" opacity="0.92"/>' };
      }
      case "grass": return { w: 300, h: 40, svg: '<path d="' + (function () { var d = "M0 40"; for (var k = 0; k < 30; k++) d += " L" + (k * 10 + 3) + " " + (12 + (k * 7) % 14) + " L" + (k * 10 + 6) + " 40"; return d + " Z"; })() + '" fill="' + mix(P.light, "#4c8a4b", 0.55) + '" stroke="' + L + '" stroke-width="2"/>' };
    }
    return { w: 10, h: 10, svg: "" };
  }

  // The doodle character on a 100 × 200 sheet, feet at (50, 200). Parts carry ids for their pivots.
  function charSvg(P, k) {
    var L = P.line, sw = 3.4, st = ' stroke="' + L + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"';
    var skin = mix(P.light, "#f3d2b3", 0.55), shirt = P.accent, pants = P.deep;
    if (P.silh) { skin = L; shirt = L; pants = L; }
    var arm = function (s) { return '<g data-p="a' + s + '"><path d="M0 0 L0 24" stroke="' + shirt + '" stroke-width="9" stroke-linecap="round"/><path d="M0 0 L0 24" fill="none"' + st + ' stroke-width="1.6"/><g data-p="e' + s + '" transform="translate(0 24)"><path d="M0 0 L0 22"' + st + '/><circle cx="0" cy="25" r="5.2" fill="' + skin + '"' + st + '/></g></g>'; };
    var leg = function (s) { return '<g data-p="h' + s + '"><path d="M0 0 L0 38" stroke="' + pants + '" stroke-width="11" stroke-linecap="round"/><g data-p="k' + s + '" transform="translate(0 38)"><path d="M0 0 L0 36" stroke="' + pants + '" stroke-width="10" stroke-linecap="round"/><path d="M0 0 L0 36"' + st + ' stroke-width="1.4"/><path d="M' + (s === "L" ? -10 : -2) + ' 40 Q' + (s === "L" ? -10 : 12) + ' 33 ' + (s === "L" ? 2 : 10) + ' 36 L' + (s === "L" ? 2 : 10) + ' 40 Z" fill="' + L + '"/></g></g>'; };
    return '<g data-p="body">' +
      '<g transform="translate(44 124)">' + leg("L") + '</g><g transform="translate(56 124)">' + leg("R") + '</g>' +
      '<g data-p="scarfpiv" transform="translate(50 74)"><path data-p="scarf" d="M-4 0 Q-20 8 -30 24 Q-24 26 -12 14 Q-4 8 4 4 Z" fill="' + (P.silh ? L : mix(P.accent, P.light, 0.45)) + '"' + st + ' stroke-width="2.4"/></g>' +
      '<rect x="34" y="70" width="32" height="58" rx="13" fill="' + shirt + '"' + st + '/>' +
      (P.silh ? '' : '<path d="M50 84 V120" stroke="' + mix(shirt, P.light, 0.35) + '" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>') +
      '<g transform="translate(37 78)">' + arm("L") + '</g><g transform="translate(63 78)">' + arm("R") + '</g>' +
      '<g data-p="head"><path d="M50 64 V72"' + st + '/>' +
      '<circle cx="50" cy="44" r="22" fill="' + skin + '"' + st + '/>' +
      '<path d="M29 40 Q30 18 52 20 Q72 20 72 38 Q62 30 48 30 Q38 30 29 40 Z" fill="' + (P.silh ? L : P.deep) + '"' + st + ' stroke-width="2.4"/>' +
      '<g data-p="face"></g></g></g>';
  }

  // Faces drawn in head coordinates (eyes at 42/58, 44; mouth at 50, 55). `m` 0..1 opens the mouth (talk).
  function faceSvg(expr, P, m, lookX) {
    if (P.silh) return "";
    var L = P.line, st = ' stroke="' + L + '" stroke-width="2.6" stroke-linecap="round" fill="none"', dx = (lookX || 0) * 2.5;
    var eye = function (x) { return '<circle cx="' + (x + dx) + '" cy="44" r="2.6" fill="' + L + '"/>'; };
    var arcE = function (x, up) { return '<path d="M' + (x - 4) + ' 45 Q' + x + ' ' + (up ? 40 : 49) + ' ' + (x + 4) + ' 45"' + st + '/>'; };
    var brow = function (x, tilt) { return '<path d="M' + (x - 4) + ' ' + (37 + tilt) + ' L' + (x + 4) + ' ' + (37 - tilt) + '"' + st + '/>'; };
    var heart = function (x) { return '<path d="M' + x + ' 48 L' + (x - 4) + ' 44 Q' + (x - 5) + ' 40 ' + (x - 2) + ' 40 Q' + x + ' 40 ' + x + ' 42 Q' + x + ' 40 ' + (x + 2) + ' 40 Q' + (x + 5) + ' 40 ' + (x + 4) + ' 44 Z" fill="' + P.accent + '" stroke="' + L + '" stroke-width="1.2"/>'; };
    var star = function (x) { var d = ""; for (var k = 0; k < 10; k++) { var r = k % 2 ? 2.2 : 5, a = -Math.PI / 2 + k * Math.PI / 5; d += (k ? "L" : "M") + (x + r * Math.cos(a)).toFixed(2) + " " + (44 + r * Math.sin(a)).toFixed(2); } return '<path d="' + d + 'Z" fill="' + P.accent + '" stroke="' + L + '" stroke-width="1.1"/>'; };
    var mouthSmile = '<path d="M44 54 Q50 59 56 54"' + st + '/>';
    var open = function (h) { return '<ellipse cx="50" cy="56" rx="4" ry="' + h + '" fill="' + L + '"/>'; };
    var talk = m > 0.05 ? open(1 + 3 * m) : mouthSmile;
    switch (exprOf(expr)) {
      case "happy": return arcE(42, true) + arcE(58, true) + '<path d="M43 53 Q50 61 57 53 Z" fill="' + L + '"/>';
      case "laugh": return arcE(42, true) + arcE(58, true) + '<path d="M42 52 Q50 64 58 52 Z" fill="' + L + '"/>' + brow(42, -1) + brow(58, 1);
      case "surprised": return '<circle cx="' + (42 + dx) + '" cy="44" r="3.4" fill="' + L + '"/><circle cx="' + (58 + dx) + '" cy="44" r="3.4" fill="' + L + '"/>' + brow(42, 0).replace(/ 37/g, " 34") + brow(58, 0).replace(/ 37/g, " 34") + open(3.6);
      case "shocked": return '<circle cx="42" cy="44" r="4.6" fill="#fff" stroke="' + L + '" stroke-width="1.6"/><circle cx="58" cy="44" r="4.6" fill="#fff" stroke="' + L + '" stroke-width="1.6"/><circle cx="42" cy="44" r="1.6" fill="' + L + '"/><circle cx="58" cy="44" r="1.6" fill="' + L + '"/>' + open(5);
      case "think": return '<circle cx="' + (44 + 2) + '" cy="42" r="2.4" fill="' + L + '"/><circle cx="' + (60 + 2) + '" cy="42" r="2.4" fill="' + L + '"/>' + brow(42, 1.5) + brow(58, 0) + '<path d="M45 56 L55 54"' + st + '/>';
      case "wink": return eye(42) + arcE(58, true) + mouthSmile + brow(58, -1);
      case "sad": return eye(42) + eye(58) + brow(42, -2) + brow(58, 2) + '<path d="M44 57 Q50 52 56 57"' + st + '/>';
      case "worried": return eye(42) + eye(58) + brow(42, 2.5) + brow(58, -2.5) + '<path d="M44 56 Q47 54 50 56 Q53 58 56 56"' + st + '/>';
      case "determined": return eye(42) + eye(58) + brow(42, 2.5) + brow(58, -2.5) + '<path d="M44 55 H56"' + st + '/>';
      case "angry": return eye(42) + eye(58) + brow(42, -3.5) + brow(58, 3.5) + '<path d="M44 57 Q50 53 56 57"' + st + '/>';
      case "sleepy": return '<path d="M38 45 H46 M54 45 H62"' + st + '/>' + '<path d="M47 56 Q50 58 53 56"' + st + '/>';
      case "calm": return arcE(42, false) + arcE(58, false) + mouthSmile;
      case "love": return heart(42) + heart(58) + '<path d="M43 53 Q50 60 57 53"' + st + '/>';
      case "star": return star(42) + star(58) + '<path d="M43 53 Q50 61 57 53 Z" fill="' + L + '"/>';
      case "proud": return arcE(42, false) + arcE(58, false) + brow(42, 1) + brow(58, -1) + '<path d="M43 54 Q50 58 57 53"' + st + '/>';
      default: return eye(42) + eye(58) + talk;
    }
  }

  /* ---------- build ---------- */

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el, data = o.data || {};
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    var ground = hexOk(S.brand.ground, "#222222"), ink = hexOk(S.brand.ink, "#ffffff"), accent = hexOk(S.brand.accent, "#d0563b");
    var dark = lum(ground) < lum(ink) ? ground : ink, light = dark === ground ? ink : ground;
    var idx = [], STY = styleOf(data.sceneStyle), scenes = {};
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end" || b.recipe === "end") return;
      var sc = b.scene && typeof b.scene === "object" ? b.scene : STY ? autoScene(STY, b, i) : null;
      if (sc) { scenes[i] = sc; idx.push(i); }
    });
    if (!idx.length) return;
    // A words-only beat stands in its own scene, which is dark (night room, dark sky box, dark set); the Director writes it
    // in the brand ink, which on a light brand (cream ground, brown ink) printed brown on brown (audit 29): use the light ink.
    if (STY && lum(ink) < 0.5) document.documentElement.classList.add("scene-light-words");
    var seed = 7;
    String(S.brand.name || "scene").split("").forEach(function (ch) { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
    var defs = document.createElementNS(NS, "svg");
    defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
    Object.assign(defs.style, { position: "absolute" });
    el("fx").appendChild(defs);

    idx.forEach(function (i, n) {
      var b = B[i], sc = scenes[i], night = sc.time === "night" || STY === "silhouette";
      var SIL = STY === "silhouette", DOO = STY === "doodle", PIX = STY === "pixel";
      var lname = layoutOf(sc.layout), LY = LAYOUTS[lname];
      var P = { line: mix(dark, "#000000", 0.2), fill: mix(light, "#ffffff", 0.3), light: light, dark: dark, accent: accent,
        soft: mix(light, dark, 0.18), deep: mix(dark, accent, 0.18), night: night };
      var neon = mix(accent, "#ffffff", 0.18);
      if (SIL) { var blk = mix(dark, "#000000", 0.72); P = { line: blk, fill: blk, light: light, dark: dark, accent: neon, soft: blk, deep: blk, night: true, silh: true }; }
      var t0 = i === 0 ? 0 : b.start - 0.12, nxt = i + 1 < B.length ? B[i + 1].start : b.start + b.seconds;
      var dur = Math.max(0.6, nxt - t0);
      var host = document.createElement("div");
      host.className = "dscene dscene-" + lname;
      var mv = moveOf(sc.camera && sc.camera.move);
      host.setAttribute("data-move", mv);
      host.setAttribute("data-why", String((sc.camera && sc.camera.why) || (mv === "hold" ? "hold still: nothing should pull the eye from the line" : "")).slice(0, 160));
      Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" });
      el("fx").appendChild(host);
      if (PIX) {
        // One fixed pixel grid for the whole scene: posterize to a few levels per channel, keep one sample per block,
        // grow it to fill the block. The grid is the scene's own frame, so moves inside step block by block.
        var pb = Math.max(4, Math.round(0.75 * u / 2) * 2), pf = "dpix" + i;
        var pfl = document.createElementNS(NS, "filter");
        pfl.setAttribute("id", pf); pfl.setAttribute("filterUnits", "userSpaceOnUse"); pfl.setAttribute("primitiveUnits", "userSpaceOnUse");
        pfl.setAttribute("x", "0"); pfl.setAttribute("y", "0"); pfl.setAttribute("width", String(W)); pfl.setAttribute("height", String(H));
        pfl.setAttribute("color-interpolation-filters", "sRGB");
        pfl.innerHTML = '<feComponentTransfer in="SourceGraphic" result="post">' + ["R", "G", "B"].map(function (c) { return '<feFunc' + c + ' type="discrete" tableValues="0 0.22 0.45 0.68 0.86 1"/>'; }).join("") + '</feComponentTransfer>' +
          '<feFlood x="' + (pb / 2) + '" y="' + (pb / 2) + '" width="1" height="1" flood-color="#000" result="dot"/>' +
          '<feComposite in="dot" width="' + pb + '" height="' + pb + '" result="cell"/><feTile in="cell" result="grid"/>' +
          '<feComposite in="post" in2="grid" operator="in" result="samp"/><feMorphology in="samp" operator="dilate" radius="' + (pb / 2) + '"/>';
        defs.appendChild(pfl);
        host.style.filter = "url(#" + pf + ")";
        host.setAttribute("data-pixel", String(pb));
      }
      // Boil: one turbulence filter per scene, its seed switched 12×/s.
      var fid = "dboil" + i, turb = null;
      if (sc.boil !== false && !SIL && !PIX) {
        var f = document.createElementNS(NS, "filter");
        f.setAttribute("id", fid); f.setAttribute("x", "-5%"); f.setAttribute("y", "-5%"); f.setAttribute("width", "110%"); f.setAttribute("height", "110%");
        turb = document.createElementNS(NS, "feTurbulence");
        turb.setAttribute("type", "fractalNoise"); turb.setAttribute("baseFrequency", "0.035"); turb.setAttribute("numOctaves", "1"); turb.setAttribute("seed", String(seed % 97));
        var dm = document.createElementNS(NS, "feDisplacementMap");
        dm.setAttribute("in", "SourceGraphic"); dm.setAttribute("scale", DOO ? "4.2" : "2.6"); dm.setAttribute("xChannelSelector", "R"); dm.setAttribute("yChannelSelector", "G");
        f.appendChild(turb); f.appendChild(dm); defs.appendChild(f);
      }
      // Square / wide: the set sits lower (the headline card reaches ~44% there), the character a little smaller.
      // Square pixel world: a kicker plus a line of three or more words needs a four-row dialogue box (audit 22), so the
      // set falls a little lower under it.
      // Audit 23: a long line without a kicker (24+ characters) also takes three rows and reached the box's bottom border.
      var longPix = PIX && wide && typeof b.onScreen === "string" && b.onScreen.trim().split(/\s+/).length >= 3 && ((typeof b.kicker === "string" && !!b.kicker.trim()) || b.onScreen.trim().length >= 24);
      // Audit 24: on 9:16 a headline of four or five rows (bold capitals, about 11 letters a row) ran off the doodle's band
      // and the pixel dialogue box; the band grows with the rows and the set moves down by the same amount (at most 0.18 H).
      var rowsAt = function (t, mx) { var rows = 0, cur = 0; String(t || "").replace(/\*/g, "").trim().split(/\s+/).forEach(function (w) { if (!w) return; if (cur && cur + 1 + w.length > mx) { rows++; cur = w.length; } else cur = cur ? cur + 1 + w.length : w.length; }); return cur ? rows + 1 : rows; };
      var tallRows = rowsAt(b.onScreen, 11);
      var tallBand = !wide && (DOO || PIX) && !sc.title ? Math.min(0.46, Math.max(0.28, 0.15 + tallRows * 0.066)) : 0;
      var tallDy = tallBand ? tallBand - 0.28 : 0;
      // Audit 34: at most 70% of the height (it ran to 90%); a longer card's line comes down to fit (lib/sheet-fit.js titleBand).
      var titleBand = !wide && sc.title ? Math.min(0.7, Math.max(0.64, 0.5 + rowsAt(b.onScreen, 9) * 0.062)) /* the card is centred near 45%: half its rows hang below */ : 0;
      // Audit 27: on square a pixel headline of four or more rows (bold capitals, about 11 letters a row; "STEAM FOR THE
      // FIRST TWENTY MINUTES") printed its last row over the box's bottom border and the billboard. The box grows by one
      // row (~0.12 H) for each row past three (at most two rows) and the set moves down by half of that, so the billboard
      // still shows its photo under the box.
      // Audit 33: the square doodle had the same fault ("STEAM FOR THE FIRST TWENTY MINUTES" stood its last row on the
      // comic panel, white on the cream print); its band grows the same way.
      var sqRows = (PIX || DOO) && wide && W < 1.3 * H && !sc.title ? rowsAt(b.onScreen, 11) : 0;
      var sqExtra = sqRows > 3 ? Math.min(2, sqRows - 3) * 0.12 : 0;
      var dy = wide ? (longPix || (PIX && sc.title) ? 0.345 : 0.26) + 0.5 * sqExtra : (PIX ? 0.07 : 0) + tallDy;
      var floorY = (LY.floor + dy) * H;
      var wall = night ? mix(dark, "#101a33", 0.35) : mix(light, dark, 0.07);
      var floorC = night ? mix(dark, "#000000", 0.25) : mix(light, dark, 0.2);
      if (DOO) { wall = mix(light, "#ffffff", 0.4); floorC = mix(light, dark, 0.13); }
      if (PIX) { wall = mix(light, mix(dark, "#5d9fe0", 0.7), 0.6); floorC = mix(mix(dark, "#6a8f3c", 0.6), light, 0.25); }
      if (SIL) { wall = mix(dark, "#000000", 0.5); floorC = mix(dark, "#000000", 0.66); }
      if (lname === "street" && !DOO && !SIL && !PIX) { wall = night ? mix(dark, "#0e1838", 0.55) : mix(light, "#bfe0ef", 0.5); floorC = night ? mix(dark, "#000000", 0.2) : mix(light, "#8f7f6a", 0.35); }
      var layers = {};
      LAYERS.forEach(function (ln, k) {
        var d = document.createElement("div");
        d.className = "dlayer dl-" + ln;
        Object.assign(d.style, { position: "absolute", left: (-0.12 * W) + "px", top: (-0.08 * H) + "px", width: (1.24 * W) + "px", height: (1.16 * H) + "px", zIndex: k + 1, transformOrigin: "50% 50%" });
        host.appendChild(d);
        layers[ln] = d;
      });
      // Sky / wall and floor on the back layer; a floor line; fog between the layers, thicker toward the back.
      var ox = 0.12 * W, oy = 0.08 * H;
      layers.sky.style.background = "linear-gradient(180deg, " + mix(wall, night ? "#000000" : "#ffffff", 0.12) + " 0%, " + wall + " " + ((floorY + oy) / (1.16 * H) * 100).toFixed(1) + "%, " + floorC + " " + ((floorY + oy) / (1.16 * H) * 100 + 0.2).toFixed(1) + "%, " + mix(floorC, "#000000", 0.18) + " 100%)";
      var fl = document.createElement("div");
      Object.assign(fl.style, { position: "absolute", left: 0, right: 0, top: (floorY + oy - 2) + "px", height: "4px", background: P.line, opacity: 0.55 });
      layers.far.appendChild(fl);
      // Floor lines on the near layer, closer together toward the back: a depth cue for the parallax.
      if (lname !== "street") {
        var fls = document.createElementNS(NS, "svg");
        var fh = 1.16 * H - (floorY + oy);
        fls.setAttribute("viewBox", "0 0 100 100"); fls.setAttribute("preserveAspectRatio", "none");
        Object.assign(fls.style, { position: "absolute", left: 0, top: (floorY + oy) + "px", width: (1.24 * W) + "px", height: fh + "px", opacity: 0.22 });
        fls.innerHTML = [0.06, 0.16, 0.3, 0.5, 0.76].map(function (q) { return '<path d="M0 ' + (q * 100) + ' H100" stroke="' + P.line + '" stroke-width="2.5" vector-effect="non-scaling-stroke"/>'; }).join("");
        layers.near.insertBefore(fls, layers.near.firstChild);
      }
      if (SIL) {
        // The only light: a neon-tinted glow on the wall round the window and a pool on the floor under it.
        var glow = document.createElement("div");
        Object.assign(glow.style, { position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(ellipse 48% 30% at 50% " + (((0.42 + dy) * H + oy) / (1.16 * H) * 100).toFixed(1) + "%, " + neon + "55 0%, " + neon + "18 55%, rgba(0,0,0,0) 100%)" });
        layers.sky.appendChild(glow);
        var pool = document.createElement("div");
        Object.assign(pool.style, { position: "absolute", left: (0.12 * W) + "px", top: (floorY + oy - 0.01 * H) + "px", width: W + "px", height: (0.24 * H) + "px", pointerEvents: "none", background: "radial-gradient(ellipse 40% 50% at 50% 0%, " + neon + "40 0%, rgba(0,0,0,0) 100%)" });
        layers.near.appendChild(pool);
      }
      if (!DOO && !SIL && !PIX) [["far", 0.28], ["mid", 0.16]].forEach(function (fg) {
        var fog = document.createElement("div");
        Object.assign(fog.style, { position: "absolute", inset: 0, background: "linear-gradient(180deg, " + mix(wall, night ? "#000000" : "#ffffff", 0.3) + "00 20%, " + (night ? "rgba(10,14,30," : "rgba(255,255,255,") + fg[1] + ") 70%, rgba(0,0,0,0) 100%)", pointerEvents: "none" });
        layers[fg[0]].appendChild(fog);
      });
      // Night: a lamp cone glow on the mid layer, the edges falling to dark.
      var props = propsOf(sc);
      var steams = [], sways = [];
      props.forEach(function (p, k) {
        var d = propSvg(p.kind, P, p), w = p.size * Math.min(W, H) * (wide ? 0.85 : 1), h = w * d.h / d.w;
        var x = p.x * W + ox - w / 2, y = (p.y + (p.depth === "sky" ? dy * 0.5 : dy)) * H + oy - h;
        var svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 " + d.w + " " + d.h);
        svg.setAttribute("class", "dprop dp-" + p.kind);
        Object.assign(svg.style, { position: "absolute", left: x.toFixed(1) + "px", top: y.toFixed(1) + "px", width: w.toFixed(1) + "px", height: h.toFixed(1) + "px", overflow: "visible" });
        if (turb) svg.style.filter = "url(#" + fid + ")";
        svg.innerHTML = d.svg;
        if (d.cone && night) {
          var cone = document.createElement("div");
          Object.assign(cone.style, { position: "absolute", left: (x + w / 2 - 0.5 * W) + "px", top: (y + h * 0.2) + "px", width: W + "px", height: (0.6 * H) + "px", background: "radial-gradient(ellipse 45% 55% at 50% 0%, " + mix(accent, "#ffe7a8", 0.5) + "66 0%, rgba(0,0,0,0) 70%)", pointerEvents: "none" });
          layers.mid.appendChild(cone);
        }
        if (d.photo) {
          var bi = el("bi" + i), srcU = bi && bi.getAttribute("src");
          var ph = document.createElement("div");
          ph.className = "dphoto";
          var fx = num(b.focusX, 0.5), fy = num(b.focusY, 0.5);
          Object.assign(ph.style, { position: "absolute", left: (x + d.photo.x / d.w * w).toFixed(1) + "px", top: (y + d.photo.y / d.h * h).toFixed(1) + "px", width: (d.photo.w / d.w * w).toFixed(1) + "px", height: (d.photo.h / d.h * h).toFixed(1) + "px",
            background: srcU ? 'url("' + srcU.replace(/"/g, "%22") + '") ' + (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "% / cover no-repeat, " + P.soft : P.soft });
          if (SIL) { ph.style.filter = "brightness(1.08) saturate(1.12)"; ph.style.boxShadow = "0 0 " + (5 * u).toFixed(1) + "px " + (1.2 * u).toFixed(1) + "px " + neon + "88"; }
          if (PIX) { ph.style.boxShadow = "0 0 0 " + (1.5 * u).toFixed(1) + "px " + P.line + ", 0 0 0 " + (3 * u).toFixed(1) + "px " + accent + ", 0 0 0 " + (4.5 * u).toFixed(1) + "px " + P.line; }
          if (DOO) { ph.style.transform = "rotate(" + (i % 2 ? 1.6 : -1.4) + "deg)"; svg.style.transform = ph.style.transform; }
          layers[p.depth].appendChild(ph);
        }
        layers[p.depth].appendChild(svg);
        if (d.steam) {
          var sv = document.createElementNS(NS, "svg");
          sv.setAttribute("viewBox", "0 0 60 60");
          Object.assign(sv.style, { position: "absolute", left: x.toFixed(1) + "px", top: (y - h * 0.85).toFixed(1) + "px", width: w.toFixed(1) + "px", height: w.toFixed(1) + "px", overflow: "visible" });
          sv.innerHTML = [16, 30].map(function (sx, j) { return '<path d="M' + sx + ' 58 Q' + (sx - 6) + ' 44 ' + sx + ' 32 Q' + (sx + 6) + ' 20 ' + sx + ' 6" fill="none" stroke="' + P.soft + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="14 40" stroke-dashoffset="' + (j * 20) + '"/>'; }).join("");
          layers[p.depth].appendChild(sv);
          steams.push(sv);
        }
        if (d.sway) { var g = svg.querySelector(".dsway"); if (g) sways.push({ g: g, k: k, pivot: p.kind === "tree" ? "50 96" : "40 82" }); }
      });
      if (night && !DOO) {
        var dim = document.createElement("div");
        Object.assign(dim.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 8, pointerEvents: "none", background: "radial-gradient(ellipse 70% 60% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.5) 100%)" });
        host.appendChild(dim);
      }
      // The headline band: when the beat has a line, the top of the set falls to the brand's dark colour so the white
      // headline reads over a light wall (the Director's own shade sits under #fx).
      if (typeof b.onScreen === "string" && b.onScreen.trim()) {
        var band = document.createElement("div");
        band.className = "dband";
        var rgb = rgbOf(dark).join(", ");
        Object.assign(band.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: ((wide ? 0.52 : 0.34) * H) + "px", zIndex: 9, pointerEvents: "none",
          background: "linear-gradient(180deg, rgba(" + rgb + ", 0.86) 0%, rgba(" + rgb + ", 0.7) 55%, rgba(" + rgb + ", 0) 100%)" });
        if (PIX) {
          // A quest dialogue box: solid dark, stepped (pixel) corners, a two-block light border, a blinking caret.
          // 9:16: the box starts at 4.5% so the headline (from ~9%) sits inside it, not on its top border (audit 23).
          var bx = 3.5 * u, by = (wide ? 0.035 : 0.045) * H, bw = W - 2 * bx, bh = (sc.title ? (wide ? 0.84 : titleBand - 0.04) : wide ? (longPix ? 0.6 : 0.47) + sqExtra : 0.33 + tallDy) * H, c1 = 1.5 * u;
          var stepPoly = function (c) { return "polygon(" + ["0px " + (2 * c) + "px", c + "px " + (2 * c) + "px", c + "px " + c + "px", (2 * c) + "px " + c + "px", (2 * c) + "px 0px", "calc(100% - " + (2 * c) + "px) 0px", "calc(100% - " + (2 * c) + "px) " + c + "px", "calc(100% - " + c + "px) " + c + "px", "calc(100% - " + c + "px) " + (2 * c) + "px", "100% " + (2 * c) + "px", "100% calc(100% - " + (2 * c) + "px)", "calc(100% - " + c + "px) calc(100% - " + (2 * c) + "px)", "calc(100% - " + c + "px) calc(100% - " + c + "px)", "calc(100% - " + (2 * c) + "px) calc(100% - " + c + "px)", "calc(100% - " + (2 * c) + "px) 100%", (2 * c) + "px 100%", (2 * c) + "px calc(100% - " + c + "px)", c + "px calc(100% - " + c + "px)", c + "px calc(100% - " + (2 * c) + "px)", "0px calc(100% - " + (2 * c) + "px)"].join(", ") + ")"; };
          Object.assign(band.style, { left: (bx - 0.8 * u) + "px", top: (by - 0.8 * u) + "px", width: (bw + 1.6 * u) + "px", height: (bh + 1.6 * u) + "px", background: P.line, clipPath: stepPoly(c1) });
          var inner = document.createElement("div");
          Object.assign(inner.style, { position: "absolute", left: (1.5 * u) + "px", top: (1.5 * u) + "px", right: (1.5 * u) + "px", bottom: (1.5 * u) + "px", background: mix(light, "#ffffff", 0.5), clipPath: stepPoly(c1 * 0.75) });
          var core = document.createElement("div");
          Object.assign(core.style, { position: "absolute", left: (1.5 * u) + "px", top: (1.5 * u) + "px", right: (1.5 * u) + "px", bottom: (1.5 * u) + "px", background: mix(dark, "#000000", 0.25), clipPath: stepPoly(c1 * 0.5) });
          inner.appendChild(core); band.appendChild(inner);
          var caret = document.createElement("div");
          Object.assign(caret.style, { position: "absolute", right: (4.5 * u) + "px", bottom: (3.6 * u) + "px", width: (3 * u) + "px", height: (2.2 * u) + "px", background: accent, clipPath: "polygon(0 0, 100% 0, 50% 100%)" });
          band.appendChild(caret);
          var ga = o.gsap || G.gsap;
          ga.set(caret, { opacity: 1 });
          for (var cb = t0 + 0.45; cb < nxt - 0.1; cb += 0.45) tl.set(caret, { opacity: Math.round((cb - t0) / 0.45) % 2 ? 0 : 1 }, cb);
        }
        // Square doodle: a line of three or more words stacks to three rows in the bold style (audit 22), so the band
        // runs to 57.5% and the print below starts under it.
        if (DOO) Object.assign(band.style, { height: ((sc.title ? (wide ? 0.88 : titleBand) : wide ? (b.onScreen.trim().split(/\s+/).length >= 3 ? 0.575 + sqExtra : 0.46) : (tallBand || 0.28)) * H) + "px", background: dark, borderBottom: (0.9 * u).toFixed(1) + "px solid " + P.line });
        host.appendChild(band);
      }
      if (DOO) {
        // A comic panel: a thick ruled border inside the frame (the "page" margin in the brand's dark colour).
        var pan = document.createElement("div");
        Object.assign(pan.style, { position: "absolute", left: (2.2 * u) + "px", top: (2.2 * u) + "px", right: (2.2 * u) + "px", bottom: (2.2 * u) + "px", zIndex: 10, pointerEvents: "none", border: (1.1 * u).toFixed(1) + "px solid " + P.line, borderRadius: (1.6 * u).toFixed(1) + "px", boxShadow: "0 0 0 " + (2.4 * u).toFixed(1) + "px " + dark });
        host.appendChild(pan);
        if (sc.count) {
          var tag = document.createElement("div");
          tag.className = "dcount";
          tag.innerHTML = '<span style="display:block;font-size:0.42em;letter-spacing:0.14em;text-transform:uppercase">' + esc(sc.countLabel || "Day") + '</span>' + esc(sc.count);
          Object.assign(tag.style, { position: "absolute", left: (wide ? 0.72 : 0.62) * W + "px", top: ((wide ? 0.5 : 0.31) * H) + "px", zIndex: 11, padding: (1.2 * u) + "px " + (2.2 * u) + "px", background: accent, color: P.line, border: (0.7 * u).toFixed(1) + "px solid " + P.line, borderRadius: (1.2 * u) + "px", fontFamily: "var(--head)", fontWeight: 700, fontSize: (8.5 * u) + "px", lineHeight: 0.95, textAlign: "center", whiteSpace: "nowrap", boxShadow: (0.8 * u) + "px " + (0.8 * u) + "px 0 " + P.line });
          if (turb) tag.style.filter = "url(#" + fid + ")";
          host.appendChild(tag);
          (o.gsap || G.gsap).set(tag, { rotation: -6, scale: i === 0 ? 1 : 0, transformOrigin: "50% 50%" });
          if (i !== 0) tl.to(tag, { scale: 1, duration: 0.18, ease: "back.out(1.6)" }, b.start + 0.25);
        }
      }
      // Character.
      var ch = sc.character === false ? null : Object.assign({}, sc.character || {});
      var chSvg = null, parts = {}, face = null;
      if (ch) {
        var chH = num(ch.size, 0.34) * H * (wide ? 1.2 : 1), chW = chH / 2;
        var cx0 = num(ch.x, LY.stand.x) * W + ox, cy0 = (LY.stand.y + dy) * H + oy;
        chSvg = document.createElementNS(NS, "svg");
        chSvg.setAttribute("viewBox", "0 -10 100 212");
        chSvg.setAttribute("class", "dchar");
        Object.assign(chSvg.style, { position: "absolute", left: (cx0 - chW / 2).toFixed(1) + "px", top: (cy0 - chH).toFixed(1) + "px", width: chW.toFixed(1) + "px", height: (chH * 212 / 200).toFixed(1) + "px", overflow: "visible" });
        if (turb) chSvg.style.filter = "url(#" + fid + ")";
        if (SIL) chSvg.style.filter = "drop-shadow(" + ((cx0 - ox) < 0.5 * W ? 1 : -1) * 0.45 * u + "px 0 0 " + neon + ")";
        chSvg.innerHTML = '<ellipse cx="50" cy="201" rx="26" ry="4" fill="#000" opacity="0.18"/>' + charSvg(P, n);
        (ch.layer === "mid" ? layers.mid : layers.near).appendChild(chSvg);
        ["body", "head", "face", "scarf", "aL", "eL", "aR", "eR", "hL", "kL", "hR", "kR"].forEach(function (id) { parts[id] = chSvg.querySelector('[data-p="' + id + '"]'); });
        face = parts.face;
        face.innerHTML = faceSvg(ch.expr, P, 0, num(ch.look, 0));
      }
      // Timeline: show, camera, idle motion, boil, hide.
      if (i !== 0) {
        tl.set(host, { visibility: "visible" }, t0);
        tl.to(host, { opacity: 1, duration: 0.3, ease: "power2.out" }, t0);
      }
      var walkD = ch && actionOf(ch.action) === "walk" ? 0.22 * W : 0;
      var exprNow = exprOf(ch && ch.expr), turnExpr = exprOf(ch && ch.turnExpr || "happy");
      var proxy = { p: 0 };
      var stepper = function () {
        var p = proxy.p, tt = p * dur, pc = DOO ? snapP(p) : PIX ? Math.floor(tt * 8) / 8 / dur : p;
        LAYERS.forEach(function (ln) {
          var c = camera(mv, pc, DEPTHS[ln] * (SIL ? 0.6 : 1));
          layers[ln].style.transform = "translate(" + (c.x * W).toFixed(2) + "px, " + (c.y * H).toFixed(2) + "px) scale(" + c.s.toFixed(4) + ")";
        });
        steams.forEach(function (sv, j) { sv.querySelectorAll("path").forEach(function (pp, q) { pp.setAttribute("stroke-dashoffset", (q * 20 + tt * 22 + j * 7).toFixed(2)); }); sv.style.opacity = (0.55 + 0.25 * Math.sin(tt * 2.1 + j)).toFixed(3); });
        sways.forEach(function (s) { s.g.setAttribute("transform", "rotate(" + (2.4 * Math.sin(tt * 1.7 + s.k)).toFixed(2) + " " + s.pivot + ")"); });
        if (ch) {
          var a = pose(ch.pose, ch.action, DOO ? Math.floor(tt * 12) / 12 : PIX ? Math.floor(tt * 8) / 8 : tt);
          var R = function (id, ang, px, py) { if (parts[id]) parts[id].setAttribute("transform", (px != null ? "translate(" + px + " " + py + ") " : "") + "rotate(" + ang.toFixed(2) + ")"); };
          R("aL", a.aL); R("aR", a.aR); R("eL", a.eL, 0, 24); R("eR", a.eR, 0, 24);
          R("hL", a.hL); R("hR", a.hR); R("kL", a.kL, 0, 38); R("kR", a.kR, 0, 38);
          parts.head.setAttribute("transform", "rotate(" + a.head.toFixed(2) + " 50 68)");
          parts.body.setAttribute("transform", "translate(0 " + a.bob.toFixed(2) + ")");
          if (parts.scarf) parts.scarf.setAttribute("transform", "rotate(" + (-14 * a.lift - (walkD ? 10 : 0)).toFixed(2) + ")");
          var dxw = walkD ? (Math.min(1, tt / Math.max(0.8, dur - 0.4)) - 0.5) * walkD : 0;
          chSvg.style.transform = "translateX(" + dxw.toFixed(1) + "px)";
          var ex = a.turn > 0.5 ? turnExpr : exprNow;
          var look = a.turn > 0 ? num(ch.look, 0) * (1 - a.turn) : num(ch.look, 0);
          var key = ex + "|" + (a.mouth > 0.05 ? Math.round(a.mouth * 4) : 0) + "|" + look.toFixed(1);
          if (face.getAttribute("data-k") !== key) { face.innerHTML = faceSvg(ex, P, ch.action === "talk" ? a.mouth : 0, look); face.setAttribute("data-k", key); }
          if (a.turn > 0) parts.head.setAttribute("transform", "rotate(" + (a.head * (1 - a.turn)).toFixed(2) + " 50 68) translate(" + (0) + " " + (-1.5 * a.turn).toFixed(2) + ")");
        }
      };
      stepper();
      tl.to(proxy, { p: 1, duration: dur, ease: "none", onUpdate: stepper, immediateRender: false }, t0);
      if (turb) {
        var steps = Math.floor(dur * 12);
        for (var s = 1; s <= steps; s++) tl.set(turb, { attr: { seed: String((seed + s * 7 + n * 13) % 97) } }, t0 + s / 12);
      }
      if (i + 1 < B.length) {
        tl.to(host, { opacity: 0, duration: 0.28, ease: "power2.in" }, nxt - 0.02);
        tl.set(host, { visibility: "hidden" }, nxt + 0.3);
      }
    });
  }

  G.PulseScene = { build: build, propsOf: propsOf, camera: camera, pose: pose, faceSvg: faceSvg, propSvg: propSvg,
    layoutOf: layoutOf, moveOf: moveOf, exprOf: exprOf, poseOf: poseOf, actionOf: actionOf,
    autoScene: autoScene, snapP: snapP, styleOf: styleOf, STYLES: STYLES,
    LAYOUTS: LAYOUTS, DEPTHS: DEPTHS, MOVES: MOVES, POSES: POSES, ACTIONS: ACTIONS, EXPRS: EXPRS, PROPS: PROPS };
})(typeof window !== "undefined" ? window : globalThis);
