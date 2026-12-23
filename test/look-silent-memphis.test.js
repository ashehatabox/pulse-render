// Look 22 silent film (lib/silent-film.js) and Look 23 Memphis 80s (lib/memphis-80s.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/silent-film.js");
require("../templates/director/lib/memphis-80s.js");
const SF = globalThis.PulseSilent;
const MP = globalThis.PulseMemphis;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcS = readFileSync(new URL("../templates/director/lib/silent-film.js", import.meta.url), "utf8");
const srcM = readFileSync(new URL("../templates/director/lib/memphis-80s.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + (b.h || 0) <= H + 0.5;

test("silent: the gate stays in the frame; on 9:16 the intertitle's words sit inside the 288-1248 px band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SF.layout(W, H);
    assert.ok(inFrame(L.gate, W, H) && inFrame(L.text, W, H), `${W}x${H}`);
  }
  const L = SF.layout(1080, 1920);
  assert.ok(L.text.y >= 288 && L.text.y + L.text.h <= 1248);
});

test("silent: cards hold a reading time, never more than half a photo beat; the film is stepped 18 times a second", () => {
  assert.equal(SF.cardSeconds("Three words here", 4, true), 1.2);
  assert.ok(Math.abs(SF.cardSeconds("one two three four five six seven", 8, true) - 2.2) < 1e-9);
  assert.equal(SF.cardSeconds("a very long line that goes on and on and on", 3, true), 1.5);
  assert.equal(SF.cardSeconds("statement", 3.2, false), 3.2);
  assert.deepEqual(SF.step(1.0, 10.8), SF.step(1.05, 10.8));
  assert.notEqual(SF.step(1.0, 10.8).s, SF.step(1.06, 10.8).s);
  for (let s = 0; s < 40; s++) {
    const st = SF.step(s / 18, 10.8);
    assert.ok(st.flicker > 0 && st.flicker < 0.1 && Math.abs(st.wx) <= 1.7 && Math.abs(st.wy) <= 2.2);
  }
});

test("memphis: boxes in the frame and the band; candy colours turn round the wheel; parts avoid the line", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) for (const photo of [true, false]) {
    const L = MP.layout(W, H, photo);
    for (const b of [L.text, L.pic].filter(Boolean)) assert.ok(inFrame(b, W, H), `${W}x${H} ${photo}`);
  }
  for (const photo of [true, false]) {
    const L = MP.layout(1080, 1920, photo);
    assert.ok(L.text.y >= 288 && L.text.y + L.text.h <= 1248);
    if (L.pic) assert.ok(L.pic.y >= 288 && L.pic.y + L.pic.h <= 1248);
  }
  const P = MP.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(new Set(P.candy).size, 3);
  assert.ok(P.candy.every((c) => /^#[0-9a-f]{6}$/.test(c)) && /^#[0-9a-f]{6}$/.test(P.ground));
  assert.deepEqual([0, 1, 2, 3, 4].map(MP.shapeOf), ["arch", "circle", "slab", "pill", "arch"]);
  const L = MP.layout(1080, 1920, true);
  const sp = MP.spots(2, 1080, 1920, L);
  assert.deepEqual(MP.spots(2, 1080, 1920, L), sp);
  assert.ok(sp.length >= 5);
  for (const s of sp) assert.ok(!(s.x + s.s > L.text.x && s.x < L.text.x + L.text.w && s.y + s.s > L.text.y && s.y < L.text.y + L.text.h));
});

test("silent and memphis: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "silent" && !!window.PulseSilent'));
  assert.ok(html.includes('data.lookWorld === "memphis" && !!window.PulseMemphis'));
  assert.ok(html.includes("lib/silent-film.js") && html.includes("lib/memphis-80s.js"));
  assert.ok(html.includes('LOOKWORLD === "silent" || LOOKWORLD === "memphis"'));
  for (const s of [srcS, srcM]) assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
});

test("silent-film and memphis-80s expand to their parts and are catalogued", () => {
  for (const [id, world] of [["silent-film", "silent"], ["memphis-80s", "memphis"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
