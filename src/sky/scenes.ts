// Every sky scene, by name. Each is one GLSL function, scene(uv, p, t), that returns a colour for one
// pixel. They share src/sky/glsl.ts. A theme (src/sky/themes.ts) picks a scene and paints it in its
// six colours: deep, sky, accent A, accent B, light and mote; each scene's comment says what each
// colour does there.
//
// Pure shader work: noise, warps, cells and light. No drawn shapes and no big particles.

export type SkyScene =
  | "aurora"
  | "smoke"
  | "leylines"
  | "flame"
  | "storm"
  | "caustics"
  | "crystal"
  | "rays"
  | "nebula"
  | "vortex"
  | "magma"
  | "ink"
  | "clouds"
  | "wind"
  | "rings"
  | "veins"
  | "sand";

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

  // Spirit smoke: smooth noise warped through itself twice, so it folds and curls slowly like smoke.
  // Only its thick parts glow, in jade with ember on the crests, lit so the folds catch the light;
  // the thin parts fall away to night.
  smoke: `
float smokeAt(vec2 m) { return 0.5 + 0.5 * sfbm3(m); }

vec3 scene(vec2 uv, vec2 p, float t) {
  float T = uTime * 0.04;
  vec2 s = p * 0.8 * sceneScale() + vec2(uSeed * 0.37, -uScroll * 0.5);

  vec2 q = vec2(sfbm3(s + vec2(0.0, T)), sfbm3(s + vec2(5.2, 1.3) - T * 0.7));
  vec2 r = vec2(sfbm3(s + 1.8 * q + vec2(1.7, 9.2) + T * 0.5), sfbm3(s + 1.8 * q + vec2(8.3, 2.8) - T * 0.4));
  vec2 m = s + 1.9 * r;
  float f = smokeAt(m);

  float body = smoothstep(0.42, 0.8, f);
  float crest = smoothstep(-0.05, 0.55, r.x) * smoothstep(0.55, 0.85, f);

  // Night behind, a little lighter towards the top.
  vec3 col = mix(uDeep, mix(uDeep, uSky, 0.45), smoothstep(-0.6, 0.6, p.y));
  vec3 smoke = mix(uSky, uAccentB, smoothstep(0.2, 0.9, length(q)) * 0.9);
  smoke = mix(smoke, uAccentA * 1.15, crest * 0.9);

  // Light the folds: a normal from the smoke's slope, a soft diffuse and a silky highlight.
  float e = 0.05;
  vec2 g = vec2(smokeAt(m + vec2(e, 0.0)) - f, smokeAt(m + vec2(0.0, e)) - f) / e;
  vec3 n = normalize(vec3(-g, 1.4));
  vec3 L = normalize(vec3(-0.5, 0.6, 0.65));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 14.0);
  smoke *= 0.5 + 0.75 * diff;

  col = mix(col, smoke, body);
  col += mix(uLight, uAccentA, 0.3) * spec * body * (0.35 + 0.2 * uHover);
  // A breath of the hunter's green in the thin smoke at the edges.
  col += uMote * 0.1 * smoothstep(0.3, 0.5, f) * (1.0 - body);

  col *= 1.0 - 0.15 * dot(p, p);
  return col * (1.0 + 0.2 * uHover);
}
`,

  // Ley lines: the zero lines of three noise fields, warped by slow noise, glow as thin threads of
  // arcane light with a wide halo. Energy runs along them in waves. Behind, a dark warped nebula.
  leylines: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float T = uTime * 0.045;
  float lift = 1.0 + 0.35 * uHover;
  float aspect = uRes.x / uRes.y;
  vec2 s = p * 0.85 * sceneScale() + vec2(uSeed * 0.21, -uScroll * 0.6);

  // The nebula: violet in its bright folds, a trace of plague green in the deepest.
  vec2 wq = vec2(sfbm3(s * 0.7 + vec2(0.0, T * 0.5)), sfbm3(s * 0.7 + vec2(3.7, -T * 0.4)));
  float neb = 0.5 + 0.5 * sfbm3(s * 0.9 + 1.6 * wq);
  vec3 col = mix(uDeep, uSky, smoothstep(0.25, 0.85, neb));
  col += uAccentB * 0.22 * smoothstep(0.6, 0.95, neb);
  col += uAccentA * 0.07 * smoothstep(0.4, 0.1, neb) * (0.5 + 0.5 * wq.x);

  // Cold light from high on the right.
  col += uMote * 0.14 * exp(-length(p - vec2(0.45 * aspect, 0.42)) * 2.2);

  // The threads.
  vec2 w = s + 0.5 * wq + 0.12 * vec2(sfbm3(s * 1.7 - T), sfbm3(s * 1.7 + vec2(9.1, T)));
  float px = 1.0 / uRes.y;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float sc = 1.0 + fi * 0.45;
    vec2 wi = w * sc + vec2(fi * 17.3, T * (0.7 + 0.35 * fi));
    float d = abs(snoise(wi));
    float wd = 0.012 + 2.2 * px * sc;
    float core = exp(-d * d / (wd * wd));
    float halo = exp(-d * 10.0);
    float run = 0.25 + 0.75 * smoothstep(-0.3, 0.7, snoise(wi * 0.55 + vec2(T * 3.0, fi * 5.0)));
    vec3 c = i == 0 ? uMote : (i == 1 ? uAccentB : uLight);
    float weight = i == 2 ? 0.45 : 1.0;
    col += c * (core * 0.95 + halo * 0.22) * run * weight * lift / sc;
  }

  // Ease bright light so threads glow rather than clip.
  col = 1.0 - exp(-col * 1.25);
  return col;
}
`,

  // Fire: noise stretched upward and pushed up through time, bent by slower noise, burning hottest at
  // the bottom. Ramp: accent B (embers), accent A (flame), light (the hottest core).
  flame: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float T = uTime * 0.22;
  vec2 s = p * 1.6 * Z + vec2(uSeed * 0.31, 0.0);
  float y = p.y + 0.5;

  vec2 bend = vec2(sfbm3(s * 0.7 + vec2(0.0, -T * 0.6)), 0.0) * 0.9;
  float n = 0.5 + 0.5 * sfbm(vec2(s.x * 1.3, s.y * 0.75) + bend + vec2(0.0, -T * 1.4));
  float heat = clamp(n * 1.5 - y * 1.35 + 0.02, 0.0, 1.0);

  vec3 col = mix(uDeep, uSky, y * 0.7);
  // Heat haze rising above the flames.
  float haze = 0.5 + 0.5 * sfbm3(s * 0.9 + vec2(0.0, -T * 0.9) + bend);
  col += uAccentB * 0.14 * smoothstep(0.45, 0.85, haze) * smoothstep(0.0, 0.7, y);

  vec3 fire = mix(uAccentB, uAccentA, smoothstep(0.2, 0.6, heat));
  fire = mix(fire, uLight, smoothstep(0.65, 1.0, heat));
  col = mix(col, fire, smoothstep(0.05, 0.35, heat));
  col += uAccentA * 0.35 * smoothstep(0.0, 0.5, heat) * (1.0 - y);
  return col;
}
`,

  // A storm: rolling clouds with silver tops, electricity crawling inside them, and now and then a
  // bolt of lightning that lights the clouds around it.
  storm: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float aspect = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  float T = uTime * 0.04;
  vec2 s = p * 1.1 * Z + vec2(uSeed * 0.27, 0.0);

  vec2 w = vec2(sfbm3(s * 0.8 + vec2(T, 0.0)), sfbm3(s * 0.8 + vec2(3.1, -T)));
  vec2 m = s * 1.5 + 0.55 * w + vec2(T * 2.0, 0.0);
  float c = 0.5 + 0.5 * sfbm(m);
  // Light the cloud as a soft surface, from above.
  float e = 0.06;
  float cs = 0.5 + 0.5 * sfbm3(m);
  vec2 g = vec2(0.5 + 0.5 * sfbm3(m + vec2(e, 0.0)) - cs, 0.5 + 0.5 * sfbm3(m + vec2(0.0, e)) - cs) / e;
  vec3 n = normalize(vec3(-g, 1.1));
  float lit = clamp(dot(n, normalize(vec3(0.2, 0.75, 0.6))), 0.0, 1.0);
  vec3 col = mix(uDeep, uSky * 1.7, smoothstep(0.3, 0.8, c)) * (0.4 + 1.0 * lit);
  col += uLight * pow(lit, 5.0) * smoothstep(0.45, 0.8, c) * 0.35;

  // Electricity crawling through the thick cloud.
  float crawl = pow(1.0 - abs(snoise(m * 2.2 + vec2(0.0, T * 6.0))), 14.0);
  float surge = 0.5 + 0.5 * sin(uTime * 1.3 + m.x * 2.0);
  col += uAccentA * crawl * (0.45 + 0.45 * surge) * smoothstep(0.4, 0.8, c);
  col += uAccentB * 0.1 * (1.0 - smoothstep(-0.5, 0.2, p.y));

  // Lightning: some beats of a slow clock strike, each somewhere new.
  float cyc = uTime * 0.45 + uSeed * 0.37;
  float id = floor(cyc);
  float ph = fract(cyc);
  float flash = step(0.3, hash(vec2(id, 3.7))) * exp(-ph * 7.0) * (0.65 + 0.35 * sin(ph * 90.0));
  float x0 = (hash(vec2(id, 1.3)) - 0.5) * aspect * 0.9;
  float bottom = -0.1 - 0.4 * hash(vec2(id, 8.1));
  float jag = snoise(vec2(p.y * 4.0, id * 7.1)) * 0.09 + snoise(vec2(p.y * 16.0, id * 3.3)) * 0.025 + snoise(vec2(p.y * 45.0, id)) * 0.006;
  float d = abs(p.x - x0 - jag);
  float wd = 0.0025 + 1.2 * px;
  float bolt = (exp(-d * d / (wd * wd)) + exp(-d * 30.0) * 0.35) * smoothstep(bottom - 0.02, bottom + 0.06, p.y);
  col += uAccentA * bolt * flash * 1.4;
  col += mix(uAccentB, uAccentA, 0.5) * flash * 0.45 * c * exp(-abs(p.x - x0) * 1.8);
  return 1.0 - exp(-col * 1.2);
}
`,

  // Caustics: two nets of light from sunlit water above, swaying against each other, brightest where
  // they cross, with shafts of light coming down through the water.
  caustics: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float T = uTime * 0.05;
  vec2 s = p * 5.5 * Z + vec2(uSeed * 0.41, 0.0);
  s += 0.9 * vec2(sfbm3(s * 0.22 + vec2(T, 0.0)), sfbm3(s * 0.22 + vec2(4.2, -T)));
  s += 0.25 * vec2(sfbm3(s * 0.7 - T * 2.0), sfbm3(s * 0.7 + 9.0 + T * 2.0));
  float c1 = exp(-cells(s, 0.35).x * 24.0);
  float c2 = exp(-cells(s * 1.6 + vec2(3.7, 1.1), 0.5).x * 24.0);
  float c = c1 * 0.75 + c2 * 0.45 + c1 * c2 * 1.2;
  float y = p.y + 0.5;

  vec3 col = mix(uDeep, uSky, smoothstep(-0.1, 1.1, y));
  float slant = p.x - 0.3 * (p.y - 0.5);
  float shafts = smoothstep(0.1, 0.9, 0.5 + 0.5 * sfbm3(vec2(slant * 3.0 + T * 0.8, T * 0.3)));
  col += uAccentB * shafts * 0.2 * y;

  float depth = 0.45 + 0.55 * y;
  col += mix(uAccentB, uAccentA, c1) * c * 0.9 * depth;
  col += uLight * pow(c1 * c2, 1.5) * 0.8 * depth;
  return 1.0 - exp(-col * 1.3);
}
`,

  // Frost: ferns of ice creeping in from the edges over dark glass, the middle left clear. Fine ridges
  // catch the light in accent A, a haze of frost in accent B, and the brightest crystals glint.
  crystal: `
float frostAt(vec2 x) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    float n = 1.0 - abs(snoise(x));
    v += a * n * n * n;
    x = m * x * 2.2 + 3.7;
    a *= 0.55;
  }
  return v;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float aspect = uRes.x / uRes.y;
  vec2 s = p * 1.7 * Z + vec2(uSeed * 0.53, 0.0);
  s += 0.25 * vec2(sfbm3(s * 0.5), sfbm3(s * 0.5 + 7.0));
  float fr = frostAt(s);
  // Frost grows inward from the edges, its front wandering with the noise and creeping slowly.
  float e = length(p / vec2(0.5 * aspect, 0.5));
  float front = e + 0.35 * sfbm3(s * 0.7 + 2.0) + 0.06 * sin(uTime * 0.15);
  float dens = smoothstep(0.45, 1.25, front);

  vec3 col = mix(uDeep, uSky, 0.35 + 0.35 * smoothstep(0.0, 1.4, e));
  col += uAccentB * dens * 0.22 * (0.6 + 0.4 * fr);
  col += uAccentA * pow(fr, 3.0) * dens * 1.5;
  float shimmer = 0.5 + 0.5 * sin(uTime * 0.8 + fr * 24.0 + s.x * 3.0);
  col += uLight * pow(fr, 7.0) * dens * (0.6 + 1.4 * shimmer);
  // A cold glow in the clear middle.
  col += uAccentB * exp(-e * 2.2) * 0.12;
  return 1.0 - exp(-col * 1.25);
}
`,

  // Holy light: shafts of light fanning down from a source above the top edge, through slow haze
  // that the light catches.
  rays: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float aspect = uRes.x / uRes.y;
  float T = uTime * 0.03;
  vec2 d = p - vec2(-0.25 * aspect, 0.85);
  float r = length(d);
  float ang = atan(d.x, -d.y);
  float sh1 = 0.5 + 0.5 * sfbm3(vec2(ang * 7.0, T + uSeed));
  float sh2 = 0.5 + 0.5 * snoise(vec2(ang * 19.0, T * 1.7 + uSeed * 2.0));
  float shafts = smoothstep(0.45, 0.8, sh1) * (0.6 + 0.4 * sh2);
  float y = p.y + 0.5;

  vec3 col = mix(uDeep, uSky, smoothstep(-0.2, 1.0, y));
  float haze = 0.5 + 0.5 * sfbm(p * 2.0 * Z + vec2(T * 2.0, T * 0.5) + uSeed);
  float fall = exp(-r * 0.9);
  col += uAccentA * shafts * fall * (0.35 + 0.5 * haze) * 0.8;
  col += uAccentB * smoothstep(0.5, 0.9, haze) * 0.14 * (1.0 - y * 0.5);
  col += uLight * exp(-r * 2.6) * 0.55;
  return 1.0 - exp(-col * 1.25);
}
`,

  // A nebula: two clouds of glowing gas warped through each other, cut by dark lanes of dust, with
  // bright cores where they meet and fine stars behind.
  nebula: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float T = uTime * 0.02;
  vec2 s = p * 1.3 * Z + vec2(uSeed * 0.33, -uScroll * 0.4);
  vec2 q = vec2(sfbm3(s + vec2(T, 0.0)), sfbm3(s + vec2(5.2, 1.3) - T));
  float g1 = 0.5 + 0.5 * sfbm(s * 1.2 + 1.5 * q);
  float g2 = 0.5 + 0.5 * sfbm(s * 1.7 - 1.2 * q + vec2(3.3, 7.1));
  float dust = smoothstep(0.45, 0.75, 0.5 + 0.5 * sfbm(s * 2.2 + q * 0.8 + 9.0));

  vec3 col = uDeep + uSky * 0.35 * g1;
  col += uAccentA * pow(g1, 3.0) * 1.4;
  col += uAccentB * pow(g2, 3.0) * 1.3;
  col *= 1.0 - 0.75 * dust;
  col += uLight * pow(g1 * g2, 6.0) * 2.0;

  vec2 ps = starSpace(p);
  float stars = points(ps * 28.0, 0.14, 0.09, 1.3) + 0.6 * points(ps * 52.0 + 7.0, 0.12, 0.1, 0.9);
  col += uLight * stars * 0.9 * (1.0 - 0.5 * dust);
  return 1.0 - exp(-col * 1.4);
}
`,

  // A vortex: gas spiralling into a glowing heart, the inner turns faster. No hard edges: the heart
  // fades out into the swirl.
  vortex: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float aspect = uRes.x / uRes.y;
  float T = uTime * 0.05;
  vec2 d = p - vec2(0.28 * aspect, 0.06);
  float r = length(d);
  float swirl = 2.2 / (r + 0.15) - T * 3.0;
  vec2 sw = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * d;
  float gas = 0.5 + 0.5 * sfbm(sw * 3.2 * Z + uSeed);
  float gas2 = 0.5 + 0.5 * sfbm3(sw * 6.0 * Z - uSeed);

  vec3 col = mix(uDeep, uSky, smoothstep(0.2, 0.8, gas) * 0.6);
  col += uAccentB * pow(gas, 2.0) * exp(-r * 1.6) * 1.3;
  col += uAccentA * pow(gas2 * gas, 2.5) * exp(-r * 3.0) * 2.4;
  col += uAccentA * exp(-r * 7.0) * 0.5 * (0.7 + 0.3 * gas2);
  col += uLight * exp(-r * 16.0) * 0.5;
  return 1.0 - exp(-col * 1.3);
}
`,

  // Magma: plates of dark crust with molten light in the cracks between them. Heat wanders under the
  // crust, so the cracks flare and cool in turn.
  magma: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float T = uTime * 0.06;
  vec2 s = p * 3.0 * Z + vec2(uSeed * 0.47, 0.0);
  s += 0.25 * vec2(sfbm3(s * 0.4 + T * 0.3), sfbm3(s * 0.4 + 5.0 - T * 0.3));
  vec3 v = cells(s, 0.05);
  float heat = smoothstep(0.25, 0.85, 0.5 + 0.5 * sfbm3(s * 0.35 + vec2(T, -T * 0.6)));
  float pulse = 0.8 + 0.2 * sin(uTime * 0.8 + v.y * 6.28);
  float e = v.x;
  float crack = exp(-e * (18.0 - 10.0 * heat)) * heat * pulse;

  float rock = 0.5 + 0.5 * sfbm(s * 2.5 + v.y * 5.0);
  vec3 col = mix(uDeep, uSky, rock * 0.6) * (0.6 + 0.4 * smoothstep(0.0, 0.4, e));
  col += uAccentB * exp(-e * 5.0) * heat * 0.35;
  vec3 lava = mix(uAccentB, uAccentA, smoothstep(0.2, 0.7, crack));
  lava = mix(lava, uLight, smoothstep(0.75, 1.0, crack));
  col += lava * crack * 1.3;
  return 1.0 - exp(-col * 1.3);
}
`,

  // Ink: plumes of dark ink curling through lighter murk. Where ink meets murk the edge catches the
  // light in accent A, a second fainter edge in accent B, so the plumes look cut from silk.
  ink: `
float inkAt(vec2 x, vec2 r) { return 0.5 + 0.5 * sfbm3(x + 1.4 * r); }

vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float px = 1.0 / uRes.y;
  float T = uTime * 0.03;
  vec2 s = p * 0.75 * Z + vec2(uSeed * 0.29, -uScroll * 0.4);
  vec2 q = vec2(sfbm3(s + vec2(0.0, T)), sfbm3(s + vec2(5.2, 1.3) - T));
  vec2 r = vec2(sfbm3(s + 1.1 * q + vec2(1.7, 9.2) + T * 0.5), sfbm3(s + 1.1 * q + vec2(8.3, 2.8)));
  float f = inkAt(s, r);

  // Edges a constant width on screen, however steep the ink is there.
  float e = 0.01;
  float slope = max(length(vec2(inkAt(s + vec2(e, 0.0), r) - f, inkAt(s + vec2(0.0, e), r) - f) / e), 0.05);
  float wd = 2.0 * px * 0.75 * Z;
  float edgeA = exp(-pow((f - 0.5) / slope / wd, 2.0));
  float edgeB = exp(-pow((f - 0.62) / slope / (wd * 0.8), 2.0));
  float glowA = exp(-abs(f - 0.5) / slope / (wd * 14.0));

  vec3 col = mix(uSky, uDeep, smoothstep(0.42, 0.58, f));
  col = mix(col, uDeep * 0.6, smoothstep(0.6, 0.8, f));
  col += uAccentA * (edgeA * 0.75 + glowA * 0.18);
  col += uAccentB * edgeB * 0.4;
  col += uLight * edgeA * smoothstep(0.3, 0.8, 0.5 + 0.5 * q.x) * 0.25;
  col *= 1.0 - 0.15 * dot(p, p);
  return col;
}
`,

  // Clouds: two decks of cloud drifting past a low sun, each lit from the sun's side, with a soft
  // silver edge where they thin out.
  clouds: `
float cloudAt(vec2 x) { return smoothstep(0.42, 0.78, 0.5 + 0.5 * sfbm(x)); }

vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float aspect = uRes.x / uRes.y;
  float T = uTime * 0.012;
  float y = p.y + 0.5;
  vec2 sun = vec2(0.3 * aspect, 0.12);
  float sd = length(p - sun);

  vec3 col = mix(uSky, uDeep, smoothstep(0.0, 1.0, y));
  col += uAccentA * exp(-sd * 2.2) * 0.6 + uLight * exp(-sd * 9.0) * 0.6;

  vec2 toSun = normalize(sun - p + vec2(0.0001)) * 0.06;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float sc = (1.6 - fi * 0.7) * Z;
    vec2 stretch = vec2(sc, sc * 2.2);
    vec2 x = p * stretch + vec2(T * (1.0 + fi * 1.8) + uSeed + fi * 11.0, 0.0);
    float d = cloudAt(x);
    float dl = cloudAt(x + toSun * stretch);
    float lit = clamp(0.55 + (d - dl) * 3.0, 0.0, 1.0);
    vec3 cc = mix(uAccentB, uLight, lit);
    cc += uAccentA * exp(-sd * 2.5) * 0.5 * lit;
    cc += uLight * d * (1.0 - d) * 1.6 * lit * 0.4;
    float band = i == 0 ? smoothstep(0.9, 0.55, y) * smoothstep(0.15, 0.4, y) : smoothstep(0.55, 0.2, y);
    col = mix(col, cc, d * band);
  }
  return col;
}
`,

  // Wind: fine streaks combed along a slowly turning wind, brighter in the gusts, like grass or
  // snow or high air moving.
  wind: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float T = uTime * 0.05;
  vec2 s = p * 1.2 * Z;
  vec2 seed = vec2(uSeed * 0.23, uSeed * 0.11);
  float a = sfbm3(s * 0.6 + seed + vec2(T * 0.5, 0.0)) * 2.2 + 0.3;
  vec2 dir = vec2(cos(a), sin(a));
  vec2 x = vec2(dot(s, dir), dot(s, vec2(-dir.y, dir.x)));
  float streak = 0.5 + 0.5 * snoise(vec2(x.x * 1.2 - uTime * 0.25, x.y * 22.0) + seed);
  float streak2 = 0.5 + 0.5 * snoise(vec2(x.x * 2.0 - uTime * 0.4, x.y * 45.0 + 3.0) + seed);
  float gust = smoothstep(0.35, 0.8, 0.5 + 0.5 * sfbm3(s * 0.8 + seed + vec2(-uTime * 0.06, 0.0)));
  float y = p.y + 0.5;

  vec3 col = mix(uDeep, uSky, smoothstep(0.0, 1.0, y) * 0.9 + 0.1 * gust);
  float st = pow(streak, 4.0) * 0.8 + pow(streak2, 6.0) * 0.5;
  col += mix(uAccentB, uAccentA, gust) * st * (0.25 + 0.75 * gust) * 0.7;
  col += uLight * pow(streak2 * streak, 8.0) * gust * 0.8;
  return 1.0 - exp(-col * 1.2);
}
`,

  // Interference: ripples from four wandering sources crossing each other, drawn as fine glowing
  // contour lines of the combined wave: where it cancels (accent B) and at half height (accent A), so
  // the field becomes a slowly shifting moiré.
  rings: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float aspect = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  float T = uTime * 0.12;
  float k = 60.0 * Z;
  float v = 0.0;
  vec2 gv = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(T * (0.6 + 0.13 * fi) + fi * 2.1 + uSeed) * 0.45 * aspect, cos(T * (0.5 + 0.11 * fi) + fi * 1.3 + uSeed) * 0.4);
    vec2 d = p - c;
    float r = max(length(d), 0.0001);
    float ph = r * k - uTime * 1.2;
    v += sin(ph);
    gv += cos(ph) * k * d / r;
  }
  v *= 0.25;
  gv *= 0.25;
  // Distance to each contour in screen units, so lines stay fine wherever the wave is steep.
  float slope = max(length(gv), 1.0);
  float wd = 1.4 * px;
  float zero = exp(-pow(v / slope / wd, 2.0));
  float half1 = exp(-pow((abs(v) - 0.5) / slope / wd, 2.0));
  float glow = exp(-abs(v) / slope / (wd * 10.0));

  vec3 col = uDeep + uSky * (0.45 + 0.25 * v);
  col += uAccentB * (zero * 0.9 + glow * 0.25);
  col += uAccentA * half1 * 0.7 * step(0.0, v);
  col += mix(uAccentA, uAccentB, 0.5) * half1 * 0.45 * step(v, 0.0);
  col += uLight * zero * half1 * 0.6;
  col *= 1.0 - 0.2 * dot(p, p);
  return 1.0 - exp(-col * 1.3);
}
`,

  // Veins: a branching network of ridges with light pulsing outward through it like a heartbeat.
  veins: `
float ridged(vec2 x) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(snoise(x));
    v += a * n * n;
    x = m * x * 2.1 + 3.1;
    a *= 0.5;
  }
  return v;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  float T = uTime * 0.04;
  vec2 s = p * 1.4 * Z + vec2(uSeed * 0.37, 0.0);
  s += 0.3 * vec2(sfbm3(s * 0.7 + T), sfbm3(s * 0.7 - T + 5.0));
  float rv = ridged(s * 1.3);
  float vein = pow(clamp(rv / 0.9, 0.0, 1.0), 4.0);
  float beat = pow(0.5 + 0.5 * sin(length(p) * 9.0 - uTime * 2.2), 3.0);

  vec3 col = mix(uDeep, uSky, smoothstep(0.3, 0.7, rv) * 0.5);
  col += uAccentB * vein * (0.7 + 0.6 * beat);
  col += uAccentA * pow(vein, 2.0) * (0.6 + 1.0 * beat);
  col += uLight * pow(vein, 6.0) * beat * 0.6;
  return 1.0 - exp(-col * 1.3);
}
`,

  // Dunes: sharp-crested dunes with wind ripples across them, lit by a low sun from the left. Shadow
  // in accent B, sunlit sand in accent A, haze toward the top in sky.
  sand: `
float duneAt(vec2 x) {
  float n = snoise(x * vec2(0.7, 1.6));
  float big = 1.0 - sqrt(n * n + 0.04);
  float d = big * big + sfbm3(x * 1.3 + 4.0) * 0.3;
  return d * 0.5 + 0.012 * sin(x.y * 55.0 + x.x * 12.0 + d * 14.0);
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float Z = sceneScale();
  vec2 s = p * 1.1 * Z + vec2(uSeed * 0.21, 0.0) + vec2(uTime * 0.004, 0.0);
  float h = duneAt(s);
  float e = 0.004;
  vec2 g = vec2(duneAt(s + vec2(e, 0.0)) - h, duneAt(s + vec2(0.0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * 0.6, 1.0));
  vec3 L = normalize(vec3(-0.85, 0.3, 0.38));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 24.0);
  float y = p.y + 0.5;

  vec3 col = mix(uDeep, uAccentB, smoothstep(0.05, 0.5, diff));
  col = mix(col, uAccentA, smoothstep(0.45, 0.95, diff));
  col += uLight * spec * 0.3;
  // Sand lifting off the crests in the wind.
  float lift = smoothstep(0.55, 0.9, h * 1.6) * (0.5 + 0.5 * sfbm3(vec2(s.x * 2.0 - uTime * 0.2, s.y * 6.0)));
  col += uAccentA * lift * 0.15;
  col = mix(col, uSky, smoothstep(0.55, 1.05, y) * 0.6);
  col *= 1.0 - 0.15 * dot(p, p);
  return col;
}
`,
};
