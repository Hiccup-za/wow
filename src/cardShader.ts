// Calm animated backgrounds for the home page's live cards. One shared WebGL context draws each
// card in turn and copies the frame onto that card's own 2D canvas, so any number of cards stay
// within the browser's WebGL context limit. Without WebGL the cards keep their CSS gradient.

type Hex = `#${string}`;

/** The colours one card is painted in: a night sky, two aurora ribbons, a soft light and drifting motes. */
export interface CardTheme {
  deep: Hex;
  sky: Hex;
  aurora: [Hex, Hex];
  light: Hex;
  mote: Hex;
}

/**
 * Themes by pairing key. Night Elf Priest: Elune's night. Indigo sky, moonwell teal and violet
 * aurora, silver moonlight and the gold of the Holy Light.
 */
const THEMES: Record<string, CardTheme> = {
  "nightelf-priest": {
    deep: "#05071a",
    sky: "#1c1850",
    aurora: ["#46d8c8", "#9b7bff"],
    light: "#dfe6ff",
    mote: "#ffd877",
  },
};

/** A pairing without its own theme gets a night sky lit in its class colour. */
const themeFor = (key: string, classColor: string): CardTheme =>
  THEMES[key] ?? {
    deep: "#05071a",
    sky: "#191a3a",
    aurora: [classColor as Hex, "#7f8cff"],
    light: "#e6e9ff",
    mote: "#ffd877",
  };

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Slow aurora ribbons over a night sky, a soft moonlight halo, faint twinkling stars and a few
// motes of light rising. Hover only lifts the light a little; nothing speeds up.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uHover;
uniform float uSeed;
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec3 uAuroraA;
uniform vec3 uAuroraB;
uniform vec3 uLight;
uniform vec3 uMote;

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
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = r * p * 2.03; a *= 0.5; }
  return v;
}

// One layer of points on a grid: density is the share of cells lit, size their radius.
float points(vec2 p, float density, float size, float twinkle) {
  vec2 id = floor(p), f = fract(p) - 0.5;
  float h = hash(id + uSeed);
  if (h > density) return 0.0;
  vec2 off = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
  float d = length(f - off * 0.6);
  float tw = 0.55 + 0.45 * sin(uTime * twinkle + h * 40.0);
  return smoothstep(size, 0.0, d) * tw;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05 + uSeed;

  vec3 col = mix(uDeep, uSky, smoothstep(0.0, 1.1, uv.y));

  // Two aurora ribbons, bent by slow noise.
  float warp = fbm(p * 1.3 + vec2(t, -0.5 * t)) - 0.5;
  float band = p.y * 2.2 + warp * 2.0 + sin(p.x * 1.8 + t * 2.0) * 0.2;
  float sheen = 0.65 + 0.35 * fbm(vec2(p.x * 5.0 + t * 1.5, p.y * 1.2));
  float ribbonA = exp(-pow(band - 0.35, 2.0) * 5.0);
  float ribbonB = exp(-pow(band + 0.45, 2.0) * 4.0);
  float lift = 1.0 + 0.25 * uHover;
  col += uAuroraA * ribbonA * sheen * 0.5 * lift;
  col += uAuroraB * ribbonB * sheen * 0.45 * lift;

  // Moonlight from the top right.
  vec2 moon = vec2(0.55 * uRes.x / uRes.y, 0.55);
  float halo = exp(-length(p - moon) * 3.2);
  col += uLight * halo * (0.28 + 0.12 * uHover);

  // Stars, dimmer where the aurora is bright.
  float stars = points(p * 28.0, 0.12, 0.09, 1.1) + 0.6 * points(p * 52.0 + 11.0, 0.1, 0.1, 0.8);
  col += uLight * stars * (1.0 - 0.6 * ribbonA) * 0.8;

  // Motes of light drifting slowly upward.
  vec2 mp = p * 7.0 + vec2(sin(t * 3.0 + p.y * 2.0) * 0.3, -uTime * 0.12);
  col += uMote * points(mp, 0.08, 0.16, 0.6) * (0.5 + 0.25 * uHover);

  col *= 0.92 + 0.12 * uHover;
  gl_FragColor = vec4(col, 1.0);
}
`;

interface Card {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  theme: CardTheme;
  seed: number;
  hover: number;
  hoverTarget: number;
  visible: boolean;
}

function rgb(hex: string): [number, number, number] {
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

/**
 * Paint each card in its theme. A card names its pairing in data-combo and its class colour in
 * --cls. The theme's colours also go on the card as --fx-* properties for the rim and fallback.
 */
export function mountCardShaders(elements: Iterable<HTMLElement>) {
  const els = [...elements];
  const themes = els.map((el) =>
    themeFor(el.dataset.combo ?? "", el.style.getPropertyValue("--cls").trim() || "#ffffff"),
  );
  els.forEach((el, i) => {
    const th = themes[i];
    el.style.setProperty("--fx-deep", th.deep);
    el.style.setProperty("--fx-sky", th.sky);
    el.style.setProperty("--fx-a", th.aurora[0]);
    el.style.setProperty("--fx-b", th.aurora[1]);
    el.style.setProperty("--fx-light", th.light);
    el.style.setProperty("--fx-mote", th.mote);
  });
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
  const uRes = u("uRes"), uTime = u("uTime"), uHover = u("uHover"), uSeed = u("uSeed");
  const uColors = {
    deep: u("uDeep"), sky: u("uSky"), a: u("uAuroraA"), b: u("uAuroraB"), light: u("uLight"), mote: u("uMote"),
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  const cards: Card[] = [];
  els.forEach((el, i) => {
    const canvas = document.createElement("canvas");
    canvas.className = "combo-fx";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    el.prepend(canvas);
    el.classList.add("has-fx");
    const card: Card = { el, canvas, ctx, theme: themes[i], seed: i * 7.31, hover: 0, hoverTarget: 0, visible: true };
    const set = (on: boolean) => () => {
      card.hoverTarget = on ? 1 : 0;
      wake();
    };
    el.addEventListener("pointerenter", set(true));
    el.addEventListener("pointerleave", set(false));
    el.addEventListener("focus", set(true));
    el.addEventListener("blur", set(false));
    cards.push(card);
  });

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
    const th = c.theme;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uTime, time);
    gl.uniform1f(uHover, c.hover);
    gl.uniform1f(uSeed, c.seed);
    gl.uniform3fv(uColors.deep, rgb(th.deep));
    gl.uniform3fv(uColors.sky, rgb(th.sky));
    gl.uniform3fv(uColors.a, rgb(th.aurora[0]));
    gl.uniform3fv(uColors.b, rgb(th.aurora[1]));
    gl.uniform3fv(uColors.light, rgb(th.light));
    gl.uniform3fv(uColors.mote, rgb(th.mote));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // The viewport sits at the bottom-left of the shared canvas, which is its top-left in 2D terms.
    c.ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
  };

  let frame = 0;
  let lost = false;
  const start = performance.now();
  let last = start;

  const tick = (now: number) => {
    frame = 0;
    if (lost) return;
    const still = reduceMotion.matches;
    const time = still ? 6 : (now - start) / 1000;
    const dt = Math.min(now - last, 100);
    last = now;
    let easing = false;
    for (const c of cards) {
      if (!c.visible) continue;
      // Ease the hover over about 150ms, in step with the card's CSS transition.
      c.hover = still ? c.hoverTarget : c.hover + (c.hoverTarget - c.hover) * (1 - Math.exp(-dt / 40));
      if (Math.abs(c.hoverTarget - c.hover) < 0.002) c.hover = c.hoverTarget;
      else easing = true;
      size(c);
      draw(c, time);
    }
    if (!still || easing) wake();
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
