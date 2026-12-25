import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { photoSizeGate } from "../src/gates.js";
import { fillsFrame, plainPhotos } from "../src/plain-photos.js";

const quiet = () => {};
const spec = (over = {}) => ({
  template: "director",
  width: 1080,
  height: 1920,
  media: ["p0", "p1", "logo", "cut_x"].map((id) => ({ id, kind: "image" })),
  data: { beats: [{ media: "p0" }, { media: "p1", fit: "contain" }] },
  ...over,
});
const files = { p0: "assets/media/p0.jpg", p1: "assets/media/p1.png", logo: "assets/media/logo.png", cut_x: "assets/media/cut_x.png" };

test("only photos are asked about: a logo and a cut-out keep their see-through ground", async () => {
  let jobs;
  const r = await plainPhotos(spec(), files, "/w", {
    log: quiet,
    run: async (_py, a) => {
      jobs = JSON.parse(a[3]);
      return JSON.stringify({ p0: { did: ["framed"], was: [320, 240] } });
    },
  });
  assert.deepEqual(jobs.map((j) => [j.id, j.grow]), [["p0", true], ["p1", false]]);
  assert.equal(r.files.p0, "assets/media/p0-plain.jpg");
  assert.equal(r.files.p1, files.p1);
  assert.deepEqual(r.small, { p0: [320, 240] });
});

test("a slide, a before/after pair and the other templates get no ground round them", () => {
  assert.deepEqual([...fillsFrame({ template: "director", data: { beats: [{ media: "s0", visual: "slide" }, { media: "before" }, { media: "p2" }] } })], ["p2"]);
  assert.equal(fillsFrame(spec({ template: "audiogram" })).size, 0);
});

test("a failure leaves the files as they came", async () => {
  const r = await plainPhotos(spec(), files, "/w", { log: quiet, run: async () => { throw new Error("no python"); } });
  assert.deepEqual(r, { files, small: {} });
});

test("the owner is told which photo is small, softly", () => {
  const g = photoSizeGate({ p1: [336, 420] }, [{ media: "p0", start: 0 }, { media: "d1", still: "p1", start: 3 }]);
  assert.equal(g.soft, true);
  assert.deepEqual(g.at, [3]);
  assert.match(g.note, /336 by 420/);
  assert.equal(photoSizeGate({}, [{ media: "p0" }]), null);
  assert.equal(photoSizeGate(null, [{ media: "p0" }]), null);
});

const py = process.env.PULSE_PYTHON ?? process.env.HYPERFRAMES_PYTHON ?? "python3";
let pillow = true;
try {
  execFileSync(py, ["-c", "import PIL"], { stdio: "ignore" });
} catch {
  pillow = false;
}

test("real files: turned upright, a ground under a see-through picture, a small photo framed, a good one untouched", { skip: !pillow && "needs Pillow" }, async () => {
  const w = await mkdtemp(join(tmpdir(), "plain-"));
  await mkdir(join(w, "assets/media"), { recursive: true });
  execFileSync(py, ["-c", `
import sys
from PIL import Image
d = sys.argv[1] + "/assets/media/"
ex = Image.Exif(); ex[0x0112] = 6
side = Image.new("RGB", (1500, 1000), (0, 0, 200)); side.paste((200, 0, 0), (0, 0, 300, 1000)); side.save(d + "turned.jpg", exif=ex)
Image.new("RGB", (1200, 1600), (9, 99, 9)).save(d + "good.jpg")
for n, c in (("clear", (120, 60, 20, 255)), ("pale", (250, 250, 248, 255))):
    p = Image.new("RGBA", (1000, 1400), (0, 0, 0, 0)); p.paste(c, (300, 300, 700, 1100)); p.save(d + n + ".png")
Image.new("RGB", (1600, 300), (180, 120, 60)).save(d + "low.jpg")
Image.new("RGB", (4800, 6400), (40, 120, 60)).save(d + "huge.jpg")
`, w]);
  const f = { turned: "assets/media/turned.jpg", good: "assets/media/good.jpg", clear: "assets/media/clear.png", pale: "assets/media/pale.png", low: "assets/media/low.jpg", huge: "assets/media/huge.jpg" };
  const ids = Object.keys(f);
  const r = await plainPhotos({ ...spec(), media: ids.map((id) => ({ id, kind: "image" })), data: { beats: ids.map((media) => ({ media })) } }, f, w, { log: quiet });
  const see = (id, x, y) => JSON.parse(execFileSync(py, ["-c", "import sys, json\nfrom PIL import Image\ni = Image.open(sys.argv[1]).convert('RGB')\nprint(json.dumps([i.size, i.getpixel((int(float(sys.argv[2]) * i.width), int(float(sys.argv[3]) * i.height)))]))", join(w, r.files[id]), String(x), String(y)], { encoding: "utf8" }));
  assert.equal(r.files.good, f.good);
  const [size, top] = see("turned", 0.5, 0.05);
  assert.deepEqual(size, [1000, 1500]);
  assert.ok(top[0] > 150 && top[2] < 60, `red at the top, got ${top}`);
  assert.ok(see("clear", 0.05, 0.05)[1][0] > 220, "a light ground");
  assert.ok(see("pale", 0.05, 0.05)[1][0] < 80, "a dark ground behind a pale product");
  const [stage, middle] = see("clear", 0.5, 0.56);
  assert.deepEqual(stage, [1080, 1920]);
  assert.ok(middle[0] < 140, "the product stands in the middle of the frame");
  assert.ok(see("clear", 0.5, 0.2)[1][0] > 220 && see("clear", 0.5, 0.9)[1][0] > 220, "whole, clear of the line and the captions");
  assert.deepEqual(see("huge", 0.5, 0.5)[0], [2400, 3200]);
  assert.deepEqual(r.small, { low: [1600, 300] });
  const [low] = see("low", 0.5, 0.5);
  assert.ok(1920 / low[1] <= 3, `enlarged ${1920 / low[1]} times`);
});
