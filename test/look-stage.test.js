// Look 7 showcase-3d (lib/showcase-3d.js): a real 3D gallery hall (Three.js, vendored) with a CSS fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";
import { threeScript } from "../src/build.js";
import { directorCutouts } from "../src/cutout.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/showcase-3d.js");
const ST = globalThis.PulseStage;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const src = readFileSync(new URL("../templates/director/lib/showcase-3d.js", import.meta.url), "utf8");

const B = [
  { start: 0, seconds: 3.4 },
  { start: 3.4, seconds: 3.2 },
  { start: 6.6, seconds: 3 },
  { start: 9.6, seconds: 3.2 },
];
const P = ST.plan(B, [0, 1, 2, 3], (i) => i === 2, 12.8);

test("stage: stations go down the hall; each hold starts after the dolly lands and ends when the next one starts", () => {
  assert.equal(P.length, 4);
  P.forEach((s, k) => {
    assert.equal(s.z, -k * ST.SP);
    assert.ok(s.b > s.a);
    if (k > 0) assert.ok(Math.abs(s.a - (B[k].start - ST.LEAD + ST.TRAVEL)) < 1e-9 && Math.abs(P[k - 1].b - (s.a - ST.TRAVEL)) < 1e-9);
  });
  assert.equal(P[2].st, true);
  assert.equal(P[3].b, 12.8);
});

test("stage: the camera is continuous across a dolly and moves forward down the hall", () => {
  for (const wide of [false, true]) {
    for (let k = 1; k < P.length; k++) {
      const t0 = P[k].a - ST.TRAVEL;
      const before = ST.camAt(P, t0 - 1e-4, wide), start = ST.camAt(P, t0 + 1e-4, wide);
      const end = ST.camAt(P, P[k].a - 1e-4, wide), after = ST.camAt(P, P[k].a + 1e-4, wide);
      for (let j = 0; j < 3; j++) {
        assert.ok(Math.abs(before.pos[j] - start.pos[j]) < 0.02, `start ${k} ${j}`);
        assert.ok(Math.abs(end.pos[j] - after.pos[j]) < 0.02, `end ${k} ${j}`);
      }
      assert.ok(after.pos[2] < before.pos[2]);
      assert.equal(ST.camAt(P, (t0 + P[k].a) / 2, wide).moving, true);
    }
  }
  assert.deepEqual(ST.camAt(P, 4.21, false), ST.camAt(P, 4.21, false));
});

test("stage: the turntable turns against the camera's arc and stays within about 20 degrees", () => {
  for (const s of P) {
    for (let t = s.a - ST.TRAVEL; t <= s.b; t += 0.25) assert.ok(Math.abs(ST.turnAt(s, t)) <= 0.36);
    const a0 = ST.holdPose(s, 0, false).pos[0], a1 = ST.holdPose(s, 1, false).pos[0];
    if (!s.st) assert.ok(Math.sign(a1 - a0) !== Math.sign(ST.turnAt(s, s.b) - ST.turnAt(s, s.a)));
  }
});

test("stage: the product plane keeps its shape inside its box", () => {
  for (const [bw, bh] of [[1600, 900], [500, 1200], [800, 800]]) for (const wide of [false, true]) {
    const z = ST.fitSize(bw, bh, wide);
    assert.ok(Math.abs(z.w / z.h - bw / bh) < 1e-9);
    assert.ok(z.h <= 2.05 + 1e-9 && z.w <= (wide ? 2.7 : 2.05) + 1e-9);
  }
});

test("stage: wired as a Look world; three is vendored with its licence and loaded only for this world; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "stage" && !!window.PulseStage'));
  assert.ok(html.includes(".look-stage .pic, .look-stage .vid, .look-stage #glow, .look-stage .cut"));
  assert.ok(html.includes("<!--__THREE__-->") && html.includes("lib/showcase-3d.js"));
  assert.ok(html.includes('LOOKWORLD === "glass" || LOOKWORLD === "stage"'));
  assert.ok(existsSync(new URL("../templates/director/vendor/three/three.min.js", import.meta.url)));
  assert.ok(readFileSync(new URL("../templates/director/vendor/three/LICENSE", import.meta.url), "utf8").includes("MIT License"));
  assert.ok(readFileSync(new URL("../templates/director/vendor/NOTICE", import.meta.url), "utf8").includes("three.js r149"));
  assert.ok(threeScript({ data: { lookWorld: "stage" } }).includes("vendor/three/three.min.js"));
  assert.equal(threeScript({ data: { lookWorld: "glass" } }), "");
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(src));
  assert.ok(src.includes('data.stageForce !== "css"') && src.includes("buildCss"));
});

test("stage: every photo beat asks the worker for a cut-out (statements and the end card don't)", async () => {
  const calls = [];
  const full = {
    template: "director",
    media: [{ id: "a", kind: "image" }, { id: "b", kind: "image" }],
    files: { a: "assets/media/a.jpg", b: "assets/media/b.jpg" },
    data: { lookWorld: "stage", beats: [{ media: "a", recipe: "drift" }, { media: "b", recipe: "statement" }, { visual: "end", recipe: "end" }] },
  };
  const run = async (py, args) => { calls.push(args[1]); return JSON.stringify({ ok: true, cover: 0.3, cx: 0.5, bottom: 0.8, left: 0.2, top: 0.2, right: 0.8, bottom2: 0.8, width: 1600, height: 1067 }); };
  const out = await directorCutouts(full, "/tmp/x", { run, log: () => {} });
  assert.equal(calls.length, 1);
  assert.equal(out.data.beats[0].lift, true);
  assert.ok(!out.data.beats[1].cutout);
});

test("showcase-3d expands to its parts and is catalogued", () => {
  const a = applyLook({ template: "director", data: { look: "showcase-3d", beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
  assert.equal(a.data.lookWorld, "stage");
  assert.equal(a.data.beats[0].recipe, "drift");
  assert.ok(LOOKS["showcase-3d"]);
  const e = MOTION.find((m) => m.id === "look.showcase-3d");
  assert.ok(e && e.kind === "look" && e.use.look === "showcase-3d" && !e.retired && e.engine === "three" && e.renderCost);
});
