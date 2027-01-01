#!/usr/bin/env node
// Puts the catalog's items through the finished video's own layout check, ten to a video, without rendering anything
// (about a minute a ten). An error there costs a real video readability points and makes it render twice, so a new shot,
// text effect or overlay goes through here before it goes in.
//
//   node scripts/layout-sweep.js --what fx|shot|overlay --media <dir with p0.jpg … p6.jpg>
//        [--only shot.stamp,shot.live] [--size 9:16] [--style editorial] [--kit cream|navy]
//   node scripts/layout-sweep.js --what look --spec <plan.json> --media <dir of <id>.jpg> [--size 1:1]
//        [--only swiss-grid,silent-film] [--quiet kinetic-type,fast-cut] [--brands <file: {"<look>": {ground, ink, accent}}>]
//
// `--what look` puts one plan through every Look, with the captions of its voice lines (`--quiet`: the Looks kept to
// videos without a voice). A Look gets its colours from Pulse (look-brand.ts), so give them with `--brands`: the raw kit
// shows faults no live video has.
// Only items that need nothing from the plan: text effects (`textFx`), shots (`recipe`) and overlays that are a switch.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { buildProject } from "../src/build.js";
import { layoutCheck } from "../src/gates.js";
import { LOOKS } from "../src/looks.js";
import { normalizeSpec } from "../src/spec.js";
import { spoken } from "./spoken.js";

const { values: a } = parseArgs({ options: { what: { type: "string", default: "fx" }, media: { type: "string" }, only: { type: "string" }, size: { type: "string", default: "9:16" }, style: { type: "string", default: "editorial" }, kit: { type: "string", default: "cream" }, spec: { type: "string" }, quiet: { type: "string" }, brands: { type: "string" } } });
const FRAME = { "9:16": [1080, 1920], "4:5": [1080, 1350], "1:1": [1080, 1080], "16:9": [1920, 1080] }[a.size];
const KIT = { cream: { ground: "#fbf6ec", ink: "#111111", accent: "#b3261e" }, navy: { ground: "#12213a", ink: "#f4efe6", accent: "#e8a55a" } }[a.kit];
const PICK = {
  fx: (i) => i.kind === "text" && i.use.textFx && !i.use.slot && !i.use.strike && { textFx: i.use.textFx },
  shot: (i) => i.kind === "shot" && i.use.recipe && !["custom", "end", "footage"].includes(i.use.recipe) && { recipe: i.use.recipe },
  look: () => null,
  overlay: (i) => i.kind === "overlay" && Object.values(i.use).length > 0 && Object.values(i.use).every((v) => v === true) && i.use,
}[a.what];
if (!a.media || !FRAME || !KIT || !PICK) throw new Error("Say --media, and a known --what, --size and --kit.");

const local = async (u) => (String(u).startsWith("local:") ? new Response(await readFile(join(a.media, String(u).slice(6))), { headers: { "content-type": "image/jpeg" } }) : fetch(u));
const only = a.only?.split(",");
let faults = 0;
/** Builds the video as a render does, runs the layout check, and gives the findings that cost it something. */
const faultsOf = async (spec, times, opts = {}) => {
  const work = await mkdtemp(join(tmpdir(), "layout-sweep-"));
  const built = await buildProject(spec, work, Object.fromEntries(spec.media.map((m) => [m.id, `local:${m.id}.jpg`])), local, opts);
  const words = (built.audio?.groups ?? []).flatMap((x) => x.words ?? []);
  const r = await layoutCheck(work, ...FRAME, times, built.data.beats, words);
  await rm(work, { recursive: true, force: true });
  const bad = (r.findings ?? []).filter((f) => f.severity === "error" || /^contrast/.test(f.code));
  faults += bad.length;
  return { bad, error: r.error, look: built.data.look ?? null };
};

if (a.what === "look") {
  const plan = JSON.parse(await readFile(a.spec, "utf8"));
  const brands = a.brands ? JSON.parse(await readFile(a.brands, "utf8")) : {};
  const quiet = new Set((a.quiet ?? "").split(","));
  const strange = [...(only ?? []), ...quiet, ...Object.keys(brands)].filter((x) => x && !LOOKS[x]);
  if (strange.length) throw new Error(`No such Look: ${strange.join(", ")}`);
  for (const look of only ?? Object.keys(LOOKS)) {
    const spec = normalizeSpec({ ...plan, size: a.size, brand: { ...plan.brand, ...brands[look] }, data: { ...plan.data, look } });
    const times = spec.data.beats.flatMap((b) => [b.start + b.seconds * 0.5, b.start + b.seconds * 0.8]);
    const { bad, error, look: kept } = await faultsOf(spec, times, { depth: async (x) => x, prepare: quiet.has(look) ? undefined : spoken });
    console.log(`${look}: ${error ?? (bad.length ? "" : "clean")}${kept === look ? "" : " (the worker left this Look out)"}`);
    for (const f of bad) console.log(`  at ${f.at} s: ${f.code}, ${f.message}`);
  }
  process.exit(faults ? 1 : 0);
}

const { items } = JSON.parse(await readFile(new URL("../src/motion-catalog.json", import.meta.url), "utf8"));
const todo = items.map((i) => [i.id, PICK(i)]).filter(([id, use]) => use && (!only || only.includes(id)));
const media = Array.from({ length: 7 }, (_, i) => ({ id: `p${i}`, kind: "image" }));
const each = a.what === "shot" ? 5 : 2.5; // an object shot on a short beat falls back to a drift
for (let g = 0; g < todo.length; g += 10) {
  const part = todo.slice(g, g + 10);
  const beats = part.map(([, use], i) => ({ visual: "photo", recipe: "drift", onScreen: "Baked to be *shared*", seconds: each, start: i * each, media: `p${(5 + i) % 7}`, ...use }));
  beats.push({ visual: "end", recipe: "end", onScreen: "", seconds: 3, start: part.length * each });
  const spec = normalizeSpec({ version: 1, renderId: "layout-sweep", type: 5, template: "director", size: a.size, quality: "draft", durationSeconds: part.length * each + 3, brand: { name: "Quiet Desk", ...KIT, font: "Lora", headFont: "Lora", cta: "Book a call", url: "example.com" }, data: { style: a.style, music: { mood: "none" }, cta: "Book a call", beats }, media });
  const { bad, error } = await faultsOf(spec, part.flatMap((_, i) => [i * each + each * 0.5, i * each + each * 0.8]));
  console.log(`${part.map(([id]) => id).join(" ")}: ${error ?? (bad.length ? "" : "clean")}`);
  for (const f of bad) console.log(`  ${part[Math.min(part.length - 1, Math.floor((f.at ?? 0) / each))][0]} at ${f.at} s: ${f.code}, ${f.message}`);
}
process.exitCode = faults ? 1 : 0;
