// Video essay: with a voice, the captions run along the print's lower edge, where the magnifier used to hang.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

createRequire(import.meta.url)("../templates/director/lib/video-essay.js");
const { spokenAt, layout } = globalThis.PulseEssay;

test("a beat with captions is known, one without them keeps the magnifier on the print's corner", () => {
  const S = { audio: { groups: [{ start: 1, end: 2.4 }] } };
  assert.equal(spokenAt(S, {}, 0, 3), true);
  assert.equal(spokenAt(S, {}, 2.4, 5), false);
  assert.equal(spokenAt(S, { captions: false }, 0, 3), false);
  assert.equal(spokenAt({}, {}, 0, 3), false);
});

test("under or above the captions, the magnifier stays inside the frame", () => {
  const src = readFileSync(new URL("../templates/director/lib/video-essay.js", import.meta.url), "utf8");
  assert.ok(src.includes("if (spokenAt(S, data, tIn, tOut)) my = wide ? A.y + R * 0.8 : H * 0.65 + 2.5 * u + R;"));
  for (const [W, H] of [[1080, 1920], [1080, 1350], [1080, 1080], [1920, 1080]]) {
    const u = Math.min(W, H) / 100;
    const wide = W >= H * 0.9;
    const R = (wide ? 11 : 13) * u;
    const my = wide ? layout(W, H, "photo").art.y + R * 0.8 : H * 0.65 + 2.5 * u + R;
    // 0.65 of the height is the captions' lower edge upright; in a square or wide frame they stand in the lower third.
    assert.ok(wide ? my - R > 0 && my + R < H * 0.7 : my - R > H * 0.65 && my + R < H * 0.92, `${W}x${H}`);
  }
});
