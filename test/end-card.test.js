import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

import { accentCss, endCss, endSizes } from "../src/end-card.js";
import { rowsAt, wordEms } from "../src/plain-cards.js";

const full = (o = {}, size = [1080, 1920], template = "director") => ({ template, width: size[0], height: size[1], brand: { name: o.name ?? "The Enchanted Loaf", url: o.url ?? "" }, data: { cta: o.cta ?? "Order yours", beats: o.beats ?? [] } });

test("a short name, button and address keep the template's own sizes", () => {
  assert.equal(endSizes(full({ url: "theenchantedloaf.com" })), null);
  assert.equal(endCss(full()), "");
  assert.equal(endSizes({ ...full(), template: "smoke-test" }), null);
});

test("a long word in a name stays inside the card, in every shape", () => {
  const name = "Schwarzwaldkonditorei Baumgartner & Sons";
  for (const size of [[1080, 1920], [1080, 1080], [1080, 1350]]) {
    const s = endSizes(full({ name }, size)).name;
    assert.ok(s < 9.4 && s >= 5, String(s));
    assert.ok(wordEms("Schwarzwaldkonditorei") * s <= 84);
  }
  assert.equal(endSizes(full({ name }, [1920, 1080]))?.name, undefined, "a wide frame has the room");
});

test("a button of four words stands on one row; a longer one on two even rows, inside the frame", () => {
  const one = endSizes(full({ cta: "Order for Sunday pickup" }));
  assert.ok(one.cta >= 5.2 && one.cta < 6.4 && !one.even);
  const two = endSizes(full({ cta: "Order two days before Sunday" }));
  assert.ok(two.even);
  assert.match(endCss(full({ cta: "Order two days before Sunday" })), /text-wrap: balance/);
  const long = endSizes(full({ cta: "Comment your favourite and we will bake it on Saturday" })).cta;
  assert.ok(rowsAt("Comment your favourite and we will bake it on Saturday", long, 71) <= 2);
});

test("a long web address stands on one row", () => {
  const url = "happylivingwellbakeryandcafe.com";
  assert.equal(rowsAt(url, endSizes(full({ url })).url, 84), 1);
});

test("the numbers here are the templates' own, and each has the three lines this file sizes", async () => {
  const root = new URL("../templates/", import.meta.url);
  for (const t of (await readdir(root)).filter((x) => !/^_|smoke/.test(x))) {
    const html = await readFile(new URL(`${t}/index.html`, root), "utf8");
    const size = (c) => Number(new RegExp(`\\.end \\.${c} \\{[^}]*font-size: calc\\(var\\(--unit\\) \\* ([\\d.]+)\\)`).exec(html)?.[1]);
    assert.deepEqual([size("name"), size("cta"), size("url")], t === "director" ? [9.4, 6.4, 4.8] : [5, 7.2, 4.6], t);
    assert.match(html, /id="name"[\s\S]*id="cta"[\s\S]*id="url"/, t);
  }
});

test("words with accents get room above them in the other templates too", () => {
  const beats = [{ onScreen: "Où est l’École" }];
  assert.match(accentCss(full({ beats }, undefined, "screen-demo")), /\.mask \{ padding-top/);
  assert.equal(accentCss(full({ beats })), "", "the Director has its own rule");
  assert.equal(accentCss(full({ beats: [{ onScreen: "Fresh bread" }] }, undefined, "screen-demo")), "");
});

test("the button and the address of the Director's last card stand 2 s or more, also on a short card", async () => {
  const html = await readFile(new URL("../templates/director/index.html", import.meta.url), "utf8");
  const code = html.split("// <end times>")[1].split("// </end times>")[0].replace(/^[^\n]*\n/, "");
  const times = (seconds, cta = "Order for Saturday", url = "theloafroom.com") => new Function("D", "endAt", "el", `${code}; return { ctaIn, urlIn, creditsIn };`)(20 + seconds, 20, (id) => ({ textContent: { cta, url }[id] }));
  // A longer card keeps the calm it had.
  assert.deepEqual(times(5), { ctaIn: 0.8, urlIn: 1.05, creditsIn: 1.3 });
  for (const s of [2.5, 3, 3.5, 4]) {
    const t = times(s);
    assert.ok(s - t.urlIn >= 2.2 && s - t.creditsIn >= 2.2, `${s} s: ${JSON.stringify(t)}`);
    assert.ok(t.ctaIn < t.urlIn, "the button first");
  }
  // Six words need longer than three.
  assert.ok(times(3, "Order two days before your Sunday").ctaIn < times(3).ctaIn);
  for (const at of ["ctaIn", "urlIn", "creditsIn"]) assert.ok(html.includes(`endAt + ${at})`), at);
});
