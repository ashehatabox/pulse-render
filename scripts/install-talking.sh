#!/usr/bin/env bash
# Installs what a talking-twin render needs (only those renders call this): two Python homes and the models.
# Everything goes under $TALKING_HOME. Run twice, it does nothing the second time.
set -euo pipefail
T="${TALKING_HOME:?}"; M="$T/models"; mkdir -p "$M/vae" "$M/whisper"
# These tools need Python 3.11; the runner's own python3 is newer. Use its stored 3.11, or fetch one with uv.
PY="${TALKING_PYTHON:-$(ls -d /opt/hostedtoolcache/Python/3.11.*/x64/bin/python 2>/dev/null | tail -1 || true)}"
if [ -z "$PY" ] && [ ! -f "$T/ready" ]; then
  curl -LsSf --retry 4 https://astral.sh/uv/install.sh | env UV_INSTALL_DIR="$T/uv" UV_NO_MODIFY_PATH=1 sh >/dev/null 2>&1
  "$T/uv/uv" python install -q 3.11
  PY="$("$T/uv/uv" python find 3.11)"
fi
if [ ! -f "$T/ready" ]; then
  "$PY" -m venv "$T/lips"
  "$T/lips/bin/pip" -q install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu
  "$T/lips/bin/pip" -q install "diffusers==0.39.0" "transformers==4.57.6" accelerate safetensors openvino mediapipe opencv-python-headless faster-whisper
  "$PY" -m venv "$T/voice"
  "$T/voice/bin/pip" -q install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
  "$T/voice/bin/pip" -q install "chatterbox-tts==0.1.7" "setuptools<81" soundfile
fi
# The "AI-made" mark needs this font.
[ -f /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf ] || { sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends fonts-dejavu-core >/dev/null; }
H=https://huggingface.co
get() { [ -s "$2" ] || { curl -sSfL --retry 6 --retry-all-errors --retry-delay 10 -o "$2.part" "$1" && mv "$2.part" "$2"; }; }
if [ ! -s "$M/fast/encode.bin" ]; then
  get "$H/TMElyralab/MuseTalk/resolve/main/musetalkV15/unet.pth" "$M/unet.pth"
  get "$H/stabilityai/sd-vae-ft-mse/resolve/main/diffusion_pytorch_model.safetensors" "$M/vae/diffusion_pytorch_model.safetensors"
fi
get "$H/TMElyralab/MuseTalk/resolve/main/musetalkV15/musetalk.json" "$M/musetalk.json"
get "$H/stabilityai/sd-vae-ft-mse/resolve/main/config.json" "$M/vae/config.json"
for f in config.json model.safetensors preprocessor_config.json; do get "$H/openai/whisper-tiny/resolve/main/$f" "$M/whisper/$f"; done
get https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task "$M/face_landmarker.task"
# Same-person check on the approval clip: YuNet (MIT) and SFace (Apache-2.0) from OpenCV's model zoo.
Z=https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models
get "$Z/face_detection_yunet/face_detection_yunet_2023mar.onnx" "$M/yunet.onnx"
get "$Z/face_recognition_sface/face_recognition_sface_2021dec.onnx" "$M/sface.onnx"
touch "$T/ready"
