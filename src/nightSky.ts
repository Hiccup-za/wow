// The night sky shader shared by the home page's live cards and the guide page's background:
// slow aurora ribbons over a night sky, a soft moonlight halo, faint twinkling stars and a few
// motes of light rising. Colours come from a theme per race and class pairing. A pairing's card
// and its guide must always look like the same sky: change the shader or a theme here, never in
// one place only, and check both after.

type Hex = `#${string}`;

/** The colours one sky is painted in: a night sky, two aurora ribbons, a soft light and drifting motes. */
export interface SkyTheme {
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
const THEMES: Record<string, SkyTheme> = {
  "nightelf-priest": {
    deep: "#05071a",
    sky: "#1c1850",
    aurora: ["#46d8c8", "#9b7bff"],
    light: "#dfe6ff",
    mote: "#ffd877",
  },
};

/** A pairing without its own theme gets a night sky lit in its class colour. */
export const themeFor = (key: string, classColor = "#ffffff"): SkyTheme =>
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

// Positions are in units of the drawing's height. uZoom packs more stars and motes into a tall
// drawing so they stay small; uScroll moves the stars and motes up with the page as it scrolls
// down. The aurora stays put, so a long page keeps as much of it on screen as a card shows.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uHover;
uniform float uSeed;
uniform float uZoom;
uniform float uScroll;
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
  vec2 pa = p;
  float warp = fbm(pa * 1.3 + vec2(t, -0.5 * t)) - 0.5;
  float band = pa.y * 2.2 + warp * 2.0 + sin(pa.x * 1.8 + t * 2.0) * 0.2;
  float sheen = 0.65 + 0.35 * fbm(vec2(pa.x * 5.0 + t * 1.5, pa.y * 1.2));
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
  vec2 ps = (p - vec2(0.0, uScroll)) * uZoom;
  float stars = points(ps * 28.0, 0.12, 0.09, 1.1) + 0.6 * points(ps * 52.0 + 11.0, 0.1, 0.1, 0.8);
  col += uLight * stars * (1.0 - 0.6 * ribbonA) * 0.8;

  // Motes of light drifting slowly upward.
  vec2 mp = ps * 7.0 + vec2(sin(t * 3.0 + p.y * 2.0) * 0.3, -uTime * 0.12);
  col += uMote * points(mp, 0.08, 0.16, 0.6) * (0.5 + 0.25 * uHover);

  col *= 0.92 + 0.12 * uHover;
  gl_FragColor = vec4(col, 1.0);
}
`;

export interface SkyFrame {
  width: number;
  height: number;
  time: number;
  theme: SkyTheme;
  hover?: number;
  seed?: number;
  zoom?: number;
  scroll?: number;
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

/** Build the sky program on a WebGL context. Returns a function that draws one frame at the bottom-left, or null. */
export function createSky(gl: WebGLRenderingContext): ((f: SkyFrame) => void) | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const loc = {
    res: u("uRes"), time: u("uTime"), hover: u("uHover"), seed: u("uSeed"), zoom: u("uZoom"), scroll: u("uScroll"),
    deep: u("uDeep"), sky: u("uSky"), a: u("uAuroraA"), b: u("uAuroraB"), light: u("uLight"), mote: u("uMote"),
  };

  return (f) => {
    const th = f.theme;
    gl.viewport(0, 0, f.width, f.height);
    gl.uniform2f(loc.res, f.width, f.height);
    gl.uniform1f(loc.time, f.time);
    gl.uniform1f(loc.hover, f.hover ?? 0);
    gl.uniform1f(loc.seed, f.seed ?? 0);
    gl.uniform1f(loc.zoom, f.zoom ?? 1);
    gl.uniform1f(loc.scroll, f.scroll ?? 0);
    gl.uniform3fv(loc.deep, rgb(th.deep));
    gl.uniform3fv(loc.sky, rgb(th.sky));
    gl.uniform3fv(loc.a, rgb(th.aurora[0]));
    gl.uniform3fv(loc.b, rgb(th.aurora[1]));
    gl.uniform3fv(loc.light, rgb(th.light));
    gl.uniform3fv(loc.mote, rgb(th.mote));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** Full-screen sky behind a page, in a fixed canvas. Calm: it redraws at most 30 times a second. */
export function mountSkyBackground(themeKey: string) {
  const canvas = document.createElement("canvas");
  canvas.className = "sky-bg";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return;
  const draw = createSky(gl);
  if (!draw) return;
  document.body.prepend(canvas);
  document.documentElement.classList.add("has-sky");

  const theme = themeFor(themeKey);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const start = performance.now();
  let frame = 0;
  let last = -Infinity;
  let lost = false;

  const render = (now: number) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    draw({
      width: w,
      height: h,
      time: reduceMotion.matches ? 6 : (now - start) / 1000,
      theme,
      seed: 3.7,
      // About the same star spacing as on a card, in screen terms.
      zoom: Math.max(1, window.innerHeight / 260),
      scroll: (window.scrollY / Math.max(1, window.innerHeight)) * 0.12,
    });
  };

  const tick = (now: number) => {
    frame = 0;
    if (lost || document.hidden) return;
    if (now - last >= 33) {
      last = now;
      render(now);
    }
    if (!reduceMotion.matches) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!frame && !lost) frame = requestAnimationFrame(tick);
  };
  const redraw = () => {
    last = -Infinity;
    wake();
  };

  window.addEventListener("resize", redraw);
  window.addEventListener("scroll", redraw, { passive: true });
  document.addEventListener("visibilitychange", wake);
  reduceMotion.addEventListener("change", redraw);
  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
    canvas.remove();
    document.documentElement.classList.remove("has-sky");
  });
  wake();
}
