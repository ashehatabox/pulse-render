// Looks audit 31 (run 131, Video styles run 57): all 73 Looks as stills on two brands × two Formats + a dark kit.
// A pale accent (the dark kit's #d99a4e) printed its emphasis word on a pale page in three Looks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../templates/director/lib/shadow-theatre.js");
require("../templates/director/lib/mid-century.js");
require("../templates/director/lib/ink-cartoon.js");
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const con = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) + (parseInt(b.slice(i, i + 2), 16) - parseInt(a.slice(i, i + 2), 16)) * t).toString(16).padStart(2, "0")).join("");
const KITS = [
  { ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" }, // the dark kit that showed it
  { ground: "#f6efe4", ink: "#33241b", accent: "#b5562b" },
  { ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" },
  { ground: "#111111", ink: "#ffffff", accent: "#ffe066" },
  { ground: "#ffffff", ink: "#000000", accent: "#f7c8d0" },
];

test("shadow theatre: the emphasis word reads 3:1 on the lamp-lit screen where the line sits", () => {
  for (const b of KITS) {
    const P = globalThis.PulseShadow.palette(b);
    assert.ok(con(P.emph, mix(P.lamp, P.edge, 0.5)) >= 3, `${b.accent} → ${P.emph}`);
  }
});

test("mid-century: the emphasis word reads 3:1 on the cream cartouche", () => {
  for (const b of KITS) {
    const P = globalThis.PulseUpa.palette(b);
    assert.ok(con(P.emph, P.cart) >= 3, `${b.accent} → ${P.emph}`);
  }
  // a dark accent that already reads is left alone
  assert.equal(globalThis.PulseUpa.palette(KITS[1]).emph, "#b5562b");
});

test("ink cartoon: the word on the accent block takes whichever of ink or paper reads better", () => {
  for (const b of KITS) {
    const P = globalThis.PulseInk.palette(b);
    assert.ok(con(P.onAccent, P.accent) >= Math.max(con(P.ink, P.accent), con(P.paper, P.accent)) - 1e-9, b.accent);
    assert.ok(con(P.onAccent, P.accent) >= 3, b.accent);
  }
});

test("held pages move a little while they are read (no-freeze): mid-century's card rocks, ink cartoon's words-only card boils", () => {
  const { readFileSync } = require("node:fs");
  const lib = (f) => readFileSync(new URL(`../templates/director/lib/${f}`, import.meta.url), "utf8");
  assert.match(lib("mid-century.js"), /tl\.set\(g, \{ rotation: jc % 2 \? -0\.9 : 0\.9 \}, tc\)/);
  assert.match(lib("mid-century.js"), /r = 3\.4 \* u;/);
  assert.match(lib("ink-cartoon.js"), /tl\.set\(cp2\.node, \{ rotation: \[-2, -1\.3, -2\.6\]\[jb % 3\]/);
});
