// E2 (Video styles expansion plan): the WebGL ground helper and the GPU check script.
// The real renders run in scripts/gpu-check.js (locally, and on the runner when these
// files change); these tests keep the helper's promises: deterministic, always a CSS
// fallback, no WebGPU in live renders, and a check script that loads.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const HELPER = new URL("../templates/director/lib/gpu-ground.js", import.meta.url);
const CHECK = new URL("../scripts/gpu-check.js", import.meta.url);

test("gpu-ground: deterministic (no Math.random, no clock, no animation frames)", async () => {
  const src = await readFile(HELPER, "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const banned of ["Math.random", "Date.now", "performance.now", "requestAnimationFrame", "setTimeout", "setInterval"]) {
    assert.ok(!code.includes(banned), `gpu-ground.js must not use ${banned}`);
  }
});

test("gpu-ground: always builds the CSS fallback and falls back on every failure", async () => {
  const src = await readFile(HELPER, "utf8");
  assert.match(src, /className = "pg-glow"/);
  // Fallback paths: forced, no context, shader compile, program link.
  assert.match(src, /opts\.force === "css"/);
  assert.match(src, /if \(!gl\) \{ drawCss\(0\); return api; \}/);
  assert.match(src, /if \(!vs \|\| !fs\) \{ drawCss\(0\); return api; \}/);
  assert.match(src, /LINK_STATUS\)\) \{ drawCss\(0\); return api; \}/);
  assert.match(src, /window\.PulseGround = \{ probe: probe, mount: mount/);
});

test("gpu-ground: WebGL only (WebGPU stays off until the runner check passes)", async () => {
  const src = (await readFile(HELPER, "utf8")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!src.includes("requestAdapter"), "no WebGPU device in the helper");
  assert.ok(!src.includes('getContext("webgpu")'), "no WebGPU canvas in the helper");
});

test("gpu-ground: the helper and the check script parse", () => {
  for (const f of [HELPER, CHECK]) {
    const r = spawnSync(process.execPath, ["--check", f.pathname]);
    assert.equal(r.status, 0, `${f.pathname}: ${r.stderr}`);
  }
});

test("director template doesn't load WebGPU registry blocks yet", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.ok(!html.includes("data-requires-webgpu"), "a live Director render must not require WebGPU");
  assert.ok(!html.includes("shaders.iife.js"), "the WebGPU shader library is not wired into the Director");
});
