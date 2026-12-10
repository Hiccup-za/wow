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

// 2D simplex noise (Ashima Arts, MIT), smoother than the value noise above. Range about -1 to 1.
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 pr = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(pr * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// Simplex fbm, smooth (three octaves) and detailed (five). Range about -1 to 1.
float sfbm3(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) { v += a * snoise(p); p = r * p * 1.9 + 1.7; a *= 0.45; }
  return v;
}
float sfbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * snoise(p); p = r * p * 2.02 + 1.7; a *= 0.5; }
  return v;
}

// Cellular noise with exact borders. x: distance to the nearest border between cells, y: a hash of
// the nearest cell, z: distance to its point. The points sway at the given speed (0 holds them still).
vec3 cells(vec2 x, float speed) {
  vec2 n = floor(x), f = fract(x);
  vec2 mg = vec2(0.0), mr = vec2(0.0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 h = vec2(hash(n + g), hash(n + g + 17.3));
      vec2 r = g + 0.5 + 0.42 * sin(uTime * speed + 6.2831 * h) - f;
      float d = dot(r, r);
      if (d < md) { md = d; mr = r; mg = g; }
    }
  }
  float ed = 8.0;
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 h = vec2(hash(n + g), hash(n + g + 17.3));
      vec2 r = g + 0.5 + 0.42 * sin(uTime * speed + 6.2831 * h) - f;
      if (dot(mr - r, mr - r) > 0.00001) ed = min(ed, dot(0.5 * (mr + r), normalize(r - mr)));
    }
  }
  return vec3(ed, hash(n + mg + 5.1), sqrt(md));
}

// How far a scene is zoomed out. A card (uZoom 1) is a close view; a full page (uZoom about 3 and
// up) sees about twice as much of the same sky, so neither looks crowded.
float sceneScale() { return clamp(0.35 + 0.18 * uZoom, 0.55, 1.0); }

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
