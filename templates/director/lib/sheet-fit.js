/*
 * The Director's own headline inside a Look that lays a sheet, a band or a box behind it (cut-paper, POV doodle,
 * Pixel-art world). The sheet has one size; a short line in big type, or one with a long word, stood taller than it, so its
 * last row was cream on the cream page ("hand-scored" in a live plan, 2026-12-23). Here the line comes down in size until
 * it stands on its sheet. It only ever gets smaller, and never under MIN units. The sheets' own places are in
 * lib/paper-collage.js and lib/drawn-scene.js: change them together. Pure `room` for tests; `fit` measures once at build.
 */
(function (G) {
  "use strict";

  /** Smallest headline, in hundredths of the frame's short side. */
  var MIN = 6;

  /** The part of the frame (top and bottom, px) the line of a beat has to stay in, or null when nothing bounds it. Pure (tests). */
  function room(o) {
    var W = o.W, H = o.H, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    if (o.world === "collage") {
      if (!o.solo) return null;
      var c = (wide ? 0.42 : 0.47) * H, h = (wide ? 0.64 : 0.38) * H;
      return { top: c - h / 2 + 2.4 * u, bottom: c + h / 2 - 2.4 * u };
    }
    // Upright, the drawn worlds make their band and box taller for a long line themselves (drawn-scene.js, motion library).
    if (o.world !== "drawn" || !wide) return null;
    if (o.scene === "doodle") return { top: o.solo ? 4 * u : 0, bottom: (o.solo ? 0.88 : o.words >= 3 ? 0.575 : 0.46) * H - 1.6 * u };
    if (o.scene === "pixel") {
      // The wide box comes in two heights, chosen in drawn-scene.js; the lower one is the safe bound for a short line.
      var tall = o.words >= 3 && (o.kicker || o.letters >= 24);
      return { top: o.solo ? 0.035 * H + 3 * u : 0, bottom: (0.035 + (o.solo ? 0.76 : tall ? 0.6 : 0.47)) * H - 4.4 * u };
    }
    return null;
  }

  /** Takes the card's line down until its words stand inside the room. `root` is the frame's element. */
  function fit(card, r, root, W, H) {
    var heads = card.querySelectorAll(".head");
    if (!r || !heads.length) return;
    var u = Math.min(W, H) / 100, f = root.getBoundingClientRect(), k = f.height / H || 1;
    var size = parseFloat(getComputedStyle(heads[0]).fontSize);
    for (var n = 0; n < 24 && size > MIN * u; n++) {
      var a = card.firstElementChild.getBoundingClientRect(), z = heads[heads.length - 1].getBoundingClientRect();
      if ((a.top - f.top) / k >= r.top && (z.bottom - f.top) / k <= r.bottom) return;
      size = Math.max(MIN * u, size * 0.95);
      for (var j = 0; j < heads.length; j++) heads[j].style.fontSize = size.toFixed(1) + "px";
    }
  }

  G.PulseSheetFit = { room: room, fit: fit, MIN: MIN };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSheetFit;
})(typeof window !== "undefined" ? window : globalThis);
