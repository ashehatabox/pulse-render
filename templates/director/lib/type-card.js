/*
 * Pulse Look part "type card" (Video styles plan §3, Look 1 "Kinetic type": text is the hero, photos as inserts).
 *
 * data.typeCard = "slam" (set by a Look's `type: "slam"`, e.g. kinetic-type). Every beat's line (b.onScreen) becomes a
 * big centred word stack instead of the usual kicker + headline card: one to three words a line, sized at build to fill
 * the safe width (12–22 units, capped by the safe band's height), each word slammed in on its own (scale 1.5 → 1,
 * 0.26 s, 0.11 s apart), the *emphasis* word on an accent block. On a photo beat a brand-ground plane (55%) comes up
 * with the first word, so the photo reads as a short insert behind the type; on a statement beat the words land on the
 * ground at once (no empty opening). Frame 0 is already finished (the thumbnail). Words: only the owner's line.
 * Deterministic: no clock, no Math.random; every move is a tween on the main timeline.
 */
(function (G) {
  "use strict";

  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };

  /** The line split into display lines: an emphasis word stands alone, other words pack up to `max` characters. Pure (tests). */
  function lines(text, max, maxRows) {
    max = max || 11;
    maxRows = maxRows || 4;
    var words = String(text || "").split(/\s+/).filter(Boolean).slice(0, 24);
    var len = function (ws) { return ws.reduce(function (n, w) { return n + w.replace(/\*/g, "").length; }, 0) + Math.max(0, ws.length - 1); };
    var pack = function (mx) {
      var out = [], cur = [];
      words.forEach(function (w) {
        var em = /^\*.+\*[.,!?;:]*$/.test(w);
        if (em) { if (cur.length) out.push(cur); out.push([w]); cur = []; return; }
        if (cur.length && (len(cur.concat([w])) > mx || cur.length >= 3)) { out.push(cur); cur = []; }
        cur.push(w);
      });
      if (cur.length) out.push(cur);
      return out;
    };
    // Audit 33: past maxRows the rest was merged into the last row, so "RUNNING FOR MONTHS" became one long row and the
    // whole card shrank to fit it; the rows now widen a little first, and only then is the rest merged.
    var out = pack(max);
    for (var mx = max + 1; out.length > maxRows && mx <= max + 14; mx++) out = pack(mx);
    while (out.length > maxRows) { var a = out.pop(); out[out.length - 1] = out[out.length - 1].concat(a); }
    return out;
  }

  /** Which beats get a type card: every beat with a line except the end card. Pure (tests). */
  function owned(beats, endIdx) {
    var out = [];
    (beats || []).forEach(function (b, i) { if (i !== endIdx && b && typeof b.onScreen === "string" && b.onScreen.trim()) out.push(i); });
    return out;
  }

  function build(o) {
    var tl = o.tl, gsap = o.gsap, S = o.S, B = o.B, el = o.el;
    var W = S.width, H = S.height, u = Math.min(W, H) / 100;
    var wide = W >= H * 0.9;
    var cards = el("cards");
    if (!cards) return;
    var maxW = W - 16 * u;
    var maxH = wide ? 0.6 * H : (1248 - 288) / 1920 * H * 0.86;
    var centre = wide ? 0.5 * H : 0.42 * H;
    owned(B, o.endIdx).forEach(function (i) {
      var b = B[i];
      var photo = !!(b.media && o.recipeOf(b, i) !== "statement");
      var plane = null;
      if (photo) {
        plane = document.createElement("div");
        plane.className = "tcplane";
        cards.appendChild(plane);
        gsap.set(plane, { opacity: 0 });
      }
      var box = document.createElement("div");
      box.className = "tcbox";
      // Audit 26: past four rows the rest was merged into the last one, so a long line ("IS THE USUAL CAUSE") ran off
      // a 9:16 frame at the 12-unit floor. The card now tries 4, 5 and 6 rows and keeps the one with the biggest type
      // that fits both the safe width and the band; below the floor only if nothing fits (never off the frame).
      var base = 10 * u, ls, fs, best = null;
      var make = function (mr) {
        box.innerHTML = "";
        var L2 = lines(b.onScreen, wide ? 10 : 8, mr);
        var R2 = L2.map(function (ws) {
          var row = document.createElement("div");
          row.className = "tcrow";
          ws.forEach(function (w, k) {
            var m = /^\*(.+)\*([.,!?;:]*)$/.exec(w);
            var s = document.createElement("span");
            s.className = "tcw" + (m ? " tcem" : "");
            s.textContent = m ? m[1] + m[2] : w;
            if (k) row.appendChild(document.createTextNode(" "));
            row.appendChild(s);
          });
          box.appendChild(row);
          return row;
        });
        if (!box.parentNode) cards.appendChild(box);
        box.style.fontSize = base + "px";
        var widest = 1;
        R2.forEach(function (r) { widest = Math.max(widest, r.scrollWidth); });
        return { ls: L2, fit: Math.min(base * maxW / widest, maxH / L2.length) };
      };
      for (var mr = 4; mr <= 8; mr++) {
        var c = make(mr);
        if (!best || c.fit > best.fit + 0.5) best = { mr: mr, fit: c.fit, ls: c.ls };
        if (c.fit >= 12 * u) break;
      }
      if (best.ls.length !== make(best.mr).ls.length) make(best.mr);
      ls = best.ls;
      // Audit 33: below an 8-unit fit the type was held at 8 units and a long statement ran off the frame; it now always
      // fits (the card tries up to 8 rows first).
      fs = Math.min(22 * u, best.fit);
      box.style.fontSize = fs.toFixed(1) + "px";
      var hgt = box.offsetHeight;
      box.style.top = (centre - hgt / 2).toFixed(1) + "px";
      var words = box.querySelectorAll(".tcw");
      var n = words.length;
      var tIn = i === 0 ? 0 : b.start + (photo ? 0.12 : 0.05);
      // Out before the next picture starts its dissolve (pictures come up 0.6 s before their beat); 0.4 s before a card.
      var nx = B[i + 1];
      var nextPic = !!(nx && i + 1 !== o.endIdx && nx.media && o.recipeOf(nx, i + 1) !== "statement");
      var tOut = b.start + b.seconds - (nextPic ? 0.8 : 0.42);
      if (i === 0) {
        tl.set(words, { opacity: 1, scale: 1, y: 0 }, 0);
        if (plane) tl.set(plane, { opacity: 0.55 }, 0);
        tl.fromTo(box, { scale: 1.04 }, { scale: 1, duration: Math.max(0.6, tOut - 0.2), ease: "power1.out" }, 0);
      } else {
        gsap.set(words, { opacity: 0, scale: 1.5, y: -u });
        if (plane) tl.to(plane, { opacity: 0.55, duration: 0.2, ease: "power2.out" }, tIn - 0.05);
        // E13 (lib/word-locks.js): with the worker's beat.locks each heard word slams in as it is said.
        var WL = G.PulseWordLocks;
        var LK = WL && (o.data || {}).wordLocks !== false ? WL.plan({ texts: Array.prototype.map.call(words, function (x) { return x.textContent; }), beat: b, w0: tIn, step: 0.11, last: tOut - 0.9 }) : null;
        tl.to(words, { opacity: 1, scale: 1, y: 0, duration: 0.26, ease: "power4.out", stagger: LK ? WL.stagger(LK, 0.11) : 0.11 }, tIn);
        var landed = LK ? LK.done + 0.26 : tIn + 0.11 * n + 0.26;
        // A small settle on the whole stack after the last word lands (the words stop as one).
        tl.fromTo(box, { scale: 1 }, { scale: 1.015, duration: Math.max(0.3, tOut - landed - 0.04), ease: "sine.inOut", immediateRender: false }, landed);
      }
      var outLen = 0.22;
      tl.to(words, { opacity: 0, y: -3 * u, duration: outLen, ease: "power2.in", stagger: 0.025 }, tOut);
      if (plane) tl.to(plane, { opacity: 0, duration: 0.26, ease: "power2.in" }, tOut + 0.05);
    });
  }

  G.PulseTypeCard = { build: build, lines: lines, owned: owned };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseTypeCard;
})(typeof window !== "undefined" ? window : globalThis);
