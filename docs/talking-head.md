# Talking head (server side)

One clip of a person + a short voice sample → new videos of them on any topic. Engine only: not connected to Pulse yet.

1. `src/py/clone_voice.py`: script + voice sample → speech in that voice (Chatterbox, CPU).
2. `src/py/talking_head.py`: clip + speech → the same clip with new lips (MuseTalk 1.5, OpenVINO on CPU).
   `--base face.npz` keeps what was worked out from the clip, so it is done once per person.
3. `src/py/lips_check.py`: do the lips make the shapes the words need? Always compare with the untouched clip.

`.github/workflows/talking-head-test.yml` runs all three on a made-up 3D head and a made-up voice.

## The private job (`template: "talking-twin"`, src/talking-twin.js)
Pulse orders it like any render. Media: `clip` (the person talking) and `approval` (them on camera saying they agree,
plus the code words Pulse showed them). Data: `script` (up to 220 letters) and `approvalWords`.
1. `scripts/install-talking.sh` installs the tools, only for these renders.
2. `approval_check.py` must pass: the sentence and code words are heard, the face matches (YuNet + SFace), the voice
   matches (Chatterbox's voice encoder). If not, the render fails with a plain reason and nothing is made.
3. Voice sample from the clip, cloned voice, new lips, full size, "AI-made" mark in the corner.
It prints step names only. All working files are deleted at the end, also after an error.

## Rules
- This repo, its logs and its run downloads are **public**. A real person's clip, voice, `face.npz` or video never goes
  into any of them: signed private links in, signed private links out, nothing uploaded as an artifact.
- Pulse sends a clip only when that person's own recorded approval is saved.
- Posts made with this carry the AI label. Chatterbox's inaudible watermark stays in.

## Licences
- MuseTalk (TMElyralab/MuseTalk): MIT, © Tencent Music Entertainment; weights free for any purpose, also commercial.
  The audio windows, the two-latent input and the face box follow its inference code.
- sd-vae-ft-mse: MIT. whisper-tiny: Apache-2.0. MediaPipe and its face model: Apache-2.0. OpenVINO: Apache-2.0.
- Chatterbox (Resemble AI): MIT. Rhubarb Lip Sync (test only): MIT.
- Not used, on purpose: MuseTalk's own face helpers (licences unclear) and anything from InsightFace (research only).
- Test head: `mpfb.glb` from met4citizen/TalkingHead, CC0.
