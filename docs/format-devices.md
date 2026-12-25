# Format devices (Video styles run 31)

Three small devices the video engine's Formats wait for, drawn by `templates/director/lib/format-devices.js`
(`window.PulseDevices`) in `#cards` over the plain Director or any Look world.

| Beat field (from pulse) | Format | Device | Catalog id |
|---|---|---|---|
| `beat.rung` `{label, n, of}` | Inside-out timeline (S43, `time-ladder.ts`) | rail on the left edge; a marker climbs to rung n, the elapsed-time label ticks over in a rolling pill | `template.time-ladder` |
| `beat.trial` `{label, result held\|failed, n, of}` | Deadpan lab test (S46, `lab-test.ts`) | fixed panel on the right edge: order counter + numbered cells; the cell lights, a specimen tag names the thing, the result stamps in (tick on the accent / cross with a shake) | `template.lab-dashboard` |
| `beat.again` `{label, n, of}` / `{label?, back: true}` | Running gag (S47, `running-gag.ts`) | slate tag stamped at the top of the band with the occasion and one dot per repeat; the return spins a turn-round arrow while the dots empty; the repeated photo is held still in one crop | `template.locked-repeat` |

- **Kicker hand-over:** the worker sends each label as the beat's kicker too. `PulseDevices.prepare(B)` (called right
  after `B` is read) takes it off the kicker for every beat a device draws, so it prints once and in the video's
  language (the kicker is the translated text). A device needs 2+ beats of its kind; a lone one keeps its kicker.
- **Places:** on the frame's edge inside the band between the headline and the captions — 9:16 36–64 % of the height,
  square 46–70 %, wide 42–72 %. Ladder left; dashboard and tag right (the tag moves left when a dashboard is there).
  On square and wide the dashboard is one row at the band's foot.
- **Held frame:** a drift beat with `beat.again` (when the device is drawn) gets one fixed pose (scale 1.06, no move);
  with a shot bible the shot layer already drops realism and weight. The hard cut between repeats is `AGAIN`.
- **Off:** `data.devices = false`.
- Words: only the owner's labels; the only figures are the order (n / of). Deterministic (tweens on the main timeline).

Tests: `test/format-devices.test.js`. Renders (local, run 105): ladder 9:16 Enchanted Loaf plain + 1:1 North Spoke in
the documentary Look; lab 9:16 Enchanted Loaf plain + 1:1 North Spoke in bold-minimal; gag 9:16 Enchanted Loaf plain +
1:1 North Spoke plain. Render cost 7.5–10.3 s per output second — the same as a plain Director video.
