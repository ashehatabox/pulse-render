import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../templates/director/lib/sheet-fit.js");
const SF = globalThis.PulseSheetFit;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const SIZES = [[1080, 1920], [1080, 1080], [1920, 1080]];

test("sheet fit: the room of a line is inside the frame and only where a Look lays something behind it", () => {
  for (const [W, H] of SIZES)
    for (const solo of [true, false])
      for (const o of [{ world: "drawn", scene: "doodle" }, { world: "drawn", scene: "pixel" }, { world: "collage" }]) {
        const r = SF.room({ ...o, solo, W, H, words: 5, letters: 30, kicker: true });
        if (o.world === "collage" ? !solo : W < H) { assert.equal(r, null); continue; }
        assert.ok(r.top >= 0 && r.bottom <= H && r.bottom - r.top > 0.15 * H, JSON.stringify([o, solo, W, H, r]));
      }
  assert.equal(SF.room({ world: "drawn", scene: "silhouette", solo: true, W: 1080, H: 1920 }), null);
  assert.equal(SF.room({ world: "float", solo: true, W: 1080, H: 1920 }), null);
});

test("sheet fit: the room is never taller than the sheet that is drawn", () => {
  const drawn = readFileSync(new URL("../templates/director/lib/drawn-scene.js", import.meta.url), "utf8");
  const paper = readFileSync(new URL("../templates/director/lib/paper-collage.js", import.meta.url), "utf8");
  const doodle = drawn.match(/if \(DOO\) Object\.assign\(band\.style, \{ height: \(\(sc\.title \? \(wide \? ([\d.]+) .*?length >= 3 \? ([\d.]+) : ([\d.]+)\)/).slice(1).map(Number);
  assert.ok(doodle[0] >= 0.88 && doodle[1] >= 0.575 && doodle[2] >= 0.46, String(doodle));
  const pixel = drawn.match(/bh = \(sc\.title \? \(wide \? ([\d.]+) .*?longPix \? ([\d.]+) : ([\d.]+)\)/).slice(1).map(Number);
  assert.ok(pixel[0] >= 0.76 && pixel[1] >= 0.6 && pixel[2] >= 0.47, String(pixel));
  assert.ok(paper.includes("sh = wide ? 0.64 * H : 0.38 * H") && paper.includes("(wide ? 0.42 : 0.47) * H - sh / 2"));
});

/** A card whose words stand `rows` rows high at any size, in the middle of the frame. */
const fake = (size, rows, H) => {
  const head = { style: { fontSize: `${size}px` } };
  const h = () => parseFloat(head.style.fontSize) * rows;
  const rect = () => ({ top: H / 2 - h() / 2, bottom: H / 2 + h() / 2 });
  head.getBoundingClientRect = rect;
  return { card: { firstElementChild: { getBoundingClientRect: rect }, querySelectorAll: () => [head] }, head };
};

test("sheet fit: a line only gets smaller, only when it has to, and not past the smallest size", () => {
  globalThis.getComputedStyle = (e) => ({ fontSize: e.style?.fontSize });
  const root = { getBoundingClientRect: () => ({ top: 0, height: 1920 }) };
  const fit = (size, rows, room) => { const f = fake(size, rows, 1920); SF.fit(f.card, room, root, 1080, 1920); return parseFloat(f.head.style.fontSize); };
  const room = { top: 660, bottom: 1260 };
  assert.equal(fit(120, 4, room), 120);
  const s = fit(160, 5, room);
  assert.ok(s < 160 && s * 5 <= 600 && s * 5 > 540, String(s));
  assert.equal(fit(160, 5, null), 160);
  assert.ok(fit(160, 40, room) >= SF.MIN * 10.8 - 0.1);
  delete globalThis.getComputedStyle;
});

test("sheet fit: a line over a photo ends above it, except where the photo stands beside it", () => {
  require("../templates/director/lib/float-world.js");
  require("../templates/director/lib/hand-drawn.js");
  assert.match(readFileSync(new URL("../templates/director/lib/hand-drawn.js", import.meta.url), "utf8"), /y0 = \(wide \? 0\.82 : 0\.62\) \* H/);
  for (const [W, H] of SIZES) {
    const drawn = globalThis.PulseDrawn.frameRect(W, H), float = globalThis.PulseFloat.cardBox(W, H);
    const d = SF.room({ world: "drawn", pic: drawn, solo: false, W, H });
    const card = SF.room({ world: "drawn", pic: drawn, solo: true, W, H });
    assert.ok(card.bottom < (W >= H ? 0.82 : 0.62) * H);
    assert.ok(d.bottom < drawn.y && d.bottom > 0.35 * Math.min(W, H));
    const f = SF.room({ world: "float", pic: float, solo: false, W, H });
    if (W > H) assert.equal(f, null);
    else assert.ok(f.bottom < float.y && f.bottom > 0.35 * Math.min(W, H));
    assert.equal(SF.room({ world: "float", pic: float, solo: true, W, H }), null);
  }
});

test("sheet fit: a plain text card stays on the page, under the film bars and inside its own width", () => {
  for (const [W, H] of SIZES) {
    const open = SF.page({ W, H, bars: false }), film = SF.page({ W, H, bars: true });
    assert.ok(open.top > 0 && open.bottom < H && film.top > 0.09 * H + 1 && film.bottom < 0.91 * H - 1);
  }
  globalThis.getComputedStyle = (e) => ({ fontSize: e.style?.fontSize });
  const root = { getBoundingClientRect: () => ({ top: 0, height: 1080 }) };
  const fit = (size, wide) => {
    const f = fake(size, 1, 1080);
    const word = { getBoundingClientRect: () => ({ width: parseFloat(f.head.style.fontSize) * wide }) };
    const card = { ...f.card, getBoundingClientRect: () => ({ width: 900 }), querySelectorAll: (q) => (q === ".wd" ? [word] : [f.head]) };
    SF.fit(card, SF.page({ W: 1080, H: 1080, bars: false }), root, 1080, 1080);
    return parseFloat(f.head.style.fontSize);
  };
  assert.equal(fit(160, 5), 160);
  const s = fit(160, 7);
  assert.ok(s * 7 <= 901 && s * 7 > 840, String(s));
  delete globalThis.getComputedStyle;
  assert.match(html, /\.card\.solo \.wd \{\s*white-space: nowrap;/);
});

test("a line over a photo keeps its longest word in the frame, inside the card's padding", () => {
  globalThis.getComputedStyle = (e) => (e.pad ? { paddingLeft: `${e.pad}px`, paddingRight: `${e.pad}px` } : { fontSize: e.style.fontSize });
  const root = { getBoundingClientRect: () => ({ top: 0, height: 1080 }) };
  const fit = (size, wide, pad) => {
    const f = fake(size, 1, 1080);
    const word = { getBoundingClientRect: () => ({ width: parseFloat(f.head.style.fontSize) * wide }) };
    const card = { ...f.card, pad, getBoundingClientRect: () => ({ width: 900 }), querySelectorAll: (q) => (q === ".wd" ? [word] : [f.head]) };
    SF.fit(card, SF.free({ W: 1080, H: 1080 }), root, 1080, 1080);
    return parseFloat(f.head.style.fontSize);
  };
  assert.equal(fit(110, 8, 0.001), 110);
  assert.ok(fit(119, 8.6, 0.001) * 8.6 <= 901);
  assert.ok(fit(119, 8.6, 50) * 8.6 <= 801);
  delete globalThis.getComputedStyle;
  assert.match(html, /solo \? PulseSheetFit\.page\([^\n]+\) : PulseSheetFit\.free\(\{/);
  // The pile of prints and the collected photos start where the template puts them.
  assert.match(html, /\.even \.pic\.print, \.even \.sheet \{ top: 61%; height: 38%; \}/);
  assert.match(html, /const y0 = \(W >= H \* 0\.9 \? 0\.42 : 0\.32\) \* H/);
  assert.ok(SF.free({ W: 1080, H: 1080, pattern: "dump" }).bottom < 0.42 * 1080 && SF.free({ W: 1080, H: 1080, pattern: "collect" }).bottom < 0.42 * 1080);
  assert.equal(SF.free({ W: 1920, H: 1080, pattern: "dump" }).bottom, Infinity);
});

test("16:9: a text card stands in the middle, not half over the top edge", () => {
  // `.wide .card` sets a top for the photo headlines and is as strong as `.card.center`, so the middle is said again after it.
  const wide = html.indexOf(".wide .card {");
  const solo = html.indexOf(".wide .card.solo {");
  assert.ok(wide > 0 && solo > wide);
  assert.match(html.slice(solo, html.indexOf("}", solo)), /top: 50%/);
});
