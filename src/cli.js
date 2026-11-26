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

import { mkdtemp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { prepareAudio, muxAudio, peakTrim } from "./audio.js";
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
    // Local only: a folder with media files named <id>.<ext> (e.g. v0.mp4).
    media: { type: "string" },
  },
});

const runUrl = process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null;

const LOCAL_TYPES = { ".mp4": "video/mp4", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".wav": "audio/wav", ".mp3": "audio/mpeg" };

/** Local runs: media from a folder, served through a fetch stand-in. Without a folder, beats lose their media and show words instead. */
async function localMedia(spec) {
  if (!args.media) {
    const beats = (spec.data.beats ?? []).map((b) => ({ ...b, media: null }));
    return { spec: { ...spec, media: [], data: { ...spec.data, beats } }, urls: {}, fetchImpl: fetch };
  }
  const names = await readdir(args.media);
  const urls = {};
  for (const m of spec.media) {
    const f = names.find((n) => n.slice(0, n.lastIndexOf(".")) === m.id);
    if (!f) throw new Error(`No file for media "${m.id}" in ${args.media}.`);
    urls[m.id] = join(resolve(args.media), f);
  }
  const fetchImpl = async (path) => new Response(await readFile(path), { headers: { "content-type": LOCAL_TYPES[path.slice(path.lastIndexOf(".")).toLowerCase()] ?? "application/octet-stream" } });
  return { spec, urls, fetchImpl };
}

async function makeVideo(spec, mediaUrls, outDir, fetchImpl = fetch) {
  const work = await mkdtemp(join(tmpdir(), "pulse-render-"));
  // Templates that have no sound of their own (the smoke test) skip the audio layer.
  const sound = spec.template !== "smoke-test" && process.env.PULSE_NO_AUDIO !== "1";
  const full = await buildProject(spec, work, mediaUrls, fetchImpl, sound ? { prepare: (f, dir) => prepareAudio(f, dir) } : {});
  await mkdir(outDir, { recursive: true });
  const video = join(outDir, "video.mp4");
  const poster = join(outDir, "poster.jpg");
  const sheet = join(outDir, "sheet.jpg");
  if (full.audio?.mix) {
    const silent = join(work, "silent.mp4");
    await renderProject(work, silent, spec.quality);
    await muxAudio(silent, join(work, full.audio.mix), video);
  } else {
    await renderProject(work, video, spec.quality);
  }
  let info = await probe(video);
  let loud = info.hasAudio ? await loudness(video) : null;
  const trim = full.audio?.mix && loud ? peakTrim(loud.truePeak, full.data?.loudness?.truePeak ?? -1.5) : 0;
  if (trim) {
    // Over the true-peak target after the encode: mux again a little quieter.
    await muxAudio(join(work, "silent.mp4"), join(work, full.audio.mix), video, undefined, trim);
    info = await probe(video);
    loud = await loudness(video);
  }
  await stills(video, poster, sheet, info.durationSeconds);
  return { video, poster, sheet, info, sound: loud, spec: full };
}

async function local() {
  const { spec, urls, fetchImpl } = await localMedia(normalizeSpec(JSON.parse(await readFile(args.spec, "utf8"))));
  const out = resolve(args.out ?? "out");
  const result = await makeVideo(spec, urls, out, fetchImpl);
  await writeFile(join(out, "result.json"), JSON.stringify({ ...result.info, loudness: result.sound }, null, 2));
  await writeFile(join(out, "spec.json"), JSON.stringify(result.spec, null, 2));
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
