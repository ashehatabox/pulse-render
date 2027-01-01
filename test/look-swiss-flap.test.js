// Look 84 Swiss grid (lib/swiss-grid.js) and Look 85 Split-flap board (lib/split-flap.js) (run 138).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/swiss-grid.js");
require("../templates/director/lib/split-flap.js");
const Sw = globalThis.PulseSwiss;
const Fl = globalThis.PulseFlap;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcS = readFileSync(new URL("../templates/director/lib/swiss-grid.js", import.meta.url), "utf8");
const srcF = readFileSync(new URL("../templates/director/lib/split-flap.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }];
const inside = (r, W, H) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5;

test("swiss grid: six columns and twelve fields; 9:16 words inside 288-1248 px; photo fields on whole grid lines; layouts alternate", () => {
  const Gd = Sw.grid(1080, 1920); assert.equal(Gd.cols.length, 6); assert.equal(Gd.rows.length, 12);
  for (let k = 0; k < 4; k++) {
    const L = Sw.layout(1080, 1920, k, true);
    assert.ok(L.kick.y >= 288 && L.text.y + L.text.h <= 1248, `layout ${k}`);
    assert.ok(Gd.cols.some((c) => Math.abs(c.x0 - L.pic.x) < 0.01) && Gd.rows.some((r) => Math.abs(r.y0 - L.pic.y) < 0.01));
    assert.ok(L.pic.y >= L.text.y + L.text.h, "the photo field under the words"); assert.ok(inside(L.pic, 1080, 1920));
  }
  assert.notDeepEqual(Sw.layout(1080, 1920, 0, true).pic, Sw.layout(1080, 1920, 1, true).pic);
  const T = Sw.layout(1080, 1920, 3, false); assert.ok(T.text.y + T.text.h <= 1248);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) for (let k = 0; k < 2; k++) { const L = Sw.layout(W, H, k, true); assert.ok(L.text.x + L.text.w <= L.pic.x || L.pic.x + L.pic.w <= L.text.x, `${W}x${H} words beside the photo`); }
  assert.equal(Sw.insetOf({ x: 10, y: 20, w: 100, h: 200 }, 1080, 1920), "inset(20.0px 970.0px 1700.0px 10.0px)");
  for (const br of BRANDS) { const P = Sw.palette(br); assert.ok(con(P.ink, P.paper) >= 12 && con(P.emph, P.paper) >= 4.5 && con(P.signal, P.paper) >= 2.4, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcS), "deterministic");
});

test("split-flap: rows wrap whole words in upper case; fit keeps every word on a row; riffles are seeded and end on the letter", () => {
  const r = Fl.rows("Score it *deep* before the oven", 12);
  assert.deepEqual(r.map((x) => x.ch.join("")), ["SCORE IT", "DEEP BEFORE", "THE OVEN"]);
  assert.deepEqual(r[1].em.slice(0, 4), [true, true, true, true]); assert.equal(r[1].em[5], false);
  const f = Fl.fit("Bake it until the crust *sings*", 11, 18, 4); assert.ok(f.rows.length <= 4 && f.rows.every((x) => x.ch.length <= f.cols));
  assert.deepEqual(Fl.riffle(5, "A"), Fl.riffle(5, "A")); assert.equal(Fl.riffle(9, "Q").at(-1), "Q"); assert.ok(Fl.riffle(9, "Q").length >= 3);
  const L = Fl.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.text.y + L.text.h <= 1248 && L.textBig.y + L.textBig.h <= 1248 && L.pic.y > L.text.y + L.text.h);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Fl.layout(W, H); assert.ok(M.pic.x + M.pic.w < M.text.x, `${W}x${H} words beside the panel`); }
  for (const br of BRANDS) { const P = Fl.palette(br); assert.ok(con(P.letter, P.flapT) >= 7 && con(P.emph, P.flapT) >= 4.5 && con(P.kick, P.flapT) >= 4.5, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcF), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["swiss-grid"].world, "swiss"); assert.equal(LOOKS["split-flap"].world, "flap");
  assert.ok(html.includes('src="lib/swiss-grid.js"') && html.includes('src="lib/split-flap.js"'));
  assert.ok(html.includes("window.PulseSwiss.build") && html.includes("window.PulseFlap.build"));
  for (const id of ["look.swiss-grid", "look.split-flap"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food|airline|station/i.test(id + m.name), "never named after an industry");
  }
});

test("split-flap: a comma or quote against the marked word stays with it", () => {
  const text = (l, n) => Fl.rows(l, n).map((r) => (r.ch ?? r.flatMap((c) => c.ch)).join(""));
  assert.deepEqual(text("Order by *Thursday*, pick up *warm*", 12), ["ORDER BY", "THURSDAY,", "PICK UP WARM"]);
  assert.deepEqual(text('Say "*now*" and *go*', 12), ['SAY "NOW"', "AND GO"]);
});

test("swiss grid: an upright text card ends above the captions that play over it (they start at 54% of the height)", () => {
  const foot = (caps, W = 1080, H = 1920) => { const t = globalThis.PulseSwiss.layout(W, H, 2, false, caps).text; return (t.y + t.h) / H; };
  assert.ok(foot(true) <= 0.531 && foot(false) > 0.63, `${foot(true)} ${foot(false)}`);
  assert.equal(foot(true, 1080, 1080), foot(false, 1080, 1080));
  assert.match(html, /PulseSwiss\.build\(\{[^}]*caps: data\.captions !== false/);
});
