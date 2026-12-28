#!/usr/bin/env node
// Measures every track of src/music.json and writes `level`, `from`, `until` and `lifts` beside it (see src/music-lift.js).
//   node scripts/measure-music.js --files <dir of <id>.mp3> [--write]
// Listen to a new track's lifts before keeping them: delete a time from the file that doesn't sound like one.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levels, samplesOf } from "../src/sound-file.js";
import { liftsOf } from "../src/music-measure.js";

const at = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "music.json");
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const dir = arg("--files");
if (!dir) throw new Error("--files <dir of <id>.mp3> is missing.");
const music = JSON.parse(readFileSync(at, "utf8"));
for (const list of Object.values(music.moods)) {
  for (const t of list) {
    const m = liftsOf(levels(await samplesOf(join(dir, `${t.id}.mp3`))));
    console.log(t.id, t.title, `level ${m.level}`, `${m.from}–${m.until} s`, m.lifts.map((l) => `${l.t} (+${l.rise} dB)`).join(", ") || "no lift");
    Object.assign(t, { level: m.level, from: m.from, until: m.until, lifts: m.lifts.map((l) => l.t) });
  }
}
if (process.argv.includes("--write")) {
  // One track a line, as the file is kept.
  const { moods, ...rest } = music;
  const one = (t) => `      ${JSON.stringify(t).replace(/^\{/, "{ ").replace(/\}$/, " }").replace(/,"/g, ', "').replace(/":/g, '": ').replace(/(\d),(\d)/g, "$1, $2")}`;
  const body = Object.entries(moods).map(([k, l]) => `    ${JSON.stringify(k)}: [\n${l.map(one).join(",\n")}\n    ]`).join(",\n");
  writeFileSync(at, `${JSON.stringify(rest, null, 2).replace(/\n\}$/, "")},\n  "moods": {\n${body}\n  }\n}\n`);
}
