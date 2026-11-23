#!/usr/bin/env node
// Entry point for one render.
//
//   From Pulse (GitHub Actions or a server):
//     node src/cli.js --render <id> --manifest <url> --callback <url>
//     (RENDER_WEBHOOK_SECRET must be set)
//
//   Local test, no Pulse involved:
//     node src/cli.js --spec test/fixtures/smoke-spec.json --out out/
//
// The same command runs inside the container (Dockerfile), so moving off
// GitHub Actions later only changes who starts it.

import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { buildProject } from "./build.js";
import { fetchManifest, report, upload } from "./pulse.js";
import { loudness, probe, readBytes, renderProject, stills } from "./render.js";
import { normalizeSpec } from "./spec.js";

const { values: args } = parseArgs({
  options: {
    render: { type: "string" },
    manifest: { type: "string" },
    callback: { type: "string" },
    spec: { type: "string" },
    out: { type: "string" },
  },
});

const runUrl = process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null;

async function makeVideo(spec, mediaUrls, outDir) {
  const work = await mkdtemp(join(tmpdir(), "pulse-render-"));
  await buildProject(spec, work, mediaUrls);
  await mkdir(outDir, { recursive: true });
  const video = join(outDir, "video.mp4");
  const poster = join(outDir, "poster.jpg");
  const sheet = join(outDir, "sheet.jpg");
  await renderProject(work, video, spec.quality);
  const info = await probe(video);
  await stills(video, poster, sheet, info.durationSeconds);
  const sound = info.hasAudio ? await loudness(video) : null;
  return { video, poster, sheet, info, sound };
}

async function local() {
  const spec = normalizeSpec(JSON.parse(await readFile(args.spec, "utf8")));
  const out = resolve(args.out ?? "out");
  const result = await makeVideo(spec, {}, out);
  await writeFile(join(out, "result.json"), JSON.stringify({ ...result.info, loudness: result.sound }, null, 2));
  console.log(JSON.stringify({ ok: true, out, ...result.info, loudness: result.sound }));
}

async function fromPulse() {
  const secret = process.env.RENDER_WEBHOOK_SECRET;
  if (!secret) throw new Error("RENDER_WEBHOOK_SECRET isn't set.");
  if (!args.render || !args.manifest || !args.callback) throw new Error("--render, --manifest and --callback are all needed.");
  const started = Date.now();
  try {
    const manifest = await fetchManifest(args.manifest, args.render, secret);
    const spec = normalizeSpec({ ...manifest.spec, renderId: args.render });
    const out = await mkdtemp(join(tmpdir(), "pulse-out-"));
    const r = await makeVideo(spec, manifest.media ?? {}, out);
    await upload(manifest.uploads.video, await readBytes(r.video), "video/mp4");
    if (manifest.uploads.poster) await upload(manifest.uploads.poster, await readBytes(r.poster), "image/jpeg");
    if (manifest.uploads.sheet) await upload(manifest.uploads.sheet, await readBytes(r.sheet), "image/jpeg");
    await report(args.callback, { renderId: args.render, status: "done", ...r.info, loudness: r.sound, runUrl, renderSeconds: Math.round((Date.now() - started) / 1000) }, secret);
    console.log("Done.");
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(message);
    await report(args.callback, { renderId: args.render, status: "failed", error: message.slice(0, 1800), runUrl, renderSeconds: Math.round((Date.now() - started) / 1000) }, secret).catch((err) => console.error("Couldn't tell Pulse:", err.message));
    process.exitCode = 1;
  }
}

(args.spec ? local() : fromPulse()).catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
