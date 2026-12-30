// Look 86 70s scrapbook (lib/scrapbook.js) and Look 87 Marionette stage (lib/marionette.js) (run 140).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/scrapbook.js");
require("../templates/director/lib/marionette.js");
const Sc = globalThis.PulseScrap;
const St = globalThis.PulseStrings;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/scrapbook.js", import.meta.url), "utf8");
const srcB = readFileSync(new URL("../templates/director/lib/marionette.js", import.meta.url), "utf8");

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const BRANDS = [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" }, { ground: "#fafafa", ink: "#111111", accent: "#2a3a8a" }, { ground: "#ffffff", ink: "#000000", accent: "#ffe066" }, { ground: "#101010", ink: "#5a5a5a", accent: "#7a1f3d" }, { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" }, { ground: "#f6efe4", ink: "#33241b", accent: "#e2b443" }];
const inside = (r, W, H) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5;
const LONG = "Bake on the lowest rack for a *golden* base and a crust that sings when it cools on the rack tonight";

test("scrapbook: label-tape rows keep whole words in upper case, punctuation on its word, every word kept; tapes read", () => {
  const r = Sc.rows("Let it cool before you cut it — the crumb is still *setting*", 14);
  assert.deepEqual(r.map((x) => x.map((w) => w.w).join(" ")), ["LET IT COOL", "BEFORE YOU CUT", "IT — THE CRUMB", "IS STILL", "SETTING"]);
  assert.equal(r.at(-1)[0].em, true);
  for (const [line, minC, maxC, rows] of [[LONG, 11, 22, 4], [LONG, 9, 18, 6], ["Quiet stops, every *ride*", 11, 22, 4]]) {
    const f = Sc.fit(line, minC, maxC, rows);
    assert.equal(f.rows.flat().length, line.split(/\s+/).length, "no word dropped");
    assert.ok(f.rows.every((x) => x.map((w) => w.w).join(" ").length <= f.cols || x.length === 1));
  }
  const L = Sc.layout(1080, 1920);
  assert.ok(L.kick.y >= 288 && L.tape.y + L.tape.h <= 1248 && L.card.y + L.card.h <= 1248 && L.pic.y >= L.tape.y + L.tape.h);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = Sc.layout(W, H); assert.ok(M.tape.y + M.tape.h <= 0.75 * H && M.pic.x + M.pic.w < M.tape.x && inside(M.tape, W, H) && inside(M.pic, W, H), `${W}x${H}`); }
  for (const br of BRANDS) {
    const P = Sc.palette(br);
    assert.ok(con(P.letter, P.tape) >= 4.5 && con(P.emLetter, P.emTape) >= 4.5 && con(P.ink, P.page) >= 9 && con(P.emTape, P.tape) >= 1.3, JSON.stringify(br));
  }
  assert.ok(Math.abs(Sc.tilt(0)) >= 2 && Math.abs(Sc.tilt(0)) <= 6 && Math.sign(Sc.tilt(0)) !== Math.sign(Sc.tilt(1)));
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcA), "deterministic");
});

test("marionette: the rig's parts sit inside the frame and the 9:16 words in 288-1248 px; the swing settles to a breath", () => {
  const T = St.layout(1080, 1920, true);
  assert.ok(T.sign.y >= 288 && T.sign.y + T.sign.h <= 1248 && T.board.y > T.sign.y + T.sign.h && inside(T.board, 1080, 1920));
  const Tw = St.layout(1080, 1920, false); assert.ok(Tw.sign.y >= 288 && Tw.sign.y + Tw.sign.h <= 1248 && !Tw.board);
  for (const [W, H] of [[1080, 1080], [1920, 1080]]) { const M = St.layout(W, H, true); assert.ok(M.board.x + M.board.w < M.sign.x && inside(M.sign, W, H) && inside(M.board, W, H), `${W}x${H}`); }
  assert.ok(Math.abs(St.swing(0, 1)) > 2, "lands swinging");
  for (let s = 1.6; s < 6; s += 0.1) assert.ok(Math.abs(St.swing(s, 2)) < 0.5, "only a breath while read");
  assert.equal(St.swing(1.3, 3), St.swing(1.3, 3));
  for (const br of BRANDS) { const P = St.palette(br); assert.ok(con(P.ink, P.plank) >= 9 && con(P.emph, P.plank) >= 4.5 && con(P.kick, P.plank) >= 4.5, JSON.stringify(br)); }
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(srcB), "deterministic");
});

test("both Looks are wired and catalogued", () => {
  assert.equal(LOOKS["scrapbook-70s"].world, "scrap"); assert.equal(LOOKS["marionette-stage"].world, "strings");
  const spec = { template: "director", data: { look: "marionette-stage", beats: [{ start: 0, seconds: 3, onScreen: "x" }] } };
  assert.equal(applyLook(spec).data.lookWorld, "strings");
  assert.ok(html.includes('src="lib/scrapbook.js"') && html.includes('src="lib/marionette.js"'));
  assert.ok(html.includes("window.PulseScrap.build") && html.includes("window.PulseStrings.build"));
  for (const id of ["look.scrapbook-70s", "look.marionette-stage"]) {
    const m = MOTION.find((x) => x.id === id);
    assert.ok(m && m.kind === "look" && m.engine === "css" && !/RC_/.test(m.renderCost), id);
    assert.ok(Object.values(m.scores).every((v) => v >= 8));
    assert.ok(!/bakery|bread|bike|cycle|food|shop|theatre-company/i.test(id + m.name), "never named after an industry");
  }
});
