import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

import { SKIN_FOOT, panePlaces, paneRoom, skinCaptions } from "../src/look-faces.js";

const G = {};
vm.runInNewContext(readFileSync(new URL("../templates/director/lib/liquid-glass.js", import.meta.url), "utf8"), { window: G, globalThis: G });
const paneBox = (G.PulseLiquidGlass ?? Object.values(G).find((x) => x?.paneBox)).paneBox;

/** A close portrait: 2:3, the eyes just above the middle. */
const close = { x: 0.3, y: 0.28, w: 0.4, h: 0.34, ey: 0.42 };
const SIZES = [[1080, 1920], [1080, 1350], [1080, 1080], [1920, 1080]];

test("the first place is the one the pane always had", () => {
  for (const [W, H] of SIZES) {
    const b = paneBox(W, H, 0, false);
    const [y, h] = panePlaces(W, H)[0];
    assert.ok(Math.abs(b.y - y * H) < 1 && Math.abs(b.h - h * H) < 1, `${W}x${H}`);
  }
});

test("a pane under the face stands clear of the voice captions, and every place stays in the frame", () => {
  for (const [W, H] of SIZES) {
    const cap = skinCaptions(W, H);
    for (const [y, h] of panePlaces(W, H)) {
      assert.ok(y >= 0.03 && y + h <= 0.85, `${W}x${H}`);
      assert.ok(y + h <= cap[0] || y >= cap[1], `${W}x${H}: ${y} runs into the captions`);
    }
  }
});

test("over a portrait's eyes the pane goes up, down, or the photo moves; with nobody near it stays", () => {
  const low = paneRoom(close, { x: 0.5, y: 0.42 }, { width: 1080, height: 1920, roomX: 1.18, roomY: 1, spoken: true });
  assert.deepEqual(low.pane, [0.67, 0.155]);
  assert.equal(low.focusY, undefined, "an upright photo that fills the frame has no height to give");
  const small = { x: 0.45, y: 0.5, w: 0.12, h: 0.1, ey: 0.54 };
  assert.equal(paneRoom(small, { x: 0.5, y: 0.5 }, { width: 1080, height: 1920, roomX: 1.18 }), null);
});

test("a focus the plan chose stays; the pane gives way alone", () => {
  const to = paneRoom(close, { x: 0.5, y: 0.42 }, { width: 1080, height: 1080, roomX: 1, roomY: 1.5, spoken: true, free: false });
  assert.ok(to?.pane);
  assert.equal(to.focusY, undefined);
});

test("in a wide frame a face beside the pane is left alone", () => {
  const right = { x: 0.82, y: 0.15, w: 0.12, h: 0.3, ey: 0.28 };
  assert.equal(paneRoom(right, { x: 0.5, y: 0.5 }, { width: 1920, height: 1080, side: 0 }), null);
  assert.ok(paneRoom(right, { x: 0.5, y: 0.5 }, { width: 1920, height: 1080, side: 1 })?.pane);
});

test("the pane takes the place it is given, and a broken one is ignored", () => {
  assert.deepEqual([paneBox(1080, 1920, 1, false, [0.67, 0.155]).y, paneBox(1080, 1920, 1, false, [0.67, 0.155]).h].map(Math.round), [1286, 298]);
  assert.equal(paneBox(1080, 1920, 0, false, [0.95, 0.3]).y, paneBox(1080, 1920, 0, false).y);
});

test("analog film writes the Director's own card, so its line gives way too; other Looks and patterns keep theirs", async () => {
  const { cardLook, clearOf } = await import("../src/face-room.js");
  const beat = { recipe: "drift", onScreen: "We teach beginners" };
  assert.equal(cardLook(beat, { look: "analog-film" }), true);
  assert.equal(cardLook(beat, { look: "analog-film", pattern: "tally" }), false);
  assert.equal(cardLook(beat, { look: "liquid-glass", lookWorld: "glass" }), false);
  assert.equal(cardLook({ ...beat, checklist: ["a"] }, { look: "analog-film" }), false);
  assert.equal(cardLook(beat, {}), false);
  // The captions of its skin stand higher in an upright frame: the photo is weighed against them where they are.
  const shape = { width: 1080, height: 1920, bars: true, spoken: true, tall: true, roomX: 1, roomY: 1.3, topOnly: true };
  const [plain, skin] = [undefined, skinCaptions(1080, 1920)].map((captionBand) => clearOf({ x: 0.3, y: 0.42, w: 0.4, h: 0.18, ey: 0.49 }, "We teach beginners to bake", 0.5, { ...shape, ...(captionBand ? { captionBand } : {}) }));
  assert.ok((skin?.crop ?? 0.5) > (plain?.crop ?? 0.5), "the photo goes up, the chin out from behind the captions");
  assert.equal(skin?.under ?? null, null);
});

test("a line under a face ends above a skin's second caption row, in the numbers the template uses", () => {
  const css = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
  assert.match(css, /#root\.skincaps \.card\.under \{ bottom: 33%; \}/);
  assert.match(css, /captionSkin === "string"\) box\.classList\.add\("skincaps"\)/);
  assert.equal(SKIN_FOOT, 0.67);
  assert.ok(SKIN_FOOT < skinCaptions(1080, 1080)[0]);
});
