#!/usr/bin/env python3
"""Person cut-out masks for a clip (type 12, green-screen), with MediaPipe's
selfie segmenter (Apache 2.0, runs on the CPU, no key).

Usage: cutout.py <clip.mp4> <mask.mp4> <model.tflite> [width] [fx,fy,fw,fh | -] [multiclass.tflite]
Writes a greyscale mask video (white = person) the same length and frame
rate as the clip, at <width> px wide (default 512; ffmpeg scales it back up).
With a window (fractions of the clip), only that part of the clip is read and
the mask covers just the window: a far-away person is segmented up close.
With MediaPipe's multiclass selfie model as well (hair, skin, clothes; also
Apache 2.0), things the person holds or leans on (a railing, a table, a
magazine) are trimmed below the head: the selfie model counts them as the
person, the multiclass one doesn't. The head keeps the selfie model's edge,
because the multiclass one sometimes loses a blurred forehead or hair.
Something in front of the body that rises from the bottom of the frame (a
fruit bowl, a desk) can't be trimmed without leaving a hole in the person, so
when it shows in most frames the mask instead ends just above it, with a soft
edge: "cut" is that line (0-1 of the clip's height, or null) and the composite
frames the person down to it.
Prints JSON: {"frames": n, "person": share of frames with a person in them,
"box": [x0, y0, x1, y1] where the person is over the clip (0-1, most frames) or
null, "aspect": the clip's width / height, "cut": see above}.
"""
import json
import subprocess
import sys

import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import ImageSegmenter, ImageSegmenterOptions, RunningMode

MULTI_EVERY = 5
# A row of the lower body counts as "in front" when the multiclass model calls this share of it not-person.
FRONT_SHARE = 0.3
# The thing in front has to rise from the bottom edge, and show in this share of the frames.
FRONT_FRAMES = 0.5
# Never end the mask above this height (a cut higher than that would lose the person, not a prop).
FRONT_HIGHEST = 0.55


def front_top(alpha, h):
    """The top row (0-1) of something in front of the lower body that rises from the frame's bottom, or None.
    `alpha` is the person after trimming: a row of the lower body where much of the width the body has
    just above is missing (a hole, a bite out of the bottom) is "in front"."""
    person = alpha > 0.5
    ys = np.nonzero(person.any(axis=1))[0]
    if len(ys) == 0:
        return None
    lower = int(ys[0] + 0.5 * (ys[-1] - ys[0]))
    ref = person[max(ys[0], lower - max(2, int(h * 0.08))):lower]
    cols = np.nonzero(ref.any(axis=0))[0]
    if len(cols) < 0.05 * alpha.shape[1]:
        return None
    xa, xb = cols[0], cols[-1] + 1
    cover = person[:, xa:xb].sum(axis=1) / float(xb - xa)
    front = cover < 1.0 - FRONT_SHARE
    front[:lower] = False
    # It has to start in the bottom tenth of the frame; then climb while the rows stay "in front" (small gaps allowed).
    if not front[int(h * 0.9):].any():
        return None
    top = None
    gap = 0
    allow = max(2, int(h * 0.03))
    for y in range(h - 1, lower - 1, -1):
        if front[y]:
            top = y
            gap = 0
        else:
            gap += 1
            if top is not None and gap > allow:
                break
    return None if top is None else top / h


def end_mask(dst, w, h, cut):
    """Fades the mask out just above `cut` (0-1) and clears it below, in place."""
    line = int(round(cut * h))
    ramp = max(2, int(h * 0.07))
    col = np.ones(h, dtype=np.float32)
    col[line:] = 0.0
    col[max(0, line - ramp):line] = np.linspace(1.0, 0.0, line - max(0, line - ramp), dtype=np.float32)
    grad = dst + "-end.png"
    cv2.imwrite(grad, np.repeat((col * 255).astype(np.uint8)[:, None], w, axis=1))
    tmp = dst + "-end.mp4"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", dst, "-loop", "1", "-i", grad, "-filter_complex",
         "[0:v]format=gray[a];[1:v]format=gray[b];[a][b]blend=all_mode=multiply:shortest=1,format=yuv420p[v]",
         "-map", "[v]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-g", "15", tmp],
        check=True,
    )
    subprocess.run(["mv", tmp, dst], check=True)
    subprocess.run(["rm", "-f", grad], check=True)


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "json", path],
        check=True, capture_output=True, text=True,
    ).stdout
    s = json.loads(out)["streams"][0]
    num, den = s["r_frame_rate"].split("/")
    return int(s["width"]), int(s["height"]), float(num) / float(den or 1)


def main():
    src, dst, model = sys.argv[1], sys.argv[2], sys.argv[3]
    width = int(sys.argv[4]) if len(sys.argv) > 4 else 512
    w0, h0, fps = probe(src)
    aspect = w0 / h0
    crop = ""
    if len(sys.argv) > 5 and sys.argv[5] not in ("", "-"):
        fx, fy, fw, fh = (float(v) for v in sys.argv[5].split(","))
        crop = f"crop=iw*{fw}:ih*{fh}:iw*{fx}:ih*{fy},"
        w0, h0 = w0 * fw, h0 * fh
    w = width - width % 2
    h = int(round(h0 * w / w0 / 2)) * 2
    reader = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", src, "-vf", f"{crop}scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
    )
    writer = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{w}x{h}", "-r", f"{fps}", "-i", "-",
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-g", "15", dst],
        stdin=subprocess.PIPE,
    )
    options = ImageSegmenterOptions(
        base_options=BaseOptions(model_asset_path=model),
        running_mode=RunningMode.VIDEO,
        output_confidence_masks=True,
        output_category_mask=False,
    )
    second = sys.argv[6] if len(sys.argv) > 6 and sys.argv[6] else None
    size = w * h * 3
    fade_from = h - max(2, int(h * 0.07))
    fade = np.linspace(1.0, 0.0, h - fade_from, dtype=np.float32)[:, None]
    frames = 0
    person = 0
    prev = None
    boxes = []
    multi = None
    if second:
        multi = ImageSegmenter.create_from_options(ImageSegmenterOptions(
            base_options=BaseOptions(model_asset_path=second),
            running_mode=RunningMode.VIDEO,
            output_confidence_masks=True,
            output_category_mask=False,
        ))
    grow = np.ones((5, 5), np.uint8)
    rows = np.arange(h, dtype=np.float32)[:, None]
    prev_body = None
    fronts = []
    looked = 0
    with ImageSegmenter.create_from_options(options) as seg:
        while True:
            buf = reader.stdout.read(size)
            if len(buf) < size:
                break
            rgb = np.frombuffer(buf, dtype=np.uint8).reshape(h, w, 3)
            # Keep the frame alive while MediaPipe reads it (the image may point at this memory, not copy it).
            frame = np.ascontiguousarray(rgb)
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame)
            result = seg.segment_for_video(image, int(frames * 1000 / fps))
            # Copy out of MediaPipe's buffer: it's freed with the result, and `prev` keeps the mask for the next frame.
            conf = np.array(result.confidence_masks[0].numpy_view(), dtype=np.float32, copy=True).reshape(h, w)
            # A little smoothing over time keeps the edge from shimmering.
            conf = conf if prev is None else 0.65 * conf + 0.35 * prev
            prev = conf
            # Soft edge: below 0.5 is background, above 0.8 is the person (stricter, so walls and props drop out).
            alpha = np.clip((conf - 0.5) / 0.3, 0.0, 1.0)
            # Keep only the biggest shape (the person): drops plants, cups and patches of wall.
            n, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 0.5).astype(np.uint8), 8)
            if n > 2:
                keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
                near = cv2.dilate((labels == keep).astype(np.uint8), np.ones((9, 9), np.uint8))
                alpha = alpha * near
            if multi is not None:
                # Person = not background in the multiclass model. It's about 10x slower than the selfie
                # model, so it reads every 5th frame and the frames between reuse it (props don't move fast).
                if prev_body is None or frames % MULTI_EVERY == 0:
                    bg = np.array(multi.segment_for_video(image, int(frames * 1000 / fps)).confidence_masks[0].numpy_view(), dtype=np.float32, copy=True).reshape(h, w)
                    body = 1.0 - bg
                    prev_body = body if prev_body is None else 0.6 * body + 0.4 * prev_body
                body = prev_body
                ys = np.nonzero((alpha > 0.5).any(axis=1))[0]
                if len(ys):
                    # The top 30% of the person (head and neck) stays as the selfie model has it.
                    head = ys[0] + 0.3 * (ys[-1] - ys[0])
                    keep = cv2.dilate(np.clip((body - 0.3) / 0.4, 0.0, 1.0), grow)
                    keep = np.where(rows < head, 1.0, keep)
                    alpha = alpha * keep
                    looked += 1
                    top = front_top(alpha, h)
                    if top is not None:
                        fronts.append(top)
            # Fade the bottom edge so a cut through a desk or the frame's edge doesn't show.
            alpha[fade_from:] *= fade
            if alpha.mean() > 0.02:
                person += 1
                ys, xs = np.nonzero(alpha > 0.5)
                if len(xs):
                    boxes.append((xs.min() / w, ys.min() / h, (xs.max() + 1) / w, (ys.max() + 1) / h))
            writer.stdin.write((alpha * 255).astype(np.uint8).tobytes())
            frames += 1
    if multi is not None:
        multi.close()
    writer.stdin.close()
    writer.wait()
    reader.wait()
    if writer.returncode != 0:
        raise SystemExit("ffmpeg couldn't write the mask.")
    # Something in front of the body in most frames: end the mask just above it rather than cut holes around it.
    cut = None
    if looked and len(fronts) >= FRONT_FRAMES * looked:
        # Above where it usually tops out, with a little room, so its edge doesn't show through the fade.
        line = float(np.percentile(fronts, 30)) - 0.03
        if line >= FRONT_HIGHEST:
            cut = round(line, 4)
            end_mask(dst, w, h, cut)
            boxes = [(x0, y0, x1, min(y1, cut)) for x0, y0, x1, y1 in boxes if y0 < cut]
    # Where the person stands over the whole clip, ignoring the odd frame (a raised arm, a glitch).
    box = None
    if boxes:
        b = np.array(boxes)
        box = [round(float(np.percentile(b[:, 0], 5)), 4), round(float(np.percentile(b[:, 1], 5)), 4),
               round(float(np.percentile(b[:, 2], 95)), 4), round(float(np.percentile(b[:, 3], 95)), 4)]
    print(json.dumps({"frames": frames, "person": round(person / frames, 3) if frames else 0, "box": box, "aspect": round(aspect, 4), "cut": cut}))


if __name__ == "__main__":
    main()
