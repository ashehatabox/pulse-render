import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = fileURLToPath(new URL("../templates/", import.meta.url));

// A name declared twice in the Director's one long script stops the whole page: no timeline, so no video at all. The other
// tests read the template as text and the end-to-end ones are optional, so nothing said so (2026-12-23). Parsing is enough.
test("every template's script parses", async () => {
  const files = (await readdir(ROOT, { recursive: true })).filter((f) => /\.(html|js)$/.test(f));
  assert.ok(files.length > 10);
  for (const f of files) {
    const text = await readFile(join(ROOT, f), "utf8");
    const scripts = f.endsWith(".js") ? (/^\s*(?:import|export)\s/m.test(text) ? [] : [text]) : [...text.matchAll(/<script(?![^>]*\b(?:src|type)=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    for (const s of scripts) assert.doesNotThrow(() => new vm.Script(s, { filename: f }), `${f} doesn't parse`);
  }
});
