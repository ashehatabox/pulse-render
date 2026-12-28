/*
 * Pulse Look part "ps1" (Video styles plan section 6.3: "Low-poly 3D cartoon, PS1-era low-poly: toy-scale worlds;
 * low-res render, vertex snapping, dithering, fog"; after the general grammar of late-90s home-console 3D: a small
 * frame buffer scaled up with hard pixels, vertices snapped to whole pixels so edges jitter as the camera moves, affine
 * texture mapping that bends a picture across its two triangles, distance fog that swallows the far world, a 15-bit
 * colour depth broken up by an ordered dither, flat-shaded low-poly hills, cone trees and rocks; nothing copied: no real
 * game, console, menu, character or logo; every part drawn by us from the brand's colours, the owner's photos and words).
 *
 * data.lookWorld = "ps1" (set by a Look's `world: "ps1"`, e.g. look.lowpoly-world). The whole video is ONE small
 * low-poly world rendered in software into a frame buffer a quarter of the output's width: rolling flat-shaded hills,
 * five-sided cone trees and rocks in brand-tinted tones, one sun from the upper left (the only light), fog in a pale
 * brand tint. Each photo stands on a framed billboard along a path through the hills, painted once as a low-colour
 * texture and mapped affinely across two triangles (it bends as the camera turns). Each beat the camera orbits its
 * billboard slowly (parallax of the trees behind, the reason: show it is a real place to walk round); every cut the
 * camera FLIES along the path to the next billboard. A words-only beat: the camera rises and looks out over the hills.
 * The line sits on a bevelled menu panel drawn at full resolution (readable), the kicker on a tab with a blinking cursor.
 * Deterministic: the world from a seeded random, every frame drawn from the timeline's time.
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
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) { var s = (seed * 2654435761 + 1013904223) >>> 0; return function () { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /** World and panel colours, all brand-tinted. Words tested on the panel's lightest stop. Pure (tests). */
  function palette(brand) {
    var a = hexOk(brand && brand.accent, "#d9822b");
    var skyTop = mixH("#3d52a8", a, 0.14), fog = mixH("#d6cbe0", a, 0.22);
    var panelTop = mixH("#26338a", a, 0.12), panelBot = mixH("#0c1240", a, 0.06);
    var words = "#ffffff";
    var emph = mixH(a, "#ffe9a8", 0.25); for (var q = 0; q < 8 && con(emph, panelTop) < 4.5; q++) emph = mixH(emph, "#fff7d6", 0.3);
    return {
      accent: a, skyTop: skyTop, fog: fog,
      grass: [mixH("#5d8a3c", a, 0.16), mixH("#6f9a45", a, 0.12), mixH("#4f7a37", a, 0.18)],
      tree: mixH("#2e5c35", a, 0.1), rock: mixH("#8c8577", a, 0.12), path: mixH("#c9a46a", a, 0.25),
      frame: mixH(a, "#1a1410", 0.35), post: "#5b5550",
      panelTop: panelTop, panelBot: panelBot, rim: "#e9ecf7", words: words, emph: emph, kick: emph,
    };
  }

  /** Frame buffer size, lens centre, panel boxes, in pixels. 9:16: the panel inside 288-1248 px, the billboard under it. Pure. */
  function layout(W, H) {
    var tall = W < H * 0.9, u = Math.min(W, H) / 100, L = { tall: tall, u: u };
    L.lw = Math.max(160, Math.round(W / 4.5)); L.lh = Math.round((L.lw * H) / W); L.scale = W / L.lw;
    L.fov = tall ? 58 : 52;
    if (tall) {
      L.cy = 0.63; L.frac = 0.78;
      L.kick = { x: 0.07 * W, y: 0.152 * H, w: 0.6 * W, h: 0.034 * H };
      L.box = { x: 0.07 * W, y: 0.189 * H, w: 0.86 * W, h: 0.146 * H };
      L.textBox = { x: 0.07 * W, y: 0.3 * H, w: 0.86 * W, h: 0.22 * H };
    } else {
      L.cy = 0.64; L.frac = 0.46;
      L.kick = { x: 0.06 * W, y: 0.045 * H, w: 0.5 * W, h: 0.052 * H };
      L.box = { x: 0.06 * W, y: 0.105 * H, w: 0.88 * W, h: 0.2 * H };
      L.textBox = { x: 0.1 * W, y: 0.3 * H, w: 0.8 * W, h: 0.3 * H };
    }
    L.board = { w: 6, h: 6.4 };
    return L;
  }

  /** Snap a projected vertex to the frame buffer's whole pixels (the jitter of the era). Pure (tests). */
  function snap(v) { return Math.round(v); }

  /** 4x4 ordered dither threshold at a pixel, -0.5..0.5. Pure (tests). */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bayer(x, y) { return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5; }

  /** Quantise one channel to 5 bits with the dither (15-bit colour). Pure (tests). */
  function quant(v, d) { var q = Math.round(v / 8 + d) * 8; return q > 255 ? 255 : q < 0 ? 0 : q; }

  /** Terrain height at (x, z): seeded rolling hills, flattened round each billboard and along the path. Pure. */
  function heightAt(x, z, seed, stations) {
    var h = 1.6 * Math.sin(x * 0.11 + seed) * Math.cos(z * 0.09 + seed * 0.7) + 0.9 * Math.sin(x * 0.23 + z * 0.17 + seed * 1.3) + 0.0035 * z * z;
    for (var i = 0; i < stations.length; i++) { var s = stations[i], dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz; h = h * (1 - Math.exp(-d2 / 30)) + s.y * Math.exp(-d2 / 30); }
    return h;
  }

  /** Camera pose for beat k at progress p (0..1) through its hold: orbit round its billboard. Pure (tests). */
  function orbit(st, p, dist, words) {
    if (words) { var aW = st.face + 0.5 * (p - 0.5); return { x: st.x - Math.sin(aW) * dist * 2.4, y: st.y + 6.5 + p * 0.6, z: st.z - Math.cos(aW) * dist * 2.4, tx: st.x + Math.sin(aW) * 30, ty: st.y + 2.5, tz: st.z + Math.cos(aW) * 30 }; }
    var ang = st.face + (st.dir * (p - 0.5) * 28 * Math.PI) / 180, d = dist * (1.04 - 0.07 * p);
    return { x: st.x - Math.sin(ang) * d, y: st.cy + 0.35, z: st.z - Math.cos(ang) * d, tx: st.x, ty: st.cy, tz: st.z };
  }

  function lerpPose(a, b, t) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k] + (b[k] - a[k]) * t; }); return o; }

  /** Low-colour photo texture painted once: 128 px, 5 bits a channel. */
  function texPaint(img, fx, fy, aspect) {
    var tw = 128, th = Math.round(tw / aspect), c = document.createElement("canvas"); c.width = tw; c.height = th; var x = c.getContext("2d");
    var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(tw / iw, th / ih), sw = tw / k, sh = th / k;
    x.drawImage(img, clamp(fx * iw - sw / 2, 0, iw - sw), clamp(fy * ih - sh / 2, 0, ih - sh), sw, sh, 0, 0, tw, th);
    var im = x.getImageData(0, 0, tw, th), d = im.data;
    for (var yy = 0; yy < th; yy++) for (var xx = 0; xx < tw; xx++) { var i = (yy * tw + xx) * 4, b = bayer(xx, yy); for (var c2 = 0; c2 < 3; c2++) d[i + c2] = quant(d[i + c2] * 1.06 + 4, b); }
    x.putImageData(im, 0, 0);
    return c;
  }

  function build(o) {
    var tl = o.tl, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, L = layout(W, H), u = L.u, P = palette(S.brand);
    var seed = (String((S.brand && S.brand.name) || "x").length % 7) * 0.9 + 0.4, R = rng(Math.round(seed * 100) + 5);
    var div = function (par, css, cls) { var d = document.createElement("div"); if (cls) d.className = cls; Object.assign(d.style, { position: "absolute" }, css); par.appendChild(d); return d; };
    var host = div(el("fx"), { left: 0, top: 0, width: px(W), height: px(H), zIndex: 6, overflow: "hidden", background: P.fog }, "ps1x");
    host.setAttribute("data-why", "the whole video one small low-poly world rendered like a late-90s console: low resolution, snapping vertices, fog, dither");
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    var n = shown.length;
    var lastAt = Number.isFinite(o.endAt) ? o.endAt + 0.6 : (n ? B[shown[n - 1]].start + 4 : 4);
    // stations along the path: one billboard per photo, a lookout for a words-only line
    var bw = L.board.w, bh = L.board.h, f = L.lw / (2 * Math.tan((L.fov * Math.PI) / 360));
    var dist = (f * bw) / (L.frac * L.lw);
    var stations = shown.map(function (i, k) { var face = (k % 2 ? -1 : 1) * 0.32; return { i: i, x: k * 15, z: (k % 2 ? 4 : -2), y: 0.6 + 0.5 * Math.sin(k * 1.7 + seed), face: face, dir: k % 2 ? -1 : 1, photo: isPhoto(i) }; });
    stations.forEach(function (s) { s.cy = s.y + 1.4 + bh / 2; });
    var H0 = function (x, z) { return heightAt(x, z, seed, stations); };
    // triangles: {v:[[x,y,z]x3], c:hex} flat; billboards textured
    var tris = [], light = [-0.55, 0.75, -0.36], ln = Math.hypot(light[0], light[1], light[2]); light = light.map(function (v) { return v / ln; });
    var push = function (a, b, c, col) { tris.push({ v: [a, b, c], c: rgb(col), shade: true }); };
    var x0 = -24, x1 = Math.max(1, n - 1) * 15 + 24, z0 = -40, z1 = 46, cs = 4;
    for (var gx = x0; gx < x1; gx += cs) for (var gz = z0; gz < z1; gz += cs) {
      var a = [gx, H0(gx, gz), gz], b = [gx + cs, H0(gx + cs, gz), gz], c = [gx + cs, H0(gx + cs, gz + cs), gz + cs], d = [gx, H0(gx, gz + cs), gz + cs];
      var pk = clamp((gx + cs / 2) / 15, 0, Math.max(0, n - 1)), pk0 = Math.floor(pk), pz = stations.length ? stations[pk0].z + ((stations[Math.min(n - 1, pk0 + 1)].z - stations[pk0].z) * (pk - pk0)) - 3 : 0;
      var onPath = Math.abs(gz + cs / 2 - pz) < 2.6 && gx > -6 && gx < x1 - 22;
      push(a, c, b, onPath ? P.path : P.grass[Math.floor(R() * 3)]); push(a, d, c, onPath ? P.path : P.grass[Math.floor(R() * 3)]);
    }
    var clear = function (x, z) { for (var s = 0; s < stations.length; s++) { var st = stations[s]; var cx = st.x - Math.sin(st.face) * dist, cz = st.z - Math.cos(st.face) * dist; var vx = st.x - cx, vz = st.z - cz, t = clamp(((x - cx) * vx + (z - cz) * vz) / (vx * vx + vz * vz), -0.6, 1.4), qx = cx + vx * t - x, qz = cz + vz * t - z; if (qx * qx + qz * qz < 16) return false; if (st.photo === false && Math.abs(x - st.x) < 8 && z < st.z + 6) return false; } return Math.abs(z) > 3.5 || x < -6 || x > x1 - 20; };
    for (var t2 = 0; t2 < 70; t2++) {
      var tx = x0 + R() * (x1 - x0), tz = z0 + 6 + R() * (z1 - z0 - 6); if (!clear(tx, tz)) continue;
      var ty = H0(tx, tz), th = 2.6 + R() * 2.4, tr = 0.9 + R() * 0.6, sides = 5, rot = R() * 6.28, top = [tx, ty + th, tz];
      if (R() < 0.75) { for (var sd = 0; sd < sides; sd++) { var a1 = rot + (sd / sides) * 6.283, a2 = rot + ((sd + 1) / sides) * 6.283; push([tx + Math.cos(a1) * tr, ty + 0.2, tz + Math.sin(a1) * tr], [tx + Math.cos(a2) * tr, ty + 0.2, tz + Math.sin(a2) * tr], top, P.tree); } }
      else { var rr = 0.7 + R() * 0.8, rt = [tx, ty + rr * 1.1, tz]; for (var sr = 0; sr < 4; sr++) { var b1 = rot + sr * 1.571, b2 = b1 + 1.571; push([tx + Math.cos(b1) * rr, ty, tz + Math.sin(b1) * rr], [tx + Math.cos(b2) * rr, ty, tz + Math.sin(b2) * rr], rt, P.rock); } }
    }
    // billboards: a frame (box), a post, the photo as two affine-mapped triangles
    var textured = [];
    stations.forEach(function (st, k) {
      if (!st.photo) return;
      var cx = Math.cos(st.face), sx = Math.sin(st.face), nx = -sx, nz = -cx; // normal toward the camera
      var pt = function (lx, ly, lz) { return [st.x + lx * cx + lz * nx, st.cy + ly, st.z - lx * sx + lz * nz]; };
      var hw = bw / 2, hh = bh / 2, fr = 0.38, dp = 0.3;
      var q = function (A, Bq, C, D, col) { push(A, Bq, C, col); push(A, C, D, col); };
      // front frame bars, back plate, sides
      q(pt(-hw - fr, hh + fr, 0), pt(hw + fr, hh + fr, 0), pt(hw + fr, hh, 0), pt(-hw - fr, hh, 0), P.frame);
      q(pt(-hw - fr, -hh, 0), pt(hw + fr, -hh, 0), pt(hw + fr, -hh - fr, 0), pt(-hw - fr, -hh - fr, 0), P.frame);
      q(pt(-hw - fr, hh, 0), pt(-hw, hh, 0), pt(-hw, -hh, 0), pt(-hw - fr, -hh, 0), P.frame);
      q(pt(hw, hh, 0), pt(hw + fr, hh, 0), pt(hw + fr, -hh, 0), pt(hw, -hh, 0), P.frame);
      q(pt(-hw - fr, hh + fr, -dp), pt(-hw - fr, hh + fr, 0), pt(-hw - fr, -hh - fr, 0), pt(-hw - fr, -hh - fr, -dp), mixH(P.frame, "#000000", 0.2));
      q(pt(hw + fr, hh + fr, 0), pt(hw + fr, hh + fr, -dp), pt(hw + fr, -hh - fr, -dp), pt(hw + fr, -hh - fr, 0), mixH(P.frame, "#000000", 0.2));
      q(pt(-hw - fr, hh + fr, -dp), pt(hw + fr, hh + fr, -dp), pt(hw + fr, hh + fr, 0), pt(-hw - fr, hh + fr, 0), mixH(P.frame, "#ffffff", 0.15));
      var gy = H0(st.x, st.z) - st.cy;
      q(pt(-0.3, -hh - fr, -0.15), pt(0.3, -hh - fr, -0.15), pt(0.3, gy, -0.15), pt(-0.3, gy, -0.15), P.post);
      textured.push({ k: k, i: st.i, tl: pt(-hw, hh, 0.02), tr: pt(hw, hh, 0.02), br: pt(hw, -hh, 0.02), bl: pt(-hw, -hh, 0.02), tex: null });
    });
    textured.forEach(function (tq) {
      var b = B[tq.i], img = el("bi" + tq.i), fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
      var go = function () { try { tq.tex = texPaint(img, fx, fy, bw / bh); draw(clock.t); } catch (e) { /* stays a blank board */ } };
      if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
    });
    // the frame buffer: drawn small, scaled up with hard pixels
    var cv = document.createElement("canvas"); cv.width = L.lw; cv.height = L.lh;
    Object.assign(cv.style, { position: "absolute", left: 0, top: 0, width: px(W), height: px(H), imageRendering: "pixelated", zIndex: 1 });
    host.appendChild(cv); var ctx = cv.getContext("2d");
    cv.setAttribute("data-why", "a frame buffer a quarter of the width, scaled up with hard pixels: the low resolution of the era");
    var skyG = ctx.createLinearGradient(0, 0, 0, L.lh * 0.7); skyG.addColorStop(0, P.skyTop); skyG.addColorStop(1, P.fog);
    var fogC = rgb(P.fog), fogNear = dist * 1.6, fogFar = 62, cyPx = L.cy * L.lh;
    // camera at time t
    var holds = stations.map(function (st, k) { var i = st.i, t0 = k === 0 ? 0 : B[i].start, tN = stations[k + 1] ? B[stations[k + 1].i].start : lastAt; return { t0: t0, tN: tN }; });
    var FLY = 0.75;
    function pose(t) {
      var k = 0; for (var j = 0; j < holds.length; j++) if (t >= holds[j].t0 - (j ? FLY / 2 : 0)) k = j;
      var h = holds[k], st = stations[k]; if (!st) return { x: 0, y: 3, z: -10, tx: 0, ty: 2, tz: 0 };
      var p = clamp((t - h.t0) / Math.max(0.5, h.tN - h.t0), 0, 1), cur = orbit(st, p, dist, !st.photo);
      if (k > 0 && t < h.t0 + FLY / 2) { // second half of the flight in
        var prev = orbit(stations[k - 1], 1, dist, !stations[k - 1].photo), e = smooth((t - (h.t0 - FLY / 2)) / FLY), ps = lerpPose(prev, orbit(st, 0, dist, !st.photo), e); ps.y += Math.sin(e * Math.PI) * 2.2; return ps;
      }
      if (stations[k + 1] && t > h.tN - FLY / 2) { var nx2 = orbit(stations[k + 1], 0, dist, !stations[k + 1].photo), e2 = smooth((t - (h.tN - FLY / 2)) / FLY), ps2 = lerpPose(cur, nx2, e2); ps2.y += Math.sin(e2 * Math.PI) * 2.2; return ps2; }
      return cur;
    }
    function draw(t) {
      var c = pose(t), fw = [c.tx - c.x, c.ty - c.y, c.tz - c.z], fl = Math.hypot(fw[0], fw[1], fw[2]); fw = fw.map(function (v) { return v / fl; });
      var rt = [fw[2], 0, -fw[0]], rl = Math.hypot(rt[0], rt[2]) || 1; rt = [rt[0] / rl, 0, rt[2] / rl];
      var up = [fw[1] * rt[2] - fw[2] * rt[1], fw[2] * rt[0] - fw[0] * rt[2], fw[0] * rt[1] - fw[1] * rt[0]];
      var cam = function (v) { var dx = v[0] - c.x, dy = v[1] - c.y, dz = v[2] - c.z; return [dx * rt[0] + dy * rt[1] + dz * rt[2], dx * up[0] + dy * up[1] + dz * up[2], dx * fw[0] + dy * fw[1] + dz * fw[2]]; };
      var proj = function (q) { return [snap(L.lw / 2 + (q[0] * f) / q[2]), snap(cyPx - (q[1] * f) / q[2])]; };
      ctx.fillStyle = skyG; ctx.fillRect(0, 0, L.lw, L.lh);
      var list = [], NEAR = 0.4;
      for (var j = 0; j < tris.length; j++) {
        var T = tris[j], a = cam(T.v[0]), b = cam(T.v[1]), d = cam(T.v[2]), zMax = Math.max(a[2], b[2], d[2]);
        if (zMax < NEAR || Math.min(a[2], b[2], d[2]) > fogFar) continue;
        var poly = [a, b, d];
        if (Math.min(a[2], b[2], d[2]) < NEAR) { // clip against the near plane
          var out = []; for (var m = 0; m < 3; m++) { var P1 = poly[m], P2 = poly[(m + 1) % 3]; if (P1[2] >= NEAR) out.push(P1); if ((P1[2] >= NEAR) !== (P2[2] >= NEAR)) { var s = (NEAR - P1[2]) / (P2[2] - P1[2]); out.push([P1[0] + (P2[0] - P1[0]) * s, P1[1] + (P2[1] - P1[1]) * s, NEAR]); } } poly = out;
        }
        var e1 = [T.v[1][0] - T.v[0][0], T.v[1][1] - T.v[0][1], T.v[1][2] - T.v[0][2]], e2 = [T.v[2][0] - T.v[0][0], T.v[2][1] - T.v[0][1], T.v[2][2] - T.v[0][2]];
        var nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
        var lit = 0.55 + 0.5 * Math.abs((nrm[0] * light[0] + nrm[1] * light[1] + nrm[2] * light[2]) / nl);
        var zAvg = (a[2] + b[2] + d[2]) / 3, fg = clamp((zAvg - fogNear) / (fogFar - fogNear), 0, 1);
        var col = [0, 1, 2].map(function (q) { return Math.round(T.c[q] * lit * (1 - fg) + fogC[q] * fg); });
        list.push({ z: zAvg, poly: poly.map(proj), col: "rgb(" + col.join(",") + ")" });
      }
      textured.forEach(function (tq) {
        if (!tq.tex) return; var A = cam(tq.tl), Bq = cam(tq.tr), C = cam(tq.br), D = cam(tq.bl);
        if (Math.min(A[2], Bq[2], C[2], D[2]) < NEAR) return;
        var zAvg = (A[2] + Bq[2] + C[2] + D[2]) / 4 - 0.05;
        list.push({ z: zAvg, tex: tq.tex, q: [proj(A), proj(Bq), proj(C), proj(D)], fg: clamp((zAvg - fogNear) / (fogFar - fogNear), 0, 1) });
      });
      list.sort(function (p, q) { return q.z - p.z; }); // painter's order by average depth, as the era did
      for (var r = 0; r < list.length; r++) {
        var it = list[r];
        if (it.tex) { var tw = it.tex.width, th = it.tex.height; affine(it.tex, it.q[0], it.q[1], it.q[3], [0, 0], [tw, 0], [0, th]); affine(it.tex, it.q[2], it.q[3], it.q[1], [tw, th], [0, th], [tw, 0]); continue; }
        ctx.beginPath(); ctx.moveTo(it.poly[0][0], it.poly[0][1]); for (var v = 1; v < it.poly.length; v++) ctx.lineTo(it.poly[v][0], it.poly[v][1]); ctx.closePath();
        ctx.fillStyle = it.col; ctx.strokeStyle = it.col; ctx.lineWidth = 0.6; ctx.fill(); ctx.stroke();
      }
      // 15-bit colour with an ordered dither, as the era's frame buffer
      var im = ctx.getImageData(0, 0, L.lw, L.lh), dd = im.data;
      for (var yy = 0; yy < L.lh; yy++) for (var xx = 0; xx < L.lw; xx++) { var ii = (yy * L.lw + xx) * 4, bq = bayer(xx, yy); dd[ii] = quant(dd[ii], bq); dd[ii + 1] = quant(dd[ii + 1], bq); dd[ii + 2] = quant(dd[ii + 2], bq); }
      ctx.putImageData(im, 0, 0);
    }
    /** One textured triangle mapped affinely (screen points p0..p2 ← texture points t0..t2): the picture bends at the diagonal. */
    function affine(tex, p0, p1, p2, t0, t1, t2) {
      var ux = t1[0] - t0[0], uy = t1[1] - t0[1], vx = t2[0] - t0[0], vy = t2[1] - t0[1], det = ux * vy - vx * uy; if (!det) return;
      var ax = p1[0] - p0[0], ay = p1[1] - p0[1], bx = p2[0] - p0[0], by = p2[1] - p0[1];
      var m11 = (ax * vy - bx * uy) / det, m12 = (ay * vy - by * uy) / det, m21 = (bx * ux - ax * vx) / det, m22 = (by * ux - ay * vx) / det;
      var e = p0[0] - m11 * t0[0] - m21 * t0[1], f2 = p0[1] - m12 * t0[0] - m22 * t0[1];
      var cxm = (p0[0] + p1[0] + p2[0]) / 3, cym = (p0[1] + p1[1] + p2[1]) / 3, grow = function (p) { return [p[0] + (p[0] - cxm) * 0.04, p[1] + (p[1] - cym) * 0.04]; };
      var g0 = grow(p0), g1 = grow(p1), g2 = grow(p2);
      ctx.save(); ctx.beginPath(); ctx.moveTo(g0[0], g0[1]); ctx.lineTo(g1[0], g1[1]); ctx.lineTo(g2[0], g2[1]); ctx.closePath(); ctx.clip();
      ctx.setTransform(m11, m12, m21, m22, e, f2); ctx.imageSmoothingEnabled = false; ctx.drawImage(tex, 0, 0); ctx.restore();
    }
    var clock = { t: 0 };
    tl.fromTo(clock, { t: 0 }, { t: lastAt, duration: lastAt, ease: "none", immediateRender: true, onUpdate: function () { draw(clock.t); } }, 0);
    draw(0);
    // words: a bevelled menu panel at full resolution; the kicker on a tab with a blinking cursor
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), t0 = k === 0 ? 0 : b.start, tNext = shown[k + 1] !== undefined ? B[shown[k + 1]].start : null;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "", kick = typeof b.kicker === "string" ? b.kicker.trim() : "";
      var wl = div(host, { left: 0, top: 0, width: px(W), height: px(H), zIndex: 8, visibility: k === 0 ? "visible" : "hidden" });
      var wr = photo ? L.box : L.textBox, kb = null, pan = null;
      if (kick) {
        kb = div(wl, { left: px(L.kick.x), top: px(L.kick.y), height: px(L.kick.h), padding: "0 " + px(2.2 * u), display: "flex", alignItems: "center", gap: px(1.4 * u), color: P.kick, background: P.panelBot, border: px(0.45 * u) + " solid " + P.rim, borderBottom: "none", borderRadius: px(0.8 * u) + " " + px(0.8 * u) + " 0 0", fontSize: px(Math.max(30, Math.min(L.kick.h * 0.62, 3.4 * u))) }, "ps1kick");
        var cur = document.createElement("span"); cur.textContent = "\u25B6"; cur.style.fontSize = "0.8em"; kb.appendChild(cur); kb.appendChild(document.createTextNode(kick));
        for (var bt = t0 + 0.4; bt < (tNext != null ? tNext : lastAt) - 0.3; bt += 0.5) tl.set(cur, { opacity: Math.round((bt - t0) / 0.5) % 2 ? 0 : 1 }, bt);
      }
      if (line) {
        pan = div(wl, { left: px(wr.x), top: px(wr.y), width: px(wr.w), minHeight: px(Math.min(wr.h, 10 * u)), boxSizing: "border-box", padding: px(2 * u) + " " + px(2.6 * u), background: "linear-gradient(180deg, " + P.panelTop + ", " + P.panelBot + ")", border: px(0.55 * u) + " solid " + P.rim, outline: px(0.4 * u) + " solid #05071a", borderRadius: px(1 * u), boxShadow: "inset 0 0 0 " + px(0.35 * u) + " rgba(255,255,255,0.18)", display: "flex", alignItems: "center", transformOrigin: "50% 50%" });
        pan.setAttribute("data-why", "the line on a bevelled menu panel drawn at full resolution, so it reads crisply over the low-res world");
        var tx = div(pan, { position: "relative", color: P.words, textShadow: px(0.32 * u) + " " + px(0.32 * u) + " 0 #05071a" }, "ps1line");
        var fs = (photo ? (L.tall ? 6.6 : 5.6) : (L.tall ? 8.2 : 7)) * u; tx.style.fontSize = px(fs);
        line.split(/(\*[^*]+\*)/).forEach(function (seg) { if (!seg) return; if (/^\*[^*]+\*$/.test(seg)) { var s2 = document.createElement("span"); s2.textContent = seg.slice(1, -1); Object.assign(s2.style, { color: P.emph, whiteSpace: "nowrap" }); tx.appendChild(s2); } else tx.appendChild(document.createTextNode(seg)); });
        for (var t3 = 0; t3 < 18 && (pan.offsetHeight > wr.h || tx.scrollWidth > wr.w - 5 * u) && fs > 3.2 * u; t3++) { fs *= 0.92; tx.style.fontSize = px(fs); }
      }
      // the panel opens like a menu window (scaleY on four steps), closes before the flight
      [pan, kb].forEach(function (w, j) {
        if (!w) return;
        if (k > 0) { tl.fromTo(w, { scaleY: 0.05, opacity: 1 }, { scaleY: 1, duration: 0.2, ease: "steps(4)", immediateRender: false }, t0 + 0.12 + j * 0.06); tl.set(w, { scaleY: 0.05 }, t0 - 0.05); }
        if (tNext != null) tl.to(w, { scaleY: 0.05, opacity: 0, duration: 0.16, ease: "steps(3)", immediateRender: false }, tNext - 0.42);
      });
      if (k > 0) tl.set(wl, { visibility: "visible" }, t0 - 0.05);
      tl.set(wl, { visibility: "hidden" }, tNext != null ? tNext : lastAt);
    });
  }

  G.PulsePs1 = { build: build, palette: palette, layout: layout, snap: snap, bayer: bayer, quant: quant, orbit: orbit, heightAt: heightAt };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePs1;
})(typeof window !== "undefined" ? window : globalThis);
