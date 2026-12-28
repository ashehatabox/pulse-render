/*
 * Pulse Look part "poster" (Video styles plan §3, Look 10 "Neobrutalist poster": 4 px borders, hard shadows, candy
 * planes, giant numerals; visual rules read from the blockframe / broadside / coral frame presets of HyperFrames,
 * Apache-2.0, ideas only: no preset file or wording copied).
 *
 * data.lookWorld = "poster" (set by a Look's `world: "poster"`, e.g. look.neobrutalist-poster). The whole video plays in
 * #fx (z 6) over the usual pictures, as one poster per beat on an off-white sheet with a faint dot grid. Every atom has
 * a thick border in the brand's darkest tone and a hard offset shadow of the same tone (no blur, no gradient, square
 * corners): a tilted candy plane (tints of the brand's accent and ground, in turn), the photo in a bordered card, the
 * line in UPPERCASE in a white bordered card, the kicker in a tilted label pill, a ten-point star sticker, and a GIANT
 * outlined numeral (the beat's number in the video, or the owner's beat.count) behind it all. Motion is a stamp: each
 * atom drops in from its own shadow (offset +shadow, then onto its place with a small back.out), one after another
 * 0.065 s apart; the star turns slowly. Between posters a diagonal-stripe block slams across the frame and the cut
 * happens behind it (0.34 s). Frame 0 is the first poster finished. Words: only the owner's. Deterministic: no clock, no unseeded
 * randomness.
 */
(function (G) {
  "use strict";

  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var mix = function (a, b, t) { var x = rgb(a), y = rgb(b); return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")"; };
  var lum = function (h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

  /** Brand-tinted palette: line = the brand's darkest colour pushed toward black, paper, and three candy tints. Pure. */
  function palette(brand) {
    var g = hexOk(brand && brand.ground, "#222222"), k = hexOk(brand && brand.ink, "#ffffff"), a = hexOk(brand && brand.accent, "#f7cb46");
    var dark = lum(g) <= lum(k) ? g : k, light = dark === g ? k : g;
    return {
      line: mix(dark, "#000000", 0.55),
      paper: mix(light, "#ffffff", 0.55),
      card: "#ffffff",
      candy: [mix(a, "#ffffff", 0.18), mix(a, "#ffffff", 0.72), mix(a, "#ffffff", 0.46)],
      accent: a,
    };
  }

  /** Ten-point star polygon (CSS clip-path, percentages). Pure (tests). */
  function star(points, inner) {
    points = points || 10; inner = inner || 0.72;
    var out = [];
    for (var k = 0; k < points * 2; k++) {
      var a = -Math.PI / 2 + (k * Math.PI) / points, r = k % 2 ? inner : 1;
      out.push((50 + Math.cos(a) * 50 * r).toFixed(1) + "% " + (50 + Math.sin(a) * 50 * r).toFixed(1) + "%");
    }
    return "polygon(" + out.join(", ") + ")";
  }

  /** Layout boxes for one poster. On 9:16 everything sits in the 288–1248 px band. Pure (tests). */
  function layout(W, H, photo) {
    var u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (W >= H * 1.2) {
      return photo
        ? { pill: { x: 6 * u, y: 0.12 * H }, type: { x: 6 * u, y: 0.24 * H, w: 0.46 * W, h: 0.5 * H }, win: { x: 0.56 * W, y: 0.14 * H, w: 0.36 * W, h: 0.66 * H }, plane: { x: 0.5 * W, y: 0.08 * H, w: 0.46 * W, h: 0.8 * H }, num: { x: 0.03 * W, y: 0.86 * H }, star: { x: 0.86 * W, y: 0.7 * H } }
        : { pill: { x: 0.2 * W, y: 0.16 * H }, type: { x: 0.2 * W, y: 0.28 * H, w: 0.6 * W, h: 0.5 * H }, win: null, plane: { x: 0.14 * W, y: 0.12 * H, w: 0.72 * W, h: 0.76 * H }, num: { x: 0.66 * W, y: 0.46 * H }, star: { x: 0.8 * W, y: 0.08 * H } };
    }
    if (wide) {
      return photo
        ? { pill: { x: 7 * u, y: 0.09 * H }, type: { x: 7 * u, y: 0.1 * H, w: 0.86 * W, h: 0.27 * H }, win: { x: 0.18 * W, y: 0.46 * H, w: 0.7 * W, h: 0.45 * H }, plane: { x: 0.08 * W, y: 0.42 * H, w: 0.86 * W, h: 0.53 * H }, num: { x: 2 * u, y: 0.8 * H }, star: { x: 0.8 * W, y: 0.36 * H } }
        : { pill: { x: 9 * u, y: 0.16 * H }, type: { x: 9 * u, y: 0.26 * H, w: 0.82 * W, h: 0.5 * H }, win: null, plane: { x: 0.06 * W, y: 0.12 * H, w: 0.88 * W, h: 0.74 * H }, num: { x: 0.6 * W, y: 0.52 * H }, star: { x: 0.78 * W, y: 0.06 * H } };
    }
    return photo
      ? { pill: { x: 8 * u, y: 0.165 * H }, type: { x: 8 * u, y: 0.18 * H, w: W - 16 * u, h: 0.17 * H }, win: { x: 10 * u, y: 0.385 * H, w: W - 20 * u, h: 0.245 * H }, plane: { x: 4 * u, y: 0.37 * H, w: W - 8 * u, h: 0.275 * H }, num: { x: 3 * u, y: 0.6 * H }, star: { x: 0.76 * W, y: 0.345 * H } }
      : { pill: { x: 8 * u, y: 0.2 * H }, type: { x: 8 * u, y: 0.25 * H, w: W - 16 * u, h: 0.3 * H }, win: null, plane: { x: 5 * u, y: 0.17 * H, w: W - 10 * u, h: 0.44 * H }, num: { x: 0.4 * W, y: 0.46 * H }, star: { x: 0.72 * W, y: 0.13 * H } };
  }

  /** The line split into upper-case rows of at most `max` characters. Pure (tests). */
  // Audit 33: a long statement (12 words) kept only its first five rows of nine letters and dropped "the crumb is still
  // setting"; the rows now widen until the whole line fits in five (the card's type shrinks to the longest row).
  function rows(text, max) {
    var words = String(text || "").replace(/\*([^*]+)\*/g, function (m, g) { return g.split(/\s+/).map(function (w) { return "*" + w + "*"; }).join(" "); }).split(/\s+/).filter(Boolean).slice(0, 24);
    var split = function (mx) {
      var out = [], cur = "";
      words.forEach(function (w) {
        var plain = w.replace(/\*/g, "");
        if (cur && (cur.replace(/\*/g, "") + " " + plain).length > mx) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
      });
      if (cur) out.push(cur);
      return out;
    };
    var out = split(max);
    for (var mx = max + 2; out.length > 5 && mx <= max * 3; mx += 2) out = split(mx);
    return out;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100, side = W >= H * 1.2, wide = W >= H * 0.9;
    var P = palette(S.brand || {});
    var BW = Math.max(4, 0.95 * u), SH = 1.6 * u; // border and shadow, coupled like the preset (4 ↔ 8 at 1080)
    var host = document.createElement("div");
    host.className = "posterfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", backgroundColor: P.paper });
    host.style.backgroundImage = "radial-gradient(circle, rgba(0,0,0,0.13) " + px(0.28 * u) + ", transparent " + px(0.32 * u) + ")";
    host.style.backgroundSize = px(4 * u) + " " + px(4 * u);
    el("fx").appendChild(host);
    var atom = function (x, y, w, h, bg, rot) {
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: px(x), top: px(y), width: w ? px(w) : "auto", height: h ? px(h) : "auto", background: bg, border: px(BW) + " solid " + P.line, boxShadow: px(SH) + " " + px(SH) + " 0 " + P.line, transform: rot ? "rotate(" + rot + "deg)" : "", boxSizing: "border-box" });
      return d;
    };
    var isPhoto = function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG" && o.recipeOf(B[i], i) !== "statement"); };
    var shown = [];
    B.forEach(function (b, i) {
      if (!b || i === o.endIdx || b.visual === "end") return;
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (!isPhoto(i) && !line) return;
      shown.push(i);
    });
    shown.forEach(function (i, k) {
      var b = B[i], photo = isPhoto(i), L = layout(W, H, photo);
      var sc = document.createElement("div");
      sc.className = "pbscene";
      Object.assign(sc.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 10 + k, opacity: k === 0 ? 1 : 0 });
      host.appendChild(sc);
      var atoms = [];
      // Giant outlined numeral behind everything.
      var n = (Number.isFinite(b.count) ? String(b.count) : String(k + 1)).padStart(2, "0");
      var num = document.createElement("div");
      num.className = "pbnum";
      num.textContent = n;
      var nfs = (side ? 34 : wide ? 34 : 44) * u * (n.length > 2 ? 2 / n.length : 1);
      if (photo) nfs = (side ? 20 : 24) * u * (n.length > 2 ? 2 / n.length : 1);
      else nfs = (wide ? 22 : 18) * u * (n.length > 2 ? 2 / n.length : 1);
      Object.assign(num.style, { position: "absolute", left: px(photo ? L.num.x : L.plane.x + 4 * u), top: px(photo ? L.num.y - nfs * 0.5 : L.plane.y + L.plane.h - nfs * 1.02), fontSize: px(nfs), color: photo ? P.card : "transparent", WebkitTextStroke: px(BW) + " " + P.line, textShadow: photo ? px(SH) + " " + px(SH) + " 0 " + P.line : "none", lineHeight: 1, zIndex: photo ? 5 : 0 });
      sc.appendChild(num);
      if (!photo) atoms.push(num);
      var tilt = k % 2 ? 1.6 : -1.6;
      var plane = atom(L.plane.x, L.plane.y, L.plane.w, L.plane.h, P.candy[k % 3], tilt);
      sc.appendChild(plane);
      atoms.push(plane);
      if (!photo) sc.appendChild(num); // statements: the outlined numeral sits on the plane, behind the word card
      if (photo && L.win) {
        var win = atom(L.win.x, L.win.y, L.win.w, L.win.h, P.card, -tilt * 0.6);
        win.style.overflow = "hidden";
        var fx = Number.isFinite(b.focusX) ? b.focusX : 0.5, fy = Number.isFinite(b.focusY) ? b.focusY : 0.5;
        var pic = document.createElement("div");
        Object.assign(pic.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + el("bi" + i).getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%", transformOrigin: (fx * 100).toFixed(1) + "% " + (fy * 100).toFixed(1) + "%" });
        if (o.paint) o.paint(pic);
        win.appendChild(pic);
        sc.appendChild(win);
        atoms.push(win);
        sc.appendChild(num);
        atoms.push(num);
        var tEndP = shown[k + 1] !== undefined ? B[shown[k + 1]].start : b.start + b.seconds;
        gsap.set(pic, { scale: 1.08 });
        tl.to(pic, { scale: 1, duration: Math.max(0.6, tEndP - (k ? b.start : 0)), ease: "sine.out" }, k ? b.start : 0);
      }
      // The line: upper case in a white bordered card.
      var line = typeof b.onScreen === "string" ? b.onScreen.trim() : "";
      if (line) {
        var maxc = photo ? (side ? 12 : 13) : (side ? 14 : 9);
        var rs = rows(line, maxc), longest = 1;
        rs.forEach(function (r) { longest = Math.max(longest, r.replace(/\*/g, "").length); });
        var cap = (photo ? (side ? 7.5 : wide ? 7.2 : 9.4) : (side ? 10 : wide ? 14 : 15)) * u;
        var pad = 2.4 * u;
        var fs = Math.min(cap, (L.type.w - 2 * pad - 2 * BW) / (longest * 0.66), (L.type.h - 2 * pad) / (rs.length * 1.02));
        fs = Math.max(4.5 * u, fs);
        var card = atom(L.type.x, L.type.y, 0, 0, P.card, photo ? 0 : -tilt * 0.4);
        Object.assign(card.style, { padding: px(pad) + " " + px(pad * 1.1), maxWidth: px(L.type.w) });
        card.className = "pbcard";
        rs.forEach(function (r) {
          var row = document.createElement("div");
          row.className = "pbrow";
          r.split(" ").forEach(function (w, j) {
            if (j) row.appendChild(document.createTextNode(" "));
            var e = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
            if (e) { var s = document.createElement("em"); s.textContent = e[1]; s.style.background = P.accent; s.style.padding = "0 0.08em"; row.appendChild(s); if (e[2]) row.appendChild(document.createTextNode(e[2])); }
            else row.appendChild(document.createTextNode(w));
          });
          card.appendChild(row);
        });
        card.style.fontSize = px(fs);
        card.style.color = P.line;
        sc.appendChild(card);
        if (!photo) {
          var th = card.offsetHeight;
          card.style.top = px(L.type.y + Math.max(0, (L.type.h - th) / 2));
          // Audit 26: the outlined numeral stood behind a tall card and showed only as a sliver. It now gets its own
          // room under the card on the plane (the card moves up to make it), smaller if it must, never hidden behind.
          var pb = L.plane.y + L.plane.h, room = pb - (parseFloat(card.style.top) + th) - 1.5 * u;
          if (room < nfs * 0.8) { card.style.top = px(Math.max(L.plane.y + 2 * u, L.pill.y + 3.5 * u, L.type.y - 0.06 * H)); room = pb - (parseFloat(card.style.top) + th) - 1.5 * u; }
          var nf2 = Math.min(nfs, room / 0.82);
          if (nf2 < 7 * u) num.style.display = "none";
          else Object.assign(num.style, { fontSize: px(nf2), top: px(pb - nf2 * 0.98) });
        }
        atoms.push(card);
      }
      var kick = typeof b.kicker === "string" && b.kicker.trim() ? b.kicker.trim() : "";
      if (kick) {
        var pill = atom(L.pill.x, L.pill.y - 2.6 * u, 0, 0, P.candy[(k + 1) % 3], -3.5);
        pill.className = "pbpill";
        pill.textContent = kick;
        Object.assign(pill.style, { borderRadius: "999px", padding: px(0.6 * u) + " " + px(2.4 * u), fontSize: px((wide ? 2.8 : 3.4) * u), color: P.line, boxShadow: px(SH * 0.55) + " " + px(SH * 0.55) + " 0 " + P.line, borderWidth: px(BW * 0.8) });
        sc.appendChild(pill);
        atoms.push(pill);
      }
      // Star sticker (two stacked polygons make its border).
      var ss = (wide ? 13 : 15) * u;
      var st = document.createElement("div");
      Object.assign(st.style, { position: "absolute", left: px(L.star.x), top: px(L.star.y), width: px(ss), height: px(ss) });
      var s1 = document.createElement("div"), s2 = document.createElement("div");
      Object.assign(s1.style, { position: "absolute", inset: 0, background: P.line, clipPath: star(10, 0.7) });
      Object.assign(s2.style, { position: "absolute", left: px(BW * 1.3), top: px(BW * 1.3), right: px(BW * 1.3), bottom: px(BW * 1.3), background: P.accent, clipPath: star(10, 0.7) });
      st.appendChild(s1); st.appendChild(s2);
      sc.appendChild(st);
      atoms.push(st);
      var tIn = k === 0 ? 0 : b.start;
      var nx = shown[k + 1];
      var tOut = nx !== undefined ? B[nx].start : null;
      var tEnd = tOut !== null ? tOut : b.start + b.seconds;
      tl.to(st, { rotation: 40, duration: Math.max(0.6, tEnd - tIn), ease: "none" }, tIn);
      if (k > 0) {
        tl.set(sc, { opacity: 1 }, tIn);
        // Stamp: each atom drops from its own shadow onto its place, one after another.
        atoms.forEach(function (a, j) {
          gsap.set(a, { opacity: 0, x: SH * 1.4, y: SH * 1.4, scale: 1.04 });
          tl.to(a, { opacity: 1, duration: 0.05, ease: "none" }, tIn + 0.02 + j * 0.065);
          tl.to(a, { x: 0, y: 0, scale: 1, duration: 0.28, ease: "back.out(1.6)" }, tIn + 0.02 + j * 0.065);
        });
      }
      if (tOut !== null) {
        tl.set(sc, { opacity: 0 }, tOut);
        // Stripe block slam: a diagonal-stripe band crosses the frame, the cut happens behind it.
        var band = document.createElement("div");
        var bw = W * 0.7;
        Object.assign(band.style, { position: "absolute", left: 0, top: px(-0.1 * H), width: px(bw), height: px(H * 1.2), zIndex: 900, borderLeft: px(BW) + " solid " + P.line, borderRight: px(BW) + " solid " + P.line, backgroundImage: "repeating-linear-gradient(45deg, " + P.line + " 0 " + px(3 * u) + ", " + P.candy[(k + 1) % 3] + " " + px(3 * u) + " " + px(6 * u) + ")", transform: "skewX(-8deg)" });
        host.appendChild(band);
        gsap.set(band, { x: -bw - W * 0.15 });
        tl.to(band, { x: W * 0.15, duration: 0.17, ease: "power3.in" }, tOut - 0.17);
        tl.to(band, { x: W + bw * 0.2, duration: 0.2, ease: "power3.out" }, tOut);
        tl.set(band, { opacity: 0 }, tOut + 0.21);
      }
    });
  }

  G.PulsePoster = { build: build, palette: palette, star: star, layout: layout, rows: rows };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulsePoster;
})(typeof window !== "undefined" ? window : globalThis);
