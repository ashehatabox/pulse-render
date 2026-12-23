import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// The script's own libraries are stood in for, so this runs without them.
const py = (body) =>
  JSON.parse(execFileSync("python3", ["-B", "-c", `
import json, sys, types
for name in ("numpy", "faster_whisper", "faster_whisper.utils"):
    sys.modules[name] = types.ModuleType(name)
sys.modules["faster_whisper"].WhisperModel = None
sys.modules["faster_whisper.utils"].download_model = None
sys.path.insert(0, ${JSON.stringify(fileURLToPath(new URL("../src/py", import.meta.url)))})
import words
calls, slept = [], []
${body}
print(json.dumps([path, calls, slept]))
`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));

test("a word model already on disk is used without asking its host again", () => {
  assert.deepEqual(py(`
def fetch(name, local_files_only=False):
    calls.append(local_files_only)
    return "/disk"
path = words.model_path("base.en", fetch, slept.append)`), ["/disk", [true], []]);
});

test("a busy host is asked again after a wait, not on every spoken line", () => {
  assert.deepEqual(py(`
def fetch(name, local_files_only=False):
    calls.append(local_files_only)
    if len(calls) < 4:
        raise RuntimeError("429 Too Many Requests")
    return "/fetched"
path = words.model_path("base.en", fetch, slept.append)`), ["/fetched", [true, false, false, false], [15, 45]]);
});
