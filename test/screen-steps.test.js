import assert from "node:assert/strict";
import { test } from "node:test";

import { answers, hands, screenChanges, smallMoves, stayForAnswers } from "../src/screen-steps.js";

const step = (beat, from, seconds, media = "f0") => ({ beat, media, from, seconds, at: 0 });
const tails = (footage, more) => Object.fromEntries(stayForAnswers(footage, more).moved.map((m) => [m.beat, m.tail]));

test("a new screen counts, the pointer doesn't, and a page that fades in is one change", () => {
  const size = 1000;
  const frame = (fill, bit = 0) => Buffer.alloc(size, fill).fill(255, 0, bit);
  // still, pointer moves (5 of 1000), new page in two looks, still.
  const raw = Buffer.concat([frame(20), frame(20), frame(20, 5), frame(90), frame(160), frame(160)]);
  assert.deepEqual(screenChanges(raw, size, 2, 50), [{ start: 2.2, end: 2.4, box: [0, 1, 0, 1] }]);
  assert.deepEqual(screenChanges(Buffer.concat([frame(20), frame(20)]), size), []);
});

test("a step waits for the answer that comes just after its sentence, or that it cut short", () => {
  const next = step(1, 12, 3);
  // The page answers 0.5 s after the cut and stands for 0.7 s.
  assert.deepEqual(tails([step(0, 1, 3), next], { changes: { 0: [{ start: 4.4, end: 4.6 }] } }), { 0: 1.3 });
  assert.deepEqual(tails([step(0, 1, 3), next], { changes: { 0: [{ start: 4.2, end: 4.3 }] } }), { 0: 1 });
  // Cut in the middle of the change, or right behind it.
  assert.deepEqual(tails([step(0, 1, 3), next], { changes: { 0: [{ start: 3.9, end: 4.2 }] } }), { 0: 0.9 });
  assert.deepEqual(tails([step(0, 1, 3), next], { changes: { 0: [{ start: 3.6, end: 3.8 }] } }), { 0: 0.5 });
});

test("a step that already showed its answer, runs on, scrolls or gets none ends as planned", () => {
  const next = step(1, 12, 3);
  const at = (...changes) => ({ changes: { 0: changes } });
  assert.deepEqual(tails([step(0, 1, 3), next], at({ start: 2, end: 2.2 }, { start: 4.5, end: 4.7 })), {});
  assert.deepEqual(tails([step(0, 1, 3), step(1, 4, 3)], at({ start: 4.4, end: 4.6 })), {});
  assert.deepEqual(tails([step(0, 1, 3), next], at({ start: 3, end: 5 })), {});
  assert.deepEqual(tails([step(0, 1, 3), next], at()), {});
  assert.deepEqual(tails([step(0, 1, 3), next], {}), {});
});

test("it never runs into the next sentence, the next change, the clip's end or a part played elsewhere", () => {
  const changes = { 0: [{ start: 4.2, end: 4.4 }] };
  const one = [step(0, 1, 3), step(1, 12, 3)];
  const heard = (start) => ({ 0: [{ w: "bread", start: 3, end: 3.9 }, { w: "Now", start, end: start + 0.3 }] });
  assert.deepEqual(tails(one, { changes, heard: heard(4.9) }), { 0: 0.86 });
  // Too little of the answer would show: better the planned cut than a flash of it.
  assert.deepEqual(tails(one, { changes, heard: heard(4.5) }), {});
  assert.deepEqual(tails(one, { changes, lengths: { f0: 4.8 } }), { 0: 0.8 });
  assert.deepEqual(tails([step(0, 1, 3), step(1, 12, 3), step(2, 4.75, 2)], { changes }), { 0: 0.75 });
  assert.deepEqual(tails(one, { changes: { 0: [...changes[0], { start: 4.8, end: 5 }] } }), { 0: 0.8 });
  // The other recording's times don't matter.
  assert.deepEqual(tails([step(0, 1, 3), step(1, 4.1, 3, "f1")], { changes }), { 0: 1.1 });
});

test("the step knows where its answer is, when there is time to turn to it", () => {
  // A menu opens in the right half of the upper part; one stray pixel far away doesn't stretch it.
  const [wide, tall] = [100, 50];
  const a = Buffer.alloc(wide * tall, 20);
  const b = Buffer.from(a);
  for (let y = 5; y < 20; y++) b.fill(200, y * wide + 50, y * wide + 90);
  b[49 * wide + 2] = 200;
  const [menu] = screenChanges(Buffer.concat([a, b, b]), wide * tall, 3, wide);
  assert.deepEqual(menu, { start: 3, end: 3.1, box: [0.5, 0.9, 0.1, 0.4] });
  const box = menu.box;
  assert.deepEqual(answers([step(0, 2, 3)], { 0: [menu] }), { 0: { at: 1, box } });
  assert.deepEqual(answers([step(0, 2, 1.5)], { 0: [menu] }), {});
  assert.deepEqual(answers([step(0, 2.9, 3)], { 0: [menu] }), {});
  assert.deepEqual(answers([step(0, 2, 3)], {}), {});
});

test("the pointer is followed to where it rests; a new page or two things far apart are no pointer", () => {
  const [wide, tall] = [100, 50];
  const page = (dots, ground = 240) => {
    const b = Buffer.alloc(wide * tall, ground);
    for (const [x, y] of dots) for (let k = 0; k < 4; k++) b[(y + (k >> 1)) * wide + x + (k % 2)] = 0;
    return b;
  };
  const read = (...frames) => smallMoves(Buffer.concat(frames), wide * tall, 10, wide);
  // A long jump (two places at once) isn't one; the last short step is.
  assert.deepEqual(read(page([[10, 10]]), page([[60, 10]]), page([[62, 10]]), page([[62, 10]])), [{ t: 10.2, x: 0.62, y: 0.22 }]);
  assert.deepEqual(read(page([]), page([], 40)), []);
  const moves = { 0: [{ t: 2.5, x: 0.1, y: 0.1 }, { t: 3.5, x: 0.4, y: 0.4 }, { t: 4.5, x: 0.9, y: 0.9 }] };
  assert.deepEqual(hands([step(0, 2, 3)], moves), { 0: { x: 0.9, y: 0.9 } });
  // What the pointer does once the page has answered belongs to the next step.
  assert.deepEqual(hands([step(0, 2, 3)], moves, { 0: { at: 2, box: [0, 1, 0, 1] } }), { 0: { x: 0.4, y: 0.4 } });
  assert.deepEqual(hands([step(0, 2, 3)], {}), {});
});
