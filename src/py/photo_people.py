"""People whose face the face reader can't find: turned away, bent over their work, in a mask or a hood.

usage: photo_people.py <efficientdet_lite0.tflite> <photo> [<photo> ...]
Prints one JSON line: {"<photo>": {"people": [{"x", "y", "w", "h", "score"}, ...]}, ...}, shares of the photo (0..1).
Only the boxes leave this script. The model is EfficientDet-Lite0 through MediaPipe (Apache 2.0, CPU, about 0.05 s a photo).
A segmenter (hair, skin, clothes) was tried first: it found hair in a salad and a face in a sunset.
"""
import json
import sys

import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import ObjectDetector, ObjectDetectorOptions, RunningMode

detector = ObjectDetector.create_from_options(
    ObjectDetectorOptions(
        base_options=BaseOptions(model_asset_path=sys.argv[1]),
        running_mode=RunningMode.IMAGE,
        score_threshold=0.5,
        category_allowlist=["person"],
        max_results=6,
    )
)
found = {}
for path in sys.argv[2:]:
    img = cv2.imread(path)
    if img is None:
        continue
    h, w = img.shape[:2]
    r = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
    people = []
    for d in r.detections:
        b = d.bounding_box
        x, y = max(0, b.origin_x / w), max(0, b.origin_y / h)
        people.append({"x": round(x, 4), "y": round(y, 4), "w": round(min(1 - x, b.width / w), 4), "h": round(min(1 - y, b.height / h), 4), "score": round(float(d.categories[0].score), 3)})
    found[path] = {"people": people}
detector.close()
print(json.dumps(found))
