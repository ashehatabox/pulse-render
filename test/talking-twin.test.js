import assert from "node:assert/strict";
import { test } from "node:test";

import { MAX_SCRIPT, TALKING, makeTalkingTwin, talkingPlan } from "../src/talking-twin.js";
import { normalizeSpec } from "../src/spec.js";

const spec = (over = {}, data = {}) => ({
  version: 1, type: 3, template: TALKING, size: "9:16", quality: "standard", durationSeconds: 12, brand: {}, text: {},
  media: [{ id: "clip", kind: "video" }, { id: "approval", kind: "video" }],
  data: { script: "Hello, this is my AI twin talking.", approvalWords: "blue river", ...data },
  ...over,
});

test("talking twin: a full order passes and survives the spec check", () => {
  assert.deepEqual(talkingPlan(normalizeSpec(spec())), { script: "Hello, this is my AI twin talking.", words: "blue river" });
});

test("talking twin: nothing starts without the approval video and its code words", () => {
  assert.throws(() => talkingPlan(spec({ media: [{ id: "clip", kind: "video" }] })), /needs the "approval" video/);
  assert.throws(() => talkingPlan(spec({}, { approvalWords: "" })), /no code words/);
  assert.throws(() => talkingPlan(spec({}, { approvalWords: "blue" })), /no code words/);
});

test("talking twin: an empty or long script is refused", () => {
  assert.throws(() => talkingPlan(spec({}, { script: " " })), /empty/);
  assert.throws(() => talkingPlan(spec({}, { script: "a".repeat(MAX_SCRIPT + 1) })), /over/);
});

test("talking twin: a refused order downloads nothing", async () => {
  let asked = 0;
  await assert.rejects(makeTalkingTwin(spec({ media: [] }), {}, "/tmp/none", async () => (asked++, new Response(""))), /needs the "clip" video/);
  assert.equal(asked, 0);
});
