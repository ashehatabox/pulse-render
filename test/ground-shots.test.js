import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import catalog from "../src/motion-catalog.json" with { type: "json" };

// On a cream brand kit these shots put the cream itself under the headline, and the shade behind the words used to follow
// the photo alone: white on cream in 23 of them (stills, 2026-12-23).
const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
const list = (name) => JSON.parse(new RegExp(`const ${name} = (\\[[^\\]]*\\]);`).exec(html)[1]);
const items = catalog.items ?? catalog;

test("every shot that shrinks its photo on the brand's ground shades its line there", () => {
  const known = new Set(items.map((m) => m.use?.recipe).filter(Boolean));
  const ground = list("ON_GROUND");
  for (const r of ground) assert.ok(known.has(r), `${r} is no shot in the catalog`);
  // The later object shots all "close into a round / a coin / a sleeve": a new one has to join the list.
  const closes = items.filter((m) => m.kind === "shot" && !m.retired && m.use?.recipe && /~0\.4\d? s in[^;]*it closes (in)?to/.test(m.safe ?? "")).map((m) => m.use.recipe);
  assert.ok(closes.length >= 14, String(closes.length));
  for (const r of closes) assert.ok(ground.includes(r), `${r} shows the brand's ground under its line`);
});

test("the paper openers lift the shade over their own page, under the words", () => {
  const page = list("PAGE_FX");
  for (const k of page) assert.ok(items.some((m) => m.use?.[k]), k);
  assert.match(html, /tl\.set\(\["#shade", "#shade2", "#shade3"\], \{ zIndex: 6 \}, a\)/);
  assert.match(html, /id="cards"[^>]*z-index: 7/);
});

test("a text card straight into the end card leaves later, and the name starts sooner", () => {
  // 0.26 s of bare ground stood between them, which fails the hard "no gaps" check (render, 2026-12-23).
  assert.match(html, /const cardToEnd = \(i\) => i >= 0 && i \+ 1 === endIdx && recipeOf\(B\[i\], i\) === "statement"/);
  assert.match(html, /cardToEnd\(i\) \? 0\.2 : 0\.35/);
  assert.match(html, /endAt \+ \(cardToEnd\(endIdx - 1\) \? 0\.05 : 0\.2\)/);
});

test("the recap's last grid stands on the brand's page, so its line is written in the brand's ink", () => {
  // White on cream in stills of a nine-photo recap (2026-12-23); the notes shot got the shade of its neighbours.
  assert.match(html, /recipeOf\(b, i\) === "recapgrid" \? " onground"/);
  assert.ok(list("ON_GROUND").includes("notes"));
});
