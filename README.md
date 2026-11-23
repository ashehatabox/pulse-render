# pulse-render

The render worker for Pulse videos (decision 0076 in ashehatabox/pulse).
Private: customer renders never go through `ashehatabox/video-studio`.

## How a render runs

1. Pulse creates a `video_renders` row and starts `.github/workflows/render.yml`
   with `workflow_dispatch` (inputs: `render_id`, `manifest_url`, `callback_url`).
2. The run asks Pulse for a **manifest** (`POST /api/video/render-manifest`,
   signed): the spec, download links for the media, and short-lived upload links.
3. It copies the spec's template from `templates/<name>/`, downloads the media,
   writes `spec.js` (`window.__SPEC`), lints and renders with HyperFrames.
4. ffmpeg makes a poster frame and a contact sheet, and measures loudness.
5. It uploads the MP4, poster and sheet with the upload links, then calls
   `POST /api/video/render-callback` (signed) with the result or the error.

The worker holds no database keys. Both calls are signed with one shared
secret, `RENDER_WEBHOOK_SECRET` (HMAC-SHA256 over `<timestamp>.<body>`,
headers `x-pulse-timestamp` and `x-pulse-signature`, 10-minute window).

## Setup (once)

- Repository secret `RENDER_WEBHOOK_SECRET`: the same value as in Pulse's
  GoDaddy settings.
- In Pulse: `RENDER_GITHUB_TOKEN` (a fine-grained token limited to this repo,
  "Actions: read and write"), `RENDER_REPO=ashehatabox/pulse-render`,
  `RENDER_WEBHOOK_SECRET`.
- The workflow must be on `main` for Pulse to start it.

## Templates

One folder per template under `templates/`. A template is a HyperFrames
composition that:

- loads `spec.js` and reads everything from `window.__SPEC`;
- writes `__WIDTH__`, `__HEIGHT__` and `__DURATION__` where HyperFrames needs
  numbers (the worker fills them in);
- keeps all timing in one place and follows the motion rules in the
  motion-style-scout skill (strong ease-out entries, one thing moving at a
  time, reading holds, frame 0 never black, no layout-property tweens).

`templates/_fonts/` holds shared open-licence fonts (DM Sans, SIL OFL 1.1),
copied into every project as `assets/fonts/`.

| Template | Video type | Phase |
|---|---|---|
| `smoke-test` | 0 (test) | V0 |

## Try it locally

Needs Node 22, ffmpeg and Chrome.

```bash
npm test               # unit tests
RUN_E2E=1 npm test     # plus a real render against a stand-in Pulse
npm run smoke          # renders test/fixtures/smoke-spec.json to out/smoke/
```

`out/smoke/` gets `video.mp4`, `poster.jpg`, `sheet.jpg` and `result.json`.

## Moving to a server later (option B)

`Dockerfile` packages the same command with ffmpeg, Chromium, Kokoro and
faster-whisper. On a server, Pulse would start the container instead of a
GitHub run; the manifest and callback stay the same.

## Cost

GitHub Actions minutes on a private repo count against the account's monthly
free minutes (2,000 on GitHub Free). A short draft render takes about 1 to 3
minutes including setup.
