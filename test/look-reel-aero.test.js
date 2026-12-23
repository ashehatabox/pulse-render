// Look 27 poster reel (lib/poster-reel.js) and Look 28 Frutiger Aero (lib/frutiger-aero.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/poster-reel.js");
require("../templates/director/lib/frutiger-aero.js");
const PR = globalThis.PulseReel;
const AE = globalThis.PulseAero;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcR = readFileSync(new URL("../templates/director/lib/poster-reel.js", import.meta.url), "utf8");
const srcA = readFileSync(new URL("../templates/director/lib/frutiger-aero.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;

test("poster reel: five genres in turn; every box in the frame; on 9:16 the words sit inside the 288-1248 px band", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(PR.genreOf), ["swiss", "circle", "cover", "monolith", "split", "swiss"]);
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const g of PR.GENRES) for (const photo of [true, false]) {
    const L = PR.layout(g, W, H, photo);
    for (const b of [L.text, L.pic, L.mast].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${g} ${photo}`);
  }
  for (const g of PR.GENRES) for (const photo of [true, false]) {
    const L = PR.layout(g, 1080, 1920, photo);
    for (const b of [L.text, L.mast].filter(Boolean)) assert.ok(b.y >= 288 && b.y + b.h <= 1248, `${g} ${photo}`);

  }
  assert.equal(PR.num(0), "01");
  assert.equal(PR.num(11), "12");
  const P = PR.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.ok([P.paper, P.dark, P.accent].every((c) => /^#[0-9a-f]{6}$/.test(c)));
});

test("frutiger aero: boxes in the frame and the band; bubbles are seeded and sized; colours keep the brand accent", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = AE.layout(W, H, photo);
    for (const b of [L.text, L.pic].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
    if (L.pic) assert.ok(L.pic.y + L.pic.h * 1.32 < L.hill + 0.5, "reflection clears the hill");
  }
  for (const photo of [true, false]) {
    const L = AE.layout(1080, 1920, photo);
    assert.ok(L.text.y >= 288 && L.text.y + L.text.h <= 1248);
    if (L.pic) assert.ok(L.pic.y >= 288 && L.pic.y + L.pic.h <= 1248);
  }
  const b1 = AE.bubbles(14, 1080, 1920);
  assert.deepEqual(AE.bubbles(14, 1080, 1920), b1);
  assert.ok(b1.every((q) => q.s >= 30 && q.x >= 0 && q.x + q.s <= 1080 && q.rise > 5));
  const P = AE.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" });
  assert.equal(P.gel, "#e4572e");
  assert.notEqual(P.skyTop, AE.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#2ee45a" }).skyTop);
});

test("reel and aero: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "reel" && !!window.PulseReel'));
  assert.ok(html.includes('data.lookWorld === "aero" && !!window.PulseAero'));
  assert.ok(html.includes("lib/poster-reel.js") && html.includes("lib/frutiger-aero.js"));
  assert.ok(html.includes('LOOKWORLD === "reel" || LOOKWORLD === "aero"'));
  for (const s of [srcR, srcA]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("poster-reel and frutiger-aero expand to their parts and are catalogued", () => {
  for (const [id, world] of [["poster-reel", "reel"], ["frutiger-aero", "aero"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
