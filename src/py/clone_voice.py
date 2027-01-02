"""Says a script in the voice of a short sample. Runs without a graphics card.

Usage: clone_voice.py --sample sample.wav --text script.txt --out voice.wav [--report report.json]

Chatterbox by Resemble AI (MIT, github.com/resemble-ai/chatterbox). Every file it
makes carries an inaudible watermark that marks it as AI speech; leave it in.
Pulse must only send the sample of a person whose recorded approval is saved.
"""
import argparse
import json
import re
import time


def pieces(text, most=260):
    """Whole sentences joined up to about `most` letters, the length the model reads steadily."""
    out = []
    for s in re.findall(r"[^.!?…]+[.!?…]*", " ".join(text.split())):
        s = s.strip()
        if not s:
            continue
        if out and len(out[-1]) + len(s) < most:
            out[-1] += " " + s
        else:
            out.append(s)
    return out


def main():
    ap = argparse.ArgumentParser()
    for k in ("sample", "text", "out"):
        ap.add_argument("--" + k, required=True)
    ap.add_argument("--report")
    a = ap.parse_args()
    import torch
    import torchaudio
    from chatterbox.tts import ChatterboxTTS
    start = time.time()
    model = ChatterboxTTS.from_pretrained(device="cpu")
    loaded = time.time()
    torch.manual_seed(7)
    model.prepare_conditionals(a.sample)
    gap = torch.zeros(1, int(0.22 * model.sr))
    parts = []
    with open(a.text, encoding="utf-8") as fh:
        for p in pieces(fh.read()):
            parts += [model.generate(p), gap]
    sound = torch.cat(parts[:-1], 1)
    torchaudio.save(a.out, sound, model.sr)
    report = {"seconds": round(sound.shape[1] / model.sr, 2), "loadSeconds": round(loaded - start, 1), "speakSeconds": round(time.time() - loaded, 1)}
    try:
        import librosa
        import numpy as np
        ear = lambda f: model.ve.embeds_from_wavs([librosa.load(f, sr=16000)[0]], sample_rate=16000).mean(0)
        x, y = ear(a.sample), ear(a.out)
        report["likeness"] = round(float(np.dot(x, y) / (np.linalg.norm(x) * np.linalg.norm(y))), 3)
    except Exception as e:  # the score is extra; the voice is already saved
        report["likenessError"] = str(e)[:120]
    print(json.dumps(report))
    if a.report:
        with open(a.report, "w") as fh:
            json.dump(report, fh)


if __name__ == "__main__":
    main()
