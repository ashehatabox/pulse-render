"""The people in still photos (Video styles scout find S27 and the shot bible's "eyes" rule).

usage: photo_faces.py <face_landmarker.task> <photo> [<photo> ...]
Prints one JSON line: {"<photo>": {"w", "h", "faces": [{"x", "y", "w", "h", "ex", "ey", "yaw"}, ...], "turned"?}, ...}
  x, y, w, h  the face's box, ex, ey the point between the eyes: shares of the photo (0..1)
  yaw         degrees the face turns, negative toward the left of the picture
Each photo is read once, whole. Reading it again in pieces found small faces, and "faces" in croissants and a pan of
sauce too, so a small or hidden face is simply not reported.
`turned` is there when a face was found only with the photo on its side (somebody lying down).
Only the numbers leave this script. The model is MediaPipe's Face Landmarker (Apache 2.0, CPU).
"""
import json
import math
import sys

import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import FaceLandmarker, FaceLandmarkerOptions, RunningMode

LONG_SIDE = 1280
# Landmark numbers of the eyes' corners.
EYES = (33, 133, 362, 263)

landmarker = FaceLandmarker.create_from_options(
    FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=sys.argv[1]),
        running_mode=RunningMode.IMAGE,
        num_faces=4,
        output_facial_transformation_matrixes=True,
    )
)


def look(rgb):
    r = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb.copy()))
    out = []
    for n, marks in enumerate(r.face_landmarks):
        xs = [p.x for p in marks]
        ys = [p.y for p in marks]
        yaw = None
        if n < len(r.facial_transformation_matrixes):
            m = r.facial_transformation_matrixes[n]
            yaw = round(math.degrees(math.atan2(float(m[0][2]), float(m[2][2]))), 1)
        box = [min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)]
        eye = [sum(v[i] for i in EYES) / len(EYES) for v in (xs, ys)]
        out.append({"x": round(box[0], 4), "y": round(box[1], 4), "w": round(box[2], 4), "h": round(box[3], 4), "ex": round(eye[0], 4), "ey": round(eye[1], 4), "yaw": yaw})
    return out


found = {}
for path in sys.argv[2:]:
    img = cv2.imread(path)
    if img is None:
        continue
    h, w = img.shape[:2]
    k = LONG_SIDE / max(h, w)
    if k < 1:
        img = cv2.resize(img, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)
        h, w = img.shape[:2]
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    faces = look(rgb)
    found[path] = {"w": w, "h": h, "faces": sorted(faces, key=lambda f: -f["w"] * f["h"])}
    # Somebody lying down isn't found upright. Their box isn't used, only that a person is there.
    if not faces and any(look(cv2.rotate(rgb, r)) for r in (cv2.ROTATE_90_CLOCKWISE, cv2.ROTATE_90_COUNTERCLOCKWISE)):
        found[path]["turned"] = True
landmarker.close()
print(json.dumps(found))
