#!/usr/bin/env node
// Stills of one spec in every Look, without rendering a video: a few seconds a Look instead of five minutes.
//
//   node scripts/look-stills.js --spec spec.json --media <dir> --out <dir> [--looks a,b | --styles a,b] [--at 1.5,4] [--captions] [--read] [--small] [--contrast] [--clash]
//
// Each Look is built as a render builds it (buildProject, without sound) and photographed 60% into every beat, or at the
// times given. Good for "does every kind of beat show up in every Look"; timing against the voice, transitions and
// loudness still need a render. Media files are <id>.jpg, a clip <id>.mp4. Needs Playwright with a Chromium, which is not a dependency of
// this repo: it is looked up where Node finds global packages.
// `--read` reads each still back (src/read-back.js, needs tesseract) and names the beats whose line isn't on the picture.
// Look at those stills before believing it: a turned or outlined line can defeat the reader.
// `--styles` does the same for the plain Director's card styles instead of the Looks (`--styles all`, or their names).
// `--small` names text drawn under 28 px on a 1080-wide frame (src/small-text.js), too small for a phone.
// `--contrast` names words that stand out less than 3:1 from what is really behind them (src/text-contrast.js).
// `--clash` (with --captions) names the words a caption is printed over (src/caption-clash.js).
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";

import { buildProject } from "../src/build.js";
import { captionClash, captionRows } from "../src/caption-clash.js";
import { LOOKS } from "../src/looks.js";
import { READ_SHARE, captionAt, plannedLines, readPicture, wordsOf } from "../src/read-back.js";
import { readTexts, tooSmall } from "../src/small-text.js";
import { normalizeSpec } from "../src/spec.js";
import { MIN_CONTRAST, NO_GLOW, SEE_THROUGH, letterContrast, textBoxes, tooFaint } from "../src/text-contrast.js";
import { spoken } from "./spoken.js";

const { values: a } = parseArgs({ options: { spec: { type: "string" }, media: { type: "string" }, out: { type: "string" }, looks: { type: "string" }, styles: { type: "string" }, at: { type: "string" }, captions: { type: "boolean" }, read: { type: "boolean" }, small: { type: "boolean" }, contrast: { type: "boolean" }, clash: { type: "boolean" } } });
if (!a.spec || !a.out) throw new Error("Usage: look-stills.js --spec spec.json --media <dir> --out <dir> [--looks a,b] [--at 1.5,4]");
const load = () => {
  try {
    return createRequire(import.meta.url)("playwright");
  } catch {
    return createRequire(join(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim(), "x.js"))("playwright");
  }
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".css": "text/css", ".mp4": "video/mp4" };
/** The page's own long script waits (see below) until the fonts are in. */
const held = (html) => {
  const at = html.lastIndexOf("<script>");
  return at < 0 ? html : `${html.slice(0, at)}<script type="text/plain" id="held">${html.slice(at + 8)}`;
};
const raw = JSON.parse(await readFile(a.spec, "utf8"));
await mkdir(a.out, { recursive: true });
const browser = await load().chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const remote = {};
const reader = (a.contrast || a.clash) && (await browser.newPage());
/** A still's pixels, read by the browser itself so no picture library is needed. */
const pixels = async (png) => Buffer.from(await reader.evaluate(async (b64) => {
  const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
  const c = new OffscreenCanvas(img.width, img.height).getContext("2d");
  c.drawImage(img, 0, 0);
  const d = c.getImageData(0, 0, img.width, img.height).data;
  let s = "";
  for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768));
  return btoa(s);
}, png.toString("base64")), "base64");
const allStyles = async () => JSON.parse(await readFile(new URL("../src/motion-catalog.json", import.meta.url), "utf8")).items.filter((i) => i.kind === "style").map((i) => i.use.style);
const styles = a.styles && (a.styles === "all" ? await allStyles() : a.styles.split(","));
// A name that isn't a Look was drawn as the plain Director without a word.
const unknown = (a.looks ?? "").split(",").filter((x) => x && x !== "none" && !LOOKS[x]);
if (unknown.length) throw new Error(`No such Look: ${unknown.join(", ")}`);
for (const look of styles || (a.looks ? a.looks.split(",") : Object.keys(LOOKS))) {
  const spec = normalizeSpec({ ...raw, data: { ...raw.data, look: styles || look === "none" ? undefined : look, ...(styles && { style: look }) } });
  const work = await mkdtemp(join(tmpdir(), "look-stills-"));
  const local = async (u) => (String(u).startsWith("local:") ? new Response(await readFile(join(a.media, String(u).slice(6))), { headers: { "content-type": /\.mp4$/.test(u) ? "video/mp4" : "image/jpeg" } }) : fetch(u));
  const built = await buildProject(spec, work, Object.fromEntries(spec.media.map((m) => [m.id, `local:${m.id}.${m.kind === "video" ? "mp4" : "jpg"}`])), local, { depth: async (x) => x, prepare: a.captions ? spoken : undefined });
  const server = createServer(async (q, r) => {
    const path = decodeURIComponent(q.url.split("?")[0]);
    let body = await readFile(join(work, path === "/" ? "index.html" : path)).catch(() => null);
    if (body && path === "/") body = held(String(body));
    r.writeHead(body ? 200 : 404, { "content-type": TYPES[extname(path)] ?? "text/html" }).end(body ?? "");
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const page = await browser.newPage({ viewport: { width: spec.width, height: spec.height } });
  const wrong = [];
  page.on("pageerror", (e) => wrong.push(e.message));
  // The pinned GSAP file comes through Node, which knows the machine's proxy.
  await page.route(/^https:/, async (r) => {
    const u = r.request().url();
    remote[u] ??= await fetch(u).then(async (x) => ({ status: x.status, body: Buffer.from(await x.arrayBuffer()), contentType: x.headers.get("content-type") ?? "text/javascript" }));
    await r.fulfill(remote[u]);
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "load" });
  // Text is fitted to its box while the script runs. With a font still on its way it was measured in the fallback one, and
  // good lines looked cut off (bento grid, bold-minimal: fine in a render).
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => null)));
    const wait = document.getElementById("held");
    if (!wait) return;
    const run = document.createElement("script");
    run.textContent = wait.textContent;
    wait.replaceWith(run);
  });
  await page.waitForFunction(() => Object.keys(window.__timelines ?? {}).length > 0, null, { timeout: 20000 }).catch(() => wrong.push("no timeline"));
  await page.waitForTimeout(400);
  const times = a.at ? a.at.split(",").map(Number) : spec.data.beats.map((b) => Number((b.start + b.seconds * 0.6).toFixed(2)));
  const unread = [];
  const small = [];
  const faint = [];
  const hit = new Map();
  const lines = plannedLines(built.data.beats);
  for (const t of times) {
    await page.evaluate((at) => {
      for (const tl of Object.values(window.__timelines)) tl.pause().seek(at, false);
      window.dispatchEvent(new CustomEvent("hf-seek", { detail: { time: at } }));
      for (const c of document.querySelectorAll(".clip[data-start]")) c.style.visibility = at >= +c.dataset.start && at < +c.dataset.start + +c.dataset.duration ? "visible" : "hidden";
    }, t);
    await page.waitForTimeout(120);
    const still = join(a.out, `${look}_${t.toFixed(2).padStart(6, "0")}.png`);
    const shot = await page.screenshot({ path: still });
    if (a.contrast) {
      const boxes = await page.evaluate(textBoxes);
      const full = await pixels(shot);
      const measure = async (css) => {
        const tag = await page.addStyleTag({ content: css });
        const bare = await pixels(await page.screenshot());
        await tag.evaluate((n) => n.remove());
        return boxes.map((b) => letterContrast(full, bare, spec.width, b));
      };
      const plain = await measure(SEE_THROUGH);
      const glowless = plain.some((c) => c !== null && c < MIN_CONTRAST) ? await measure(SEE_THROUGH + NO_GLOW) : plain;
      faint.push(...boxes.map((b, k) => ({ ...b, at: t, contrast: plain[k] === null ? null : Math.max(plain[k], glowless[k] ?? 0) })));
    }
    const under = a.clash ? captionClash(await page.evaluate(captionRows)) : [];
    if (under.length) {
      // Words that lie under a full picture have boxes too: only those a viewer would see without the caption count.
      const tag = await page.addStyleTag({ content: "#caps { visibility: hidden !important; } #caps * { visibility: hidden !important; }" });
      const full = await pixels(await page.screenshot());
      const bare = await page.addStyleTag({ content: SEE_THROUGH });
      const empty = await pixels(await page.screenshot());
      for (const n of [tag, bare]) await n.evaluate((x) => x.remove());
      for (const r of under) if (r.cut || letterContrast(full, empty, spec.width, r) !== null) hit.set(`${t}|${r.text}`, `${r.by} "${r.text.slice(0, 40)}" at ${t}s`);
    }
    if (a.small) small.push(...(await page.evaluate(readTexts)));
    const x = a.read && lines.find((l) => t >= l.start && t < l.start + l.seconds);
    if (x) {
      const got = await readPicture(still, wordsOf(x.line), { caption: captionAt(built.audio?.groups, t), dir: work });
      if (got.filter(Boolean).length / got.length < READ_SHARE) unread.push(`beat ${x.beat} at ${t}s "${x.line}"`);
    }
  }
  console.log(`${look}: ${times.length} stills${wrong.length ? `, ${wrong.slice(0, 2).join(" | ")}` : ""}${unread.length ? `\n  not read: ${unread.join("; ")}` : ""}${tooSmall(small, Math.min(spec.width, spec.height)).map((x) => `\n  small: ${x.px}px ${x.by} "${x.text}"`).join("")}${tooFaint(faint).map((x) => `\n  faint: ${x.contrast}:1 ${x.by} "${x.text}" at ${x.at}s`).join("")}${[...hit.values()].map((x) => `\n  under a caption: ${x}`).join("")}`);
  await page.close();
  server.close();
  await rm(work, { recursive: true, force: true });
}
await browser.close();
