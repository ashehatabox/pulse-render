import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { normalizeSpec, SIZES } from "../src/spec.js";
import { sign, signedHeaders, verify } from "../src/signature.js";
import { buildProject, fillTemplate } from "../src/build.js";
import { fetchManifest, report } from "../src/pulse.js";

const base = { version: 1, template: "smoke-test" };

test("spec: defaults and sizes", () => {
  const s = normalizeSpec(base);
  assert.equal(s.size, "9:16");
  assert.equal(s.width, 1080);
  assert.equal(s.height, 1920);
  assert.equal(s.quality, "standard");
  assert.equal(s.durationSeconds, 5);
  assert.equal(s.brand.accent, "#f2b84b");
  for (const [size, dims] of Object.entries(SIZES)) assert.deepEqual({ w: normalizeSpec({ ...base, size }).width, h: normalizeSpec({ ...base, size }).height }, { w: dims.width, h: dims.height });
});

test("spec: rejects bad input with plain messages", () => {
  assert.throws(() => normalizeSpec(null), /missing/);
  assert.throws(() => normalizeSpec({ ...base, version: 2 }), /version 1/);
  assert.throws(() => normalizeSpec({ ...base, template: "../etc" }), /template/);
  assert.throws(() => normalizeSpec({ ...base, size: "3:2" }), /Size/);
  assert.throws(() => normalizeSpec({ ...base, durationSeconds: 900 }), /Length/);
  assert.throws(() => normalizeSpec({ ...base, type: 19 }), /type/);
  assert.throws(() => normalizeSpec({ ...base, brand: { accent: "red" } }), /colour/);
  assert.throws(() => normalizeSpec({ ...base, media: [{ id: "a b", kind: "image" }] }), /simple id/);
  assert.throws(() => normalizeSpec({ ...base, text: { title: "x".repeat(500) } }), /longer/);
});

test("signature: round trip, tampering and age", () => {
  const now = Date.UTC(2026, 10, 23, 12, 0, 0);
  const body = JSON.stringify({ renderId: "r1" });
  const h = signedHeaders("s3cret", body, now);
  assert.equal(verify("s3cret", h["x-pulse-timestamp"], body, h["x-pulse-signature"], now), true);
  assert.equal(verify("s3cret", h["x-pulse-timestamp"], body + " ", h["x-pulse-signature"], now), false);
  assert.equal(verify("other", h["x-pulse-timestamp"], body, h["x-pulse-signature"], now), false);
  assert.equal(verify("s3cret", h["x-pulse-timestamp"], body, h["x-pulse-signature"], now + 11 * 60 * 1000), false);
  assert.equal(verify("", h["x-pulse-timestamp"], body, h["x-pulse-signature"], now), false);
});

test("signature: matches the scheme Pulse uses (fixed vector)", () => {
  // Same vector is checked in ashehatabox/pulse apps/web/src/products/video/render.test.ts.
  assert.equal(sign("test-secret", "1795000000", '{"renderId":"abc"}'), "sha256=f05a6e320b273c89d7faf11e43d3739e600a2f54f8426c66575ceb72c716fe73");
});

test("template: placeholders filled, spec.js required", () => {
  const s = normalizeSpec({ ...base, size: "16:9", durationSeconds: 7 });
  const out = fillTemplate('<script src="spec.js"></script><div data-width="__WIDTH__" data-height="__HEIGHT__" data-duration="__DURATION__">', s);
  assert.equal(out, '<script src="spec.js"></script><div data-width="1920" data-height="1080" data-duration="7">');
  assert.throws(() => fillTemplate("<div></div>", s), /spec\.js/);
});

test("build: copies the template, downloads media, writes spec.js", async () => {
  const dir = join(await mkdtemp(join(tmpdir(), "pr-test-")), "p");
  const spec = normalizeSpec({ ...base, media: [{ id: "logo", kind: "image" }] });
  const fakeFetch = async () => new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "content-type": "image/png" } });
  const full = await buildProject(spec, dir, { logo: "https://example.test/logo.png" }, fakeFetch);
  assert.equal(full.files.logo, "assets/media/logo.png");
  const js = await readFile(join(dir, "spec.js"), "utf8");
  assert.match(js, /^window\.__SPEC = /);
  const html = await readFile(join(dir, "index.html"), "utf8");
  assert.doesNotMatch(html, /__WIDTH__|__HEIGHT__|__DURATION__/);
  await assert.rejects(buildProject(spec, dir + "2", {}, fakeFetch), /no download link/);
  await assert.rejects(buildProject(normalizeSpec({ ...base, template: "nope" }), dir + "3"), /no template/);
});

test("pulse client: signs requests and surfaces errors", async () => {
  let seen;
  const ok = async (url, init) => {
    seen = init;
    return new Response(JSON.stringify({ spec: base, media: {}, uploads: { video: "https://u" } }), { status: 200 });
  };
  const m = await fetchManifest("https://pulse.test/api/video/render-manifest", "r1", "k", ok);
  assert.equal(m.uploads.video, "https://u");
  assert.ok(verify("k", seen.headers["x-pulse-timestamp"], seen.body, seen.headers["x-pulse-signature"]));
  const bad = async () => new Response(JSON.stringify({ error: "Bad signature." }), { status: 401 });
  await assert.rejects(report("https://pulse.test/cb", { renderId: "r1" }, "k", bad), /401: Bad signature/);
  const thin = async () => new Response(JSON.stringify({ spec: base }), { status: 200 });
  await assert.rejects(fetchManifest("https://x", "r1", "k", thin), /incomplete/);
  // Preparing footage: Pulse sends one upload link per clip (and its sheet), no "video" link. Found live 2026-11-27.
  const prep = { ...base, template: "prepare-footage", media: [{ id: "f0", kind: "video" }, { id: "f1", kind: "video" }] };
  const answer = (uploads) => async () => new Response(JSON.stringify({ spec: prep, media: {}, uploads }), { status: 200 });
  const pm = await fetchManifest("https://x", "r1", "k", answer({ f0: "https://u0", "f0-sheet": "https://s0", f1: "https://u1", "f1-sheet": "https://s1" }));
  assert.equal(pm.uploads.f1, "https://u1");
  await assert.rejects(fetchManifest("https://x", "r1", "k", answer({ f0: "https://u0" })), /incomplete/);
});

test("timing: the retimed beats and the real length go back to Pulse", async () => {
  const { timingOf } = await import("../src/spec.js");
  const full = { durationSeconds: 12.3, data: { beats: [{ start: 0, seconds: 3.456, visual: "stock" }, { start: 3.456, seconds: 4, visual: "end" }] }, audio: { groups: [{}, {}, {}] } };
  const t = timingOf(full, 12.34);
  assert.equal(t.durationSeconds, 12.34);
  assert.deepEqual(t.beats, [{ start: 0, seconds: 3.46, visual: "stock" }, { start: 3.46, seconds: 4, visual: "end" }]);
  assert.equal(t.captions, 3);
  // No beats, no measured length: the spec's own length.
  assert.deepEqual(timingOf({ durationSeconds: 5 }, 0), { durationSeconds: 5, beats: [], captions: 0 });
  // Never more than 60 beats.
  assert.equal(timingOf({ data: { beats: Array.from({ length: 80 }, () => ({ start: 0, seconds: 1 })) } }, 9).beats.length, 60);
});

test("green-screen: plan and composite filter (type 12)", async () => {
  const { greenScreenPlan, compositeFilter } = await import("../src/greenscreen.js");
  const media = [{ id: "f0", kind: "video" }, { id: "bg", kind: "image" }];
  assert.equal(greenScreenPlan({ data: {} }), null);
  assert.deepEqual(greenScreenPlan({ width: 1080, height: 1920, media, data: { greenScreen: { person: "f0", background: "bg" } } }), { person: "f0", background: "bg", side: "centre" });
  assert.equal(greenScreenPlan({ width: 1920, height: 1080, media, data: { greenScreen: { person: "f0", background: "bg" } } }).side, "right");
  assert.throws(() => greenScreenPlan({ media, data: { greenScreen: { person: "bg", background: "f0" } } }), /clip/);
  assert.throws(() => greenScreenPlan({ media, data: { greenScreen: { person: "f0", background: "nope" } } }), /picture/);
  const tall = compositeFilter(1080, 1920, "centre", "#2b1d14");
  assert.match(tall, /color=c=0x2b1d14:s=1080x1920/);
  // The picture fits the width; a tall one scrolls down the 644 px band over the clip.
  assert.match(tall, /scale=1080:-2,setsar=1,crop=1080:'min\(ih,644\)':0:'max\(0,ih-644\)\*min\(1,max\(0,t-1\)\/10\.00\)',pad=1080:644/);
  assert.match(tall, /overlay=x=0:y=412:shortest=1/);
  assert.match(tall, /crop='min\(iw,ih\*3\/4\)':ih,scale=-2:730,format=rgba/);
  assert.match(tall, /overlay=x=\(W-overlay_w\)\/2:y=H-overlay_h:shortest=1/);
  // Wide: picture on the left under the headline (from 36% down), person on the right.
  const wide = compositeFilter(1920, 1080, "right");
  assert.match(wide, /pad=1190:692:/);
  assert.match(wide, /overlay=x=0:y=388:/);
  assert.match(wide, /overlay=x=W-overlay_w\*0\.95:y=H-overlay_h/);
  // Square: the same side by side, the picture from 40% down.
  const square = compositeFilter(1080, 1080, "right");
  assert.match(square, /pad=648:648:/);
  assert.match(square, /scale=-2:778,/);
});

test("run keeps all of stdout for a long JSON answer (the whisper words of a long clip)", async () => {
  const { run } = await import("../src/render.js");
  // About 40 kB on one line, like whisper's words for a few minutes of talk.
  const words = Array.from({ length: 900 }, (_, i) => ({ w: `word${i}`, start: i * 0.3, end: i * 0.3 + 0.2 }));
  const script = `process.stderr.write("loading model\\n"); process.stdout.write(JSON.stringify({ words: ${JSON.stringify(words)} }) + "\\n")`;
  const out = await run(process.execPath, ["-e", script], { quiet: true, full: true });
  assert.equal(JSON.parse(out.trim()).words.length, 900);
  // Without `full`, only the end is kept for logs.
  const tail = await run(process.execPath, ["-e", script], { quiet: true });
  assert.ok(tail.length <= 6000 + 65536);
  assert.ok(!tail.trim().startsWith('{"words"'));
});

test("brand colours: dark brand text becomes white over photos; the brand's font is fetched when it's open", async () => {
  const { normalizeSpec, luminance } = await import("../src/spec.js");
  const { brandFont, fontSlug } = await import("../src/build.js");
  assert.ok(luminance("#111111") < 0.05 && luminance("#ffffff") > 0.99);
  const base = JSON.parse(await readFile(new URL("./fixtures/slideshow-spec.json", import.meta.url), "utf8"));
  assert.equal(normalizeSpec({ ...base, brand: { ...base.brand, ink: "#111111" } }).brand.photoInk, "#ffffff");
  assert.equal(normalizeSpec({ ...base, brand: { ...base.brand, ink: "#fff5e0" } }).brand.photoInk, "#fff5e0");
  assert.equal(fontSlug("Playfair Display"), "playfair-display");
  const dir = await mkdtemp(join(tmpdir(), "font-"));
  const woff = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(2000)]);
  const asked = [];
  const css = await brandFont("Lora", dir, async (url) => {
    asked.push(url);
    return new Response(url.includes("-500-") ? "nope" : woff, { status: url.includes("-500-") ? 404 : 200 });
  });
  assert.equal(asked[0], "https://cdn.jsdelivr.net/npm/@fontsource/lora/files/lora-latin-400-normal.woff2");
  assert.match(css, /font-family: "Lora"; src: url\("assets\/fonts\/brand-400\.woff2"\)/);
  assert.doesNotMatch(css, /brand-500/);
  assert.equal(await brandFont("Lora", dir, async () => { throw new Error("offline"); }, () => {}), "");
  assert.equal(await brandFont("DM Sans", dir, async () => { throw new Error("not asked"); }), "");
});

test("screen demo: the worker passes each clip's width and height to the template", async () => {
  const { videoSizes } = await import("../src/build.js");
  const spec = { media: [{ id: "f0", kind: "video" }, { id: "f1", kind: "video" }, { id: "logo", kind: "image" }] };
  const files = { f0: "assets/media/f0.mp4", f1: "assets/media/f1.mp4", logo: "assets/media/logo.png" };
  const seen = [];
  const sizes = await videoSizes(spec, "/w", files, async (file) => {
    seen.push(file);
    if (file.endsWith("f1.mp4")) throw new Error("unreadable");
    return { width: 1920, height: 1080 };
  });
  assert.deepEqual(sizes, { f0: [1920, 1080] });
  assert.equal(seen.length, 2);
});

test("screen demo: a step without a focus fills the panel when the recording's shape doesn't match", async () => {
  const html = await readFile(new URL("../templates/screen-demo/index.html", import.meta.url), "utf8");
  const src = html.slice(html.indexOf("// <pan>"), html.indexOf("// </pan>"));
  const panPlan = new Function(src + "\nreturn panPlan;")();
  // 9:16 box (94% × 39% of 1080×1920) with a 1920×1080 desktop recording: a thin band.
  const bw = 1015.2, bh = 748.8;
  const pw = bw, ph = bw * 1080 / 1920, px = 0, py = (bh - ph) / 2;
  const plan = panPlan(bw, bh, pw, ph, 0);
  assert.ok(plan.scale > 1.3 && plan.scale <= 1.8);
  const s = plan.scale;
  // It glides across the wide side, from the left edge to the right edge, and covers the box.
  assert.ok(Math.abs(plan.x(s, 0, px) - 0) < 1e-6);
  assert.ok(Math.abs(plan.x(s, 1, px) - (bw - pw * s)) < 1e-6);
  const ty = plan.y(s, 0.5, py);
  assert.ok(ty + py * s <= 1e-6 && ty + (py + ph) * s >= bh - 1e-6);
  // The next step goes the other way.
  assert.ok(Math.abs(panPlan(bw, bh, pw, ph, 1).x(s, 0, px) - (bw - pw * s)) < 1e-6);
  // A phone recording in 16:9 stops at 1.8× and glides down the screen.
  const phone = panPlan(1305.6, 615.6, 615.6 * 9 / 16, 615.6, 2);
  assert.equal(phone.scale, 1.8);
  assert.ok(phone.y(1.8, 1, 0) < phone.y(1.8, 0, 0));
  // Same shape: nothing to fill.
  assert.equal(panPlan(1000, 560, 1000, 540, 0), null);
});
