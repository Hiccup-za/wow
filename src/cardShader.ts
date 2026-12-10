// Animated shader backgrounds for the home page's live cards. One shared WebGL context draws each
// card in turn and copies the frame onto that card's own 2D canvas, so any number of cards stay
// within the browser's WebGL context limit. Without WebGL the cards keep their CSS gradient.

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Domain-warped noise through a cosine rainbow palette, nudged toward the class colour.
// The pointer lenses the field and lights it up while the card is hovered.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
uniform vec3 uTint;
uniform float uSeed;

vec3 pal(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float d = length(p - m);
  float t = uTime * (0.18 + 0.22 * uHover) + uSeed;

  p += (p - m) * uHover * 0.5 * exp(-d * 2.5);

  vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p * 1.6 + 4.0 * q + vec2(1.7, 9.2) + 0.6 * t),
                fbm(p * 1.6 + 4.0 * q + vec2(8.3, 2.8) - 0.6 * t));
  float f = fbm(p * 1.6 + 4.0 * r);

  vec3 col = pal(f * 1.3 + length(q) * 0.7 + t * 0.35);
  col = mix(col, col * uTint * 1.4, 0.3);
  col *= 0.35 + 1.1 * f * f;

  // A diagonal glint that sweeps across the card.
  float glint = pow(max(0.0, sin((p.x + p.y) * 5.0 - uTime * 1.6)), 14.0);
  col += glint * (0.12 + 0.25 * uHover);

  col += uHover * 0.35 * exp(-d * 5.0) * pal(t + 0.2);
  col *= mix(0.78, 1.1, uHover);
  col *= 0.45 + 0.55 * smoothstep(0.0, 0.85, uv.y);

  gl_FragColor = vec4(col, 1.0);
}
`;

interface Card {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tint: [number, number, number];
  seed: number;
  mouse: [number, number];
  hover: number;
  hoverTarget: number;
  visible: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

/** Give each card element a shader canvas behind its text. Its --cls custom property tints it. */
export function mountCardShaders(elements: Iterable<HTMLElement>) {
  const els = [...elements];
  if (!els.length) return;

  const glCanvas = document.createElement("canvas");
  const gl = glCanvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) return;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uRes = u("uRes"), uTime = u("uTime"), uMouse = u("uMouse");
  const uHover = u("uHover"), uTint = u("uTint"), uSeed = u("uSeed");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  const cards: Card[] = [];
  for (const [i, el] of els.entries()) {
    const canvas = document.createElement("canvas");
    canvas.className = "combo-fx";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    el.prepend(canvas);
    el.classList.add("has-fx");
    const card: Card = {
      el,
      canvas,
      ctx,
      tint: hexToRgb(el.style.getPropertyValue("--cls").trim() || "#ffffff"),
      seed: i * 7.31,
      mouse: [0.7, 0.75],
      hover: 0,
      hoverTarget: 0,
      visible: true,
    };
    const setMouse = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      card.mouse = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    };
    el.addEventListener("pointerenter", (e) => { setMouse(e); card.hoverTarget = 1; wake(); });
    el.addEventListener("pointermove", setMouse);
    el.addEventListener("pointerleave", () => { card.hoverTarget = 0; wake(); });
    el.addEventListener("focus", () => { card.hoverTarget = 1; wake(); });
    el.addEventListener("blur", () => { card.hoverTarget = 0; wake(); });
    cards.push(card);
  }

  const size = (c: Card) => {
    const w = Math.max(1, Math.round(c.el.clientWidth * dpr()));
    const h = Math.max(1, Math.round(c.el.clientHeight * dpr()));
    if (c.canvas.width !== w || c.canvas.height !== h) {
      c.canvas.width = w;
      c.canvas.height = h;
    }
  };

  const draw = (c: Card, time: number) => {
    const { width: w, height: h } = c.canvas;
    if (glCanvas.width < w || glCanvas.height < h) {
      glCanvas.width = Math.max(glCanvas.width, w);
      glCanvas.height = Math.max(glCanvas.height, h);
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uTime, time);
    gl.uniform2f(uMouse, c.mouse[0], c.mouse[1]);
    gl.uniform1f(uHover, c.hover);
    gl.uniform3f(uTint, c.tint[0], c.tint[1], c.tint[2]);
    gl.uniform1f(uSeed, c.seed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // The viewport sits at the bottom-left of the shared canvas, which is its top-left in 2D terms.
    c.ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
  };

  let frame = 0;
  let lost = false;
  const start = performance.now();

  const tick = (now: number) => {
    frame = 0;
    if (lost) return;
    const still = reduceMotion.matches;
    const time = still ? 4 : (now - start) / 1000;
    let busy = false;
    for (const c of cards) {
      if (!c.visible) continue;
      c.hover = still ? c.hoverTarget : c.hover + (c.hoverTarget - c.hover) * 0.12;
      if (Math.abs(c.hoverTarget - c.hover) < 0.002) c.hover = c.hoverTarget;
      else busy = true;
      size(c);
      draw(c, time);
    }
    if (!still || busy) wake();
  };

  function wake() {
    if (!frame && !lost && cards.some((c) => c.visible)) frame = requestAnimationFrame(tick);
  }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const c = cards.find((x) => x.el === e.target);
      if (c) c.visible = e.isIntersecting;
    }
    wake();
  });
  const ro = new ResizeObserver(() => wake());
  for (const c of cards) {
    io.observe(c.el);
    ro.observe(c.el);
  }
  reduceMotion.addEventListener("change", wake);

  glCanvas.addEventListener("webglcontextlost", () => {
    lost = true;
    for (const c of cards) {
      c.canvas.remove();
      c.el.classList.remove("has-fx");
    }
  });

  wake();
}
