# GPU check (Video styles expansion plan, E2)

Can our renderer draw WebGL and WebGPU "grounds" (the picture world behind the photos),
how much do they cost, and are they deterministic? Run it:

```sh
node scripts/gpu-check.js [--size 9:16|1:1] [--seconds 4] [--limit 300] \
  [--webgpu-lib <path to the registry's shaders.iife.js>] [--skip-webgpu]
```

It renders tiny test projects twice each with the pinned HyperFrames (`src/render.js`)
and writes `report.json` / `report.md` to `--out` (default `out/gpu-check`):

| test | what it renders |
|---|---|
| `css` | the CSS fallback ground: brand colour + a drifting radial glow (baseline cost) |
| `webgl` | `templates/director/lib/gpu-ground.js` "glowfield": soft brand-accent pools drifting over the brand ground (our own GLSL) |
| `webgpu` | the HyperFrames registry block `plasma` (WebGPU, `shaders` 4.0.0, MIT) as is |
| `webgpu-software` | the same with `PRODUCER_ALLOW_SOFTWARE_WEBGPU=true` (WebGPU on SwiftShader, CPU) |

For each: rendered or not, seconds per output second, × the CSS baseline, a real picture
(not flat), motion (two times differ), fell back (WebGL equal to the CSS render), and
whether two renders match frame for frame (framemd5).

On the GitHub runner the quick-tests job runs it only on a push that changes
`scripts/gpu-check.js` or `templates/director/lib/gpu-ground.js` (results in the job summary).

## Results

### Local container, 2026-12-16 (2 CPUs, 8 GB, no GPU: Chromium on SwiftShader / llvmpipe)

| test | rendered | s / output s | × css | picture | moves | 2 renders match |
|---|---|---|---|---|---|---|
| css | yes | 4.35 | 1 | yes | yes | yes |
| webgl (full resolution) | yes | 12.05 | 2.77 | yes | yes | yes (byte-identical MP4) |
| webgl (half resolution, the default) | yes | 6.42 | 1.49 | yes | yes | yes (byte-identical MP4) |
| webgpu | **no** — HyperFrames refuses: "a usable WebGPU device could not be created" | | | | | |
| webgpu-software | **no** — stopped after 240 s for a 4 s clip (> 60 s per output second) | | | | | |

### GitHub runner

Recorded by the quick-tests job on the push that added this check (see the PR's job summary
and the Log in the project's motion-library status doc).

## Decisions

- **WebGL: on** for grounds and 3D (`renderCost` of "glowfield" at half resolution: ≈ 6.4 s per output
  second locally, 1.5× the CSS ground; at full resolution 2.8×, over the budget, so half is the default), with the CSS fallback always built underneath
  (`gpu-ground.js` falls back when there is no context, a shader fails to compile or link,
  or the spec forces `css`). Deterministic: two renders are identical.
- **WebGPU: off.** Most registry shader backgrounds (mesh-gradient, aurora, plasma,
  liquid-metal, thin-film, water, voronoi, fractal-noise, godrays …, 36 blocks sharing one
  1.4 MB `shaders.iife.js`) are WebGPU-only. With no GPU, HyperFrames refuses them, and
  software WebGPU is far too slow. So for Look 6 "Shader worlds" we write the grounds we need
  in GLSL (WebGL) in `gpu-ground.js`, as with "glowfield", using the registry blocks as visual
  references only. Revisit if the render host gets a GPU.
- WebGL registry pieces that can be imported (E1): halftone-field, cosmic-orb, gallery-tunnel,
  spiral-galaxy, rack-focus, the Three.js blocks (product-turntable, exploded-stack,
  extruded-logo, glass-hero, cuboid-carousel) and the shader transitions (light-leak,
  cross-warp-morph, domain-warp-dissolve, ripple-waves, sdf-iris, …). Each one gets the
  CSS fallback and a `renderCost` from this check.
- Budget rule (plan §5): a ground that makes a 30 s 9:16 render more than ~2× slower than
  today's Director needs a lighter setting (lower `resolution`) or stays agency-only.
