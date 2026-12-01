import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOTION, KINDS, activeMotion, pickable, countsByKind, catalogJson } from "../src/motion-catalog.js";

const director = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");

test("motion catalog: unique ids, known kinds, tags filled", () => {
  const ids = new Set();
  for (const m of MOTION) {
    assert.ok(!ids.has(m.id), "duplicate id " + m.id);
    ids.add(m.id);
    assert.ok(KINDS.includes(m.kind), m.id + " kind");
    assert.ok(["calm", "lively", "punchy"].includes(m.tags.energy), m.id + " energy");
    assert.ok(m.tags.mood.length && m.tags.bestFor.length, m.id + " tags");
    assert.ok(m.id.startsWith(m.kind + "."), m.id + " id starts with its kind");
  }
});

test("motion catalog: every added item names an existing item it differs from, a source, safe settings and scores of 8+", () => {
  const added = MOTION.filter((m) => m.differsFrom);
  assert.ok(added.length >= 5);
  for (const m of added) {
    const closest = m.differsFrom.split(" ")[0];
    assert.ok(MOTION.some((o) => o.id === closest && o.id !== m.id), m.id + " differsFrom names a real id");
    assert.ok(m.source && m.safe, m.id + " source and safe");
    assert.ok(m.scores, m.id + " scored");
    for (const [k, v] of Object.entries(m.scores)) assert.ok(v >= 8 || m.retired, `${m.id} ${k} ${v}`);
  }
});

test("motion catalog: retired items are left out of picking", () => {
  assert.equal(activeMotion().length, MOTION.filter((m) => !m.retired).length);
  assert.ok(pickable("transition").some((m) => m.id === "transition.zoom-through"));
  assert.ok(pickable("shot", { energy: "lively", mood: "playful" }).some((m) => m.id === "shot.polaroid"));
  const c = countsByKind();
  assert.equal(Object.values(c).reduce((a, b) => a + b, 0), activeMotion().length);
});

test("director template knows every added item's switch", () => {
  assert.match(director, /data\.pattern === "pov-montage"/);
  assert.match(director, /b\.recipe === "polaroid"/);
  assert.match(director, /b\.transition === "zoom"/);
  assert.match(director, /b\.textFx === "highlight"/);
  assert.match(director, /typeof b\.time === "string"/);
  assert.match(director, /data\.pattern === "process-reveal"/);
  assert.match(director, /data\.pattern === "loop"/);
  assert.match(director, /b\.recipe === "break"/);
  assert.match(director, /b\.transition === "blackout"/);
  assert.match(director, /const co = b\.callout/);
  assert.match(director, /data\.pattern === "catalog"/);
  assert.match(director, /b\.transition === "whip"/);
  assert.match(director, /b\.recipe === "snap"/);
  assert.match(director, /b\.textFx === "outline"/);
  assert.match(director, /b\.ask \|\|/);
  assert.match(director, /b\.answer \|\|/);
  assert.match(director, /data\.pattern === "pingpong"/);
  assert.match(director, /b\.recipe === "wordmask"/);
  assert.match(director, /Number\(b\.countdown\)/);
  assert.match(director, /b\.transition === "bounce"/);
  assert.match(director, /b\.textFx === "type"/);
  assert.match(director, /data\.pattern === "recap"/);
  assert.match(director, /data\.pattern === "peek"/);
  assert.match(director, /b\.transition === "leak"/);
  assert.match(director, /b\.textFx === "circle"/);
  assert.match(director, /b\.toggle \|\|/);
  assert.match(director, /b\.recipe === "behind"/);
  assert.match(director, /b\.recipe === "spotlight"/);
  assert.match(director, /data\.pattern === "quote"/);
  assert.match(director, /b\.transition === "ink"/);
  assert.match(director, /b\.sparkle/);
  assert.match(director, /data\.pattern === "dump"/);
  assert.match(director, /b\.transition === "double"/);
  assert.match(director, /b\.recipe === "arch"/);
  assert.match(director, /b\.textFx === "split"/);
  assert.match(director, /b\.textFx === "slot"/);
  assert.match(director, /data\.pattern === "story-film"/);
  assert.match(director, /b\.textFx === "wordart"/);
  assert.match(director, /Array\.isArray\(b\.chat\)/);
  assert.match(director, /b\.transition === "clock"/);
  assert.match(director, /data\.pattern === "stages"/);
  assert.match(director, /b\.textFx === "blank"/);
  assert.match(director, /b\.transition === "blinds"/);
  assert.match(director, /typeof b\.marquee === "string"/);
  assert.match(director, /luxe: \{/);
  assert.match(director, /data\.pattern === "comeback"/);
  assert.match(director, /b\.transition === "glitch"/);
  assert.match(director, /b\.textFx === "scramble"/);
  assert.match(director, /data\.series/);
  assert.match(director, /scrapbook: \{/);
  assert.match(director, /b\.recipe === "rack"/);
  assert.match(director, /festive: \{/);
  assert.match(director, /b\.recipe === "unwrap"/);
  assert.match(director, /data\.loading === "string"/);
  assert.match(director, /b\.recipe === "triptych"/);
  assert.match(director, /b\.textFx === "beat"/);
  assert.match(director, /b\.loupe/);
  assert.match(director, /b\.textFx === "strike"/);
  assert.match(director, /b\.steam/);
  assert.match(director, /b\.transition === "tiles"/);
  assert.match(director, /b\.recipe === "filmstrip"/);
  assert.match(director, /pastel: \{/);
  assert.match(director, /data\.pattern === "encore"/);
  assert.match(director, /b\.textFx === "wave"/);
  assert.match(director, /b\.transition === "peel"/);
  assert.match(director, /b\.bokeh/);
  assert.match(director, /retro: \{/);
  assert.match(director, /b\.recipe === "tree"/);
  assert.match(director, /b\.textFx === "neon"/);
  assert.match(director, /b\.transition === "switch"/);
  assert.match(director, /b\.arrow/);
  assert.match(director, /zine: \{/);
  assert.match(director, /b\.checklist/);
  assert.match(director, /b\.poll/);
  assert.match(director, /b\.burst/);
  assert.match(director, /b\.transition === "burn"/);
  assert.match(director, /b\.recipe === "pip"/);
  assert.match(director, /data\.pattern === "ranking"/);
  assert.match(director, /b\.transition === "ripple"/);
  assert.match(director, /b\.redact/);
  assert.match(director, /b\.like/);
  assert.match(director, /b\.transition === "spin"/);
  assert.match(director, /digicam: \{/);
  assert.match(director, /b\.transition === "swing"/);
  assert.match(director, /b\.recipe === "droste"/);
  assert.match(director, /b\.textFx === "shine"/);
  assert.match(director, /b\.recipe === "miniature"/);
  assert.match(director, /b\.recipe === "mirror"/);
  assert.match(director, /b\.transition === "pixel"/);
  assert.match(director, /b\.focus/);
  assert.match(director, /b\.confetti/);
  assert.match(director, /b\.receipt/);
  assert.match(director, /data\.pattern === "advent"/);
  assert.match(director, /b\.recipe === "gallery"/);
  assert.match(director, /b\.transition === "luma"/);
  assert.match(director, /b\.textFx === "track"/);
  assert.match(director, /halation: \{/);
  assert.match(director, /b\.lights/);
  assert.match(director, /b\.textFx === "block"/);
  assert.match(director, /b\.transition === "fold"/);
  assert.match(director, /b\.shadows/);
  assert.match(director, /b\.giftTag/);
  assert.match(director, /b\.recipe === "fisheye"/);
  assert.match(director, /b\.transition === "scan"/);
  assert.match(director, /b\.textFx === "echo"/);
  assert.match(director, /b\.ribbon/);
  assert.match(director, /bauhaus: \{/);
  assert.match(director, /b\.transition === "pass"/);
  assert.match(director, /b\.transition === "frost"/);
  assert.match(director, /b\.textFx === "glass"/);
  assert.match(director, /b\.recipe === "dolly"/);
  assert.match(director, /b\.recipe === "puzzle"/);
  assert.match(director, /b\.transition === "halftone"/);
  assert.match(director, /b\.sparkler/);
  assert.match(director, /b\.textFx === "bleed"/);
  assert.match(director, /b\.recipe === "fogwipe"/);
  assert.match(director, /b\.recipe === "equation"/);
  assert.match(director, /b\.recipe === "intro"/);
  assert.match(director, /b\.define/);
  assert.match(director, /b\.badge/);
  assert.match(director, /b\.pin/);
  assert.match(director, /b\.transition === "grid"/);
  assert.match(director, /data\.pattern === "stories"/);
  assert.match(director, /chalk: \{/);
  assert.match(director, /b\.transition === "shake"/);
  assert.match(director, /b\.recipe === "turntable"/);
  assert.match(director, /b\.dust/);
});

test("director template stays deterministic", () => {
  assert.doesNotMatch(director, /Math\.random|setTimeout|setInterval|transition:\s/);
});

test("motion-catalog.json (what Pulse's Director shops from) is up to date: run `npm run catalog`", () => {
  const file = readFileSync(new URL("../src/motion-catalog.json", import.meta.url), "utf8");
  assert.equal(file, catalogJson(), "src/motion-catalog.json is out of date; run `npm run catalog`");
  assert.equal(JSON.parse(file).items.length, MOTION.length);
});
