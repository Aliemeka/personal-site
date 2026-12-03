/**
 * ASCII portrait background, rendered with a WebGL fragment shader.
 *
 * The desktop is divided into a grid of character cells. Each cell inside the
 * portrait picks a glyph from a brightness ramp; empty cells show a faint dot.
 * Moving the mouse over the desktop sends out ripples and pushes the letters
 * away from the cursor; when the mouse leaves, the ripples fade and the
 * letters ease back into place.
 */

const RAMP = " .,:;i1tfLCG08@";
const CELL_W = 7; // css px
const CELL_H = 12; // css px
const MAX_RIPPLES = 10;
const RIPPLE_LIFE = 2.4; // seconds
const RIPPLE_EVERY = 0.07; // seconds between ripples while moving
const RIPPLE_MIN_MOVE = 18; // css px the mouse must travel before a new ripple

// Where the portrait sits: horizontally centred, anchored to the bottom.
const PORTRAIT_HEIGHT = 0.94; // fraction of the desktop height

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;

uniform vec2 uRes;            // canvas size, device px
uniform vec2 uCell;           // cell size, device px
uniform float uDpr;
uniform float uTime;

uniform sampler2D uLevels;    // one texel per portrait cell (brightness in r, coverage in a)
uniform vec4 uPortrait;       // portrait rect in cells: x, y, cols, rows

uniform sampler2D uGlyphs;    // glyph atlas, one row
uniform float uGlyphCount;

uniform vec3 uRipples[${MAX_RIPPLES}]; // x, y (device px), start time (-1 = unused)
uniform vec3 uMouse;          // x, y (device px), push strength 0..1

uniform vec3 uInk;
uniform vec3 uGlow;
uniform float uInvert;        // 1 on light themes: dark pixels get dense glyphs

varying vec2 vUv;

vec2 displacement(vec2 p) {
  vec2 d = vec2(0.0);

  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec3 r = uRipples[i];
    float age = uTime - r.z;
    if (r.z < 0.0 || age < 0.0 || age > ${RIPPLE_LIFE.toFixed(1)}) continue;
    vec2 v = p - r.xy;
    float dist = length(v);
    float front = age * 420.0 * uDpr;           // ring radius
    float x = (dist - front) / (46.0 * uDpr);   // distance from the ring, in ring widths
    float wave = sin(x * 3.14159) * exp(-x * x * 1.6);
    float fade = 1.0 - age / ${RIPPLE_LIFE.toFixed(1)};
    d += (v / max(dist, 1.0)) * wave * fade * fade * 12.0 * uDpr;
  }

  vec2 v = p - uMouse.xy;
  float dist = length(v);
  float push = uMouse.z * smoothstep(130.0 * uDpr, 0.0, dist);
  d += (v / max(dist, 1.0)) * push * 26.0 * uDpr;

  return d;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;   // top-left origin
  vec2 d = displacement(p);
  vec2 q = p - d;                              // the letter drawn here came from q

  vec2 cell = floor(q / uCell);
  vec2 local = fract(q / uCell);

  float level = 0.0;
  vec2 pc = cell - uPortrait.xy;
  if (pc.x >= 0.0 && pc.y >= 0.0 && pc.x < uPortrait.z && pc.y < uPortrait.w) {
    vec4 t = texture2D(uLevels, (pc + 0.5) / uPortrait.zw);
    float v = mix(t.r, 1.0 - t.r, uInvert);
    level = t.a * (0.08 + 0.92 * v);
  }

  float energy = clamp(length(d) / (16.0 * uDpr), 0.0, 1.0);
  float lvl = max(level, energy * 0.45);

  float idx;
  float alpha;
  if (lvl < 0.04) {
    idx = 1.0;                                 // faint dot field
    alpha = 0.07;
  } else {
    idx = clamp(1.0 + floor(lvl * (uGlyphCount - 2.0) + 0.5), 1.0, uGlyphCount - 1.0);
    alpha = 0.22 + 0.78 * lvl;
  }

  float glyph = texture2D(uGlyphs, vec2((idx + local.x) / uGlyphCount, local.y)).a;
  vec3 color = mix(uInk, uGlow, energy * 0.7);
  float a = glyph * alpha;
  gl_FragColor = vec4(color * a, a);
}`;

type Ripple = { x: number; y: number; t: number };

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader compile failed");
  }
  return shader;
}

function glyphAtlas(): HTMLCanvasElement {
  const w = 28;
  const h = 48;
  const atlas = document.createElement("canvas");
  atlas.width = w * RAMP.length;
  atlas.height = h;
  const ctx = atlas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.font = `600 ${Math.round(h * 0.78)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  [...RAMP].forEach((ch, i) => ctx.fillText(ch, i * w + w / 2, h / 2 + 2));
  return atlas;
}

function texture(gl: WebGLRenderingContext, source: TexImageSource, filter: number) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return tex;
}

export function initAsciiBackground(canvas: HTMLCanvasElement, surface: HTMLElement, src: string) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) return; // no WebGL: the plain gradient background shows instead

  const program = gl.createProgram()!;
  try {
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  } catch (err) {
    console.warn("ASCII background disabled:", err);
    return;
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    res: u("uRes"),
    cell: u("uCell"),
    dpr: u("uDpr"),
    time: u("uTime"),
    levels: u("uLevels"),
    portrait: u("uPortrait"),
    glyphs: u("uGlyphs"),
    glyphCount: u("uGlyphCount"),
    ripples: u("uRipples"),
    mouse: u("uMouse"),
    ink: u("uInk"),
    glow: u("uGlow"),
    invert: u("uInvert"),
  };

  gl.activeTexture(gl.TEXTURE1);
  texture(gl, glyphAtlas(), gl.LINEAR);
  gl.uniform1i(uniforms.glyphs, 1);
  gl.uniform1f(uniforms.glyphCount, RAMP.length);
  /** Read the theme's "r g b" colour tokens into the shader. */
  const applyThemeColors = () => {
    const styles = getComputedStyle(document.documentElement);
    const rgb = (name: string, fallback: number[]) => {
      const parts = styles.getPropertyValue(name).trim().split(/[\s,]+/).map(Number);
      return parts.length === 3 && parts.every((n) => !Number.isNaN(n)) ? parts : fallback;
    };
    const [ir, ig, ib] = rgb("--ascii-ink", [148, 163, 184]);
    const [gr, gg, gb] = rgb("--ascii-glow", [245, 247, 255]);
    gl!.uniform3f(uniforms.ink, ir / 255, ig / 255, ib / 255);
    gl!.uniform3f(uniforms.glow, gr / 255, gg / 255, gb / 255);
    gl!.uniform1f(uniforms.invert, Number(styles.getPropertyValue("--ascii-invert")) || 0);
  };
  applyThemeColors();

  gl.activeTexture(gl.TEXTURE0);
  const levelsTex = texture(gl, new ImageData(1, 1), gl.NEAREST);
  gl.uniform1i(uniforms.levels, 0);

  const image = new Image();
  image.decoding = "async";
  image.src = src;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ripples: Ripple[] = [];
  const rippleData = new Float32Array(MAX_RIPPLES * 3).fill(-1);
  const mouse = { x: 0, y: 0, push: 0, inside: false, lastX: -1e4, lastY: -1e4, lastT: 0 };
  const start = performance.now();
  let dpr = 1;
  let frame = 0;

  const now = () => (performance.now() - start) / 1000;

  /** Average the portrait into one texel per character cell. */
  function updateLevels() {
    const cols = Math.floor(canvas.width / (CELL_W * dpr));
    const rows = Math.floor(canvas.height / (CELL_H * dpr));
    if (!image.complete || !image.naturalWidth || cols < 1 || rows < 1) return;

    const aspect = image.naturalWidth / image.naturalHeight;

    // On narrow screens the icons sit in rows across the top; keep the
    // portrait below them so their labels stay readable.
    // On narrow screens the icons sit in rows across the top and the footer
    // runs across the bottom; keep the portrait between them so both stay
    // readable.
    let reserveTop = 0;
    let reserveBottom = 0;
    if (surface.clientWidth < 768) {
      const box = surface.getBoundingClientRect();
      const iconsBottom = Math.max(
        0,
        ...[...surface.querySelectorAll(".desktop-icons")].map((n) => n.getBoundingClientRect().bottom - box.top),
      );
      const footer = surface.querySelector(".desktop-footer");
      const footerTop = footer ? footer.getBoundingClientRect().top - box.top : box.height;
      reserveTop = Math.ceil((iconsBottom + 12) / CELL_H);
      reserveBottom = Math.ceil((box.height - footerTop + 8) / CELL_H);
    }

    // As tall as the space allows, but never wider than the screen.
    let pRows = Math.max(1, Math.round((rows - reserveTop - reserveBottom) * PORTRAIT_HEIGHT));
    let pCols = Math.max(1, Math.round((pRows * CELL_H * aspect) / CELL_W));
    if (pCols > cols) {
      pCols = cols;
      pRows = Math.max(1, Math.round((pCols * CELL_W) / (CELL_H * aspect)));
    }
    const x = Math.round((cols - pCols) / 2);
    const y = rows - reserveBottom - pRows;

    const small = document.createElement("canvas");
    small.width = pCols;
    small.height = pRows;
    const ctx = small.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, pCols, pRows);

    // Auto-levels: stretch the portrait's own brightness range (2nd–98th
    // percentile of opaque pixels) to 0–1 so features read clearly.
    const data = ctx.getImageData(0, 0, pCols, pRows);
    const px = data.data;
    const lums: number[] = [];
    for (let i = 0; i < px.length; i += 4) {
      const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
      px[i] = Math.round(lum * 255);
      if (px[i + 3] > 128) lums.push(lum);
    }
    lums.sort((a, b) => a - b);
    const lo = lums[Math.floor(lums.length * 0.02)] ?? 0;
    const hi = lums[Math.floor(lums.length * 0.98)] ?? 1;
    const range = Math.max(hi - lo, 0.01);
    for (let i = 0; i < px.length; i += 4) {
      const v = Math.min(Math.max((px[i] / 255 - lo) / range, 0), 1);
      px[i] = px[i + 1] = px[i + 2] = Math.round(Math.pow(v, 1.1) * 255);
    }

    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, levelsTex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, data);
    gl!.uniform4f(uniforms.portrait, x, y, pCols, pRows);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { clientWidth: w, clientHeight: h } = surface;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(uniforms.res, canvas.width, canvas.height);
    gl!.uniform2f(uniforms.cell, CELL_W * dpr, CELL_H * dpr);
    gl!.uniform1f(uniforms.dpr, dpr);
    updateLevels();
    draw();
  }

  function draw() {
    const t = now();
    while (ripples.length && t - ripples[0].t > RIPPLE_LIFE) ripples.shift();
    rippleData.fill(-1);
    ripples.forEach((r, i) => rippleData.set([r.x * dpr, r.y * dpr, r.t], i * 3));

    gl!.uniform1f(uniforms.time, t);
    gl!.uniform3fv(uniforms.ripples, rippleData);
    gl!.uniform3f(uniforms.mouse, mouse.x * dpr, mouse.y * dpr, mouse.push);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }

  function tick() {
    frame = 0;
    mouse.push += ((mouse.inside ? 1 : 0) - mouse.push) * 0.08;
    if (!mouse.inside && mouse.push < 0.002) mouse.push = 0;
    draw();
    const settled = !mouse.inside && mouse.push === 0 && ripples.length === 0;
    if (!settled) frame = requestAnimationFrame(tick);
  }

  const wake = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  function onMove(e: PointerEvent) {
    if (reduceMotion.matches) return;
    // Only react on the bare desktop, not while over a window.
    if ((e.target as Element).closest("[data-window]")) {
      mouse.inside = false;
      wake();
      return;
    }
    const rect = surface.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.inside = true;

    const t = now();
    const moved = Math.hypot(mouse.x - mouse.lastX, mouse.y - mouse.lastY);
    if (moved > RIPPLE_MIN_MOVE && t - mouse.lastT > RIPPLE_EVERY) {
      ripples.push({ x: mouse.x, y: mouse.y, t });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
      mouse.lastX = mouse.x;
      mouse.lastY = mouse.y;
      mouse.lastT = t;
    }
    wake();
  }

  function onLeave() {
    mouse.inside = false;
    wake();
  }

  // Touch and pen: a tap sends a ripple straight away, and lifting the finger
  // lets the letters settle (there's no hover to "leave").
  function onDown(e: PointerEvent) {
    if (e.pointerType === "mouse") return;
    mouse.lastX = -1e4; // force a ripple at the touch point
    mouse.lastT = 0;
    onMove(e);
  }

  function onUp(e: PointerEvent) {
    if (e.pointerType !== "mouse") onLeave();
  }

  surface.addEventListener("pointermove", onMove);
  surface.addEventListener("pointerleave", onLeave);
  surface.addEventListener("pointerdown", onDown);
  surface.addEventListener("pointerup", onUp);
  surface.addEventListener("pointercancel", onUp);
  image.addEventListener("load", () => {
    updateLevels();
    draw();
  });
  new ResizeObserver(resize).observe(surface);
  new MutationObserver(() => {
    applyThemeColors();
    draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}
