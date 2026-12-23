import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { CAP_MBPS, capBitrate, isHeavy, probe } from "../src/render.js";

test("isHeavy: the grainy 61 MB sample is, the plain 12 MB one isn't", () => {
  assert.equal(isHeavy({ bytes: 60_885_300, durationSeconds: 32 }), true);
  assert.equal(isHeavy({ bytes: 11_896_006, durationSeconds: 32 }), false);
  assert.equal(isHeavy({ bytes: 5, durationSeconds: 0 }), false);
});

test("capBitrate: a noisy video gets smaller with its length, size and sound kept; a light one is left alone", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cap-"));
  try {
    const make = (name, vf) => {
      const f = join(dir, name);
      execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=gray:s=720x1280:r=30:d=3${vf}`, "-f", "lavfi", "-i", "sine=d=3", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", f]);
      return f;
    };
    const heavy = make("heavy.mp4", ",noise=alls=40:allf=t");
    const before = await probe(heavy);
    assert.equal(isHeavy(before), true);
    assert.equal(await capBitrate(heavy, () => {}), true);
    const after = await probe(heavy);
    assert.ok((after.bytes * 8) / after.durationSeconds / 1e6 < CAP_MBPS * 1.7, String(after.bytes)); // the buffer allows a short clip a little more
    assert.deepEqual([after.width, after.height, after.hasAudio], [720, 1280, true]);
    assert.ok(Math.abs(after.durationSeconds - before.durationSeconds) < 0.1);
    assert.equal(await capBitrate(make("light.mp4", ""), () => {}), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
