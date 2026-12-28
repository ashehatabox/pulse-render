// Look 35 Coloured shadow theatre (lib/shadow-theatre.js) and Look 36 Mid-century limited animation (lib/mid-century.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/shadow-theatre.js");
require("../templates/director/lib/mid-century.js");
const SH = globalThis.PulseShadow;
const UP = globalThis.PulseUpa;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const cut = readFileSync(new URL("../src/cutout.js", import.meta.url), "utf8");
const srcS = readFileSync(new URL("../templates/director/lib/shadow-theatre.js", import.meta.url), "utf8");
const srcU = readFileSync(new URL("../templates/director/lib/mid-century.js", import.meta.url), "utf8");
const inside = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H;

test("shadow theatre: screen, line and puppet in the frame; 9:16 words and puppet inside the band; puppet fitted on its foot", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = SH.layout(W, H);
    for (const b of [L.screen, L.line, L.puppet]) assert.ok(inside(b, W, H), `${W}x${H}`);
    for (const b of [L.line, L.puppet]) assert.ok(b.x >= L.screen.x && b.y >= L.screen.y && b.y + b.h <= L.screen.y + L.screen.h, "on the screen");
  }
  const T = SH.layout(1080, 1920);
  for (const b of [T.line, T.puppet]) assert.ok(b.y >= 288 && b.y + b.h <= 1440, "9:16 band (rods may run to the screen foot)");
  assert.ok(T.line.y + T.line.h <= T.puppet.y, "line above the puppet");
  const f = SH.fitPuppet(null, 400, 200, T.puppet);
  assert.ok(f.w <= T.puppet.w + 0.5 && f.h <= T.puppet.h + 0.5 && Math.abs(f.y + f.h - (T.puppet.y + T.puppet.h)) < 0.5, "stands on the area's foot");
  for (const brand of [{ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, { ground: "#f6f0e2", ink: "#1b1b1b", accent: "#3a2a7a" }]) {
    const P = SH.palette(brand);
    assert.notEqual(P.lamp, P.shadow);
    for (const k of ["gel1", "gel2", "gel3", "shadow", "lamp"]) assert.ok(/^#[0-9a-f]{6}$/.test(P[k]), k);
  }
  assert.ok(SH.filters(SH.palette({}), 10.8).includes('id="shLeather"'));
});

test("mid-century: line and card inside the frame and the 9:16 band; held drawings; seeded scenery", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = UP.layout(W, H, 5);
    assert.ok(inside(L.line, W, H));
    const c = L.card;
    assert.ok(c.cx - c.w / 2 >= 0 && c.cx + c.w / 2 <= W && c.cy - c.h / 2 >= 0 && c.cy + c.h / 2 <= H);
    assert.ok(L.step >= W, "a beat's neighbours stay off screen while it holds");
    assert.ok(L.stripW >= W + 4 * L.step);
  }
  const T = UP.layout(1080, 1920, 3);
  assert.ok(T.line.y >= 288 && T.card.cy + T.card.h / 2 <= 1248 + 100);
  const e = UP.onTwos((p) => p, 11);
  const vals = new Set(); for (let p = 0; p <= 1; p += 0.01) vals.add(e(p));
  assert.ok(vals.size <= 12, "eleven steps + start");
  const P = UP.palette({ ground: "#13232b", ink: "#eef2ee", accent: "#e2573b" });
  assert.equal(UP.scenery(P, T, 1920, 9).near, UP.scenery(P, T, 1920, 9).near, "seeded");
  assert.notEqual(UP.scenery(P, T, 1920, 9).near, UP.scenery(P, T, 1920, 10).near);
});

test("shadow and upa: wired as Look worlds; shadow gets cut-outs; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "shadow" && !!window.PulseShadow'));
  assert.ok(html.includes('data.lookWorld === "upa" && !!window.PulseUpa'));
  assert.ok(html.includes("lib/shadow-theatre.js") && html.includes("lib/mid-century.js"));
  assert.ok(html.includes('LOOKWORLD === "shadow" || LOOKWORLD === "upa"'));
  assert.ok(cut.includes('full.data?.lookWorld === "shadow"'));
  for (const s of [srcS, srcU]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "plain seekable tweens");
  }
});

test("shadow-theatre and mid-century expand to their parts and are catalogued", () => {
  for (const [id, world] of [["shadow-theatre", "shadow"], ["mid-century", "upa"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
