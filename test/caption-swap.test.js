import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const TEMPLATES = ["director", "audiogram", "faceless-narrated", "personalised", "screen-demo", "kinetic-text"];

/** Runs a template's own caption timing on a list of groups and says what is asked of the timeline. */
const swap = (html, groups, endAt = 60) => {
  const part = html.slice(html.indexOf("// <caption-swap>"), html.indexOf("// </caption-swap>"));
  const run = new Function("tl", "groups", "g", "gi", "d", "endAt", "next", "end", "OUT", part);
  const calls = [];
  groups.forEach((g, gi) => {
    const next = groups[gi + 1] ? groups[gi + 1].start - 0.08 : Infinity;
    const say = (how) => (...a) => calls.push({ gi, how, at: a.at(-1), to: a.at(-2).opacity });
    run({ set: say("set"), to: say("fade"), fromTo: say("fade") }, groups, g, gi, {}, endAt, next, Math.min(g.end + 0.25, endAt, next), "power2.in");
  });
  return calls;
};

for (const t of TEMPLATES) {
  test(`${t}: a line that runs on takes the last one's place on the same frame, others still fade`, async () => {
    const html = await readFile(new URL(`../templates/${t}/index.html`, import.meta.url), "utf8");
    const c = swap(html, [
      { start: 1, end: 2 },
      { start: 2.1, end: 3 },
      { start: 5, end: 6 },
    ]);
    const of = (gi, to) => c.find((x) => x.gi === gi && x.to === to);
    assert.deepEqual([of(0, 1).how, of(0, 0).how, of(1, 1).how, of(1, 0).how, of(2, 1).how, of(2, 0).how], ["fade", "set", "set", "fade", "fade", "fade"]);
    assert.equal(of(0, 0).at, of(1, 1).at); // the very same moment, or a frame shows neither or both
    assert.match(html, /\.cap \{[^}]*opacity: 0/); // what `set` starts from
  });
}

test("a line the next one follows after a single short word still gets its time", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  const c = swap(html, [
    { start: 1, end: 1.1 },
    { start: 1.15, end: 2 },
  ]);
  assert.equal(c.every((x) => x.how === "fade"), true);
});
