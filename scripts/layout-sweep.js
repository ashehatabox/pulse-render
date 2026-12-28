#!/usr/bin/env node
// Puts the catalog's items through the finished video's own layout check, ten to a video, without rendering anything
// (about a minute a ten). An error there costs a real video readability points and makes it render twice, so a new shot,
// text effect or overlay goes through here before it goes in.
//
//   node scripts/layout-sweep.js --what fx|shot|overlay --media <dir with p0.jpg … p6.jpg>
//        [--only shot.stamp,shot.live] [--size 9:16] [--style editorial] [--kit cream|navy]
//
// Only items that need nothing from the plan: text effects (`textFx`), shots (`recipe`) and overlays that are a switch.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { buildProject } from "../src/build.js";
import { layoutCheck } from "../src/gates.js";
import { normalizeSpec } from "../src/spec.js";

const { values: a } = parseArgs({ options: { what: { type: "string", default: "fx" }, media: { type: "string" }, only: { type: "string" }, size: { type: "string", default: "9:16" }, style: { type: "string", default: "editorial" }, kit: { type: "string", default: "cream" } } });
const FRAME = { "9:16": [1080, 1920], "4:5": [1080, 1350], "1:1": [1080, 1080], "16:9": [1920, 1080] }[a.size];
const KIT = { cream: { ground: "#fbf6ec", ink: "#111111", accent: "#b3261e" }, navy: { ground: "#12213a", ink: "#f4efe6", accent: "#e8a55a" } }[a.kit];
const PICK = {
  fx: (i) => i.kind === "text" && i.use.textFx && !i.use.slot && !i.use.strike && { textFx: i.use.textFx },
  shot: (i) => i.kind === "shot" && i.use.recipe && !["custom", "end", "footage"].includes(i.use.recipe) && { recipe: i.use.recipe },
  overlay: (i) => i.kind === "overlay" && Object.values(i.use).length > 0 && Object.values(i.use).every((v) => v === true) && i.use,
}[a.what];
if (!a.media || !FRAME || !KIT || !PICK) throw new Error("Say --media, and a known --what, --size and --kit.");

const { items } = JSON.parse(await readFile(new URL("../src/motion-catalog.json", import.meta.url), "utf8"));
const only = a.only?.split(",");
const todo = items.map((i) => [i.id, PICK(i)]).filter(([id, use]) => use && (!only || only.includes(id)));
const local = async (u) => (String(u).startsWith("local:") ? new Response(await readFile(join(a.media, String(u).slice(6))), { headers: { "content-type": "image/jpeg" } }) : fetch(u));
const media = Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, kind: "image" }));
const each = a.what === "shot" ? 5 : 2.5; // an object shot on a short beat falls back to a drift
let faults = 0;
for (let g = 0; g < todo.length; g += 10) {
  const part = todo.slice(g, g + 10);
  const beats = part.map(([, use], i) => ({ visual: "photo", recipe: "drift", onScreen: "Baked to be *shared*", seconds: each, start: i * each, media: `p${(5 + i) % 7}`, ...use }));
  beats.push({ visual: "end", recipe: "end", onScreen: "", seconds: 3, start: part.length * each });
  const spec = normalizeSpec({ version: 1, renderId: "layout-sweep", type: 5, template: "director", size: a.size, quality: "draft", durationSeconds: part.length * each + 3, brand: { name: "Quiet Desk", ...KIT, font: "Lora", headFont: "Lora", cta: "Book a call", url: "example.com" }, data: { style: a.style, music: { mood: "none" }, cta: "Book a call", beats }, media });
  const work = await mkdtemp(join(tmpdir(), "layout-sweep-"));
  const built = await buildProject(spec, work, Object.fromEntries(media.map((m) => [m.id, `local:${m.id}.jpg`])), local, {});
  const r = await layoutCheck(work, ...FRAME, part.flatMap((_, i) => [i * each + each * 0.5, i * each + each * 0.8]), built.data.beats, []);
  const bad = (r.findings ?? []).filter((f) => f.severity === "error" || /^contrast/.test(f.code));
  faults += bad.length;
  console.log(`${part.map(([id]) => id).join(" ")}: ${r.error ?? (bad.length ? "" : "clean")}`);
  for (const f of bad) console.log(`  ${part[Math.min(part.length - 1, Math.floor((f.at ?? 0) / each))][0]} at ${f.at} s: ${f.code}, ${f.message}`);
  await rm(work, { recursive: true, force: true });
}
process.exitCode = faults ? 1 : 0;
