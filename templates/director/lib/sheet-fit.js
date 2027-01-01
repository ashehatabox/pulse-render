/*
 * The Director's own headline inside a Look that lays a sheet, a band or a box behind it (cut-paper, POV doodle,
 * Pixel-art world). The sheet has one size; a short line in big type, or one with a long word, stood taller than it, so its
 * last row was cream on the cream page ("hand-scored" in a live plan, 2026-12-23). Here the line comes down in size until
 * it stands on its sheet. It only ever gets smaller, and never under MIN units. The sheets' own places are in
 * lib/paper-collage.js and lib/drawn-scene.js: change them together. Pure `room` for tests; `fit` measures once at build.
 */
(function (G) {
  "use strict";

  /** Rows of a line at `mx` letters a row (whole words); drawn-scene.js sizes its bands with the same count. */
  function rowsAt(t, mx) {
    var rows = 0, cur = 0;
    String(t || "").replace(/\*/g, "").trim().split(/\s+/).forEach(function (w) { if (!w) return; if (cur && cur + 1 + w.length > mx) { rows++; cur = w.length; } else cur = cur ? cur + 1 + w.length : w.length; });
    return cur ? rows + 1 : rows;
  }

  /** An upright doodle band's / pixel box's height for a words-only card, as a share of the frame (drawn-scene.js). Pure. */
  function titleBand(t) { return Math.min(0.7, Math.max(0.64, 0.5 + rowsAt(t, 9) * 0.062)); }

  /** Smallest headline, in hundredths of the frame's short side. */
  var MIN = 6;

  /** The part of the frame (top and bottom, px) the line of a beat has to stay in, or null when nothing bounds it. Pure (tests). */
  function room(o) {
    var W = o.W, H = o.H, u = Math.min(W, H) / 100, wide = W >= H * 0.9;
    // Shader worlds and hand-drawn hang the photo under the line: a third or fourth row ran across its edge. `pic` is the
    // photo's own box, from the file that draws it; a photo beside the line (shader worlds in 16:9) leaves it alone.
    if (o.pic && !o.solo) return W >= H * 1.2 && o.world === "float" ? null : { top: 0, bottom: o.pic.y - 2.4 * u };
    // Hand-drawn draws its accent stroke under a text card at one height (hand-drawn.js y0): the last row stays above it.
    if (o.world === "drawn" && !o.scene && o.solo) return { top: 0, bottom: (wide ? 0.82 : 0.62) * H - 1.5 * u };
    if (o.world === "collage") {
      if (!o.solo) return null;
      var c = (wide ? 0.42 : 0.47) * H, h = (wide ? 0.64 : 0.38) * H;
      return { top: c - h / 2 + 2.4 * u, bottom: c + h / 2 - 2.4 * u };
    }
    // Upright, the drawn worlds make their band and box taller for a long line themselves (drawn-scene.js, motion library).
    // Audit 34: a words-only card of 16+ words outgrew even the tallest band (11 rows of capitals at the style's 14 units;
    // "…INSIDE THE LOAF" stood its last row on the box's bottom border). The band stops at 70% of the height (drawn-scene.js
    // titleBand) and the line comes down until it stands inside the band and above the 9:16 caption zone (65%).
    if (o.world === "drawn" && !wide && o.solo && (o.scene === "doodle" || o.scene === "pixel")) {
      var band = titleBand(o.text);
      // The card is centred in the band, not on the frame's middle (it hung in the band's lower half).
      return o.scene === "pixel"
        ? { top: 0.045 * H + 3 * u, bottom: Math.min((0.005 + band) * H - 3 * u, 0.65 * H), mid: Math.min((0.025 + band / 2) * H, 0.4 * H), words: true }
        : { top: 5 * u, bottom: Math.min(band * H - 3 * u, 0.65 * H), mid: Math.min((band / 2) * H, 0.4 * H), words: true };
    }
    if (o.world !== "drawn" || !wide) return null;
    if (o.scene === "doodle") return { top: o.solo ? 4 * u : 0, bottom: (o.solo ? 0.88 : o.words >= 3 ? 0.575 : 0.46) * H - 1.6 * u };
    if (o.scene === "pixel") {
      // The wide box comes in two heights, chosen in drawn-scene.js; the lower one is the safe bound for a short line.
      var tall = o.words >= 3 && (o.kicker || o.letters >= 24);
      return { top: o.solo ? 0.035 * H + 3 * u : 0, bottom: (0.035 + (o.solo ? 0.76 : tall ? 0.6 : 0.47)) * H - 4.4 * u };
    }
    return null;
  }

  /**
   * Shots that turn the photo into an object, and where its highest point comes in an upright frame (share of the height,
   * read off stills every 0.8 s with no line, 2026-12-24). Their catalog entries promise room for a line of one or two rows;
   * a planned line has up to eight words, four or five rows in the bold style, and ran across the plate, the sleeve and the
   * cards. A new shot of this kind belongs here, with the height its own drawing starts at.
   */
  var OBJECT_TOP = {
    turntable: 0.3, memory: 0.28, maze: 0.29, vinyl: 0.37, popup: 0.38, serve: 0.28, layers: 0.32, pegdrop: 0.31, spintop: 0.29,
    cradle: 0.38, juggle: 0.34, screensaver: 0.335, vortex: 0.42, billiards: 0.33, popout: 0.34, stamp: 0.33, coin: 0.29, jackbox: 0.3, shell: 0.42
  };

  /** The page a plain text card stands on: a margin at the top and bottom, more under the film bars (9% of the height). Pure (tests). */
  function page(o) {
    var edge = (o.bars ? 0.09 * o.H : 0) + 0.05 * Math.min(o.W, o.H);
    return { top: edge, bottom: o.H - edge, words: true };
  }

  /**
   * A line over a photo keeps its longest word in the frame ("COMMUNICATION" in the bold style's capitals ran off the right
   * edge). Two patterns put something of their own under it, and a third row in capitals ran into that: the pile of prints
   * (its CSS top, less the tilt) and the column of collected photos (the template's y0). Pure (tests).
   */
  function free(o) {
    var W = o.W, H = o.H, even = W >= H * 0.9, floor = Infinity;
    // An object stands in the middle of an upright frame (in square and wide the worker gives such a beat a drift instead).
    if (!even && OBJECT_TOP[o.shot]) floor = (OBJECT_TOP[o.shot] - 0.012) * H;
    if (o.pattern === "dump" && W < H * 1.2) floor = (even ? 0.42 : 0.32) * H - 0.03 * W;
    // In a wide frame the line stands beside the pile in a narrow column: six rows reached the captions.
    else if (o.pattern === "dump") floor = 0.73 * H;
    if (o.pattern === "collect") floor = (even ? 0.42 : 0.32) * H - 0.01 * H;
    // The numbered board, the wish's tag and the pennants start at these heights in the template.
    if (o.pattern === "ranking") floor = 0.32 * H;
    if (o.pattern === "wishes") floor = (even ? 0.43 : 0.285) * H - 0.01 * Math.min(W, H);
    if (o.pattern === "wins") floor = (even ? 0.44 : 0.3) * H;
    // What these patterns lay over the photos: the tiles of a word, the stage's number, the hopping sticker, the tally's board
    // (lower with a label) and, on the first photo, the swatch with its small label. Heights as in the template; upright only
    // the last two come near a line of four rows (stills of eight-word lines, 2026-12-24).
    var low = H / W < 1.4;
    if (o.pattern === "spell" && low) floor = 0.555 * H;
    if (o.pattern === "stages" && low) floor = 0.495 * H;
    if (o.pattern === "hop") floor = (even ? 0.48 : 0.34) * H;
    if (o.pattern === "tally" && low) floor = 0.755 * H - (String(o.tag || "").trim() ? 25.8 : 20.8) * Math.min(W, H) / 100;
    if (o.pattern === "colorwalk" && o.first && W < H * 1.2) floor = low ? 0.645 * H - 0.215 * W : 0.5 * H - 0.295 * W;
    // The calendar door's big number (beside the line in a wide frame).
    if (o.pattern === "advent" && W < H * 1.2) floor = (low ? 0.565 : 0.4) * H;
    // A whole slide under its line (`.pic.whole`): the line ends above it, in a wide frame it stands beside it.
    if (o.slide && W < H * 1.2) floor = (H / W < 1.4 ? 0.41 : 0.3) * H - 0.012 * H;
    // A line under a face starts below the chin (src/face-room.js), with the whole of a
    // style's paper or plate, and stays larger than the captions under it.
    if (Number.isFinite(o.under)) return { top: o.under * H + 0.015 * Math.min(W, H), bottom: Infinity, words: true, least: 7.4, box: true };
    if (Number.isFinite(o.above)) return { top: -Infinity, bottom: Math.min(floor, o.above * H), words: true, least: 7.4 };
    return { top: -Infinity, bottom: floor, words: true };
  }

  /** The widest word against the room it has inside the card's own padding. */
  function tooWide(card) {
    var cs = getComputedStyle(card), pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var words = card.querySelectorAll(".wd"), have = card.getBoundingClientRect().width - pad;
    for (var i = 0; i < words.length; i++) if (words[i].getBoundingClientRect().width > have + 1) return true;
    return false;
  }

  /** Takes the card's line down until its words stand inside the room. `root` is the frame's element. */
  function fit(card, r, root, W, H) {
    var heads = card.querySelectorAll(".head");
    if (!r || !heads.length) return;
    var u = Math.min(W, H) / 100, f = root.getBoundingClientRect(), k = f.height / H || 1;
    var size = parseFloat(getComputedStyle(heads[0]).fontSize);
    if (Number.isFinite(r.mid)) card.style.top = r.mid.toFixed(1) + "px";
    var least = (r.least || MIN) * u;
    for (var n = 0; n < 24 && size > least; n++) {
      var a = (r.box ? card : card.firstElementChild).getBoundingClientRect(), z = heads[heads.length - 1].getBoundingClientRect();
      if ((a.top - f.top) / k >= r.top && (z.bottom - f.top) / k <= r.bottom && !(r.words && tooWide(card))) return;
      size = Math.max(least, size * 0.95);
      for (var j = 0; j < heads.length; j++) heads[j].style.fontSize = size.toFixed(1) + "px";
    }
  }

  /**
   * A Look that sets its own words guesses their size from the letters, or only looks at the height: a long word
   * ("Straightforwardly") then ran over the side of its card, pane or tube, or off the frame. Takes `node`'s font size down
   * until the widest of `pieces` (its words, or its rows) is at most `have` px wide, and returns the size in px. Layout widths,
   * so a tilted card measures the same. Call it once the words are in the page. It only ever gets smaller.
   */
  function words(node, pieces, have) {
    var size = parseFloat(getComputedStyle(node).fontSize), widest = 0;
    for (var n = 0; n < 4; n++) {
      widest = 0;
      for (var i = 0; i < pieces.length; i++) widest = Math.max(widest, pieces[i].scrollWidth || 0, pieces[i].offsetWidth || 0);
      if (!(widest > have) || !(have > 0)) return size;
      size = Math.floor(size * (have / widest) * 10) / 10;
      node.style.fontSize = size + "px";
    }
    return size;
  }

  G.PulseSheetFit = { titleBand: titleBand, room: room, page: page, free: free, fit: fit, words: words, MIN: MIN, OBJECT_TOP: OBJECT_TOP };
  if (typeof module !== "undefined" && module.exports) module.exports = G.PulseSheetFit;
})(typeof window !== "undefined" ? window : globalThis);
