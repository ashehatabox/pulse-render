#!/usr/bin/env node
/*
 * GPU check (Video styles expansion plan, E2): can this host render WebGL and
 * WebGPU grounds with HyperFrames, how long does it take, and do two renders
 * match frame for frame?
 *
 *   node scripts/gpu-check.js [--out out/gpu-check] [--seconds 4] [--size 9:16]
 *                             [--webgpu-lib <shaders.iife.js>] [--skip-webgpu] [--limit 300]
 *
 * It writes small test projects to a temp folder and renders each one twice
 * with the pinned HyperFrames (src/render.js):
 *   css     – the CSS fallback ground (brand colour + drifting glow). Baseline cost.
 *   webgl   – templates/director/lib/gpu-ground.js "glowfield" (our brand-tinted WebGL ground).
 *   webgpu  – the HyperFrames registry "plasma" block (WebGPU, shaders 4.0.0, MIT), only when
 *             --webgpu-lib points at its shaders.iife.js (or HF_SHADERS_LIB is set). First
 *             without help (HyperFrames refuses WebGPU with no GPU), then with
 *             PRODUCER_ALLOW_SOFTWARE_WEBGPU=true (SwiftShader, CPU).
 * For each it records: rendered or not, seconds, seconds per output second, whether
 * the frame has a picture (not flat), whether it moves (two times differ), whether it
 * is the fallback (webgl only: equal to the css render), and whether two renders match
 * (identical frame hashes). Writes report.json + report.md to --out and prints the table
 * (also to $GITHUB_STEP_SUMMARY on the runner).
 */
import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir, cpus, totalmem } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { HYPERFRAMES } from "../src/render.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, fb) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fb;
};
const flag = (name) => args.includes(`--${name}`);
const OUT = resolve(opt("out", "out/gpu-check"));
const SECONDS = Number(opt("seconds", "4"));
const [W, H] = opt("size", "9:16") === "1:1" ? [1080, 1080] : [1080, 1920];
const LIB = opt("webgpu-lib", process.env.HF_SHADERS_LIB ?? "");
const LIMIT = Number(opt("limit", "300")); // seconds per render before it counts as "too slow"
const BRAND = { ground: "#33241b", accent: "#d99a4e", ink: "#fbf6ec" }; // The Enchanted Loaf (demo)

/** Runs a program; a run longer than `limit` seconds is stopped (its whole process group) and reported as timed out. */
function sh(cmd, argv, env = {}, cwd = undefined, limit = 0) {
  return new Promise((done) => {
    const child = spawn(cmd, argv, { cwd, detached: limit > 0, env: { ...process.env, CI: "true", HYPERFRAMES_AGENT: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1", ...env }, stdio: ["ignore", "pipe", "pipe"] });
    const chunks = [];
    let timedOut = false;
    const timer = limit > 0 ? setTimeout(() => { timedOut = true; try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); } }, limit * 1000) : null;
    child.stdout.on("data", (c) => chunks.push(c));
    child.stderr.on("data", (c) => chunks.push(c));
    child.on("close", (code) => { if (timer) clearTimeout(timer); done({ code: timedOut ? -2 : code, timedOut, out: Buffer.concat(chunks).toString() }); });
    child.on("error", (e) => done({ code: -1, out: String(e) }));
  });
}

const HEAD = (title, extra = "") => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <title>${title}</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${BRAND.ground}; }
      #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: ${BRAND.ground}; }
      #ground { position: absolute; inset: 0; }
    </style>${extra}
  </head>`;

/** A ground project using templates/director/lib/gpu-ground.js. */
function groundProject(force) {
  return `${HEAD("gpu-check " + (force || "webgl"))}
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${SECONDS}" data-width="${W}" data-height="${H}">
      <div id="ground"></div>
      <div id="drv" class="clip" data-start="0" data-duration="${SECONDS}" data-track-index="0" style="position:absolute;width:1px;height:1px;opacity:0"></div>
    </div>
    <script src="lib/gpu-ground.js"></script>
    <script>
      (function () {
        var g = PulseGround.mount(document.getElementById("ground"), { ground: "${BRAND.ground}", accent: "${BRAND.accent}", ink: "${BRAND.ink}", width: ${W}, height: ${H}, speed: 0.12${force ? `, force: "${force}"` : ""} });
        var drv = { _t: 0 };
        Object.defineProperty(drv, "t", { get: function () { return this._t; }, set: function (v) { this._t = v; g.draw(v); } });
        var tl = gsap.timeline({ paused: true });
        tl.to(drv, { t: ${SECONDS}, duration: ${SECONDS}, ease: "none" }, 0);
        window.__timelines = window.__timelines || {};
        window.__timelines.main = tl;
      })();
    </script>
  </body>
</html>
`;
}

/** The HyperFrames registry "plasma" block, at our frame size. */
function plasmaProject() {
  return `${HEAD("gpu-check webgpu", `
    <style>[data-composition-id="main"] canvas[data-shader] { position: absolute; inset: 0; width: ${W}px; height: ${H}px; display: block; background: #000; }</style>`)}
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${SECONDS}" data-width="${W}" data-height="${H}" data-requires-webgpu data-no-timeline>
      <canvas data-shader="Plasma" width="${W}" height="${H}"></canvas>
    </div>
    <script src="lib/shaders.iife.js"></script>
  </body>
</html>
`;
}

async function writeProject(dir, html, libs) {
  await mkdir(join(dir, "lib"), { recursive: true });
  await writeFile(join(dir, "index.html"), html);
  await writeFile(join(dir, "hyperframes.json"), await readFile(join(ROOT, "templates", "smoke-test", "hyperframes.json")));
  for (const [from, to] of libs) await cp(from, join(dir, "lib", to));
}

/** Gray thumbnails (54×96) at two times: is there a picture, and does it move? */
async function frameStats(mp4) {
  const at = async (t) => {
    const r = await new Promise((done) => {
      const c = spawn("ffmpeg", ["-v", "error", "-ss", String(t), "-i", mp4, "-frames:v", "1", "-vf", "scale=54:96,format=gray", "-f", "rawvideo", "-"]);
      const b = [];
      c.stdout.on("data", (x) => b.push(x));
      c.on("close", () => done(Buffer.concat(b)));
    });
    return r;
  };
  const a = await at(0.5);
  const b = await at(Math.max(0.6, SECONDS - 0.5));
  if (!a.length || !b.length) return { flat: true, moves: false, std: 0, diff: 0 };
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  const std = Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length);
  let diff = 0;
  for (let k = 0; k < a.length; k++) diff += Math.abs(a[k] - b[k]);
  diff /= a.length;
  return { flat: std < 1.5, moves: diff > 0.6, std: Number(std.toFixed(2)), diff: Number(diff.toFixed(2)), thumb: a };
}

async function frameHashes(mp4) {
  const r = await sh("ffmpeg", ["-v", "error", "-i", mp4, "-f", "framemd5", "-"]);
  return r.out.split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
}

async function render(name, html, libs, env = {}) {
  const dir = join(WORK, name);
  await writeProject(dir, html, libs);
  const runs = [];
  for (const k of [1, 2]) {
    const mp4 = join(OUT, `${name}-${k}.mp4`);
    const t0 = Date.now(); // wall clock only to time the render, never inside a composition
    const r = await sh("npx", ["-y", HYPERFRAMES, "render", "--quality", "draft", "--output", mp4], env, dir, LIMIT);
    const secs = (Date.now() - t0) / 1000;
    runs.push({ ok: r.code === 0 && existsSync(mp4), secs, mp4, timedOut: r.timedOut, log: r.out.slice(-1500) });
    if (r.code !== 0) break;
  }
  const first = runs[0];
  const row = { name, rendered: first.ok, secs: Number(first.secs.toFixed(1)), secsPerOutputSecond: Number((first.secs / SECONDS).toFixed(2)) };
  if (!first.ok && first.timedOut) {
    row.note = `stopped after ${LIMIT} s (over ${Math.round(LIMIT / SECONDS)} s per output second): too slow`;
    return row;
  }
  if (!first.ok) {
    const m = first.log.match(/(WebGpuUnavailableError|data-requires-webgpu[^\n]*|Error:[^\n]*)/);
    row.note = m ? m[0].slice(0, 240) : first.log.slice(-240);
    return row;
  }
  const st = await frameStats(first.mp4);
  Object.assign(row, { picture: !st.flat, moves: st.moves, std: st.std, motion: st.diff, thumb: st.thumb });
  if (runs[1]?.ok) {
    const [h1, h2] = [await frameHashes(runs[0].mp4), await frameHashes(runs[1].mp4)];
    const same = h1.filter((h, k) => h === h2[k]).length;
    row.frames = h1.length;
    row.matchingFrames = same;
    row.deterministic = h1.length > 0 && same === h1.length && h1.length === h2.length;
    row.secs2 = Number(runs[1].secs.toFixed(1));
  }
  return row;
}

let WORK;
async function main() {
  await mkdir(OUT, { recursive: true });
  WORK = await mkdtemp(join(tmpdir(), "pulse-gpu-check-"));
  const groundLib = [[join(ROOT, "templates", "director", "lib", "gpu-ground.js"), "gpu-ground.js"]];
  const rows = [];
  console.log(`GPU check: ${HYPERFRAMES}, ${W}x${H}, ${SECONDS}s, ${cpus().length} CPUs, ${Math.round(totalmem() / 2 ** 30)} GB`);

  const lint = await (async () => {
    const dir = join(WORK, "lint");
    await writeProject(dir, groundProject(""), groundLib);
    const r = await sh("npx", ["-y", HYPERFRAMES, "lint"], {}, dir);
    return { ok: r.code === 0, tail: r.out.split("\n").filter((l) => /error|warn/i.test(l)).slice(0, 6).join(" | ").slice(0, 300) };
  })();

  rows.push(await render("css", groundProject("css"), groundLib));
  rows.push(await render("webgl", groundProject(""), groundLib));
  const css = rows[0];
  const gl = rows[1];
  if (css.thumb && gl.thumb) {
    let d = 0;
    for (let k = 0; k < css.thumb.length; k++) d += Math.abs(css.thumb[k] - gl.thumb[k]);
    gl.fellBack = d / css.thumb.length < 0.5;
  }

  if (!flag("skip-webgpu") && LIB && existsSync(LIB)) {
    const lib = [[LIB, "shaders.iife.js"]];
    const plain = await render("webgpu", plasmaProject(), lib);
    rows.push(plain);
    if (!plain.rendered) rows.push(await render("webgpu-software", plasmaProject(), lib, { PRODUCER_ALLOW_SOFTWARE_WEBGPU: "true" }));
  } else {
    rows.push({ name: "webgpu", rendered: false, note: "skipped: no --webgpu-lib (the registry plasma block's lib/shaders.iife.js)" });
  }

  for (const r of rows) delete r.thumb;
  const base = css.secsPerOutputSecond || null;
  for (const r of rows) if (r.rendered && base) r.vsCss = Number((r.secsPerOutputSecond / base).toFixed(2));
  const report = { at: new Date().toISOString(), host: process.env.GITHUB_ACTIONS ? "github-runner" : "local", hyperframes: HYPERFRAMES, size: `${W}x${H}`, seconds: SECONDS, cpus: cpus().length, lint, rows };
  await writeFile(join(OUT, "report.json"), JSON.stringify(report, null, 2));
  const md = [
    `### GPU check (${report.host}, ${HYPERFRAMES}, ${W}×${H}, ${SECONDS} s, ${report.cpus} CPUs)`,
    `Lint of the WebGL ground: ${lint.ok ? "passes" : "fails"}${lint.tail ? ` (${lint.tail})` : ""}`,
    "",
    "| test | rendered | s / output s | × css | picture | moves | fell back | 2 renders match | note |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.name} | ${r.rendered ? "yes" : "no"} | ${r.secsPerOutputSecond ?? "–"} | ${r.vsCss ?? "–"} | ${r.picture == null ? "–" : r.picture ? "yes" : "NO"} | ${r.moves == null ? "–" : r.moves ? "yes" : "no"} | ${r.fellBack == null ? "–" : r.fellBack ? "YES" : "no"} | ${r.deterministic == null ? "–" : r.deterministic ? "yes" : `no (${r.matchingFrames}/${r.frames})`} | ${r.note ?? ""} |`),
  ].join("\n");
  await writeFile(join(OUT, "report.md"), md + "\n");
  console.log("\n" + md);
  if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, md + "\n", { flag: "a" });
  console.log("\n" + JSON.stringify(report));
  await rm(WORK, { recursive: true, force: true });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
