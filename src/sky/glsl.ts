// The GLSL every sky scene shares: the uniforms, noise helpers and the main() that calls a scene.
// A scene (src/sky/scenes.ts) defines one function, vec3 scene(vec2 uv, vec2 p, float t), and returns
// a colour. Positions are in units of the drawing's height, with (0, 0) at its centre, so a card and a
// full page show the same sky at their own size.

export const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const PRELUDE = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uHover;
uniform float uSeed;
uniform float uZoom;
uniform float uScroll;
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec3 uAccentA;
uniform vec3 uAccentB;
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

// Stars move with the page; this is where they sit.
vec2 starSpace(vec2 p) { return (p - vec2(0.0, uScroll)) * uZoom; }
`;

export const MAIN = `
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05 + uSeed;
  vec3 col = scene(uv, p, t);
  col *= 0.92 + 0.12 * uHover;
  // A hair of noise so slow gradients don't band.
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;
