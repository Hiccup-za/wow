// The sky scenes, by name. Each is one GLSL function, scene(uv, p, t), that returns a colour for one
// pixel, built on src/sky/glsl.ts. A theme (src/sky/themes.ts) picks a scene and paints it in its six
// colours: deep, sky, accent A, accent B, light and mote.

export type SkyScene = "aurora";

export const SCENES: Record<SkyScene, string> = {
  // Aurora: two ribbons of aurora (accents A and B) over a night sky, a soft moonlight halo from the
  // top right, twinkling stars and motes of light drifting slowly upward.
  aurora: `
vec3 scene(vec2 uv, vec2 p, float t) {
  vec3 col = mix(uDeep, uSky, smoothstep(0.0, 1.1, uv.y));

  // Two aurora ribbons, bent by slow noise.
  float warp = fbm(p * 1.3 + vec2(t, -0.5 * t)) - 0.5;
  float band = p.y * 2.2 + warp * 2.0 + sin(p.x * 1.8 + t * 2.0) * 0.2;
  float sheen = 0.65 + 0.35 * fbm(vec2(p.x * 5.0 + t * 1.5, p.y * 1.2));
  float ribbonA = exp(-pow(band - 0.35, 2.0) * 5.0);
  float ribbonB = exp(-pow(band + 0.45, 2.0) * 4.0);
  float lift = 1.0 + 0.25 * uHover;
  col += uAccentA * ribbonA * sheen * 0.5 * lift;
  col += uAccentB * ribbonB * sheen * 0.45 * lift;

  // Moonlight from the top right.
  vec2 moon = vec2(0.55 * uRes.x / uRes.y, 0.55);
  float halo = exp(-length(p - moon) * 3.2);
  col += uLight * halo * (0.28 + 0.12 * uHover);

  // Stars, dimmer where the aurora is bright.
  vec2 ps = starSpace(p);
  float stars = points(ps * 28.0, 0.12, 0.09, 1.1) + 0.6 * points(ps * 52.0 + 11.0, 0.1, 0.1, 0.8);
  col += uLight * stars * (1.0 - 0.6 * ribbonA) * 0.8;

  // Motes of light drifting slowly upward.
  vec2 mp = ps * 7.0 + vec2(sin(t * 3.0 + p.y * 2.0) * 0.3, -uTime * 0.12);
  col += uMote * points(mp, 0.08, 0.16, 0.6) * (0.5 + 0.25 * uHover);
  return col;
}
`,
};
