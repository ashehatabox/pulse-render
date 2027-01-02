"""New lips for a talking clip, from a new voice. Runs without a graphics card.

Usage:
  talking_head.py --video base.mp4 --audio voice.wav --out out.mp4 --models DIR
                  [--base face.npz] [--backend torch|openvino] [--batch 4] [--limit SECONDS] [--report report.json]

The base clip is the person's own footage (or a made-up character). Eyes, head
and body stay as filmed; only the lower face is redrawn to match the voice.

Model: MuseTalk 1.5 (github.com/TMElyralab/MuseTalk, MIT; weights free for any
purpose, also commercial). The audio windowing, the two-latent input and the
face box below follow its inference code; notice kept in docs/talking-head.md.
Faces are found with MediaPipe (Apache-2.0) instead of MuseTalk's own helpers,
whose weights have unclear licences.

--base keeps what was worked out from the clip (face points and the model's view
of each face), so it is done once per person and read back for every later video.
It describes a real face: keep it in private storage, never in this repo.

This script doesn't know who is in the clip. Pulse must only send clips of a
person whose recorded approval is saved.
"""
import argparse
import json
import math
import os
import subprocess
import sys
import time

import cv2
import numpy as np

FPS = 25
SIZE = 256
RATE = 16000
# The face outline and the lower-face outline, as MediaPipe face mesh points.
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152,
        148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
JAW = [454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234]
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
NOSE = 195


def face_box(pts, height, width, margin=10):
    """MuseTalk's box: the jaw's width, the chin at the bottom, the nose bridge in the middle."""
    jaw = pts[JAW]
    x1, x2 = jaw[:, 0].min(), jaw[:, 0].max()
    bottom = pts[:, 1].max()
    top = pts[NOSE, 1] - (bottom - pts[NOSE, 1])
    bottom += margin * height / 1280
    box = [max(0, x1), max(0, top), min(width, x2), min(height, bottom)]
    return np.array(box, np.float32)


def smooth(rows, radius=2):
    """A short centred average, so the box doesn't shake from frame to frame."""
    rows = np.asarray(rows, np.float32)
    if len(rows) < 3:
        return rows
    kernel = np.array([math.exp(-(i / max(radius, 1)) ** 2) for i in range(-radius, radius + 1)], np.float32)
    kernel /= kernel.sum()
    pad = np.concatenate([np.repeat(rows[:1], radius, 0), rows, np.repeat(rows[-1:], radius, 0)])
    flat = pad.reshape(len(pad), -1)
    out = np.stack([np.convolve(flat[:, c], kernel, "valid") for c in range(flat.shape[1])], 1)
    return out.reshape(rows.shape)


def there_and_back(i, n):
    """Frame i of an endless forward-then-backward play of n frames (no jump at the turn)."""
    if n <= 1:
        return 0
    i %= 2 * (n - 1)
    return i if i < n else 2 * (n - 1) - i


def lower_face_mask(shape, pts, box):
    """Where the new picture shows: cheeks, mouth and chin. It fades in slowly below the eyes, so no line shows."""
    h, w = shape
    mask = np.zeros((h, w), np.uint8)
    hull = pts[OVAL].copy()
    centre = hull.mean(0)
    hull = centre + (hull - centre) * np.array([0.93, 0.99], np.float32)
    cv2.fillPoly(mask, [np.round(hull).astype(np.int32)], 255)
    bw, bh = box[2] - box[0], box[3] - box[1]
    k = int(max(3, 0.07 * bw)) | 1
    soft = cv2.GaussianBlur(mask, (k, k), 0).astype(np.float32) / 255
    t = np.clip((np.arange(h, dtype=np.float32) - (box[1] + 0.5 * bh)) / max(1.0, 0.17 * bh), 0, 1)
    return soft * (t * t * (3 - 2 * t))[:, None]


def match_light(new, old, pts):
    """Gives the redrawn skin the light and tint of the filmed skin, place by place. The mouth is left out of the
    sum, because it is meant to differ."""
    h, w = new.shape[:2]
    small = (64, 64)
    skin = np.zeros((h, w), np.uint8)
    cv2.fillPoly(skin, [np.round(pts[OVAL]).astype(np.int32)], 255)
    lips = pts[LIPS]
    c = lips.mean(0)
    cv2.fillPoly(skin, [cv2.convexHull(np.round(c + (lips - c) * np.array([1.35, 1.9], np.float32)).astype(np.int32))], 0)
    weight = cv2.resize(skin, small, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    gap = cv2.resize(old.astype(np.float32) - new.astype(np.float32), small, interpolation=cv2.INTER_AREA)
    top = cv2.GaussianBlur(gap * weight[..., None], (0, 0), 7)
    low = top / (cv2.GaussianBlur(weight, (0, 0), 7)[..., None] + 1e-3)
    return np.clip(new.astype(np.float32) + cv2.resize(low, (w, h), interpolation=cv2.INTER_CUBIC).clip(-30, 30), 0, 255)


def crisp(face, amount=0.5):
    """The model draws at 256 px; a light sharpen brings it nearer the footage."""
    face = face.astype(np.float32)
    return np.clip(face + (face - cv2.GaussianBlur(face, (0, 0), 1.4)) * amount, 0, 255)


def read_video(path, limit=None):
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation", "-of", "json", path], capture_output=True, text=True, check=True)
    s = json.loads(probe.stdout)["streams"][0]
    w, h = s["width"], s["height"]
    turn = next((abs(int(d["rotation"])) for d in s.get("side_data_list", []) if "rotation" in d), 0)
    if turn in (90, 270):
        w, h = h, w
    cmd = ["ffmpeg", "-v", "error", "-i", path] + (["-t", str(limit)] if limit else []) + ["-vf", f"fps={FPS}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    frames = []
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        frames.append(np.frombuffer(b, np.uint8).reshape(h, w, 3))
    p.wait()
    return frames


def read_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def find_faces(frames, model):
    """Mesh points per frame (n, 478, 2). A frame with no face takes its neighbour's; too many missing is an error."""
    import mediapipe as mp
    from mediapipe.tasks import python as tasks
    from mediapipe.tasks.python import vision
    opts = vision.FaceLandmarkerOptions(base_options=tasks.BaseOptions(model_asset_path=model), running_mode=vision.RunningMode.VIDEO, num_faces=2)
    found, crowd = [], 0
    finder = vision.FaceLandmarker.create_from_options(opts)
    for i, f in enumerate(frames):
        r = finder.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=f[:, :, ::-1].copy()), int(i * 1000 / FPS))
        crowd += len(r.face_landmarks) > 1
        found.append(np.array([[p.x * f.shape[1], p.y * f.shape[0]] for p in r.face_landmarks[0]], np.float32) if r.face_landmarks else None)
    finder.close()
    missing = sum(x is None for x in found)
    if missing > 0.1 * len(found):
        raise SystemExit(f"No clear face in {missing} of {len(found)} frames.")
    if crowd > 0.1 * len(found):
        raise SystemExit("More than one face in the clip.")
    last = next(x for x in found if x is not None)
    for i, x in enumerate(found):
        last = found[i] = last if x is None else x
    return np.stack(found)


class Lips:
    def __init__(self, models, backend="torch"):
        import torch
        from diffusers import AutoencoderKL, UNet2DConditionModel
        from transformers import AutoFeatureExtractor, WhisperModel
        self.torch = torch
        torch.set_grad_enabled(False)
        with open(f"{models}/vae/config.json") as fh:
            self.scale = json.load(fh).get("scaling_factor", 0.18215)
        self.ready = [f"{models}/fast/{n}.xml" for n in ("unet", "decode", "encode")]
        if backend == "torch" or not all(os.path.exists(x) for x in self.ready):
            with open(f"{models}/musetalk.json") as fh:
                config = {k: v for k, v in json.load(fh).items() if not k.startswith("_")}
            with torch.device("meta"):
                unet = UNet2DConditionModel(**config)
            unet.load_state_dict(torch.load(f"{models}/unet.pth", map_location="cpu", mmap=True, weights_only=True), assign=True)
            self.unet = unet.eval()
            self.vae = AutoencoderKL.from_pretrained(f"{models}/vae").eval()
        self.whisper = WhisperModel.from_pretrained(f"{models}/whisper").eval()
        self.ears = AutoFeatureExtractor.from_pretrained(f"{models}/whisper")
        pos, div = torch.arange(50).float()[:, None], torch.exp(torch.arange(0, 384, 2).float() * (-math.log(10000.0) / 384))
        self.place = torch.zeros(50, 384)
        self.place[:, 0::2], self.place[:, 1::2] = torch.sin(pos * div), torch.cos(pos * div)
        self.fast = None
        if backend == "openvino":
            self._openvino()

    def _openvino(self):
        """OpenVINO draws the same picture about four times faster on a CPU. The converted models are kept in
        models/fast, so later runs skip the 3.4 GB original."""
        import openvino as ov
        core = ov.Core()
        if not all(os.path.exists(x) for x in self.ready):
            self._convert(ov)
        self.fast = tuple(core.compile_model(x, "CPU", {"PERFORMANCE_HINT": "LATENCY"}) for x in self.ready)

    def _convert(self, ov):
        import gc
        torch, unet, vae = self.torch, self.unet, self.vae

        class Part(torch.nn.Module):
            def __init__(part, model, run):
                super().__init__()
                part.m, part.run = model, run

            def forward(part, *x):
                return part.run(part.m, *x)

        parts = [
            (unet, lambda m, x, a: m(x, torch.zeros(1, dtype=torch.long), encoder_hidden_states=a, return_dict=False)[0], (torch.zeros(2, 8, 32, 32), torch.zeros(2, 50, 384))),
            (vae, lambda m, z: m.decode(z, return_dict=False)[0], (torch.zeros(2, 4, 32, 32),)),
            (vae, lambda m, x: m.quant_conv(m.encoder(x)).chunk(2, 1)[0], (torch.zeros(2, 3, SIZE, SIZE),)),
        ]
        os.makedirs(os.path.dirname(self.ready[0]), exist_ok=True)
        for path, (model, run, example) in zip(self.ready, parts):
            ov.save_model(ov.convert_model(Part(model, run).eval(), example_input=example), path)
            gc.collect()
        self.unet = self.vae = None
        gc.collect()

    def hear(self, sound):
        """One 50-step sound window per picture, as MuseTalk was trained: 0.1 s before to 0.1 s after."""
        torch = self.torch
        parts = []
        for i in range(0, len(sound), 30 * RATE):
            x = self.ears(sound[i:i + 30 * RATE], return_tensors="pt", sampling_rate=RATE).input_features
            parts.append(torch.stack(self.whisper.encoder(x, output_hidden_states=True).hidden_states, 2))
        f = torch.cat(parts, 1)[:, : math.floor(len(sound) / RATE * 50)]
        f = torch.cat([torch.zeros_like(f[:, :4]), f, torch.zeros(1, 20, *f.shape[2:])], 1)
        n = math.floor(len(sound) / RATE * FPS)
        return torch.stack([f[0, 2 * i: 2 * i + 10].reshape(50, 384) for i in range(n)]) + self.place

    def see(self, face):
        """What the model is given of a filmed face: its top half, and the whole face as the likeness."""
        torch = self.torch
        x = torch.from_numpy(face[:, :, ::-1].astype(np.float32).transpose(2, 0, 1) / 127.5 - 1)
        top = x.clone()
        top[:, SIZE // 2:] = -1
        both = torch.stack([top, x])
        z = torch.from_numpy(self.fast[2]([both.numpy()])[0]) if self.fast else self.vae.encode(both).latent_dist.mode()
        return (z * self.scale).reshape(1, 8, 32, 32)

    def draw(self, seen, heard):
        torch = self.torch
        if self.fast:
            z = self.fast[0]([seen.numpy(), heard.numpy()])[0]
            y = self.fast[1]([z / self.scale])[0]
        else:
            z = self.unet(seen, torch.zeros(1, dtype=torch.long), encoder_hidden_states=heard).sample
            y = self.vae.decode(z / self.scale).sample.numpy()
        return np.clip((y / 2 + 0.5) * 255, 0, 255).transpose(0, 2, 3, 1)[:, :, :, ::-1]


def main():
    ap = argparse.ArgumentParser()
    for k in ("video", "audio", "out", "models"):
        ap.add_argument("--" + k, required=True)
    ap.add_argument("--base")
    ap.add_argument("--backend", default="torch", choices=["torch", "openvino"])
    ap.add_argument("--batch", type=int, default=4)
    ap.add_argument("--limit", type=float)
    ap.add_argument("--report")
    a = ap.parse_args()
    clock, marks = time.time(), {}

    def mark(name):
        nonlocal clock
        marks[name] = round(time.time() - clock, 1)
        clock = time.time()
        print(name, marks[name], "s", file=sys.stderr, flush=True)

    sound = read_audio(a.audio)
    if a.limit:
        sound = sound[: int(a.limit * RATE)]
    total = math.floor(len(sound) / RATE * FPS)
    if not total:
        raise SystemExit("The voice is empty.")
    frames = read_video(a.video, limit=None if a.base else total / FPS + 0.2)
    if not frames:
        raise SystemExit("The clip has no pictures.")
    h, w = frames[0].shape[:2]
    mark("read")
    saved = dict(np.load(a.base)) if a.base and os.path.exists(a.base) else None
    if saved is not None and (tuple(saved["size"]) != (w, h) or len(saved["mesh"]) < len(frames)):
        saved = None
    if saved is not None:
        mesh, boxes = saved["mesh"], saved["boxes"]
    else:
        mesh = smooth(find_faces(frames, f"{a.models}/face_landmarker.task"), 1)
        boxes = np.round(smooth([face_box(p, h, w) for p in mesh], 3)).astype(int)
    mark("faces")
    lips = Lips(a.models, a.backend)
    mark("load")
    heard = lips.hear(sound)
    used = sorted({there_and_back(i, len(frames)) for i in range(total)})
    seen = {int(i): lips.torch.from_numpy(z)[None] for i, z in zip(saved["ids"], saved["seen"])} if saved is not None else {}
    fresh = [i for i in used if i not in seen]
    for i in fresh:
        x1, y1, x2, y2 = boxes[i]
        seen[i] = lips.see(cv2.resize(frames[i][y1:y2, x1:x2], (SIZE, SIZE), interpolation=cv2.INTER_LANCZOS4))
    if a.base and fresh:
        ids = sorted(seen)
        np.savez(a.base, size=(w, h), mesh=mesh, boxes=boxes, ids=ids, seen=np.concatenate([seen[i].numpy() for i in ids]))
    mark("see")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-i", a.audio, "-map", "0:v", "-map", "1:a", "-t", str(total / FPS), "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    for s in range(0, total, a.batch):
        ids = [there_and_back(i, len(frames)) for i in range(s, min(s + a.batch, total))]
        faces = lips.draw(lips.torch.cat([seen[i] for i in ids]), heard[s: s + len(ids)])
        for i, face in zip(ids, faces):
            x1, y1, x2, y2 = boxes[i]
            frame = frames[i].copy()
            part = frame[y1:y2, x1:x2]
            mask = lower_face_mask((h, w), mesh[i], boxes[i])[y1:y2, x1:x2]
            new = crisp(cv2.resize(face, (x2 - x1, y2 - y1), interpolation=cv2.INTER_CUBIC))
            new = match_light(new, part, mesh[i] - np.array([x1, y1], np.float32))
            frame[y1:y2, x1:x2] = np.round(part * (1 - mask[..., None]) + new * mask[..., None]).astype(np.uint8)
            enc.stdin.write(frame.tobytes())
    enc.stdin.close()
    if enc.wait():
        raise SystemExit("ffmpeg could not write the video.")
    mark("draw")
    report = {"seconds": total / FPS, "frames": total, "newFaces": len(fresh), "size": [w, h], "backend": a.backend, "cores": os.cpu_count(), "steps": marks,
              "minutes": round(sum(marks.values()) / 60, 2), "drawSecondsPerFrame": round(marks["draw"] / total, 3)}
    print(json.dumps(report))
    if a.report:
        with open(a.report, "w") as fh:
            json.dump(report, fh)


if __name__ == "__main__":
    main()
