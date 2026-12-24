"""How bright a photo is where the Director puts its lines.

Usage: brightness.py <aspect> <photo> [<photo> ...] [--how <JSON>]  -> prints JSON {path: {"mean", "bright", "pale"}}
"mean" is the average luminance of the top 42% of what the frame shows, "bright" the share of pixels there lighter than
0.72. "pale" is the share of the line's own box, in patches about a short word wide, where white words would still be
under 3.2:1 with the usual shade over them: an average over the whole top hid a white coat behind half a line.
--how: {"crops": {path: [x, y]}, "rtl": bool}, the photo's object-position (0-1, the middle without one).
Unreadable files are left out.
"""
import json
import sys

import cv2
import numpy as np

COLS, ROWS = 8, 5


def line_box(aspect, rtl=False):
    """Where a line of up to three rows stands in the frame (x0, x1, y0, y1), as in the template's .card."""
    if aspect > 1.2:
        return (0.4, 0.955, 0.1, 0.34) if rtl else (0.045, 0.6, 0.1, 0.34)
    if aspect > 0.95:
        return 0.08, 0.92, 0.14, 0.42
    if aspect > 0.7:
        return 0.08, 0.92, 0.11, 0.35
    return 0.08, 0.92, 0.08, 0.26


def shade(y):
    """How much the usual shade (.shade in the Director's CSS) darkens at this height."""
    return float(np.interp(y, [0, 0.24, 0.42], [0.66, 0.32, 0.0]))


def pale_share(img, aspect, rtl):
    """`img`: what the frame shows, in grey."""
    h, w = img.shape[:2]
    x0, x1, y0, y1 = line_box(aspect, rtl)
    box = img[int(y0 * h) : max(int(y0 * h) + ROWS, int(y1 * h)), int(x0 * w) : max(int(x0 * w) + COLS, int(x1 * w))]
    cells = cv2.resize(box, (COLS, ROWS), interpolation=cv2.INTER_AREA).astype(float) / 255.0
    n = 0
    for r in range(ROWS):
        dark = 1 - shade(y0 + (y1 - y0) * (r + 0.5) / ROWS)
        for v in cells[r]:
            n += 1.05 / ((v * dark) ** 2.2 + 0.05) < 3.2
    return n / (COLS * ROWS)


def measure(path, aspect, at=(0.5, 0.5), rtl=False):
    img = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return None
    h, w = img.shape[:2]
    # The frame shows the photo at the video's aspect (object-fit: cover), at the photo's own object-position.
    if w / h > aspect:
        cw = max(1, int(h * aspect))
        x0 = int((w - cw) * min(1, max(0, at[0])))
        img = img[:, x0 : x0 + cw]
    else:
        ch = max(1, int(w / aspect))
        y0 = int((h - ch) * min(1, max(0, at[1])))
        img = img[y0 : y0 + ch, :]
    top = img[: max(1, int(img.shape[0] * 0.42)), :]
    small = cv2.resize(top, (160, max(1, int(160 * top.shape[0] / top.shape[1]))), interpolation=cv2.INTER_AREA)
    mean = float(small.mean()) / 255.0
    bright = float((small > 184).mean())
    return {"mean": round(mean, 3), "bright": round(bright, 3), "pale": round(pale_share(img, aspect, rtl), 3)}


def main():
    args = sys.argv[1:]
    how = {}
    if "--how" in args:
        k = args.index("--how")
        how = json.loads(args[k + 1])
        args = args[:k]
    aspect = float(args[0])
    crops = how.get("crops") or {}
    out = {}
    for p in args[1:]:
        m = measure(p, aspect, crops.get(p) or (0.5, 0.5), bool(how.get("rtl")))
        if m:
            out[p] = m
    print(json.dumps(out))


if __name__ == "__main__":
    main()
