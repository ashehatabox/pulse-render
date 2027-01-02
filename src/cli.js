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

import { prepareAudio, muxAudio, levelTrim, lowerCeiling, peakTrim, whisperHeard, heardLanguage } from "./audio.js";
import { buildProject } from "./build.js";
import { makeLoop } from "./loop.js";
import { fetchManifest, report, upload } from "./pulse.js";
import { capBitrate, loudness, probe, readBytes, renderProject, run, sheetTimes, stills } from "./render.js";
import { checkVideo } from "./gates.js";
import { makeCovers } from "./cover.js";
import { normalizeSpec, timingOf } from "./spec.js";
import { greenScreenPlan, makeGreenScreen } from "./greenscreen.js";
import { footageSheet, keepSeconds, normalizeArgs, realWords, sceneTimes } from "./footage.js";
import { ensureFonts, fontLanguages } from "./lang.js";
import { MEASURE, measureReferences } from "./measure.js";
import { applyClipEdits, expandStoryFilm } from "./story-film.js";
import { TALKING, makeTalkingTwin } from "./talking-twin.js";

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
  const fetchImpl = async (path) => /^https?:/.test(path) ? fetch(path) : new Response(await readFile(path), { headers: { "content-type": LOCAL_TYPES[path.slice(path.lastIndexOf(".")).toLowerCase()] ?? "application/octet-stream" } });
  return { spec, urls, fetchImpl };
}

async function makeVideo(spec, mediaUrls, outDir, fetchImpl = fetch) {
  const work = await mkdtemp(join(tmpdir(), "pulse-render-"));
  // A video in Chinese, Japanese, Hindi… needs that script's fonts on the runner (installed only when missing).
  for (const l of fontLanguages(spec)) await ensureFonts(l);
  // Type 12: cut the owner out of their clip and stand them in front of the picture first.
  const green = greenScreenPlan(spec);
  if (green) {
    const files = {};
    for (const id of [green.person, green.background]) {
      const res = await fetchImpl(mediaUrls[id]);
      if (!res.ok) throw new Error(`Couldn't download "${id}" (HTTP ${res.status}).`);
      files[id] = join(work, `${id}-in`);
      await writeFile(files[id], Buffer.from(await res.arrayBuffer()));
    }
    const made = await makeGreenScreen(green, files, spec, work);
    const local = `file://${made}`;
    mediaUrls = { ...mediaUrls, [green.person]: local };
    const outer = fetchImpl;
    fetchImpl = async (url, init) => (url === local ? new Response(await readFile(made), { headers: { "content-type": "video/mp4" } }) : outer(url, init));
  }
  // Footage beats that ask for a reframe or to play backwards (story film) get their own edited clip first.
  ({ spec, mediaUrls, fetchImpl } = await applyClipEdits(spec, mediaUrls, fetchImpl, work));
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
    await capBitrate(silent);
    await muxAudio(silent, join(work, full.audio.mix), video);
  } else {
    await renderProject(work, video, spec.quality);
    await capBitrate(video);
  }
  let info = await probe(video);
  let loud = info.hasAudio ? await loudness(video) : null;
  const target = full.data?.loudness ?? {};
  const trim = full.audio?.mix && loud ? levelTrim(loud, target.lufs ?? -14, target.truePeak ?? -1.5) : 0;
  if (loud) console.log(`Loudness after the encode: ${loud.lufs} LUFS, ${loud.truePeak} dBTP; gain ${trim} dB.`);
  const tp = target.truePeak ?? -1.5;
  if (trim < 0) {
    // Over the true-peak target after the encode (a few transients): limit the peaks instead of turning the whole mix down,
    // which left a -14.1 LUFS mix at -15.9 on CI. Only if that still misses, fall back to the gain.
    await muxAudio(join(work, "silent.mp4"), join(work, full.audio.mix), video, undefined, 0, tp - 2);
    info = await probe(video);
    loud = await loudness(video);
    console.log(`Loudness after the peak limiter: ${loud.lufs} LUFS, ${loud.truePeak} dBTP.`);
    // Still over by a transient or two: a lower ceiling first. Turning everything down left an upbeat mix at -15.5 LUFS where
    // this gives -14.6.
    let ceiling = tp - 2;
    if (peakTrim(loud.truePeak, tp)) {
      ceiling = lowerCeiling(ceiling, loud.truePeak, tp);
      await muxAudio(join(work, "silent.mp4"), join(work, full.audio.mix), video, undefined, 0, ceiling);
      info = await probe(video);
      loud = await loudness(video);
      console.log(`Loudness after a lower limit: ${loud.lufs} LUFS, ${loud.truePeak} dBTP.`);
    }
    const still = levelTrim(loud, target.lufs ?? -14, tp);
    if (still) {
      await muxAudio(join(work, "silent.mp4"), join(work, full.audio.mix), video, undefined, still, ceiling);
      info = await probe(video);
      loud = await loudness(video);
      console.log(`Loudness after the limiter and ${still} dB: ${loud.lufs} LUFS, ${loud.truePeak} dBTP.`);
    }
  } else if (trim > 0) {
    // A quiet short mix: mux again a little louder, within the true-peak target.
    await muxAudio(join(work, "silent.mp4"), join(work, full.audio.mix), video, undefined, trim);
    info = await probe(video);
    loud = await loudness(video);
    console.log(`Loudness after the gain: ${loud.lufs} LUFS, ${loud.truePeak} dBTP.`);
  }
  await stills(video, poster, sheet, info.durationSeconds, full.data?.beats);
  // Video styles E22: the poster is the best settled frame, with two alternatives (the 1.5 s frame stays if this fails).
  const covers = await makeCovers(video, poster, info.durationSeconds, full.data?.beats).catch((e) => (console.warn(`Couldn't pick a cover: ${e.message ?? e}`), []));
  if (covers.length) console.log(`Covers: ${covers.map((c) => `${c.t}s (beat ${c.beat ?? "-"}, ${c.score})`).join(", ")}.`);
  // Video styles E7: measured checks on the finished video (never fail the render; Pulse's review reads them).
  const checks = process.env.PULSE_NO_CHECKS === "1" ? null : await checkVideo({
    videoFile: video,
    workDir: work,
    info,
    beats: full.data?.beats,
    words: full.audio?.words ?? [],
    groups: full.audio?.groups ?? [],
    world: full.data?.lookWorld ?? "",
    misreads: full.audio?.misreads ?? null,
    smallPhotos: full.smallPhotos ?? null,
    room: full.audio?.room ?? null,
    planned: full.durationSeconds,
    wantsSound: Boolean(full.audio?.mix),
    music: Boolean(full.audio?.track),
    hush: full.audio?.hush ?? null,
    sheetTimes: sheetTimes(info.durationSeconds, full.data?.beats),
    calm: full.data?.calm === true,
    lufs: loud?.lufs ?? null,
  }).catch((e) => ({ pass: null, error: String(e.message ?? e).slice(0, 300) }));
  if (checks) console.log(`Checks: ${checks.pass === false ? "FAIL" : checks.pass ? "pass" : "not run"} — ${(checks.gates ?? []).filter((g) => !g.pass).map((g) => `${g.id}: ${g.note ?? ""}`).join(" | ") || "all gates pass"}${checks.layout ? `; layout ${checks.layout.errors ?? "?"} errors, ${checks.layout.warnings ?? "?"} warnings` : ""}`);
  if (checks?.stimulation) console.log(`Stimulation: ${Object.entries(checks.stimulation).map(([k, v]) => `${k} ${v}`).join(", ")}.`);
  return { video, poster, sheet, info, sound: loud, spec: full, checks, covers };
}

/**
 * "prepare-footage": no video is made. Each of the owner's clips is made easy
 * to edit and read (length, words with times, shot changes, a contact sheet).
 * Returns the cleaned files and what was found, for Pulse to plan from.
 */
async function prepareFootage(spec, mediaUrls, fetchImpl = fetch) {
  const work = await mkdtemp(join(tmpdir(), "pulse-footage-"));
  const out = [];
  for (const m of spec.media.filter((x) => x.kind === "video")) {
    const url = mediaUrls[m.id];
    if (!url) throw new Error(`Clip "${m.id}" has no download link.`);
    const res = await fetchImpl(url);
    if (!res.ok) throw new Error(`Couldn't download clip "${m.id}" (HTTP ${res.status}).`);
    const raw = join(work, `${m.id}-raw`);
    await writeFile(raw, Buffer.from(await res.arrayBuffer()));
    const file = join(work, `${m.id}.mp4`);
    await run("ffmpeg", normalizeArgs(raw, file, keepSeconds(spec.data)), { quiet: true });
    const info = await probe(file);
    const sheet = join(work, `${m.id}-sheet.jpg`);
    await footageSheet(file, sheet, info.durationSeconds, undefined, spec.type);
    const heard = info.hasAudio
      ? await whisperHeard(file, spec.data?.sourceLanguage).catch((e) => {
          // No words means no captions or word cuts for this clip: say so in the run's log.
          console.error(`Couldn't read the words in ${m.id}: ${e instanceof Error ? e.message : e}`);
          return { words: [], language: heardLanguage("", spec.data?.sourceLanguage) };
        })
      : { words: [], language: heardLanguage("", spec.data?.sourceLanguage) };
    // The language the clip was read in goes back to Pulse, so the edit render gets the right captions (data.language).
    out.push({ id: m.id, file, sheet, seconds: info.durationSeconds, width: info.width, height: info.height, hasAudio: info.hasAudio, words: realWords(heard.words), language: heard.language, scenes: await sceneTimes(file, work, m.id) });
  }
  return out;
}

async function local() {
  const { spec, urls, fetchImpl } = await localMedia(expandStoryFilm(normalizeSpec(JSON.parse(await readFile(args.spec, "utf8")))));
  const out = resolve(args.out ?? "out");
  if (spec.template === "prepare-footage") {
    const clips = await prepareFootage(spec, urls, fetchImpl);
    await mkdir(out, { recursive: true });
    await writeFile(join(out, "footage.json"), JSON.stringify(clips.map(({ file, sheet, ...c }) => c), null, 2));
    console.log(JSON.stringify({ ok: true, out, clips: clips.map((c) => ({ id: c.id, seconds: c.seconds, words: c.words.length, scenes: c.scenes.length, file: c.file, sheet: c.sheet })) }));
    return;
  }
  if (spec.template === MEASURE) {
    const measured = await measureReferences(spec, urls, fetchImpl, await mkdtemp(join(tmpdir(), "pulse-measure-")));
    await mkdir(out, { recursive: true });
    await writeFile(join(out, "measured.json"), JSON.stringify(measured, null, 2));
    console.log(JSON.stringify({ ok: true, out, measured }));
    return;
  }
  if (spec.template === TALKING) {
    const made = await makeTalkingTwin(spec, urls, out, fetchImpl);
    console.log(JSON.stringify({ ok: true, out, ...made.info, loudness: made.sound }));
    return;
  }
  const result = await makeVideo(spec, urls, out, fetchImpl);
  const loop = await loopOf(result, out).catch((e) => (console.warn(`No loop: ${e.message ?? e}`), null));
  if (loop) console.log(`Loop: beat ${loop.beat}, ${loop.start}–${(loop.start + loop.seconds).toFixed(2)}s, ${loop.width}px at ${loop.fps} fps, ${Math.round(loop.bytes / 1024)} KB.`);
  await writeFile(join(out, "result.json"), JSON.stringify({ ...result.info, loudness: result.sound, timing: timingOf(result.spec, result.info.durationSeconds), checks: result.checks, covers: coverList(result.covers) }, null, 2));
  await writeFile(join(out, "spec.json"), JSON.stringify(result.spec, null, 2));
  console.log(JSON.stringify({ ok: true, out, ...result.info, loudness: result.sound }));
}

/** The GIF of the beat the best cover came from (E22), or null when there's none to make. */
const loopOf = (r, outDir) => makeLoop(r.video, join(outDir, "loop.gif"), r.spec.data?.beats, r.covers?.[0]?.beat, r.info.durationSeconds);

/** The covers as sent to Pulse: when each frame is and how it scored, best (the poster) first. */
const coverList = (covers = []) => covers.map(({ t, beat, score }) => ({ t, beat, score }));

/** The checks as sent to Pulse: small (the callback body stays short), freezes left out (the gates name them). */
function compactChecks(c) {
  if (!c) return null;
  const { freezes, ...rest } = c;
  return rest;
}

async function fromPulse() {
  const secret = process.env.RENDER_WEBHOOK_SECRET;
  if (!secret) throw new Error("RENDER_WEBHOOK_SECRET isn't set.");
  if (!args.render || !args.manifest || !args.callback) throw new Error("--render, --manifest and --callback are all needed.");
  const started = Date.now();
  try {
    const manifest = await fetchManifest(args.manifest, args.render, secret);
    const spec = expandStoryFilm(normalizeSpec({ ...manifest.spec, renderId: args.render }));
    if (spec.template === "prepare-footage") {
      const clips = await prepareFootage(spec, manifest.media ?? {});
      for (const c of clips) {
        if (manifest.uploads[c.id]) await upload(manifest.uploads[c.id], await readBytes(c.file), "video/mp4");
        if (manifest.uploads[`${c.id}-sheet`]) await upload(manifest.uploads[`${c.id}-sheet`], await readBytes(c.sheet), "image/jpeg");
      }
      const footage = clips.map(({ file, sheet, ...c }) => c);
      await report(args.callback, { renderId: args.render, status: "done", prepared: true, footage, durationSeconds: 0, width: 0, height: 0, hasAudio: false, bytes: 0, runUrl, renderSeconds: Math.round((Date.now() - started) / 1000) }, secret);
      console.log("Prepared.");
      return;
    }
    if (spec.template === MEASURE) {
      const measured = await measureReferences(spec, manifest.media ?? {}, fetch, await mkdtemp(join(tmpdir(), "pulse-measure-")));
      await report(args.callback, { renderId: args.render, status: "done", prepared: true, measured, durationSeconds: 0, width: 0, height: 0, hasAudio: false, bytes: 0, runUrl, renderSeconds: Math.round((Date.now() - started) / 1000) }, secret);
      console.log("Measured.");
      return;
    }
    const out = await mkdtemp(join(tmpdir(), "pulse-out-"));
    if (spec.template === TALKING) {
      const made = await makeTalkingTwin(spec, manifest.media ?? {}, out);
      for (const [k, type] of [["video", "video/mp4"], ["poster", "image/jpeg"], ["sheet", "image/jpeg"]]) if (manifest.uploads[k]) await upload(manifest.uploads[k], await readBytes(made[k]), type);
      await report(args.callback, { renderId: args.render, status: "done", ...made.info, loudness: made.sound, runUrl, renderSeconds: Math.round((Date.now() - started) / 1000) }, secret);
      console.log("Done.");
      return;
    }
    const r = await makeVideo(spec, manifest.media ?? {}, out);
    await upload(manifest.uploads.video, await readBytes(r.video), "video/mp4");
    if (manifest.uploads.poster) await upload(manifest.uploads.poster, await readBytes(r.poster), "image/jpeg");
    // The other cover choices go up only when Pulse sent links for them (cover2, cover3).
    for (const [k, c] of r.covers.slice(1).entries()) {
      const link = manifest.uploads[`cover${k + 2}`];
      if (link) await upload(link, await readBytes(c.file), "image/jpeg");
    }
    // E22: the key beat as a short GIF, only when Pulse sent a link for it. Extra: it never fails a render.
    if (manifest.uploads.loop) {
      try {
        const loop = await loopOf(r, out);
        if (loop) await upload(manifest.uploads.loop, await readBytes(loop.file), "image/gif");
      } catch (e) {
        console.warn(`No loop: ${String(e.message ?? e).slice(0, 200)}`);
      }
    }
    if (manifest.uploads.sheet) await upload(manifest.uploads.sheet, await readBytes(r.sheet), "image/jpeg");
    await report(args.callback, { renderId: args.render, status: "done", ...r.info, loudness: r.sound, timing: timingOf(r.spec, r.info.durationSeconds), checks: compactChecks(r.checks), covers: coverList(r.covers), runUrl, renderSeconds: Math.round((Date.now() - started) / 1000) }, secret);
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
