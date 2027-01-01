// Shared by look-stills.js and layout-sweep.js.
import { captionGroups, holdCaptions } from "../src/audio.js";

/** The voice captions as they would run, each line spread evenly over its beat (no voice is made). */
export const spoken = async (full) => ({
  spec: {
    ...full,
    audio: {
      groups: holdCaptions(captionGroups(full.data.beats.flatMap((b, beat) => {
        const ws = String(b.voiceover ?? "").split(/\s+/).filter(Boolean);
        const step = Math.min(0.4, (b.seconds - 0.4) / Math.max(1, ws.length));
        return ws.map((w, k) => ({ w, beat, start: b.start + 0.2 + k * step, end: b.start + 0.2 + (k + 1) * step }));
      }), 6, { language: full.data.language, perBeat: true }), full.data.beats, { language: full.data.language }),
    },
  },
});
