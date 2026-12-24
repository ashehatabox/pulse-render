"""Where the subject of a still photo is (Video styles scout find S71).

usage: photo_subject.py <photo> [<photo> ...]
Prints one JSON line: {"<photo>": {"w", "h", "cols": [32 shares], "rows": [32 shares]}, ...}
  cols  how much of what the eye goes to stands in each upright strip of the photo, left to right; adds up to 1
  rows  the same for each flat strip, top to bottom
What the eye goes to: detail that is in focus (a blurred background has none) in colours the photo's edge doesn't have.
No model and nothing to download; about 0.05 s a photo. Only the numbers leave this script.
"""
import json
import sys

import cv2
import numpy as np

LONG_SIDE = 480
STRIPS = 32


def norm(a):
    top = float(np.percentile(a, 99))
    return np.clip(a / top, 0, 1) if top > 1e-6 else np.zeros_like(a)


def read(img):
    h, w = img.shape[:2]
    k = LONG_SIDE / max(h, w)
    if k < 1:
        img = cv2.resize(img, (max(8, round(w * k)), max(8, round(h * k))), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(img.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    light = cv2.GaussianBlur(lab[:, :, 0], (0, 0), 0.8)
    fine = np.hypot(cv2.Sobel(light, cv2.CV_32F, 1, 0), cv2.Sobel(light, cv2.CV_32F, 0, 1))
    size = max(img.shape[:2])
    detail = norm(cv2.GaussianBlur(fine, (0, 0), size * 0.02))
    # The photo's edge stands for its background: the colours in a thin band all round, grouped, so a page in two
    # colours or a table and a wall both count as background.
    m = max(2, round(size * 0.03))
    edge = np.concatenate([lab[:m].reshape(-1, 3), lab[-m:].reshape(-1, 3), lab[:, :m].reshape(-1, 3), lab[:, -m:].reshape(-1, 3)])
    cv2.setRNGSeed(7)
    stop = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 0.5)
    _, tag, mid = cv2.kmeans(edge.astype(np.float32), 4, None, stop, 2, cv2.KMEANS_PP_CENTERS)
    share = np.bincount(tag.ravel(), minlength=4) / len(tag)
    far = np.min([np.linalg.norm(lab - c, axis=2) + (0 if s >= 0.1 else 1e3) for c, s in zip(mid, share)], axis=0)
    colour = norm(cv2.GaussianBlur(far.astype(np.float32), (0, 0), size * 0.015))
    pull = detail * (0.35 + 0.65 * colour)
    total = float(pull.sum())
    if total <= 0:
        return None
    strips = lambda a: [round(float(p.sum()) / total, 4) for p in np.array_split(a, STRIPS)]
    return {"cols": strips(pull.sum(axis=0)), "rows": strips(pull.sum(axis=1))}


if __name__ == "__main__":
    found = {}
    for path in sys.argv[1:]:
        img = cv2.imread(path)
        if img is None:
            continue
        got = read(img)
        if got:
            found[path] = {"w": img.shape[1], "h": img.shape[0], **got}
    print(json.dumps(found))
