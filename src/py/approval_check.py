"""Is the approval real? The person in the approval clip must be the person in the footage, and say so.

Usage: approval_check.py --approval approval.mp4 --clip clip.mp4 --words "blue river" --models DIR
  Run first with the lips Python (words and face), then with the voice Python and --voice (voice).

Prints one JSON line {ok, why, face|voice}. It never prints what was said: the run log is public.
"""
import argparse
import json
import re
import subprocess
import sys

import numpy as np

SAME_FACE = 0.363  # OpenCV's own threshold for SFace cosine similarity
SAME_VOICE = 0.75
YES = re.compile(r"\b(i|we) (agree|approve|consent|give (my )?(permission|consent|approval)|allow)\b", re.I)


def said_it(text, words):
    """The approval sentence and today's code words are both in what was said."""
    plain = re.sub(r"[^a-z ]", "", text.lower())
    return bool(YES.search(plain)) and all(w in plain.split() for w in words.lower().split())


def sound_of(path, rate=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(rate), "-t", "60", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def faces_of(path, models, count=8):
    import cv2
    v = cv2.VideoCapture(path)
    n = int(v.get(cv2.CAP_PROP_FRAME_COUNT))
    out = []
    for k in range(count):
        v.set(cv2.CAP_PROP_POS_FRAMES, int(n * (k + 0.5) / count))
        ok, f = v.read()
        if not ok:
            continue
        s = 640 / max(f.shape[:2])
        f = cv2.resize(f, None, fx=s, fy=s)
        find = cv2.FaceDetectorYN.create(f"{models}/yunet.onnx", "", (f.shape[1], f.shape[0]), 0.7)
        _, found = find.detect(f)
        if found is None:
            continue
        know = cv2.FaceRecognizerSF.create(f"{models}/sface.onnx", "")
        x = know.feature(know.alignCrop(f, max(found, key=lambda r: r[2] * r[3])))[0]
        out.append(x / np.linalg.norm(x))
    return out


def main():
    ap = argparse.ArgumentParser()
    for k in ("approval", "clip", "models"):
        ap.add_argument("--" + k, required=True)
    ap.add_argument("--words", default="")
    ap.add_argument("--voice", action="store_true")
    a = ap.parse_args()
    if a.voice:
        from chatterbox.tts import ChatterboxTTS
        ear = ChatterboxTTS.from_pretrained(device="cpu").ve
        x, y = (ear.embeds_from_wavs([sound_of(p)], sample_rate=16000).mean(0) for p in (a.approval, a.clip))
        like = float(np.dot(x, y) / (np.linalg.norm(x) * np.linalg.norm(y)))
        ok = like >= SAME_VOICE
        out = {"ok": ok, "voice": round(like, 3), "why": None if ok else "The voice in the approval isn't the voice in the clip."}
    else:
        from faster_whisper import WhisperModel
        parts, _ = WhisperModel("base.en", compute_type="int8").transcribe(sound_of(a.approval))
        if not a.words.strip() or not said_it(" ".join(p.text for p in parts), a.words):
            out = {"ok": False, "why": "The approval sentence with the code words wasn't heard in the approval clip."}
        else:
            one, two = faces_of(a.approval, a.models), faces_of(a.clip, a.models)
            if len(one) < 3 or len(two) < 3:
                out = {"ok": False, "why": "The face isn't clear enough in the approval or the clip."}
            else:
                like = float(np.median(np.array(one) @ np.array(two).T))
                ok = like >= SAME_FACE
                out = {"ok": ok, "face": round(like, 3), "why": None if ok else "The person in the approval isn't the person in the clip."}
    print(json.dumps(out))
    sys.exit(0)


if __name__ == "__main__":
    main()
