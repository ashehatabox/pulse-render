#!/usr/bin/env python3
"""Word timings for one voiceover file with faster-whisper.

Usage: words.py <audio> [model] [language]
Prints JSON: {"words": [{"w": "Three", "start": 0.12, "end": 0.40}, ...], "language": "en"}
(the language given, or the one whisper heard when none was given)

The audio is decoded with ffmpeg to 16 kHz mono float32 and passed as an array,
because faster-whisper's own file decoder fails on some runners.
"""
import json
import subprocess
import sys
import time

import numpy as np
from faster_whisper import WhisperModel
from faster_whisper.utils import download_model

# Seconds between tries when the model's host is busy (it answers 429 for a few minutes when many runners share an address).
WAITS = (15, 45, 90, 150)


def model_path(name, fetch=download_model, sleep=time.sleep):
    """The model's folder. This script runs once per spoken line, so a model already on disk is used without asking its
    host again; the first download waits and tries again when the host is busy."""
    try:
        return fetch(name, local_files_only=True)
    except Exception:
        pass
    for wait in WAITS:
        try:
            return fetch(name)
        except Exception as e:
            print(f"The word-timing model didn't download ({str(e)[:120]}); trying again in {wait} s.", file=sys.stderr)
            sleep(wait)
    return fetch(name)


def main():
    path = sys.argv[1]
    model_name = sys.argv[2] if len(sys.argv) > 2 else "base.en"
    language = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else None
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    audio = np.frombuffer(raw, dtype=np.float32)
    model = WhisperModel(model_path(model_name), device="cpu", compute_type="int8")
    segments, info = model.transcribe(audio, word_timestamps=True, beam_size=1, vad_filter=False, language=language)
    words = []
    for seg in segments:
        for w in seg.words or []:
            text = w.word.strip()
            if text:
                words.append({"w": text, "start": round(float(w.start), 3), "end": round(float(w.end), 3)})
    print(json.dumps({"words": words, "language": language or getattr(info, "language", None) or ""}))


if __name__ == "__main__":
    main()
