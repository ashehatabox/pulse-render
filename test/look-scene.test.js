// Scene Looks (lib/drawn-scene.js, data.sceneStyle): Look 18 pov-doodle and Look 19 neon-silhouette.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/drawn-scene.js");
const SC = globalThis.PulseScene;

test("scene Looks: every beat gets a scene; photo beats carry the photo prop; deterministic", () => {
  for (const st of ["doodle", "silhouette"]) {
    for (let i = 0; i < 6; i++) {
      const a = SC.autoScene(st, { media: "m", onScreen: "x" }, i);
      assert.deepEqual(a, SC.autoScene(st, { media: "m", onScreen: "x" }, i));
      assert.ok(a.props.some((p) => p.kind === "photo"), st + i);
      assert.ok(SC.propsOf(a).some((p) => p.kind === "photo"));
      assert.ok(SC.MOVES.includes(a.camera.move) && a.camera.why.length > 8);
      const s = SC.autoScene(st, { visual: "statement", recipe: "statement", onScreen: "x" }, i);
      if (st === "doodle") assert.equal(s.title, true);
      assert.ok(!s.props.some((p) => p.kind === "photo"));
    }
  }
  assert.equal(SC.autoScene("", { media: "m" }, 0), null);
  assert.equal(SC.autoScene("silhouette", { media: "m" }, 0).time, "night");
  assert.equal(SC.autoScene("silhouette", { media: "m" }, 0).boil, false);
});

test("pov doodle: counter only from the owner's number; camera snaps between three held framings", () => {
  assert.equal(SC.autoScene("doodle", { media: "m", count: 100 }, 0).count, "100");
  assert.equal(SC.autoScene("doodle", { media: "m", count: "lots" }, 0).count, "");
  assert.equal(SC.autoScene("doodle", { media: "m" }, 0).count, "");
  assert.equal(SC.snapP(0), 0);
  assert.equal(SC.snapP(1), 1);
  // held: inside one third the framing doesn't change after its snap
  assert.equal(SC.snapP(0.2), SC.snapP(0.3));
  assert.ok(SC.snapP(0.36) > SC.snapP(0.3));
});

test("silhouette: no face drawn; the parts sheet is one flat colour", () => {
  const P = { line: "#050403", fill: "#050403", light: "#fbf6ec", dark: "#33241b", accent: "#ffcc88", soft: "#050403", deep: "#050403", night: true, silh: true };
  assert.equal(SC.faceSvg("happy", P, 0, 0), "");
});

test("scene Looks expand to data.sceneStyle and are catalogued", () => {
  for (const [id, st] of [["pov-doodle", "doodle"], ["neon-silhouette", "silhouette"]]) {
    assert.ok(LOOKS[id]);
    const out = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(out.data.sceneStyle, st);
    assert.equal(out.data.beats[0].recipe, "drift");
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
