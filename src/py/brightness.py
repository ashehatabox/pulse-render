"""How bright the top of each photo is, where the Director puts its lines.

Usage: brightness.py <photo> [<photo> ...]  -> prints JSON {path: {"mean": 0-1, "bright": 0-1}}
"mean" is the average luminance of the top 42% (after a centre crop to the frame's 9:16), "bright" the share of
pixels there lighter than 0.72. Unreadable files are left out.
"""
import json
import sys

import cv2


def measure(path, aspect):
    img = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return None
    h, w = img.shape[:2]
    # The frame shows a centre crop of the photo at the video's aspect (object-fit: cover).
    if w / h > aspect:
        cw = int(h * aspect)
        x0 = (w - cw) // 2
        img = img[:, x0 : x0 + cw]
    else:
        ch = int(w / aspect)
        y0 = (h - ch) // 2
        img = img[y0 : y0 + ch, :]
    top = img[: max(1, int(img.shape[0] * 0.42)), :]
    small = cv2.resize(top, (160, max(1, int(160 * top.shape[0] / top.shape[1]))), interpolation=cv2.INTER_AREA)
    mean = float(small.mean()) / 255.0
    bright = float((small > 184).mean())
    return {"mean": round(mean, 3), "bright": round(bright, 3)}


def main():
    aspect = float(sys.argv[1])
    out = {}
    for p in sys.argv[2:]:
        m = measure(p, aspect)
        if m:
            out[p] = m
    print(json.dumps(out))


if __name__ == "__main__":
    main()
