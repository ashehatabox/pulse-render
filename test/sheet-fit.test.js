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
  globalThis.getComputedStyle = (e) => ({ fontSize: e.style.fontSize });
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

test("16:9: a text card stands in the middle, not half over the top edge", () => {
  // `.wide .card` sets a top for the photo headlines and is as strong as `.card.center`, so the middle is said again after it.
  const wide = html.indexOf(".wide .card {");
  const solo = html.indexOf(".wide .card.solo {");
  assert.ok(wide > 0 && solo > wide);
  assert.match(html.slice(solo, html.indexOf("}", solo)), /top: 50%/);
});
