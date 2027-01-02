// "talking-twin": a person's own clip, saying a new script in their own voice.
//
// Needs two private files from Pulse: media "clip" (them talking) and media
// "approval" (them saying on camera that they agree, with the code words Pulse
// showed them). Nothing is made until the approval is checked: the sentence,
// the code words, the face and the voice.
//
// The repo and its run logs are public, so nothing about the person is printed:
// no script, no words heard, no links, and tool errors are kept to a short line.

import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { loudness, probe, stills } from "./render.js";

export const TALKING = "talking-twin";
export const MAX_SCRIPT = 220; // about 14 seconds; the free machine needs over a minute per second
const here = dirname(fileURLToPath(import.meta.url));

/** Checks the order before any work. Returns the clean script and code words. */
export function talkingPlan(spec) {
  const ids = (spec.media ?? []).filter((m) => m.kind === "video").map((m) => m.id);
  for (const id of ["clip", "approval"]) if (!ids.includes(id)) throw new Error(`A talking twin needs the "${id}" video.`);
  const script = String(spec.data?.script ?? "").replace(/\s+/g, " ").trim();
  if (script.length < 10) throw new Error("The script is empty.");
  if (script.length > MAX_SCRIPT) throw new Error(`The script is over ${MAX_SCRIPT} letters.`);
  const words = String(spec.data?.approvalWords ?? "").toLowerCase().trim();
  if (!/^[a-z]+( [a-z]+){1,3}$/.test(words)) throw new Error("The approval has no code words.");
  return { script, words };
}

/** Runs a tool quietly. Its own output never reaches the log; a failure says only which step failed. */
function quiet(step, cmd, args, env = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env } });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out = (out + d).slice(-20000)));
    p.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    p.on("error", () => reject(new Error(`${step} couldn't start.`)));
    p.on("close", (code) => {
      if (code === 0) return resolve(out.trim());
      if (process.env.TALKING_DEBUG === "1") console.error(err);
      reject(new Error(`${step} didn't finish.`));
    });
  });
}

const lastJson = (text) => JSON.parse(text.split("\n").filter((l) => l.startsWith("{")).pop() ?? "{}");

export async function makeTalkingTwin(spec, mediaUrls, outDir, fetchImpl = fetch) {
  const { script, words } = talkingPlan(spec);
  const home = process.env.TALKING_HOME || join(homedir(), "talking");
  const models = join(home, "models");
  const lips = join(home, "lips/bin/python");
  const voice = join(home, "voice/bin/python");
  const env = { TALKING_HOME: home, HF_HOME: join(home, "hf") };
  const work = await mkdtemp(join(tmpdir(), "pulse-talking-"));
  const at = (name) => join(work, name);
  const say = (line) => console.log(`Talking twin: ${line}`);
  try {
    await mkdir(outDir, { recursive: true });
    for (const id of ["clip", "approval"]) {
      const res = await fetchImpl(mediaUrls[id]);
      if (!res.ok) throw new Error(`Couldn't download the ${id} video (HTTP ${res.status}).`);
      await writeFile(at(`${id}.raw`), Buffer.from(await res.arrayBuffer()));
    }
    await quiet("Installing the tools", "bash", [join(here, "../scripts/install-talking.sh")], env);
    say("tools ready");

    const pair = ["--approval", at("approval.raw"), "--clip", at("clip.raw"), "--models", models];
    for (const [who, extra] of [[lips, ["--words", words]], [voice, ["--voice"]]]) {
      const r = lastJson(await quiet("The approval check", who, [join(here, "py/approval_check.py"), ...pair, ...extra], env));
      if (r.ok !== true) throw new Error(`Not approved. ${r.why ?? "The approval couldn't be checked."}`);
    }
    say("approval checked");

    // The voice sample comes from the clip itself: 15 s, hum and room noise turned down.
    await quiet("The voice sample", "ffmpeg", ["-v", "error", "-y", "-ss", "0.3", "-i", at("clip.raw"), "-t", "15", "-vn", "-ac", "1", "-ar", "24000", "-af", "highpass=f=80,afftdn=nr=12:nf=-45,loudnorm=I=-20:TP=-2", at("sample.wav")]);
    await writeFile(at("script.txt"), script);
    const spoken = lastJson(await quiet("The voice", voice, [join(here, "py/clone_voice.py"), "--sample", at("sample.wav"), "--text", at("script.txt"), "--out", at("voice.wav")], env));
    say(`voice ready (${spoken.seconds} s)`);

    const first = await probe(at("clip.raw"));
    const need = Math.min(20, Math.max(4, spoken.seconds + 0.5));
    const small = "scale='if(gt(iw,ih),-2,min(1080,iw))':'if(gt(iw,ih),min(1080,ih),-2)'";
    await quiet("Reading the clip", "ffmpeg", ["-v", "error", "-y", "-ss", String(first.durationSeconds > need + 1 ? 0.3 : 0), "-i", at("clip.raw"), "-t", String(need), "-an", "-vf", `fps=25,${small},format=yuv420p`, "-c:v", "libx264", "-preset", "fast", "-crf", "12", at("clip.mp4")]);
    await quiet("The lips", lips, [join(here, "py/talking_head.py"), "--video", at("clip.mp4"), "--audio", at("voice.wav"), "--out", at("lips.mp4"), "--models", models, "--backend", "openvino", "--batch", "2"], env);
    say("lips drawn");

    // Full size, sound at social level, and a small "AI-made" mark that stays on the whole time.
    const { width, height } = SIZES[spec.size] ?? SIZES["9:16"];
    const video = join(outDir, "video.mp4");
    const font = process.env.TALKING_FONT || "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
    const mark = `drawtext=fontfile=${font}:text='AI-made':fontsize=${Math.round(width * 0.03)}:fontcolor=white@0.9:box=1:boxcolor=black@0.35:boxborderw=12:x=w*0.05:y=h*0.06`;
    await quiet("Finishing", "ffmpeg", ["-v", "error", "-y", "-i", at("lips.mp4"), "-vf", `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${height},unsharp=5:5:0.4,${mark}`, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-metadata", "comment=AI-generated video and voice, made with the person's approval", "-movflags", "+faststart", video]);
    const info = await probe(video);
    const poster = join(outDir, "poster.jpg");
    const sheet = join(outDir, "sheet.jpg");
    await stills(video, poster, sheet, info.durationSeconds);
    return { video, poster, sheet, info, sound: await loudness(video) };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

const SIZES = { "9:16": { width: 1080, height: 1920 }, "1:1": { width: 1080, height: 1080 }, "4:5": { width: 1080, height: 1350 }, "16:9": { width: 1920, height: 1080 } };
