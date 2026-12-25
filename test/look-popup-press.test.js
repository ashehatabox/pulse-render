// Look 31 Pop-up book (lib/pop-up-book.js) and Look 32 Front page (lib/front-page.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { LOOKS, applyLook } from "../src/looks.js";
import { MOTION } from "../src/motion-catalog.js";

const require = createRequire(import.meta.url);
require("../templates/director/lib/pop-up-book.js");
require("../templates/director/lib/front-page.js");
const PO = globalThis.PulsePopup;
const PR = globalThis.PulsePress;
const html = readFileSync(new URL("../templates/director/index.html", import.meta.url), "utf8");
const srcP = readFileSync(new URL("../templates/director/lib/pop-up-book.js", import.meta.url), "utf8");
const srcR = readFileSync(new URL("../templates/director/lib/front-page.js", import.meta.url), "utf8");

const inFrame = (b, W, H) => b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5;

test("pop-up book: standing cards face the camera where they were placed; 9:16 line card inside the band", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = PO.layout(W, H);
    // the front edge of the book lands where asked, and every hinge lies on the page
    for (const c of [L.back, L.hill, L.front, L.stTxt]) {
      assert.ok(c.y > -L.BD / 2 && c.y < L.BD / 2, `${W}x${H} hinge on the page`);
      const s = PO.standing(L, c);
      assert.ok(Math.abs(s.y - c.screen.y) < 1.5 && Math.abs(s.h - c.screen.h) < 1.5 && Math.abs(s.w - c.screen.w) < 1.5, `${W}x${H} projection`);
      assert.ok(inFrame(s, W, H), `${W}x${H} in frame`);
    }
    // the line's card sits in front of (below) the photo's hinge
    assert.ok(L.front.y > L.back.y);
  }
  const T = PO.layout(1080, 1920);
  for (const c of [T.front, T.stTxt]) {
    const s = PO.standing(T, c);
    assert.ok(s.y >= 288 && s.y + s.h <= 1248, "9:16 band");
  }
  assert.ok(PO.hills(500, 80, 5).startsWith("M0 80"));
  const P = PO.palette({ ground: "#33241b", ink: "#fbf6ec", accent: "#d99a4e" });
  assert.equal(P.tab, "#d99a4e");
  const D = PO.palette({ ground: "#f6f0e2", ink: "#1b1b1b", accent: "#f4d35e" });
  assert.notEqual(D.em, "#f4d35e", "a pale accent is darkened to print on paper");
});

test("front page: parts in the frame and on the page; 9:16 words inside the band; bars seeded; issue number", () => {
  for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const L = PR.layout(W, H);
    assert.ok(inFrame(L.page, W, H));
    for (const b of [L.mast, L.date, L.head, L.pic, L.cap, L.cols, L.stHead]) {
      assert.ok(b.x >= L.page.x && b.y >= L.page.y && b.x + b.w <= L.page.x + L.page.w + 0.5 && b.y + b.h <= L.page.y + L.page.h + 0.5, `${W}x${H}`);
    }
    assert.ok(L.head.y + L.head.h <= L.pic.y + 0.5 && L.pic.y + L.pic.h <= L.cap.y + 0.5);
  }
  const T = PR.layout(1080, 1920);
  for (const b of [T.mast, T.date, T.head, T.cap, T.stHead]) assert.ok(b.y >= 288 && b.y + b.h <= 1248, "9:16 band");
  const a = PR.bars(T.cols, 2, 10.8), b = PR.bars(T.cols, 2, 10.8), c = PR.bars(T.cols, 3, 10.8);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.ok(a.every((q) => q.y + 6.7 <= T.cols.y + T.cols.h + 0.5 && q.w > 0));
  assert.equal(PR.issue(0), "No. 01");
  assert.equal(PR.issue(11), "No. 12");
  const P = PR.palette({ ground: "#0f2a3a", ink: "#f2efe6", accent: "#e4572e" });
  assert.ok(P.paper !== P.ink);
});

test("popup and press: wired as Look worlds that hide the pictures and set their own words; deterministic", () => {
  assert.ok(html.includes('data.lookWorld === "popup" && !!window.PulsePopup'));
  assert.ok(html.includes('data.lookWorld === "press" && !!window.PulsePress'));
  assert.ok(html.includes("lib/pop-up-book.js") && html.includes("lib/front-page.js"));
  assert.ok(html.includes('LOOKWORLD === "popup" || LOOKWORLD === "press"'));
  for (const s of [srcP, srcR]) {
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s));
    assert.ok(!/tl\.call\(|yoyo/.test(s), "no timeline callbacks or yoyo: plain seekable tweens");
  }
});

test("pop-up-book and front-page expand to their parts and are catalogued", () => {
  for (const [id, world] of [["pop-up-book", "popup"], ["front-page", "press"]]) {
    const a = applyLook({ template: "director", data: { look: id, beats: [{ media: "a", seconds: 3, recipe: "snap" }] } });
    assert.equal(a.data.lookWorld, world);
    assert.ok(LOOKS[id]);
    const e = MOTION.find((m) => m.id === "look." + id);
    assert.ok(e && e.kind === "look" && e.use.look === id && !e.retired && e.engine && e.renderCost);
  }
});
