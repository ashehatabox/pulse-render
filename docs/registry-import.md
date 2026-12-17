# Registry import (Video styles plan, E1)

The HyperFrames registry (https://github.com/heygen-com/hyperframes, `registry/blocks` and
`registry/components`, Apache-2.0) is the main source of parts for the Director's Looks.
`scripts/import-registry.js` copies chosen items into `templates/director/vendor/` so the
Director can mount them as timed layers.

## Import

```sh
git clone --depth 1 https://github.com/heygen-com/hyperframes /path/to/hyperframes   # its own folder, never inside this repo
node scripts/import-registry.js grain-field vignette --ref /path/to/hyperframes
```

For each item the script:

- **refuses** pieces that show a real app, logo, brand UI, a country or political content
  (x-post, reddit, spotify, yt-*, apple-*, macos-*, chat exchanges, slack, tiktok/instagram
  follows, maps of named places…), and items with their own asset folders (not supported yet);
- **checks** the code (comments stripped): no `Math.random`, clock, `requestAnimationFrame`,
  timers, `fetch` or WebGPU, and no network URL except GSAP. CSS animations, canvases and
  slots are allowed but noted in `source.json` as warnings;
- **wraps** a paste-in snippet (vignette, grain-overlay) as a mountable sub-composition with an
  empty paused timeline;
- **renames** the block's `#root` to `#hfv-<name>` (the Director's own root is `#root`);
- **pins** GSAP to the Director's build (`gsap@3.15.0`, the only network script AGENTS.md allows);
- **brand-tints**: fixed `#hex` colours in CSS become `var(--bg|--fg|--accent, #hex)` by their
  role (dark ground, light ink, saturated accent) and fixed `font-family` values become
  `var(--font-display, …)`. Colours inside scripts are listed in `source.json`
  (`scriptColours`) for a hand fix;
- writes `vendor/<name>/<name>.html`, `vendor/<name>/source.json` (source URL at the commit,
  licence, variables, colours, warnings), one line in `vendor/NOTICE` and the Apache-2.0
  text in `vendor/LICENSE-hyperframes`.

`test/registry-import.test.js` re-checks every vendored item on each `npm test`.

## Use in a spec

```json
"data": {
  "layers": [{ "vendor": "vignette", "place": "top" }],
  "beats": [
    { "start": 0, "seconds": 3, "layers": [{ "vendor": "grain-field", "place": "under", "vars": { "density": "coarse" } }] }
  ]
}
```

- `data.layers`: whole-video layers (start/seconds in video time). `beat.layers`: start is
  relative to the beat, seconds default to the rest of the beat.
- `place`: `under` (z 0, behind the pictures: shows on beats without a photo), `over`
  (z 6, over the pictures, under the words; default) or `top` (z 8, over everything).
- `vars`: the block's own declared variables (`data-variable-values`). `opacity` (0–1).
- The worker (`vendorLayers()` in `src/build.js`) writes one `data-composition-src` mount per
  layer where the Director has `<!--__VENDOR_LAYERS__-->`, and sets the registry's tokens
  (`--bg`, `--fg`, `--ink`, `--brand`, `--accent`, `--accent-2`, `--surface`,
  `--font-display`, `--font-body`) from the brand as literal values. Unknown vendors are
  dropped.

## First batch (2026-12-16)

| Layer | Kind | Notes |
|---|---|---|
| `grain-field` | ground | brand-accent dot field drifting over the brand ground; `density` fine/coarse |
| `vignette` | overlay | radial darkening of the edges |
| `grain-overlay` | overlay | SVG-noise film grain on a stepped CSS animation; faint at its default 0.15 (tune per Look) |

Test render (Enchanted Loaf photos, 9:16, 12 s, draft, local 2-CPU container): 125 s, about
10 s per output second including build and lint. Flat areas of two renders match pixel for
pixel (the CSS-animated grain seeks the same); detailed photo areas differ only at H.264 noise
level (PSNR 31–35 dB, nothing visible).
Next: E5 (the Look layer) picks these layers per Look; Looks 1–4 add more items (typography,
caption skins, handwritten, paper). Items with asset folders (hw-* fonts) need asset path
support first.
