/*
 * Pulse template.list-panel (Video styles plan §6.4 "Style sweep" / §6.10 "grid wall and list-panel with end grid").
 *
 * data.pattern = "list-panel". A growing numbered list beside a media panel: one item per photo beat (b.item, the owner's
 * own words, ≤ 24 characters), the current item lit in the accent, the earlier ones dimmed, the beat's photo in a rounded
 * panel that the next photo slides up into; the beat right after the last item (when it is not the end card) gathers
 * every item into an end grid of numbered tiles. The style-sweep reels ("10 styles, one subject", a list that fills in
 * on the left, the clip on the right, ending on a grid of all of them), recreated as our own in the brand's colours.
 *
 * Options (data.listPanel, all optional):
 *   mode     "list" (default) — the growing list
 *            "card" — the info-card panel: instead of the list, one card per item with its order number, the item and
 *            the owner's note under it (b.itemNote, ≤ 70 characters) and a segmented bar that fills one segment per item
 *   numbers  true (default) — the numbers are only the order of the beats (01, 02, …), never a rank or a figure;
 *            false hides them (plain dots in the list, no big number on the card)
 *   grid     true (default) — the end grid on the beat after the last item; false skips it
 *
 * Needs 2–6 photo beats with b.item in a row from the first beat, each ≥ 1.8 s (≥ 2.4 s in card mode with a note).
 * Headlines (onScreen) sit above the panel as usual on 9:16; on square keep them to one short line. No stickers,
 * recipes or other whole-video patterns on these beats (the panel covers the pictures). Words: only the owner's items
 * and notes. Deterministic: no clock, no Math.random; every move is a tween on the main timeline.
 */
(function (G) {
  "use strict";

  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var hexOk = function (h, d) { return /^#[0-9a-f]{6}$/i.test(String(h || "")) ? h : d; };
  var px = function (v) { return v.toFixed(1) + "px"; };
  var mix = function (a, b, t) {
    var p = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    var x = p(a), y = p(b);
    return "rgb(" + x.map(function (v, k) { return Math.round(v + (y[k] - v) * t); }).join(", ") + ")";
  };

  /** Which beats the pattern uses: [{ i, item, note }], and the grid beat's index (or -1). Pure (tests). */
  function plan(beats, endIdx, endAt, opt, hasImage) {
    opt = opt || {};
    var card = opt.mode === "card";
    var items = [];
    for (var i = 0; i < beats.length && items.length < 6; i++) {
      var b = beats[i] || {};
      if (i === endIdx || b.start >= endAt) break;
      var item = typeof b.item === "string" ? b.item.trim() : "";
      if (!item || item.length > 24 || !hasImage(i)) break;
      var note = card && typeof b.itemNote === "string" ? b.itemNote.trim().slice(0, 70) : "";
      var need = card && note ? 2.4 : 1.8;
      if (!(b.seconds >= need)) break;
      items.push({ i: i, item: item, note: note });
    }
    if (items.length < 2) return null;
    var nx = items[items.length - 1].i + 1;
    var grid = opt.grid !== false && nx < beats.length && nx !== endIdx && beats[nx].start < endAt && beats[nx].seconds >= 2 ? nx : -1;
    return { items: items, grid: grid, card: card, numbers: opt.numbers !== false };
  }

  /** Frame layout in px for a W × H frame. Pure (tests). */
  function layout(W, H) {
    var u = Math.min(W, H) / 100;
    var wide = W >= H * 0.9;
    var top = wide ? 0.38 * H : 0.265 * H;
    var bot = wide ? 0.93 * H : 0.69 * H;
    var colL = wide ? 6 * u : 5.6 * u;
    var colW = wide ? 0.38 * W : 0.44 * W;
    var gap = wide ? 3 * u : 2.6 * u;
    var panL = colL + colW + gap;
    var panR = W - (wide ? 6 * u : 7 * u);
    var g = { u: u, wide: wide, top: top, bot: bot, colL: colL, colW: colW, panL: panL, panW: panR - panL, panH: bot - top };
    g.gridTop = top; g.gridBot = bot; g.gridL = colL; g.gridR = panR;
    return g;
  }

  /** Grid cells for n tiles inside the layout: [{x, y, w, h}]. Pure (tests). */
  function grid(n, g) {
    var cols = g.wide ? (n <= 4 ? 2 : 3) : 2;
    if (!g.wide && n <= 2) cols = 1;
    var rows = Math.ceil(n / cols);
    var gap = 2.4 * g.u;
    var aw = g.gridR - g.gridL, ah = g.gridBot - g.gridTop;
    var w = (aw - gap * (cols - 1)) / cols, h = (ah - gap * (rows - 1)) / rows;
    var out = [];
    for (var k = 0; k < n; k++) {
      var r = Math.floor(k / cols), c = k % cols;
      var inRow = Math.min(cols, n - r * cols);
      var off = ((cols - inRow) * (w + gap)) / 2;  // centre a short last row
      out.push({ x: g.gridL + off + c * (w + gap), y: g.gridTop + r * (h + gap), w: w, h: h });
    }
    return out;
  }

  var num = function (k) { return (k + 1 < 10 ? "0" : "") + (k + 1); };

  /** Builds the pattern on the main timeline. ctx = { tl, gsap, S, B, el, endIdx, endAt, data }. */
  function build(ctx) {
    var data = ctx.data, S = ctx.S, B = ctx.B, el = ctx.el, tl = ctx.tl, gsap = ctx.gsap;
    // the Look's picture world (stock grade + treatment) reaches the pattern's own copies of the photos
    var paint = typeof ctx.paint === "function" ? ctx.paint : function () {};
    if (data.pattern !== "list-panel") return null;
    var P = plan(B, ctx.endIdx, ctx.endAt, data.listPanel, function (i) { var m = el("bi" + i); return !!(m && m.tagName === "IMG"); });
    if (!P) return null;
    var W = S.width, H = S.height, g = layout(W, H), u = g.u;
    var gr = hexOk(S.brand.ground, "#33241b"), ink = hexOk(S.brand.ink, "#fbf6ec"), acc = hexOk(S.brand.accent, "#d99a4e");
    var n = P.items.length;
    var host = document.createElement("div");
    host.className = "listpanelfx";
    Object.assign(host.style, { position: "absolute", left: 0, top: 0, width: W + "px", height: H + "px", zIndex: 6, overflow: "hidden", background: gr });
    el("fx").appendChild(host);
    // A soft accent glow behind the panel so the ground isn't flat (static).
    var glow = document.createElement("div");
    Object.assign(glow.style, { position: "absolute", left: px(g.panL - 20 * u), top: px(g.top - 16 * u), width: px(g.panW + 40 * u), height: px(g.panH + 32 * u), background: "radial-gradient(closest-side, " + mix(acc, gr, 0.55) + ", rgba(0,0,0,0))", opacity: 0.55 });
    host.appendChild(glow);

    // The media panel: rounded, clipped by overflow; each photo is a cover-sized layer inside it.
    var pan = document.createElement("div");
    Object.assign(pan.style, { position: "absolute", left: px(g.panL), top: px(g.top), width: px(g.panW), height: px(g.panH), borderRadius: px(2.6 * u), overflow: "hidden", background: mix(gr, "#000000", 0.35), boxShadow: "0 " + px(1.4 * u) + " " + px(5 * u) + " rgba(0, 0, 0, 0.45)" });
    host.appendChild(pan);
    var photos = P.items.map(function (q, k) {
      var m = el("bi" + q.i);
      var fxk = Number.isFinite(B[q.i].focusX) ? B[q.i].focusX : 0.5, fyk = Number.isFinite(B[q.i].focusY) ? B[q.i].focusY : 0.5;
      var d = document.createElement("div");
      Object.assign(d.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", backgroundImage: 'url("' + m.getAttribute("src") + '")', backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: (fxk * 100).toFixed(1) + "% " + (fyk * 100).toFixed(1) + "%", zIndex: k + 1 });
      pan.appendChild(d);
      paint(d);
      gsap.set(d, { transformOrigin: (fxk * 100).toFixed(1) + "% " + (fyk * 100).toFixed(1) + "%" });
      return d;
    });
    // The big order number in the panel's corner (the order only).
    var badges = P.numbers && !P.card ? P.items.map(function (q, k) {
      var bd = document.createElement("div");
      bd.textContent = num(k);
      Object.assign(bd.style, { position: "absolute", left: px(2.4 * u), bottom: px(1.6 * u), zIndex: 20, fontFamily: "var(--head)", fontWeight: 700, fontSize: px((g.wide ? 8 : 9) * u), lineHeight: 1, color: ink, textShadow: "0 " + px(0.3 * u) + " " + px(2 * u) + " rgba(0, 0, 0, 0.6)", whiteSpace: "nowrap" });
      pan.appendChild(bd);
      gsap.set(bd, { opacity: 0 });
      return bd;
    }) : [];

    var col = document.createElement("div");
    Object.assign(col.style, { position: "absolute", left: px(g.colL), top: px(g.top), width: px(g.colW), height: px(g.panH) });
    host.appendChild(col);
    var rows = [], cards = [], segs = [];
    if (!P.card) {
      // The list: rows measured after appending, then fitted to the column with one font size for all.
      var fs = (g.wide ? 4.8 : 5) * u;
      var mkRows = function () {
        col.innerHTML = "";
        rows = P.items.map(function (q, k) {
          var r = document.createElement("div");
          Object.assign(r.style, { position: "absolute", left: 0, width: "100%", display: "flex", alignItems: "flex-start", gap: px(fs * 0.45) });
          var chip = document.createElement("div");
          var cs = fs * 1.5;
          Object.assign(chip.style, { position: "relative", flex: "0 0 " + px(cs), width: px(cs), height: px(cs), marginTop: px(-fs * 0.12) });
          var off = document.createElement("div"), on = document.createElement("div");
          [off, on].forEach(function (c2, z) {
            Object.assign(c2.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", borderRadius: "50%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--head)", fontWeight: 700, fontSize: px(fs * 0.62), lineHeight: 1 });
            if (z === 0) Object.assign(c2.style, { border: px(0.32 * u) + " solid " + ink, color: ink });
            else Object.assign(c2.style, { background: acc, color: gr });
            if (P.numbers) c2.textContent = String(k + 1);
            else { var dot = document.createElement("div"); Object.assign(dot.style, { width: px(cs * 0.28), height: px(cs * 0.28), borderRadius: "50%", background: z === 0 ? ink : gr }); c2.appendChild(dot); }
            chip.appendChild(c2);
          });
          var t = document.createElement("div");
          t.textContent = q.item;
          Object.assign(t.style, { flex: "1 1 auto", fontFamily: "var(--head)", fontWeight: 700, fontSize: px(fs), lineHeight: 1.12, color: ink, textWrap: "balance", overflowWrap: "anywhere" });
          r.appendChild(chip); r.appendChild(t);
          col.appendChild(r);
          return { r: r, off: off, on: on, t: t };
        });
        var y = 0, gapY = fs * 0.75;
        rows.forEach(function (q) { q.r.style.top = px(y); y += q.r.offsetHeight + gapY; });
        return y - gapY;
      };
      var used = mkRows();
      if (used > g.panH) { fs *= Math.max(0.6, g.panH / used); used = mkRows(); }
      // Centre the list block on the panel when it is short.
      var shift = Math.max(0, (g.panH - used) * 0.18);
      rows.forEach(function (q) { gsap.set(q.r, { opacity: 0, x: -3 * u, y: shift }); gsap.set(q.on, { opacity: 0 }); });
    } else {
      // The info-card panel: one card per item stacked in the same place, and a segmented bar under them.
      var cardBox = document.createElement("div");
      Object.assign(cardBox.style, { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", borderRadius: px(2.6 * u), background: mix(gr, ink, 0.08), boxShadow: "inset 0 0 0 " + px(0.25 * u) + " " + mix(gr, ink, 0.22) });
      col.appendChild(cardBox);
      var pad = 3.2 * u;
      cards = P.items.map(function (q, k) {
        var c = document.createElement("div");
        Object.assign(c.style, { position: "absolute", left: px(pad), top: px(pad), width: px(g.colW - 2 * pad), display: "flex", flexDirection: "column", gap: px(1.6 * u) });
        if (P.numbers) {
          var nb = document.createElement("div");
          nb.textContent = num(k);
          Object.assign(nb.style, { fontFamily: "var(--head)", fontWeight: 700, fontSize: px((g.wide ? 11 : 12) * u), lineHeight: 0.9, color: acc });
          c.appendChild(nb);
        }
        var bar = document.createElement("div");
        Object.assign(bar.style, { width: px(8 * u), height: px(0.6 * u), borderRadius: px(0.3 * u), background: acc });
        c.appendChild(bar);
        var t = document.createElement("div");
        t.textContent = q.item;
        Object.assign(t.style, { fontFamily: "var(--head)", fontWeight: 700, fontSize: px((g.wide ? 5.2 : 5) * u), lineHeight: 1.08, color: ink, textWrap: "balance", overflowWrap: "anywhere" });
        c.appendChild(t);
        if (q.note) {
          var nt = document.createElement("div");
          nt.textContent = q.note;
          Object.assign(nt.style, { fontFamily: "var(--body)", fontSize: px((g.wide ? 3.3 : 3.2) * u), lineHeight: 1.3, color: mix(ink, gr, 0.18), textWrap: "pretty" });
          c.appendChild(nt);
        }
        col.appendChild(c);
        // Too tall for the card: shrink once from the top left.
        var room = g.panH - 2 * pad - 5 * u;
        if (c.offsetHeight > room) gsap.set(c, { scale: room / c.offsetHeight, transformOrigin: "0 0" });
        gsap.set(c, { opacity: 0, y: 2 * u });
        return c;
      });
      var sh = 0.9 * u, sg = 1 * u, sw = (g.colW - 2 * pad - sg * (n - 1)) / n;
      for (var k = 0; k < n; k++) {
        var sBack = document.createElement("div"), sFill = document.createElement("div");
        [sBack, sFill].forEach(function (d, z) {
          Object.assign(d.style, { position: "absolute", left: px(pad + k * (sw + sg)), top: px(g.panH - pad - sh), width: px(sw), height: px(sh), borderRadius: px(sh / 2), background: z ? acc : mix(gr, ink, 0.25) });
          col.appendChild(d);
        });
        gsap.set(sFill, { scaleX: 0, transformOrigin: "0% 50%" });
        segs.push(sFill);
      }
    }

    // Timing: each item from its beat's start; the panel's photo slides up into place, the row (or card) arrives and lights.
    var last = P.items[n - 1];
    var tailBeat = P.grid >= 0 ? P.grid : last.i;
    var tail = Math.min(ctx.endAt, tailBeat + 1 < B.length ? B[tailBeat + 1].start : ctx.endAt);
    var gridAt = P.grid >= 0 ? B[P.grid].start : tail;
    P.items.forEach(function (q, k) {
      var T = k === 0 ? 0 : B[q.i].start;
      var next = k + 1 < n ? B[P.items[k + 1].i].start : gridAt;
      var ph = photos[k];
      if (k > 0) {
        gsap.set(ph, { yPercent: 102 });
        tl.fromTo(ph, { yPercent: 102 }, { yPercent: 0, duration: 0.55, ease: "power3.out", immediateRender: false }, T - 0.12);
      }
      var s0 = k === 0 ? 0 : T + 0.43;
      if (next - s0 > 0.3) tl.fromTo(ph, { scale: 1 }, { scale: 1.06, duration: next - s0, ease: "none", immediateRender: false }, s0);
      if (badges.length) {
        if (k === 0) gsap.set(badges[0], { opacity: 1 });
        else {
          tl.fromTo(badges[k], { opacity: 0, y: 2 * u }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, T + 0.15);
          tl.to(badges[k - 1], { opacity: 0, duration: 0.2, ease: "power2.in" }, T - 0.1);
        }
      }
      if (!P.card) {
        var row = rows[k];
        if (k === 0) { gsap.set(row.r, { opacity: 1, x: 0 }); gsap.set(row.on, { opacity: 1 }); }
        else {
          tl.fromTo(row.r, { opacity: 0, x: -3 * u }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out", immediateRender: false }, T + 0.05);
          tl.fromTo(row.on, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, T + 0.15);
          var prev = rows[k - 1];
          tl.to(prev.on, { opacity: 0, duration: 0.3, ease: "power2.inOut" }, T + 0.05);
          tl.to(prev.t, { opacity: 0.5, duration: 0.3, ease: "power2.inOut" }, T + 0.05);
          tl.fromTo(row.on, { scale: 1 }, { scale: 1.14, duration: 0.18, ease: "power2.out", immediateRender: false }, T + 0.15);
          tl.to(row.on, { scale: 1, duration: 0.3, ease: "power2.inOut" }, T + 0.33);
        }
      } else {
        var c = cards[k];
        if (k === 0) { gsap.set(c, { opacity: 1, y: 0 }); gsap.set(segs[0], { scaleX: 1 }); }
        else {
          tl.to(cards[k - 1], { opacity: 0, y: -1.5 * u, duration: 0.25, ease: "power2.in" }, T - 0.12);
          tl.fromTo(c, { opacity: 0, y: 2 * u }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", immediateRender: false }, T + 0.1);
          tl.fromTo(segs[k], { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power2.inOut", immediateRender: false }, T + 0.05);
        }
      }
    });

    // The end grid: the list and panel step back and every item lands as a numbered tile.
    if (P.grid >= 0) {
      var G0 = gridAt;
      tl.to([pan, col, glow], { opacity: 0, scale: 0.96, duration: 0.35, ease: "power2.in" }, G0 - 0.2);
      var cells = grid(n, g);
      P.items.forEach(function (q, k) {
        var c = cells[k];
        var m = el("bi" + q.i);
        var fxk = Number.isFinite(B[q.i].focusX) ? B[q.i].focusX : 0.5, fyk = Number.isFinite(B[q.i].focusY) ? B[q.i].focusY : 0.5;
        var tile = document.createElement("div");
        Object.assign(tile.style, { position: "absolute", left: px(c.x), top: px(c.y), width: px(c.w), height: px(c.h), borderRadius: px(2 * u), overflow: "hidden", backgroundImage: 'url("' + m.getAttribute("src") + '")', backgroundSize: "cover", backgroundPosition: (fxk * 100).toFixed(1) + "% " + (fyk * 100).toFixed(1) + "%", boxShadow: "0 " + px(1 * u) + " " + px(3.4 * u) + " rgba(0, 0, 0, 0.45)", zIndex: 30 });
        paint(tile);
        var lab = document.createElement("div");
        lab.textContent = (P.numbers ? (k + 1) + "  " : "") + q.item;
        var lf = (g.wide ? (n > 4 ? 2.9 : 3.4) : 3.4) * u;
        Object.assign(lab.style, { position: "absolute", left: px(1.2 * u), bottom: px(1.2 * u), padding: px(0.6 * u) + " " + px(1.3 * u), borderRadius: px(lf), background: rgbaHex(gr, 0.86), color: ink, fontFamily: "var(--head)", fontWeight: 700, fontSize: px(lf), lineHeight: 1.1, whiteSpace: "nowrap", boxSizing: "border-box" });
        tile.appendChild(lab);
        host.appendChild(tile);
        if (lab.offsetWidth > c.w - 2.4 * u) gsap.set(lab, { scale: (c.w - 2.4 * u) / lab.offsetWidth, transformOrigin: "0% 100%" });
        gsap.set(tile, { opacity: 0, scale: 0.82, transformOrigin: "50% 50%" });
        tl.fromTo(tile, { opacity: 0, scale: 0.82, y: 3 * u }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: "back.out(1.15)", immediateRender: false }, G0 + 0.05 + 0.12 * k);
        if (tail - (G0 + 0.6 + 0.12 * k) > 0.4) tl.fromTo(tile, { scale: 1 }, { scale: 1.03, duration: tail - (G0 + 0.6 + 0.12 * k), ease: "none", immediateRender: false }, G0 + 0.6 + 0.12 * k);
      });
    }
    // Before the end card the panel holds until the card's ground has covered the frame (no flash of the beat's photo);
    // before any other beat it fades out (0.4 s).
    if (tail >= ctx.endAt - 0.01 && ctx.endIdx >= 0) tl.set(host, { display: "none" }, tail + 0.6);
    else {
      tl.to(host, { opacity: 0, duration: 0.4, ease: "power2.in" }, tail - 0.4);
      tl.set(host, { display: "none" }, tail + 0.02);
    }
    return { items: n, grid: P.grid, mode: P.card ? "card" : "list", tail: tail };
  }

  function rgbaHex(h, a) { var n = parseInt(h.slice(1), 16); return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + a + ")"; }

  var api = { plan: plan, layout: layout, grid: grid, build: build };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  G.PulseListPanel = api;
})(typeof window !== "undefined" ? window : globalThis);
