"""Mean optical flow per interval of a small grey clip (Video styles S26).

usage: flow.py <raw grey8 file> <width> <height>
Prints a JSON list: for each pair of neighbouring frames, the mean flow length as a share of the frame's width.
"""
import json
import sys

import cv2
import numpy as np

path, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
frames = np.fromfile(path, dtype=np.uint8)
n = frames.size // (w * h)
frames = frames[: n * w * h].reshape(n, h, w)
out = []
for i in range(1, n):
    a, b = frames[i - 1], frames[i]
    if np.array_equal(a, b):
        out.append(0.0)
        continue
    f = cv2.calcOpticalFlowFarneback(a, b, None, 0.5, 3, 15, 2, 5, 1.2, 0)
    out.append(round(float(np.sqrt(f[..., 0] ** 2 + f[..., 1] ** 2).mean()) / w, 5))
print(json.dumps(out))
