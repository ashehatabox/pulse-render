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
        if (o.world === "collage" ? !solo : W < H && !solo) { assert.equal(r, null); continue; }
        assert.ok(r.top >= 0 && r.bottom <= H && r.bottom - r.top > 0.15 * H, JSON.stringify([o, solo, W, H, r]));
      }
  assert.equal(SF.room({ world: "drawn", scene: "silhouette", solo: true, W: 1080, H: 1920 }), null);
  assert.equal(SF.room({ world: "float", solo: true, W: 1080, H: 1920 }), null);
});

test("sheet fit: the room is never taller than the sheet that is drawn", () => {
  const drawn = readFileSync(new URL("../templates/director/lib/drawn-scene.js", import.meta.url), "utf8");
  const paper = readFileSync(new URL("../templates/director/lib/paper-collage.js", import.meta.url), "utf8");
  const doodle = drawn.match(/if \(DOO\) Object\.assign\(band\.style, \{ height: \(\(sc\.title \? \(wide \? ([\d.]+) .*?length >= 3 \? ([\d.]+)(?: \+ sqExtra)? : ([\d.]+)\)/).slice(1).map(Number);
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
  assert.match(readFileSync(new URL("../templates/director/lib/hand-drawn.js", import.meta.url), "utf8"), /y0 = .*\(wide \? 0\.82 : 0\.62\) \* H/);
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
  assert.equal(SF.free({ W: 1920, H: 1080, pattern: "dump" }).bottom, 0.73 * 1080);
});

test("16:9: a text card stands in the middle, not half over the top edge", () => {
  // `.wide .card` sets a top for the photo headlines and is as strong as `.card.center`, so the middle is said again after it.
  const wide = html.indexOf(".wide .card {");
  const solo = html.indexOf(".wide .card.solo {");
  assert.ok(wide > 0 && solo > wide);
  assert.match(html.slice(solo, html.indexOf("}", solo)), /top: 50%/);
});

test("a Look's own words come down until the widest one fits, and only then", () => {
  const was = globalThis.getComputedStyle;
  globalThis.getComputedStyle = (n) => ({ fontSize: n.style.fontSize });
  try {
    // A word of 17 letters at 0.6 em.
    const card = (px) => {
      const node = { style: { fontSize: `${px}px` } };
      const word = { get offsetWidth() { return Math.round(parseFloat(node.style.fontSize) * 0.6 * 17); }, scrollWidth: 0 };
      return { node, word };
    };
    const wide = card(110);
    const size = SF.words(wide.node, [wide.word], 780);
    assert.ok(wide.word.offsetWidth <= 780 && wide.word.offsetWidth > 740, `${wide.word.offsetWidth}`);
    assert.equal(parseFloat(wide.node.style.fontSize), size);
    const fine = card(60);
    assert.equal(SF.words(fine.node, [fine.word], 780), 60);
    assert.equal(fine.node.style.fontSize, "60px");
    // No room known (a hidden box): nothing is touched.
    const none = card(60);
    assert.equal(SF.words(none.node, [none.word], 0), 60);
  } finally {
    globalThis.getComputedStyle = was;
  }
});

test("Looks that guess a size from the letters check the longest word", () => {
  for (const f of ["designed-board", "liquid-glass", "video-essay", "ink-cartoon", "riso-print"])
    assert.match(readFileSync(new URL(`../templates/director/lib/${f}.js`, import.meta.url), "utf8"), /PulseSheetFit\.words\(/, f);
});

test("a pattern's own board, tag or flag stays under the line, at the height the template draws it", () => {
  const at = (pattern, W, H) => SF.free({ W, H, pattern }).bottom / H;
  for (const [W, H] of SIZES) {
    const even = W >= H * 0.9;
    assert.ok(at("ranking", W, H) < 0.33);
    assert.ok(at("wishes", W, H) < (even ? 0.43 : 0.285));
    assert.ok(at("wins", W, H) <= (even ? 0.44 : 0.3));
    assert.ok(at("hop", W, H) <= (even ? 0.48 : 0.34));
    const low = H / W < 1.4;
    const u = Math.min(W, H) / 100;
    // The tiles are at most 11.5 units high round 62% (63% upright).
    assert.equal(at("spell", W, H), low ? 0.555 : Infinity);
    assert.ok(!low || at("spell", W, H) * H <= 0.62 * H - 5.75 * u + 0.01 * H);
    assert.ok(!low || at("stages", W, H) < 0.51);
    assert.ok(!low || at("tally", W, H) * H <= 0.755 * H - 19.8 * u);
    assert.ok(!low || SF.free({ W, H, pattern: "tally", tag: "batches" }).bottom < at("tally", W, H) * H);
    // The door's number: 24 units high round 69% in square and 4:5, 36 round the middle upright; beside the line in wide.
    assert.ok(W > H * 1.2 ? at("advent", W, H) === Infinity : at("advent", W, H) * H < (low ? 0.69 * H - 10 * u : 0.5 * H - 15 * u));
    // The swatch stands only over the first photo.
    assert.equal(at("colorwalk", W, H), Infinity);
  }
  const swatch = (W, H) => SF.free({ W, H, pattern: "colorwalk", first: true }).bottom / H;
  assert.ok(swatch(1080, 1920) < 0.338 && swatch(1080, 1080) < 0.437 && swatch(1080, 1350) < 0.479);
  assert.equal(swatch(1920, 1080), Infinity);
  assert.match(html, /const ny = port \? 0\.5 : wideDoor \? 0\.56 : 0\.69;/);
  assert.match(html, /const cy = H \/ W < 1\.4 \? 0\.755 \* H - ph \/ 2 : 0\.43 \* H;/);
  assert.match(html, /const cy = \(wide \? 0\.62 : 0\.63\) \* H;/);
  assert.match(html, /\(wide \? 0\.48 : 0\.34\) \* H \+ R \+ 1\.5 \* u/);
  assert.match(html, /\.square \.stagetile \{ top: 51%; \}/);
  // The line is measured where it will stand once the chip along the top is there.
  assert.match(html, /if \(chipped\) box\.classList\.add\("has-time"\);\n +if \(window\.PulseSheetFit\) PulseSheetFit\.fit\(c, solo[\s\S]{0,1400}?if \(chipped\) box\.classList\.remove\("has-time"\);/);
  assert.match(html, /const by = 0\.33 \* H;/);
  assert.match(html, /const ty = \(wide \? 0\.43 : 0\.285\) \* H;/);
  assert.match(html, /\(wide \? 0\.44 : 0\.3\) \* H \+ Lwin/);
  assert.match(html, /under \? \(W >= H \* 1\.2 \? 0\.4 : 0\.44\) \* H \+ L0/);
});

test("words over a photo are light on a light brand: encore, refrain, the growing line", () => {
  assert.doesNotMatch(html, /\.encore [^{]*em \{[^}]*color: var\(--accent\)/);
  const c = html.indexOf('if (data.pattern !== "crescendo") return;');
  assert.match(html.slice(c, html.indexOf("})();", c)), /const g = DARK;\s+const ink = LIGHT;/);
  const r = html.indexOf("// template.refrain: data.refrainWord");
  assert.match(html.slice(r, html.indexOf("// template.spell:", r)), /const g = DARK;\s+const ink = LIGHT;/);
});

test("a caption group of long words comes down to two rows", () => {
  const a = html.indexOf("// <caption-size>"), b = html.indexOf("// </caption-size>");
  assert.match(html.slice(a, b), /rowsOf\(\) > 2/);
});

test("a line over a whole slide ends above it; beside it in a wide frame", () => {
  const { free } = SF;
  assert.match(html, /\.square \.pic\.whole \{ top: 41%/);
  assert.ok(free({ W: 1080, H: 1080, slide: true }).bottom < 0.41 * 1080);
  assert.ok(free({ W: 1080, H: 1920, slide: true }).bottom < 0.3 * 1920);
  assert.equal(free({ W: 1920, H: 1080, slide: true }).bottom, Infinity);
  assert.equal(free({ W: 1080, H: 1080 }).bottom, Infinity);
});

test("in an upright frame a long line ends above the object its photo turns into", () => {
  const { items } = JSON.parse(readFileSync(new URL("../src/motion-catalog.json", import.meta.url), "utf8"));
  const recipes = new Set(items.filter((i) => i.kind === "shot").map((i) => i.use.recipe));
  for (const [shot, top] of Object.entries(SF.OBJECT_TOP)) {
    assert.ok(recipes.has(shot), `${shot} is a shot of the catalog`);
    const r = SF.free({ W: 1080, H: 1920, shot });
    assert.ok(r.bottom < top * 1920 && r.bottom > 0.25 * 1920, shot);
    assert.equal(SF.free({ W: 1080, H: 1080, shot }).bottom, Infinity, "square and wide get a drift from the worker");
  }
  assert.equal(SF.free({ W: 1080, H: 1920, shot: "drift" }).bottom, Infinity);
  assert.match(html, /PulseSheetFit\.free\(\{[^}]*shot: LOOKWORLD \? null : recipeOf\(b, i\)/);
  // A shot whose catalog entry only promises room for a short line is on the list. (Whack and slingshot start under 45%.)
  const promised = items.filter((i) => i.kind === "shot" && i.use.recipe && Object.keys(i.use).length === 1 && /on portrait \(a one-line headline fits\)/.test(i.safe)).map((i) => i.use.recipe);
  assert.ok(promised.length >= 6);
  for (const r of promised) assert.ok(SF.OBJECT_TOP[r], `${r} needs its height in OBJECT_TOP`);
});

test("audit 34: an upright doodle / pixel words-only card of 16+ words stands inside its band and above the caption zone", () => {
  const long = "Let it cool for an hour before you cut it because the crumb is still setting inside the loaf";
  assert.equal(SF.titleBand(long), 0.7, "the band stops at 70%");
  assert.equal(SF.titleBand("Short line"), 0.64);
  const drawn = readFileSync(new URL("../templates/director/lib/drawn-scene.js", import.meta.url), "utf8");
  assert.ok(/var titleBand = !wide && sc\.title \? Math\.min\(0\.7, Math\.max\(0\.64, 0\.5 \+ rowsAt\(b\.onScreen, 9\) \* 0\.062\)\)/.test(drawn), "drawn-scene.js sizes the band as sheet-fit.js does");
  for (const scene of ["doodle", "pixel"])
    for (const text of [long, "A dry chain wears out your cassette twice as fast as a clean one", "Short line"]) {
      const r = SF.room({ world: "drawn", scene, solo: true, W: 1080, H: 1920, text, words: text.split(" ").length, letters: text.length });
      assert.ok(r.top >= 0 && r.bottom <= 0.65 * 1920 && r.mid > r.top && r.mid < r.bottom && r.words, JSON.stringify([scene, r]));
    }
  assert.ok(/text: said, kicker:/.test(html), "the template passes the line");
});
