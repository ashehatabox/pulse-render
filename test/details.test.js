// The small drawings Pulse's plans can ask for on a photo (Pulse's details.ts): a ticked list, tags, a date, a place.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { MOTION } from "../src/motion-catalog.js";

const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
/** One device's own piece of the Director's script. */
const piece = (id) => {
  const at = html.lastIndexOf(`// ${id}: b.`);
  assert.ok(at > 0, id);
  return html.slice(at, html.indexOf("\n      });\n", at));
};

test("the catalog names what each drawing shows, so Pulse only plans the ones this engine draws right", () => {
  const said = MOTION.filter((m) => m.kind !== "look" && m.use.details).map((m) => [m.use.details, m.id]);
  assert.deepEqual(said.sort(), [["date", "text.calendar"], ["list", "text.checklist"], ["place", "overlay.pin"], ["tags", "text.chips"]]);
});

test("a list is ticked whole or not drawn: a missing ingredient is a false list", () => {
  const p = piece("text.checklist");
  assert.match(p, /const list = items\.slice\(0, 4\);\s+const STEP = Math\.min\(0\.75, room \/ \(list\.length - 1\)\);\s+if \(STEP < 0\.42\) return;/);
  assert.doesNotMatch(p, /Math\.floor\(room/);
  // Four rows in a square frame come down in size instead of running into the captions.
  assert.match(p, /panel\.offsetHeight > most/);
});

test("lines and labels on a photo read with a cream brand kit too", () => {
  assert.doesNotMatch(piece("overlay.measure"), /S\.brand\.ink/);
  assert.match(html, /\.calfx \.cmon \{[^}]*color: var\(--cta-ink, #2a1f18\)/);
});
