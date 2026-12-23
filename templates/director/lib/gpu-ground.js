/*
 * Pulse "ground" helper (Video styles expansion plan, E2).
 *
 * A ground is the picture world behind the photos: a shader, a paper texture, a
 * solid plane. This file mounts a brand-tinted WebGL ground into a host element
 * and ALWAYS leaves a CSS fallback underneath it (the brand ground colour plus a
 * soft radial glow in the accent), so a render that has no WebGL still looks
 * finished. The fallback is what shows when:
 *   - the browser gives no WebGL context (some GPU-less hosts), or
 *   - the shader fails to compile/link, or
 *   - the spec asks for it (`force: "css"`), e.g. a light render setting.
 *
 * Deterministic: every frame is a pure function of t (seconds), given by the
 * caller from the HyperFrames timeline (seek time). No clock, no Math.random.
 * The fallback glow drifts from t too, so it is never a frozen frame.
 *
 * WebGPU is NOT used here: the E2 runner check decides when it can be switched
 * on (see docs/gpu-check.md). Registry WebGPU blocks must not reach a live
 * render until that check passes on the GitHub runner.
 *
 * Usage (inside a composition, after GSAP):
 *   const g = PulseGround.mount(el, { ground: "#33241b", accent: "#d99a4e", ink: "#fbf6ec", width: 1080, height: 1920 });
 *   const drv = { _t: 0 };
 *   Object.defineProperty(drv, "t", { get() { return this._t; }, set(v) { this._t = v; g.draw(v); } });
 *   tl.to(drv, { t: D, duration: D, ease: "none" }, 0);
 * (A property setter, not onUpdate: a GSAP seek suppresses callbacks but always writes tweened values.)
 */
(function () {
  "use strict";

  function hex(c, fb) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim());
    var h = (m ? m[1] : fb.slice(1));
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  /** What this browser offers, checked once without drawing anything. */
  function probe() {
    var out = { webgl: false, webgl2: false, webgpu: typeof navigator !== "undefined" && !!navigator.gpu, renderer: "" };
    try {
      var c = document.createElement("canvas");
      var gl2 = c.getContext("webgl2");
      var gl = gl2 || c.getContext("webgl");
      out.webgl2 = !!gl2;
      out.webgl = !!gl;
      if (gl) {
        var ext = gl.getExtension("WEBGL_debug_renderer_info");
        out.renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
        var lose = gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      }
    } catch (e) {
      /* no WebGL: the fallback shows */
    }
    return out;
  }

  var VERT = "attribute vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }";

  // "glowfield": a slow, brand-tinted light field. Mostly the brand ground, with soft
  // accent pools drifting on Lissajous paths (lightly noise-warped), a faint ink sheen
  // where they overlap, a soft vignette, and a tiny dither so smooth dark gradients
  // don't band under H.264. One loop = 1 / speed seconds (speed 0.05 ≈ 20 s).
  var FRAG_GLOWFIELD = [
    "precision highp float;",
    "uniform vec2 uRes; uniform float uTime; uniform float uSpeed; uniform float uAmount;",
    "uniform vec3 uGround; uniform vec3 uAccent; uniform vec3 uInk;",
    "float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }",
    "float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }",
    // Four soft pools on slow Lissajous paths (pure in t), lightly warped by low-frequency noise.
    "vec2 path(float k, float t) { return vec2(0.5 + 0.34 * sin(t * (0.9 + 0.23 * k) + k * 1.7), 0.5 + 0.38 * cos(t * (0.7 + 0.19 * k) + k * 2.9)); }",
    "void main() {",
    "  float a = uRes.x / uRes.y;",
    "  vec2 st = gl_FragCoord.xy / uRes;",
    "  float t = uTime * uSpeed * 6.2832;",
    "  vec2 w = vec2(noise(st * 2.5 + vec2(t * 0.15, 0.0)), noise(st * 2.5 + vec2(3.1, -t * 0.12))) - 0.5;",
    "  vec2 p = st + w * 0.14;",
    "  float f = 0.0;",
    "  for (int k = 0; k < 4; k++) { vec2 d = p - path(float(k), t); d.x *= a; f += exp(-dot(d, d) / (0.016 + 0.007 * float(k))); }",
    "  float pool = smoothstep(0.12, 1.25, f) * uAmount;",
    "  float sheen = smoothstep(1.0, 1.8, f) * 0.12 * uAmount;",
    "  vec3 col = mix(uGround, uAccent, pool * 0.72);",
    "  col = mix(col, uInk, sheen);",
    "  vec2 c = st - 0.5;",
    "  col *= 1.0 - 0.45 * dot(c, c);",
    "  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}",
  ].join("\n");

  // "silk" (run 89, Look 6 Shader worlds): slow folds of brand-tinted light, like a sheet of satin moving in a breeze.
  // A twice domain-warped value noise bends a set of soft diagonal bands; the crests take the accent, the brightest
  // fold edges catch a thin ink sheen, the troughs stay the brand ground. Same vignette and dither as glowfield.
  var FRAG_SILK = [
    "precision highp float;",
    "uniform vec2 uRes; uniform float uTime; uniform float uSpeed; uniform float uAmount;",
    "uniform vec3 uGround; uniform vec3 uAccent; uniform vec3 uInk;",
    "float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }",
    "float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }",
    "void main() {",
    "  float a = uRes.x / uRes.y;",
    "  vec2 st = gl_FragCoord.xy / uRes;",
    "  vec2 p = vec2(st.x * a, st.y) * 1.4;",
    "  float t = uTime * uSpeed * 6.2832;",
    "  vec2 q = vec2(noise(p + vec2(0.0, t * 0.16)), noise(p + vec2(5.2, 1.3) - vec2(t * 0.12, 0.0)));",
    "  vec2 r = vec2(noise(p + 1.8 * q + vec2(1.7, 9.2) + t * 0.08), noise(p + 1.8 * q + vec2(8.3, 2.8) - t * 0.1));",
    "  float f = noise(p + 2.0 * r);",
    "  float w = (p.x * 0.8 + p.y * 1.6) + f * 2.4 + r.x * 1.6;",
    "  float band = 0.5 + 0.5 * sin(w * 3.1416 + t * 0.35);",
    "  float crest = smoothstep(0.45, 1.0, band);",
    "  float edge = pow(smoothstep(0.82, 1.0, band), 3.0);",
    "  vec3 col = mix(uGround, uAccent, (crest * 0.62 + f * 0.12) * uAmount);",
    "  col = mix(col, uInk, edge * 0.22 * uAmount);",
    "  col = mix(col, uGround * 0.82, (1.0 - band) * 0.35);",
    "  vec2 c = st - 0.5;",
    "  col *= 1.0 - 0.5 * dot(c, c);",
    "  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}",
  ].join("\n");

  var SHADERS = { glowfield: FRAG_GLOWFIELD, silk: FRAG_SILK };

  /**
   * Mounts a ground into `host` (an absolutely positioned, full-frame element).
   * opts: ground, accent, ink (hex), width, height, shader ("glowfield" or GLSL
   * source), speed (loops per second, default 0.05), amount (0–1, default 0.8), resolution
   * (0.25–1 of the frame, default 0.5), force ("css" to skip WebGL). Returns { mode: "webgl" | "css", draw(t) }.
   */
  function mount(host, opts) {
    opts = opts || {};
    var W = opts.width || host.clientWidth || 1080;
    var H = opts.height || host.clientHeight || 1920;
    var ground = hex(opts.ground, "#101820");
    var accent = hex(opts.accent, "#f2b84b");
    var ink = hex(opts.ink, "#ffffff");
    var css = function (c) { return "rgb(" + c.map(function (v) { return Math.round(v * 255); }).join(",") + ")"; };

    // The CSS fallback is always built, under the canvas.
    host.style.background = css(ground);
    host.style.overflow = "hidden";
    var glow = document.createElement("div");
    glow.className = "pg-glow";
    var G = Math.max(W, H) * 1.3;
    glow.style.cssText = "position:absolute;left:50%;top:50%;width:" + G + "px;height:" + G + "px;margin-left:" + (-G / 2) + "px;margin-top:" + (-G / 2) + "px;border-radius:50%;opacity:0.3;background:radial-gradient(circle," + css(accent) + " 0%,transparent 60%);";
    host.appendChild(glow);
    function drawCss(t) {
      // A slow Lissajous drift, pure in t: the fallback is never a frozen frame.
      var x = Math.sin(t * 0.31) * W * 0.12;
      var y = Math.cos(t * 0.23) * H * 0.08;
      glow.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)";
    }

    var api = { mode: "css", draw: drawCss };
    if (opts.force === "css") { drawCss(0); return api; }

    // Soft grounds don't need every pixel: draw at `resolution` (default 0.5) and let CSS
    // scale the canvas up. On a software renderer (SwiftShader) this cuts the cost ~4x.
    var R = opts.resolution == null ? 0.5 : Math.min(1, Math.max(0.25, opts.resolution));
    var CW = Math.round(W * R);
    var CH = Math.round(H * R);
    var canvas = document.createElement("canvas");
    canvas.className = "pg-canvas";
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "position:absolute;left:0;top:0;width:" + W + "px;height:" + H + "px;display:block;";
    var gl = null;
    try {
      gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
    } catch (e) {
      gl = null;
    }
    if (!gl) { drawCss(0); return api; }

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    }
    var vs = compile(gl.VERTEX_SHADER, VERT);
    var fs = compile(gl.FRAGMENT_SHADER, SHADERS[opts.shader || "glowfield"] || opts.shader);
    if (!vs || !fs) { drawCss(0); return api; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { drawCss(0); return api; }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var u = function (n) { return gl.getUniformLocation(prog, n); };
    gl.viewport(0, 0, CW, CH);
    gl.uniform2f(u("uRes"), CW, CH);
    gl.uniform1f(u("uSpeed"), opts.speed == null ? 0.05 : opts.speed);
    gl.uniform1f(u("uAmount"), opts.amount == null ? 0.8 : opts.amount);
    gl.uniform3f(u("uGround"), ground[0], ground[1], ground[2]);
    gl.uniform3f(u("uAccent"), accent[0], accent[1], accent[2]);
    gl.uniform3f(u("uInk"), ink[0], ink[1], ink[2]);
    var uTime = u("uTime");
    host.appendChild(canvas);
    glow.style.display = "none";

    api.mode = "webgl";
    api.draw = function (t) {
      gl.uniform1f(uTime, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.flush();
    };
    api.draw(0);
    return api;
  }

  window.PulseGround = { probe: probe, mount: mount, shaders: Object.keys(SHADERS) };
})();
