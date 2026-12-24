import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const page = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
const block = (from) => page.slice(page.indexOf(from), page.indexOf("})();", page.indexOf(from)));

test("a pattern that shows the page round its photos has a dark one on a cream brand", () => {
  // A new pattern that clips the photos to a smaller frame belongs here: grey shades lie on its cream page otherwise.
  for (const name of ["SHAPES", "WIDEN"]) assert.match(block(`if (!${name}) return;`), /deepPage\(/, name);
});

test("the dark page lies under the pictures and steps aside for a text card", () => {
  const fn = page.slice(page.indexOf("const deepPage ="), page.indexOf("const startOf ="));
  assert.match(fn, /if \(!lightGround\) return;/);
  assert.match(fn, /offOnCards\(deep/);
  assert.match(fn, /insertBefore\(w, el\("glow"\)\)/);
});

test("a quote in a wide frame isn't held to the letters an upright row has", () => {
  assert.match(page, /\(wideFrame \? 32 : 18\) \/ longest/);
  assert.match(page, /className = "quoteveil"/);
});

test("a small window shows the whole picture made small, not the middle of a big one", () => {
  const widen = block("if (!WIDEN) return;");
  assert.match(widen, /q\.fit\.style\.transform = to/);
  assert.match(widen, /Math\.min\(1, Math\.max\(d\.ww \/ W, d\.hh \/ H\)\)/);
});

test("the line beside a print in a wide frame ends before the print begins", () => {
  assert.match(page, /\.wide \.card\.aside:not\(\.solo\) \{ right: 58%; \}/);
  assert.match(page, /=== "polaroid" && b\.media \? " aside"/);
});

test("a cut-out product stands in a dark studio, on a cream brand too", () => {
  const shot = (name) => { const at = page.search(new RegExp(`\\} else if \\(r === "${name}"`)); return page.slice(at, page.indexOf("} else if (r === ", at + 20)); };
  // The page colour under a shade is a muddy grey room; a new shot with a "dark studio plate" belongs here.
  for (const name of ["liftoff", "sunrise", "silhouette", "drop", "steady", "scale", "slice", "conveyor", "teleport", "motif", "gallery", "advcut", "filmstrip"]) {
    assert.match(shot(name), /STUDIO/, name);
    assert.doesNotMatch(shot(name), /S\.brand\.ground/, name);
  }
  // Two copies slide apart over a dark page, and the ring lies on the photo whatever the brand writes in.
  assert.match(shot("spotdiff"), /plate\.style\.background = STUDIO/);
  assert.match(shot("spotdiff"), /"stroke", LIGHT\)/);
});

test("a dark brand keeps its own ground and ink in the studio; a cream one takes its dark and light", () => {
  const src = page.slice(page.indexOf("const studioOf ="), page.indexOf("const [STUDIO, STUDIO_INK]"));
  const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * c[0] ** 2.2 + 0.7152 * c[1] ** 2.2 + 0.0722 * c[2] ** 2.2; };
  const studioOf = new Function("lum", "DARK", "LIGHT", `${src}; return studioOf;`)(lum, "#111111", "#ffffff");
  assert.deepEqual(studioOf({ ground: "#101b3d", ink: "#fbf6ec" }), ["#101b3d", "#fbf6ec"]);
  assert.deepEqual(studioOf({ ground: "#fbf6ec", ink: "#111111" }), ["#111111", "#ffffff"]);
  assert.deepEqual(studioOf({}), ["#33241b", "#fbf6ec"]);
});

test("a nested copy's frame is gone before it reaches the line", () => {
  assert.match(page, /d\.style\.outlineColor = rgba\(rim, on\)/);
});

test("a cut made of darkness is dark on a cream brand too, never a white flash", () => {
  const from = (at, to) => page.slice(page.indexOf(at), page.indexOf(to, page.indexOf(at)));
  // A new cut that covers the frame with a body, a lid, smoke or cloth belongs here.
  for (const [name, code] of Object.entries({
    blackout: from("const dip = (at) =>", "};"),
    pass: from("const pass = (node) =>", "const frostIn ="),
    smoke: from("const smoke = (node) =>", "const foldIn ="),
    blink: from("const blink = (node) =>", "const dk ="),
    drape: from("const drape = (node) =>", "const vel ="),
  })) {
    assert.match(code, /DARK/, name);
    assert.doesNotMatch(code, /S\.brand\.ground/, name);
  }
});
