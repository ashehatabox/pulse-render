"""Eyes, head turn and movement around the cuts of a talking clip (Video styles S22).

usage: faces.py <clip> <face_landmarker.task> <start:end[,start:end...]>
Prints one JSON line: {"fps", "frames": [[t, eyes, yaw, move], ...]} for the frames inside those windows.
  eyes: 0 open .. 1 shut (the eye further shut of MediaPipe's two blink scores), null when no face is seen
  yaw:  degrees the face turns, negative toward the left of the picture, null when no face is seen
  move: how much the picture changed since the frame before, as a share of full scale (0..1), null on a window's first frame
Only the numbers leave this script. The model is MediaPipe's Face Landmarker (Apache 2.0, CPU).
"""
import json
import math
import sys

import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import FaceLandmarker, FaceLandmarkerOptions, RunningMode

LONG_SIDE = 640

clip, model, spans = sys.argv[1], sys.argv[2], sys.argv[3]
windows = [tuple(float(x) for x in s.split(":")) for s in spans.split(",") if s]

cap = cv2.VideoCapture(clip)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
landmarker = FaceLandmarker.create_from_options(
    FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=model),
        running_mode=RunningMode.IMAGE,
        num_faces=1,
        output_face_blendshapes=True,
        output_facial_transformation_matrixes=True,
    )
)

frames = []
for start, end in windows:
    first = max(0, int(math.floor(start * fps)))
    cap.set(cv2.CAP_PROP_POS_FRAMES, first)
    before = None
    for n in range(first, int(math.ceil(end * fps)) + 1):
        ok, bgr = cap.read()
        if not ok:
            break
        h, w = bgr.shape[:2]
        k = LONG_SIDE / max(h, w)
        if k < 1:
            bgr = cv2.resize(bgr, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)
        grey = cv2.GaussianBlur(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), (5, 5), 0)
        move = None if before is None else round(float(cv2.absdiff(grey, before).mean()) / 255, 5)
        before = grey
        r = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).copy()))
        eyes = yaw = None
        if r.face_blendshapes:
            blink = [c.score for c in r.face_blendshapes[0] if c.category_name in ("eyeBlinkLeft", "eyeBlinkRight")]
            eyes = round(float(max(blink)), 3) if blink else None
        if r.facial_transformation_matrixes is not None and len(r.facial_transformation_matrixes):
            m = r.facial_transformation_matrixes[0]
            yaw = round(math.degrees(math.atan2(float(m[0][2]), float(m[2][2]))), 1)
        frames.append([round(n / fps, 3), eyes, yaw, move])
landmarker.close()
print(json.dumps({"fps": round(float(fps), 3), "frames": frames}))
