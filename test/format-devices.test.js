import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Format devices (templates/director/lib/format-devices.js): the time ladder (beat.rung), the lab dashboard
// (beat.trial) and the locked-repeat tag (beat.again) — planning, the kicker hand-over and layout.
require("../templates/director/lib/format-devices.js");
const D = globalThis.PulseDevices;

const beat = (start, extra) => ({ start, seconds: 3, onScreen: "A line", media: "m", ...extra });
const end = (start) => ({ start, seconds: 3, visual: "end", recipe: "end", onScreen: "" });

test("a device needs two beats of its kind; the end card never counts", () => {
  assert.deepEqual(D.plan([beat(0, { rung: { label: "4 hours", n: 1, of: 1 } }), end(3)]), {});
  const P = D.plan([beat(0, { rung: { label: "20 minutes", n: 1, of: 2 } }), beat(3, { rung: { label: "4 hours", n: 2, of: 2 } }), { ...end(6), rung: { label: "x" } }]);
  assert.equal(P.rung.items.length, 2);
  assert.equal(P.rung.of, 2);
  assert.deepEqual(P.rung.items.map((q) => q.n), [1, 2]);
});

test("prepare takes the label off the kicker (it is drawn once), in the video's language", () => {
  const B = [beat(0, { kicker: "Bolsa", trial: { label: "Plastic bag", result: "failed", n: 1, of: 2 } }), beat(3, { kicker: "Tabla", trial: { label: "Board", result: "held", n: 2, of: 2 } }), beat(6, { kicker: "Keep me" }), end(9)];
  const P = D.prepare(B);
  assert.equal(B[0].kicker, "");
  assert.equal(B[1].kicker, "");
  assert.equal(B[2].kicker, "Keep me");
  assert.deepEqual(P.trial.items.map((q) => [q.label, q.result]), [["Bolsa", "failed"], ["Tabla", "held"]]);
  // a lone trial is not drawn, so its kicker stays
  const C = [beat(0, { kicker: "Solo", trial: { label: "Solo", result: "held", n: 1, of: 1 } }), end(3)];
  D.prepare(C);
  assert.equal(C[0].kicker, "Solo");
});

test("the running gag: repeats counted, the return brings the first occasion back, runs split around the break", () => {
  const B = [
    beat(0, { again: { label: "Monday", n: 1, of: 3 } }),
    beat(3, { again: { label: "Tuesday", n: 2, of: 3 } }),
    beat(6, { again: { label: "Wednesday", n: 3, of: 3 } }),
    beat(9, {}),
    beat(12, {}),
    beat(15, { again: { back: true } }),
    end(18),
  ];
  const P = D.plan(B);
  assert.equal(P.again.of, 3);
  assert.equal(P.again.items[3].back, true);
  assert.equal(P.again.items[3].label, "Monday");
  assert.equal(P.again.runs.length, 2);
  assert.deepEqual(P.again.runs.map((r) => r.map((q) => q.i)), [[0, 1, 2], [5]]);
});

test("labels are cut to 18 letters and the order never exceeds `of`", () => {
  const P = D.plan([beat(0, { rung: { label: "A very long label that goes on", n: 1, of: 2 } }), beat(3, { rung: { label: "Next", n: 9, of: 2 } }), end(6)]);
  assert.ok(P.rung.items[0].label.length <= 18);
  assert.equal(P.rung.items[1].n, 2);
});

test("layout keeps the devices between the 9:16 headline and the captions, inside the safe band", () => {
  const g = D.layout(1080, 1920);
  assert.ok(g.top >= 288 + 300 && g.bot <= 1248);
  const s = D.layout(1080, 1080);
  assert.ok(s.top >= 0.44 * 1080 && s.bot <= 0.7 * 1080 + 1);
});

test("the Director loads the devices, hands the kicker over and holds a gag's frame still", () => {
  const html = fs.readFileSync(path.join(__dirname, "../templates/director/index.html"), "utf8");
  assert.match(html, /lib\/format-devices\.js/);
  assert.match(html, /window\.PulseDevices\.prepare\(B\)/);
  assert.match(html, /window\.PulseDevices\.build\(/);
  assert.match(html, /b\.again && DEVICES && DEVICES\.again/);
  const src = fs.readFileSync(path.join(__dirname, "../templates/director/lib/format-devices.js"), "utf8");
  assert.doesNotMatch(src, /Math\.random|Date\.now|setTimeout/);
});
