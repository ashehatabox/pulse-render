// Writes src/motion-catalog.json from src/motion-catalog.js: the motion
// directory as data, for Pulse's Director to shop from (it reads this file from
// the repo). Run `npm run catalog` after adding, changing or retiring an item;
// test/motion-catalog.test.js fails when the file is out of date.
import { writeFile } from "node:fs/promises";

import { catalogJson } from "../src/motion-catalog.js";

await writeFile(new URL("../src/motion-catalog.json", import.meta.url), catalogJson());
console.log("Wrote src/motion-catalog.json");
