// The skies behind the home page's cards and the guide pages. Every race and class pairing has a theme
// (src/sky/themes.ts): a scene (src/sky/scenes.ts) and its colours. A pairing's card and its guide
// must always look like the same sky: change a scene or a theme there, never in one place only, and
// check both after.
import { MAIN, PRELUDE, VERT } from "./glsl";
import { SCENES, type SkyScene } from "./scenes";
import { THEMES, type SkyTheme } from "./themes";

export { THEMES, SCENES };
export type { SkyScene, SkyTheme };

/** A pairing's theme. One without its own gets an aurora lit in its class colour. */
export const themeFor = (key: string, classColor = "#ffffff"): SkyTheme =>
  THEMES[key] ?? {
    scene: "aurora",
    deep: "#05071a",
    sky: "#191a3a",
    accents: [classColor as `#${string}`, "#7f8cff"],
    light: "#e6e9ff",
    mote: "#ffd877",
  };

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
  if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
  // Say why, so a broken scene doesn't just fall back to the aurora unnoticed.
  if (!gl.isContextLost()) console.warn("Sky shader failed to compile:", gl.getShaderInfoLog(s));
  return null;
}

/** Build the sky on a WebGL context. Returns a function that draws one frame at the bottom-left, or null. */
export function createSky(gl: WebGLRenderingContext): ((f: SkyFrame) => void) | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  if (!vs) return null;

  // Every scene's program puts aPos at 0, so the one triangle buffer serves them all.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  type Program = { prog: WebGLProgram; loc: Record<string, WebGLUniformLocation | null> };
  const programs = new Map<SkyScene, Program | null>();

  // Each scene compiles the first time it is drawn.
  const programFor = (scene: SkyScene): Program | null => {
    if (programs.has(scene)) return programs.get(scene)!;
    const fs = compile(gl, gl.FRAGMENT_SHADER, PRELUDE + SCENES[scene] + MAIN);
    const prog = gl.createProgram();
    let out: Program | null = null;
    if (fs && prog) {
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, "aPos");
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const u = (name: string) => gl.getUniformLocation(prog, name);
        out = {
          prog,
          loc: {
            res: u("uRes"), time: u("uTime"), hover: u("uHover"), seed: u("uSeed"), zoom: u("uZoom"), scroll: u("uScroll"),
            deep: u("uDeep"), sky: u("uSky"), a: u("uAccentA"), b: u("uAccentB"), light: u("uLight"), mote: u("uMote"),
          },
        };
      }
    }
    programs.set(scene, out);
    return out;
  };

  // Fail up front if even the default scene won't build, so callers can fall back.
  if (!programFor("aurora")) return null;

  let current: WebGLProgram | null = null;
  return (f) => {
    const th = f.theme;
    const p = programFor(th.scene) ?? programFor("aurora")!;
    if (current !== p.prog) {
      gl.useProgram(p.prog);
      current = p.prog;
    }
    const { loc } = p;
    gl.viewport(0, 0, f.width, f.height);
    gl.uniform2f(loc.res, f.width, f.height);
    gl.uniform1f(loc.time, f.time);
    gl.uniform1f(loc.hover, f.hover ?? 0);
    gl.uniform1f(loc.seed, f.seed ?? 0);
    gl.uniform1f(loc.zoom, f.zoom ?? 1);
    gl.uniform1f(loc.scroll, f.scroll ?? 0);
    gl.uniform3fv(loc.deep, rgb(th.deep));
    gl.uniform3fv(loc.sky, rgb(th.sky));
    gl.uniform3fv(loc.a, rgb(th.accents[0]));
    gl.uniform3fv(loc.b, rgb(th.accents[1]));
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
  const theme = themeFor(themeKey);
  document.body.prepend(canvas);
  // The frosted panels over the sky take their tint from it.
  const root = document.documentElement;
  root.style.setProperty("--sky-deep", theme.deep);
  root.style.setProperty("--sky-light", theme.light);
  root.classList.add("has-sky");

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
