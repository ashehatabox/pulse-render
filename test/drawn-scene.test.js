// E16 drawn scenes (lib/drawn-scene.js): prop kit, depth layers with parallax, doodle character parts sheet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/drawn-scene.js");
const SC = globalThis.PulseScene;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = readFileSync(new URL("../templates/director/lib/drawn-scene.js", import.meta.url), "utf8");
const P = { line: "#111111", fill: "#ffffff", light: "#fbf6ec", dark: "#33241b", accent: "#d99a4e", soft: "#dddddd", deep: "#444444", night: false };

test("scene: the template loads and builds drawn scenes, deterministic, no clock", () => {
  assert.match(html, /lib\/drawn-scene\.js/);
  assert.match(html, /window\.PulseScene\.build\(/);
  assert.doesNotMatch(src, /Math\.random|Date\.now|performance\.now|setTimeout|setInterval/);
});

test("scene: layouts give valid props on real depth layers; unknown kinds dropped; `only` replaces the set", () => {
  for (const name of Object.keys(SC.LAYOUTS)) {
    for (const p of SC.propsOf({ layout: name })) {
      assert.ok(SC.PROPS.includes(p.kind));
      assert.ok(p.depth in SC.DEPTHS);
    }
  }
  const own = SC.propsOf({ layout: "desk", only: true, props: [{ kind: "cup" }, { kind: "logo" }] });
  assert.deepEqual(own.map((p) => p.kind), ["cup"]);
  assert.equal(SC.layoutOf("nope"), "desk");
});

test("scene: parallax — front layers move more than back ones; hold does not move; ends exact", () => {
  for (const m of ["push-in", "pull-back", "truck-left", "truck-right", "rise", "settle"]) {
    const mid = (f) => SC.camera(m, 0.7, f);
    const back = mid(SC.DEPTHS.sky), front = mid(SC.DEPTHS.fg);
    const mag = (c) => Math.abs(c.x) + Math.abs(c.y) + Math.abs(c.s - 1);
    assert.ok(mag(front) > mag(back), m);
  }
  assert.deepEqual(SC.camera("hold", 0.5, 1.5), { x: 0, y: 0, s: 1 });
  assert.equal(SC.camera("pull-back", 1, 1).s, 1);
  assert.equal(SC.moveOf("epic"), "hold");
});

test("scene: poses are pure functions of time; walk alternates legs; turn ends facing the lens", () => {
  assert.deepEqual(SC.pose("wave", "wave", 1.3), SC.pose("wave", "wave", 1.3));
  const a = SC.pose("stand", "walk", 0.15), b = SC.pose("stand", "walk", 0.15 + 1 / 3.2);
  assert.ok(Math.sign(a.hL) !== Math.sign(b.hL));
  assert.equal(SC.pose("stand", "turn", 2).turn, 1);
  assert.equal(SC.pose("stand", "turn", 0).turn, 0);
  for (const p of SC.POSES) assert.ok(Number.isFinite(SC.pose(p, "idle", 0.4).aR));
});

test("scene: 16 expressions, each draws a face; props carry only the owner's words and numbers", () => {
  assert.equal(SC.EXPRS.length, 16);
  for (const e of SC.EXPRS) assert.ok(SC.faceSvg(e, P, 0, 0).length > 40, e);
  assert.doesNotMatch(SC.propSvg("calendar", P, {}).svg, /<text/);
  assert.match(SC.propSvg("calendar", P, { number: 100 }).svg, />100</);
  assert.doesNotMatch(SC.propSvg("calendar", P, { number: "12%" }).svg, /<text/);
  assert.doesNotMatch(SC.propSvg("bubble", P, {}).svg, /<text/);
  assert.match(SC.propSvg("bubble", P, { text: "Hi <there>" }).svg, /Hi &lt;there&gt;/);
  assert.doesNotMatch(SC.propSvg("chart", P, {}).svg, /<text/);
  for (const k of SC.PROPS) assert.ok(SC.propSvg(k, P, {}).svg.length > 20, k);
});

test("scene: catalogued as shot.drawn-scene with engine and render cost", () => {
  const m = MOTION.find((x) => x.id === "shot.drawn-scene");
  assert.ok(m && m.engine && m.renderCost);
  assert.deepEqual(m.use, { scene: true });
});
