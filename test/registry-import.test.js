import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { refuse, scan, brandify, roleOf, pinGsap, isMountable, scopeRoot, wrapSnippet, importItem, DIRECTOR_GSAP } from "../src/registry-import.js";
import { vendorLayers, vendorNames, fillTemplate } from "../src/build.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VENDOR = join(ROOT, "templates", "director", "vendor");

test("app, logo, brand-UI and political blocks are refused", () => {
  for (const name of ["x-post", "reddit-post", "spotify-card", "yt-lower-third", "apple-money-count", "macos-notification", "chatgpt-exchange", "claude-exchange", "slack-notification-ad", "tiktok-follow", "instagram-follow", "north-korea-locked-down", "spain-map", "nyc-paris-flight", "us-map"]) {
    assert.ok(refuse({ name }), name);
  }
  assert.ok(refuse({ name: "anything", tags: ["logo"] }));
  assert.equal(refuse({ name: "grain-field", tags: ["texture"] }), null);
  assert.ok(refuse({ name: "../etc" }));
});

test("scan: comments may say Math.random; code may not", () => {
  assert.deepEqual(scan("<!-- No Math.random, no wall clock --><script>/* Math.random() */ var a = 1; // Date.now()\n</script>").errors, []);
  assert.match(scan("<script>var r = Math.random();</script>").errors.join(), /Math\.random/);
  assert.match(scan("<script>requestAnimationFrame(f)</script>").errors.join(), /requestAnimationFrame/);
  assert.match(scan("<script>setTimeout(f, 10)</script>").errors.join(), /timers/);
  assert.match(scan('<img src="https://example.com/a.png">').errors.join(), /network/);
  assert.deepEqual(scan('<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script><svg xmlns="http://www.w3.org/2000/svg"></svg>').errors, []);
  assert.match(scan("<style>@keyframes a { }</style>").warnings.join(), /CSS animations/);
  assert.match(scan("<script>navigator.gpu.requestAdapter()</script>").errors.join(), /WebGPU/);
});

test("brandify: fixed CSS colours and fonts become brand tokens with the original as fallback", () => {
  assert.equal(roleOf("#0a0a0a"), "bg");
  assert.equal(roleOf("#fbfaf8"), "fg");
  assert.equal(roleOf("#34d399"), "accent");
  assert.equal(roleOf("#888888"), null);
  const r = brandify('<style>.a { color: #fbfaf8; background: var(--bg, #080a10); font-family: "Inter", sans-serif; } .b { font-family: var(--font-body, Inter); }</style><div style="border-color: #34d399"></div><script>var t = { c: "#d8c29c" };</script>');
  assert.match(r.html, /color: var\(--fg, #fbfaf8\)/);
  assert.match(r.html, /var\(--bg, #080a10\)/); // already a token: unchanged
  assert.doesNotMatch(r.html, /var\(--bg, var\(/);
  assert.match(r.html, /font-family: var\(--font-display, "Inter", sans-serif\)/);
  assert.match(r.html, /font-family: var\(--font-body, Inter\)/);
  assert.match(r.html, /style="border-color: var\(--accent, #34d399\)"/);
  assert.deepEqual(r.scriptColours, ["#d8c29c"]);
});

test("GSAP is pinned to the Director's build; the block's root is renamed", () => {
  assert.equal(pinGsap('<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>'), `<script src="${DIRECTOR_GSAP}"></script>`);
  const html = '<template><div id="root" data-composition-id="x"><style>#root { inset: 0 }</style><script>var r = document.getElementById("root"); window.__timelines["x"] = tl;</script></div></template>';
  const s = scopeRoot(html, "x");
  assert.doesNotMatch(s, /id="root"|#root\b|getElementById\("root"\)/);
  assert.match(s, /id="hfv-x"/);
  assert.match(s, /#hfv-x \{/);
  assert.ok(isMountable(html, "x"));
  assert.ok(!isMountable("<div></div>", "x"));
});

test("a paste-in snippet is wrapped as a mountable layer with its own timeline", () => {
  const w = wrapSnippet("vignette", '<div id="hf-vignette"></div>', 4);
  assert.ok(isMountable(w, "vignette"));
  const r = importItem({ name: "vignette", tags: ["overlay"] }, '<div id="hf-vignette"></div><style>#hf-vignette { background: #000000; }</style>', { sha: "abc" });
  assert.ok(r.ok);
  assert.match(r.html, /id="hfv-vignette"/);
  assert.match(r.html, /var\(--bg, #000000\)/);
  assert.equal(r.source.duration, 4);
  assert.match(r.source.source, /hyperframes\/tree\/abc\/registry\/components\/vignette$/);
  assert.match(r.source.licence, /Apache-2\.0/);
  assert.equal(importItem({ name: "x-post" }, "<div></div>").ok, false);
  assert.equal(importItem({ name: "noisy" }, "<script>Math.random()</script>").ok, false);
});

test("every vendored layer keeps its licence, notice and source, and passes the checks", () => {
  const names = vendorNames();
  assert.ok(names.length >= 3, "E1 ships a first batch of layers");
  assert.ok(existsSync(join(VENDOR, "LICENSE-hyperframes")));
  assert.match(readFileSync(join(VENDOR, "LICENSE-hyperframes"), "utf8"), /Apache License/);
  const notice = readFileSync(join(VENDOR, "NOTICE"), "utf8");
  for (const n of names) {
    const html = readFileSync(join(VENDOR, n, `${n}.html`), "utf8");
    const src = JSON.parse(readFileSync(join(VENDOR, n, "source.json"), "utf8"));
    assert.equal(src.name, n);
    assert.match(src.source, /^https:\/\/github\.com\/heygen-com\/hyperframes\/tree\/[0-9a-f]{7,40}\/registry\//);
    assert.ok(notice.includes(`- ${n}: ${src.source}`), `${n} in NOTICE`);
    assert.equal(refuse(src), null, n);
    assert.deepEqual(scan(html).errors, [], n);
    assert.ok(isMountable(html, n), `${n} registers its timeline`);
    assert.doesNotMatch(html, /id="root"/, `${n} root renamed`);
    for (const u of html.match(/https?:\/\/[^\s"')<>]+/g) ?? []) assert.ok(u === DIRECTOR_GSAP || u.startsWith("http://www.w3.org/") || u.startsWith("https://github.com/heygen-com/"), `${n}: ${u}`);
  }
  assert.deepEqual(readdirSync(VENDOR).filter((f) => !names.includes(f)).sort(), ["LICENSE-hyperframes", "LICENSE-lemo-opuscar", "NOTICE", "three"]);
});

test("vendorLayers mounts whole-video and beat layers, brand-tinted, and drops unknown ones", () => {
  const spec = {
    template: "director",
    brand: { ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" },
    width: 1080,
    height: 1920,
    durationSeconds: 12,
    data: {
      layers: [{ vendor: "vignette", place: "top" }, { vendor: "grain-overlay", opacity: 0.5 }, { vendor: "missing" }, { vendor: "../x" }],
      beats: [
        { start: 0, seconds: 3, layers: [{ vendor: "grain-field", place: "under", vars: { density: "coarse" } }] },
        { start: 3, seconds: 3, layers: [{ vendor: "vignette", start: 1, seconds: 20 }] },
        { start: 9, seconds: 3 },
      ],
    },
  };
  const html = vendorLayers(spec, ["vignette", "grain-overlay", "grain-field"]);
  const mounts = html.split("\n").filter(Boolean);
  assert.equal(mounts.length, 4);
  assert.match(mounts[0], /data-composition-src="vendor\/vignette\/vignette\.html" data-start="0" data-duration="12"/);
  assert.match(mounts[0], /z-index: 8/);
  assert.match(mounts[1], /z-index: 6; opacity: 0\.5/);
  assert.match(mounts[2], /data-composition-id="grain-field".*data-start="0" data-duration="3".*data-variable-values='\{"density":"coarse"\}'.*z-index: 0/);
  assert.match(mounts[3], /data-start="4" data-duration="8"/); // clipped to the video's end
  for (const m of mounts) assert.match(m, /--bg: #33241b;.*--fg: #fbf6ec;.*--brand: #d99a4e; --accent: #d99a4e/);
  assert.match(vendorLayers({ ...spec, brand: { ground: "red;}" } }, ["vignette"]), /--bg: #101820;/); // only hex colours reach the style
  assert.equal(vendorLayers({ ...spec, template: "slideshow" }, ["vignette"]), "");
  assert.equal(vendorLayers({ ...spec, data: {} }, ["vignette"]), "");
  const tpl = readFileSync(join(ROOT, "templates", "director", "index.html"), "utf8");
  assert.ok(tpl.includes("<!--__VENDOR_LAYERS__-->"));
  assert.ok(!fillTemplate(tpl, { ...spec, data: { beats: [] } }).includes("__VENDOR_LAYERS__"));
});
