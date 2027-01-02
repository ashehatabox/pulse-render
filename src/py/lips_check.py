"""Measures a talking-head video: do the lips make the shapes the words need?

Usage: lips_check.py --video out.mp4 --cues cues.json --model face_landmarker.task

`cues` is Rhubarb Lip Sync's JSON for the voice (github.com/DanielSWolf/rhubarb-lip-sync, MIT).
Prints JSON: `follow`, how closely the mouth opening matches the opening those shapes
call for, at the best offset (0 = unrelated; compare it with the untouched clip under
the same voice), `lateMs`, that offset (negative = lips ahead of the sound), and the mean
opening on closed shapes and on wide shapes. It ranks runs; a person still has to watch.
"""
import argparse
import json

import cv2
import numpy as np

from talking_head import FPS, read_video

WIDE = {"A": 0, "X": 0, "B": 0.25, "C": 0.65, "D": 1, "E": 0.6, "F": 0.25, "G": 0.15, "H": 0.5}


def wanted(cues, n, late=0):
    t = [i / FPS - late / FPS for i in range(n)]
    return np.array([next((WIDE[c["value"]] for c in cues if c["start"] <= x < c["end"]), 0) for x in t], np.float32)


def soft(x):
    return np.convolve(x, [0.25, 0.5, 0.25], "same")


def openings(frames, model):
    import mediapipe as mp
    from mediapipe.tasks import python as tasks
    from mediapipe.tasks.python import vision
    find = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=tasks.BaseOptions(model_asset_path=model)))
    out, last = [], 0.0
    for f in frames:
        h, w = f.shape[:2]
        k = 960 / max(h, w)
        f = cv2.resize(f, None, fx=k, fy=k) if k < 1 else f
        r = find.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=f[:, :, ::-1].copy())).face_landmarks
        if r:
            g = lambda i: np.array([r[0][i].x * f.shape[1], r[0][i].y * f.shape[0]])
            last = float(np.linalg.norm(g(13) - g(14)) / np.linalg.norm(g(10) - g(152)))
        out.append(last)
    find.close()
    return np.array(out, np.float32)


def main():
    ap = argparse.ArgumentParser()
    for k in ("video", "cues", "model"):
        ap.add_argument("--" + k, required=True)
    a = ap.parse_args()
    with open(a.cues) as fh:
        cues = json.load(fh)["mouthCues"]
    mouth = openings(read_video(a.video), a.model)
    n = len(mouth)
    scores = [(float(np.corrcoef(soft(mouth), soft(wanted(cues, n, d)))[0, 1]), d) for d in range(-5, 6)]
    best, late = max(scores)
    need = wanted(cues, n, late)
    print(json.dumps({"follow": round(best, 3), "lateMs": late * 1000 // FPS, "openWhenClosed": round(float(mouth[need == 0].mean()), 4), "openWhenWide": round(float(mouth[need >= 0.6].mean()), 4)}))


if __name__ == "__main__":
    main()
