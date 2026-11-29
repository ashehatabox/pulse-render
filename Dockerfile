# The same worker as the GitHub Actions run, packaged to move to a small cloud
# server later (decision 0076, option B). Start it with:
#   docker run --rm -e RENDER_WEBHOOK_SECRET=... pulse-render \
#     --render <id> --manifest https://pulsetwins.com/api/video/render-manifest \
#     --callback https://pulsetwins.com/api/video/render-callback
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      git ffmpeg chromium libegl1 libgles2 libegl-mesa0 libgl1-mesa-dri fonts-noto-core fonts-noto-cjk fonts-noto-color-emoji ca-certificates \
      python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*

# Voice (Kokoro, free and local) and word-timed captions (faster-whisper),
# used from V1 on. Sound effects come from earshot (src/sfx.js). Installed here so the server image needs nothing at run time.
RUN python3 -m venv /opt/tools \
    && /opt/tools/bin/pip install --no-cache-dir kokoro-onnx soundfile faster-whisper numpy mediapipe \
    && /opt/tools/bin/pip install --no-cache-dir "earshot @ git+https://github.com/Leonxlnx/earshot@v1.0.0"
ENV HYPERFRAMES_PYTHON=/opt/tools/bin/python \
    EARSHOT_BIN=/opt/tools/bin/earshot \
    HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
    CI=true HYPERFRAMES_AGENT=1 HYPERFRAMES_NO_UPDATE_CHECK=1

WORKDIR /app
COPY package.json ./
COPY src ./src
COPY templates ./templates
# Warm the HyperFrames CLI so the first render doesn't download it.
RUN npx -y hyperframes@0.9.86 --version || true

ENTRYPOINT ["node", "src/cli.js"]
