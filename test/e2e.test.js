// End to end against a stand-in Pulse: signed manifest -> real render ->
// uploads -> signed callback. Needs ffmpeg and Chrome, so it runs only with
// RUN_E2E=1 (CI sets it).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

import { verify } from "../src/signature.js";

const SECRET = "e2e-secret";
const RENDER_ID = "11111111-2222-3333-4444-555555555555";

test("worker renders and reports back to Pulse", { skip: process.env.RUN_E2E !== "1", timeout: 300_000 }, async () => {
  const spec = JSON.parse(await readFile(new URL("./fixtures/smoke-spec.json", import.meta.url), "utf8"));
  const uploads = {};
  let report = null;
  let manifestCalls = 0;

  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const url = new URL(req.url, "http://x");
    if (req.method === "PUT" && url.pathname.startsWith("/upload/")) {
      uploads[url.pathname.slice(8)] = { bytes: body.length, type: req.headers["content-type"] };
      res.writeHead(200).end("{}");
      return;
    }
    const ok = verify(SECRET, req.headers["x-pulse-timestamp"], body.toString(), req.headers["x-pulse-signature"]);
    if (!ok) {
      res.writeHead(401).end(JSON.stringify({ error: "Bad signature." }));
      return;
    }
    const base = `http://127.0.0.1:${server.address().port}`;
    if (url.pathname === "/api/video/render-manifest") {
      manifestCalls++;
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ spec, media: {}, uploads: { video: `${base}/upload/video`, poster: `${base}/upload/poster`, sheet: `${base}/upload/sheet` } }));
      return;
    }
    if (url.pathname === "/api/video/render-callback") {
      report = JSON.parse(body.toString());
      res.writeHead(200).end(JSON.stringify({ recorded: true }));
      return;
    }
    res.writeHead(404).end("{}");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const code = await new Promise((resolve) => {
    const child = spawn("node", ["src/cli.js", "--render", RENDER_ID, "--manifest", `${base}/api/video/render-manifest`, "--callback", `${base}/api/video/render-callback`], {
      cwd: new URL("..", import.meta.url),
      env: { ...process.env, RENDER_WEBHOOK_SECRET: SECRET },
      stdio: "ignore",
    });
    child.on("close", resolve);
  });
  server.close();

  assert.equal(code, 0);
  assert.equal(manifestCalls, 1);
  assert.equal(report.status, "done", report.error);
  assert.equal(report.renderId, RENDER_ID);
  assert.equal(report.width, 1080);
  assert.equal(report.height, 1920);
  assert.ok(Math.abs(report.durationSeconds - 5) < 0.2);
  assert.equal(report.timing.durationSeconds, report.durationSeconds);
  assert.ok(Array.isArray(report.timing.beats));
  assert.ok(uploads.video.bytes > 10_000 && uploads.video.type === "video/mp4");
  assert.ok(uploads.poster.bytes > 1_000 && uploads.poster.type === "image/jpeg");
  assert.ok(uploads.sheet.bytes > 1_000);
});
