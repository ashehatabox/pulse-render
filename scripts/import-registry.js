#!/usr/bin/env node
/*
 * Copies HyperFrames registry items into the Director as vendor layers
 * (Video styles expansion plan, E1).
 *
 *   node scripts/import-registry.js <name> [<name> …] --ref /path/to/hyperframes [--sha <commit>]
 *
 * For each item: refuse app/logo/brand-UI/political pieces, check determinism
 * and network use, wrap a paste-in snippet as a mountable layer, rename its
 * root, pin GSAP to the Director's build, turn fixed colours and fonts into
 * brand tokens, and write
 *   templates/director/vendor/<name>/<name>.html   the layer
 *   templates/director/vendor/<name>/source.json   source URL, licence, checks
 *   templates/director/vendor/NOTICE               one attribution line per item
 *   templates/director/vendor/LICENSE-hyperframes  the Apache-2.0 text
 * Items with their own asset folders are refused for now (their relative URLs
 * would resolve against the Director's page, not the block's).
 */
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { importItem } from "../src/registry-import.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VENDOR = join(ROOT, "templates", "director", "vendor");

const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args.splice(i, 2)[1] : null;
};
const ref = opt("--ref") || "/home/claude/ref/hyperframes";
let sha = opt("--sha");
if (!sha) {
  try {
    sha = execFileSync("git", ["-C", ref, "rev-parse", "HEAD"]).toString().trim();
  } catch {
    sha = "main";
  }
}
if (!args.length) {
  console.error("usage: node scripts/import-registry.js <name> […] --ref <hyperframes checkout> [--sha <commit>]");
  process.exit(2);
}

await mkdir(VENDOR, { recursive: true });
const licence = join(ref, "LICENSE");
if (existsSync(licence)) await copyFile(licence, join(VENDOR, "LICENSE-hyperframes"));

const noticePath = join(VENDOR, "NOTICE");
const notice = existsSync(noticePath) ? (await readFile(noticePath, "utf8")).replace(/\n+$/, "").split("\n") : [
  "Third-party code in this folder.",
  "Each <name>/ folder is adapted from the HyperFrames registry (https://github.com/heygen-com/hyperframes),",
  "Copyright HeyGen, licensed under the Apache License 2.0 (see LICENSE-hyperframes).",
  "Changes made by Pulse: fixed colours and fonts turned into CSS variables, GSAP pinned to the Director's build,",
  "the block's root element renamed, snippets wrapped as mountable layers. Source and commit per item below.",
  "",
];
let failed = 0;
for (const name of args) {
  const kind = existsSync(join(ref, "registry", "blocks", name)) ? "block" : "component";
  const dir = join(ref, "registry", kind === "block" ? "blocks" : "components", name);
  if (!existsSync(join(dir, "registry-item.json"))) {
    console.error(`✗ ${name}: not in the registry`);
    failed++;
    continue;
  }
  const item = JSON.parse(await readFile(join(dir, "registry-item.json"), "utf8"));
  const main = (item.files ?? []).find((f) => f.path.endsWith(".html"));
  if (!main) {
    console.error(`✗ ${name}: no HTML file`);
    failed++;
    continue;
  }
  if ((item.files ?? []).some((f) => !f.path.endsWith(".html")) || existsSync(join(dir, "assets"))) {
    console.error(`✗ ${name}: has its own assets (not supported yet)`);
    failed++;
    continue;
  }
  const res = importItem(item, await readFile(join(dir, main.path), "utf8"), { sha, kind });
  if (!res.ok) {
    console.error(`✗ ${res.reason}`);
    failed++;
    continue;
  }
  await mkdir(join(VENDOR, name), { recursive: true });
  await writeFile(join(VENDOR, name, `${name}.html`), res.html);
  await writeFile(join(VENDOR, name, "source.json"), JSON.stringify(res.source, null, 2) + "\n");
  const line = `- ${name}: ${res.source.source}`;
  const k = notice.findIndex((l) => l.startsWith(`- ${name}: `));
  if (k >= 0) notice[k] = line;
  else notice.push(line);
  console.log(`✓ ${name} (${kind}; ${res.source.brandColours.length} colours → brand tokens${res.source.warnings.length ? "; " + res.source.warnings.join("; ") : ""})`);
}
await writeFile(noticePath, notice.join("\n") + "\n");
process.exit(failed ? 1 : 0);
