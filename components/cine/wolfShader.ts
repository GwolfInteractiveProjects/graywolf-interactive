/**
 * 2.5D relight shader for the hero wolf.
 * Inputs: grey metal albedo + depth map. The camera is simulated: it starts far away and
 * slowly closes in with real perspective (near parts swell first), focus and metal detail
 * sharpening as it arrives. The body condenses out of smoke, lightning lights it for an
 * instant, and teal / red rims relight the steel. Everything coloured (eyes, short flames,
 * rims, smoke, dust, lightning) is generated here so the art stays neutral grey.
 */
export const wolfVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const wolfFragment = /* glsl */ `
precision highp float;

uniform sampler2D uAlbedo;
uniform sampler2D uDepth;
uniform vec2 uRes;
uniform float uImgAspect;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScale;
uniform float uYOffset;

uniform float uZoom;     // ZMIN = far away and small, 1 = full bust
uniform float uReveal;   // 0..1 front-to-back body reveal
uniform float uEyes;
uniform float uFire;
uniform float uRimL;
uniform float uRimR;
uniform float uAmbient;
uniform float uSpec;
uniform float uSweep;
uniform float uExit;
uniform float uFade;
uniform float uSmoke;    // 0..1 smoke rising in once the wolf has settled     // 0..1 darkness, already eased on the CPU

uniform vec2 uEyeL;
uniform vec2 uEyeR;

uniform float uBoltStart;  // shader time of the last strike
uniform float uBoltSeed;
uniform float uBoltX;      // screen x of the strike (units of viewport height)
uniform float uBoltSide;   // -1 left (blue), +1 right (red)

varying vec2 vUv;

const vec3 TEAL = vec3(0.098, 0.827, 0.878);
const vec3 EMBER = vec3(1.0, 0.13, 0.19);
const vec3 HOT = vec3(1.0, 0.72, 0.52);
const float ZMIN = 0.5;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.07 + vec2(3.1, 1.3);
    a *= 0.5;
  }
  return v;
}

float depthAt(vec2 uv) { return texture2D(uDepth, uv).r; }
float lumAt(vec2 uv) { return dot(texture2D(uAlbedo, uv).rgb, vec3(0.333)); }

/* A short tongue of fire licking up from an eye. q: eye-relative, y up. side: -1 left, +1 right */
float flame(vec2 q, float side, float t, float amount) {
  if (amount <= 0.001) return 0.0;
  float h = q.y;
  if (h < -0.06 || h > 0.42 || abs(q.x) > 0.4) return 0.0;
  float hn = max(h, 0.0);
  float bend = side * (0.18 * hn * hn + 0.03 * hn * sin(t * 2.1 + hn * 6.0));
  vec2 wq = vec2(q.x * 4.0 - side * t * 0.3, hn * 3.2 - t * 3.4);
  float n = fbm(wq + 0.5 * vec2(fbm(wq * 1.3 + t * 0.5), fbm(wq * 1.1 - t * 0.4)));
  float x = q.x - bend + (n - 0.5) * 0.12 * (0.3 + hn * 2.0);
  float width = 0.03 + 0.07 * hn * (1.0 - hn / 0.45);
  float body = smoothstep(width, width * 0.1, abs(x));
  float topH = amount * 0.3;
  float fade = 1.0 - smoothstep(topH * 0.25, topH, hn);
  float base = smoothstep(-0.06, 0.04, h);
  float flick = smoothstep(0.25, 0.8, n + 0.5 - hn * 1.4);
  return body * fade * base * flick;
}

/* Flash envelope of a strike: a hard first stroke, a dip, a return stroke, a tail. */
float boltEnvelope(float bt, float seed) {
  if (bt < 0.0 || bt > 1.1) return 0.0;
  float a = smoothstep(0.0, 0.015, bt) * exp(-bt * 9.0);
  float b = step(0.13, bt) * exp(-(bt - 0.13) * 7.0) * 0.95;
  float c = step(0.32 + fract(seed * 7.1) * 0.12, bt) * exp(-(bt - 0.32) * 5.0) * 0.55;
  float flick = 0.75 + 0.25 * step(0.5, fract(bt * 31.0 + seed));
  return max(max(a, b), c) * flick;
}

float boltPath(float y, float x0, float seed) {
  return x0
    + (fbm(vec2(y * 2.6, seed)) - 0.5) * 0.32
    + (noise(vec2(y * 26.0, seed * 3.1)) - 0.5) * 0.05
    + (noise(vec2(y * 95.0, seed * 1.7)) - 0.5) * 0.012;
}

/* A forked bolt drawn in screen space, from above the frame down to a random end. */
vec2 lightning(vec2 p, float x0, float seed, float side) {
  float endY = -0.05 - fract(seed * 1.37) * 0.32;
  if (p.y < endY - 0.04) return vec2(0.0);
  float path = boltPath(p.y, x0, seed);
  float dist = abs(p.x - path);
  float tip = smoothstep(endY - 0.03, endY + 0.12, p.y);
  float core = exp(-dist * 900.0) * 1.5 * tip;
  float glow = (exp(-dist * 120.0) * 0.9 + exp(-dist * 22.0) * 0.32) * tip;

  // one fork splitting off toward a random side
  float yb = 0.32 - fract(seed * 0.53) * 0.3;
  float dir = (fract(seed * 2.9) > 0.5 ? 1.0 : -1.0);
  float fy = yb - p.y;
  float fcore = 0.0;
  float fglow = 0.0;
  if (fy > 0.0 && fy < 0.3) {
    float fx = boltPath(yb, x0, seed) + fy * 0.55 * dir + (noise(vec2(p.y * 34.0, seed + 9.0)) - 0.5) * 0.035;
    float fd = abs(p.x - fx);
    float ff = 1.0 - fy / 0.3;
    fcore = exp(-fd * 1100.0) * 1.1 * ff;
    fglow = exp(-fd * 150.0) * 0.5 * ff;
  }
  return vec2(core + fcore, glow + fglow);
}

/* Emitter for dust: the band of the silhouette currently being eaten by the crumble front. */
float wolfEdge(vec2 uv, float crumble) {
  float inside = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x) * step(0.0, uv.y) * smoothstep(1.0, 0.9, uv.y);
  float d = texture2D(uDepth, uv).r * inside;
  float l = lumAt(uv) * inside;
  float ef = 1.0 - d;
  float thr = 1.0 - crumble;
  float band = smoothstep(thr - 0.16, thr - 0.02, ef) * (1.0 - smoothstep(thr - 0.02, thr + 0.04, ef));
  return band * smoothstep(0.04, 0.1, d) * (0.35 + l * 1.4);
}

/* Fine dust peeling off the wolf's outer layer, drifting outward and up.
   Backward advection: each pixel asks whether a grain left the emitter one drift ago. */
float dustField(vec2 p, float t, vec2 F, vec2 A, vec2 scaleV, float zoom, float crumble, float burst) {
  float acc = 0.0;
  if (abs(p.x - A.x) > 0.75 + burst * 0.3) return 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float ph = fract(t * (0.1 + burst * 0.12) + fi * 0.25);
    vec2 away = normalize(vec2(p.x - A.x, 0.35));
    vec2 drift = (away * (0.11 + burst * 0.15) + vec2(0.0, 0.09)) * ph;
    drift += vec2(noise(p * 3.0 + fi + t * 0.2) - 0.5, noise(p * 3.0 + fi * 2.3 - t * 0.2) - 0.5) * 0.07 * ph;
    vec2 p0 = p - drift;
    vec2 uv0 = F + (p0 - A) / (scaleV * zoom);
    float e = wolfEdge(uv0, crumble);
    if (e < 0.001) continue;
    vec2 g = p0 * 300.0 + fi * 17.0;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = hash21(id + fi * 3.1);
    float alive = step(0.87 - burst * 0.08, h);
    float size = 0.18 + 0.22 * fract(h * 13.7);
    vec2 off = vec2(fract(h * 7.31), fract(h * 3.77)) - 0.5;
    float grain = smoothstep(size, size * 0.15, length(f - off * 0.55)) * (0.45 + 0.55 * fract(h * 5.3));
    float life = sin(ph * 3.14159) * pow(1.0 - ph, 1.6);
    acc += e * (1.0 + burst * 0.8) * alive * grain * life;
  }
  return acc;
}

void main() {
  float t = uTime;
  vec2 frag = vUv * uRes;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;             // y in [-0.5, 0.5]

  // ---- camera: from far away, a slow dolly-in to the bust ----
  float s = uScale * (1.0 + 0.12 * uExit);
  vec2 scaleV = vec2(uImgAspect * s, s);
  vec2 F = 0.5 * (uEyeL + uEyeR) + vec2(0.0, -0.02);  // focus: between the eyes
  // far = 1 at the start of the approach, 0 once the camera has arrived
  float far = clamp((1.0 - uZoom) / (1.0 - ZMIN), 0.0, 1.0);
  float detail = 1.0 - far;
  vec2 S = (F - 0.5) * scaleV + vec2(0.0, uYOffset);
  vec2 A = mix(S, vec2(0.0, 0.06), far);
  vec2 rel = (p - A) / (scaleV * uZoom);

  // perspective: near layers grow more than far ones; strongest when the camera is close
  // dolly-in: depth separation grows as the camera closes in, near parts swell first
  float persp = 0.12 + 0.38 * detail;
  vec2 drift = vec2(sin(t * 0.21), cos(t * 0.17)) * 0.006;
  vec2 par = uMouse * 0.032 + drift;
  vec2 uv = F + rel;
  for (int i = 0; i < 3; i++) {
    float dd = depthAt(uv);
    uv = F + rel / (1.0 + persp * (dd - 0.55)) - par * (dd - 0.45);
  }

  // frame the wolf: wider side fades, and a soft halo that lets shoulders and chest sink into
  // the dark — strongest in the distance, where the cut edges of the art would otherwise show
  float sideFade = 0.14 + far * 0.12;
  float inside = smoothstep(0.0, sideFade, uv.x) * smoothstep(1.0, 1.0 - sideFade, uv.x) * step(0.0, uv.y) * smoothstep(1.0, 0.9, uv.y);
  vec2 fh = (uv - vec2(0.5, 0.62)) * vec2(1.05, uv.y < 0.62 ? 1.5 : 1.15);  // stretched below: the chest sinks first
  float frameHalo = smoothstep(0.98, 0.3, length(fh));
  inside *= mix(1.0, frameHalo, 0.2 + 0.8 * far);
  // out of focus in the distance, sharpening as it comes closer
  float blurBias = far * 1.6;
  vec3 alb = texture2D(uAlbedo, uv, blurBias).rgb * inside;
  float lum = dot(alb, vec3(0.333));
  float d = depthAt(uv) * inside;

  // ---- normals: broad form from depth, fine metal relief from albedo ----
  vec2 e = vec2(2.0 / 1216.0, 2.0 / 1294.0);
  float dx = depthAt(uv + vec2(e.x, 0.0)) - depthAt(uv - vec2(e.x, 0.0));
  float dy = depthAt(uv + vec2(0.0, e.y)) - depthAt(uv - vec2(0.0, e.y));
  float lx = lumAt(uv + vec2(e.x, 0.0)) - lumAt(uv - vec2(e.x, 0.0));
  float ly = lumAt(uv + vec2(0.0, e.y)) - lumAt(uv - vec2(0.0, e.y));
  float relief = 1.6 * detail * detail;
  float form = 5.0 + 7.0 * detail;  // soft form while blurred, full relief up close
  vec3 N = normalize(vec3(-dx * form - lx * relief, -dy * form - ly * relief, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);

  // ambient occlusion from the depth neighbourhood: recesses sink into shadow
  float r = 0.035;
  float around = 0.25 * (depthAt(uv + vec2(r, 0.0)) + depthAt(uv - vec2(r, 0.0)) + depthAt(uv + vec2(0.0, r)) + depthAt(uv - vec2(0.0, r)));
  float ao = clamp(1.0 - (around - d) * 3.2, 0.35, 1.0);
  // depth falloff: far planes lose light, sells volume
  float atten = mix(0.45, 1.0, smoothstep(0.15, 0.85, d));

  // ---- reveal: the wolf condenses out of drifting smoke, nearer parts slightly first ----
  float smoke;
  if (uReveal < 0.999) {
    smoke = fbm(uv * 5.5 + vec2(0.0, -t * 0.12) + fbm3(uv * 2.0 + t * 0.05) * 0.8);
  } else {
    smoke = 0.5 * noise(uv * 5.5 + vec2(0.0, -t * 0.12)) + 0.5 * noise(uv * 11.0 - vec2(t * 0.08, 0.0));
  }
  float field = d * 0.42 + smoke * 0.58;
  float k = uReveal * 1.5 - 0.25;
  float vis = smoothstep(1.0 - k - 0.16, 1.0 - k + 0.16, field);

  // ---- the outer layer turns to dust: always a little, all of it while scrolling away ----
  float crumble = 0.1 + smoothstep(0.02, 0.9, uExit) * 0.5;
  float chunk = noise(uv * 4.0 + vec2(0.0, -t * 0.05)) * 0.6 + noise(uv * 9.0) * 0.4;
  float ef = (1.0 - d) * 0.78 + chunk * 0.22;
  float keep = 1.0 - smoothstep(1.0 - crumble - 0.08, 1.0 - crumble + 0.08, ef);
  vis *= keep;
  float eyeKeep = 1.0 - smoothstep(0.7, 0.95, crumble);
  float wisp = smoothstep(1.0 - k - 0.32, 1.0 - k - 0.04, field) * (1.0 - vis) * (1.0 - smoothstep(0.8, 1.0, uReveal));

  // ---- lightning: envelope + colour for this strike ----
  float bt = t - uBoltStart;
  float flash = boltEnvelope(bt, uBoltSeed);
  vec3 BLUE = vec3(0.28, 0.62, 1.0);
  vec3 boltCol = uBoltSide < 0.0 ? mix(BLUE, TEAL, 0.35) : EMBER;

  float metal = pow(lum, 0.75);
  vec3 col = vec3(0.0);

  // ambient key (cool neutral, top) — the grey steel body
  vec3 Lk = normalize(vec3(uMouse.x * 0.35, 0.55, 0.85));
  float key = max(dot(N, Lk), 0.0);
  col += alb * (0.16 + 0.8 * key) * uAmbient;

  // teal rim from the left
  vec3 Ll = normalize(vec3(-1.0, 0.25 + uMouse.y * 0.2, 0.35));
  float difL = max(dot(N, Ll), 0.0);
  float spL = pow(max(dot(N, normalize(Ll + V)), 0.0), 28.0);
  float sideL = smoothstep(0.85, 0.2, uv.x);
  col += TEAL * (difL * 0.7 + spL * 1.9) * (0.12 + metal * 1.45) * sideL * uRimL;

  // red rim from the right
  vec3 Lr = normalize(vec3(1.0, 0.25 - uMouse.y * 0.2, 0.35));
  float difR = max(dot(N, Lr), 0.0);
  float spR = pow(max(dot(N, normalize(Lr + V)), 0.0), 28.0);
  float sideR = smoothstep(0.15, 0.8, uv.x);
  col += EMBER * (difR * 0.7 + spR * 1.9) * (0.12 + metal * 1.45) * sideR * uRimR;

  // wandering specular: brushed steel glints, steered by the cursor
  vec3 Lm = normalize(vec3(sin(t * 0.35) * 0.7 + uMouse.x * 0.8, cos(t * 0.27) * 0.45 + uMouse.y * 0.6, 0.75));
  float spM = pow(max(dot(N, normalize(Lm + V)), 0.0), 64.0);
  col += vec3(0.92, 0.95, 1.0) * spM * metal * 1.4 * uSpec * (0.25 + 0.75 * detail);

  // reveal sweep: a bright band crossing the face once
  float band = exp(-pow((uv.x - mix(-0.3, 1.3, uSweep)) * 5.0, 2.0)) * step(0.001, uSweep) * (1.0 - step(0.999, uSweep));
  col += mix(TEAL, EMBER, uv.x) * band * metal * 1.4;

  col *= ao * atten * vis;

  // smoke wisps where the form is still condensing: cold grey haze lit from the sides
  col += mix(vec3(0.55, 0.62, 0.68), vec3(0.7, 0.55, 0.56), smoothstep(0.3, 0.7, uv.x)) * wisp * (0.08 + metal * 0.35) * inside;

  // lightning light: for a split second the whole wolf shows, rim-lit from the strike side
  if (flash > 0.001) {
    float side = uBoltSide < 0.0 ? smoothstep(0.75, 0.15, uv.x) : smoothstep(0.25, 0.85, uv.x);
    vec3 Lb = normalize(vec3(uBoltSide, 0.6, -0.15));
    float back = pow(1.0 - max(N.z, 0.0), 2.0) + max(dot(N, Lb), 0.0) * 0.6;
    col += boltCol * flash * (alb * 0.6 + back * (0.2 + metal) * 1.7 * side) * inside;
    col += alb * flash * 0.25 * ao;
  }

  // eyes — narrowed almond glow
  vec2 asp = vec2(uImgAspect, 1.0);
  float flick = 0.92 + 0.08 * sin(t * 17.0) * sin(t * 7.3);
  vec2 qL = (uv - uEyeL) * asp; qL.y *= 2.2;
  vec2 qR = (uv - uEyeR) * asp; qR.y *= 2.2;
  float dL = length(qL), dR = length(qR);
  float core = exp(-dL * dL / 0.00006) + exp(-dR * dR / 0.00006);
  float halo = exp(-dL * 55.0) + exp(-dR * 55.0);
  float wide = exp(-dL * 10.0) + exp(-dR * 10.0);
  col += (EMBER * (halo * 1.3 + wide * 0.14) + mix(EMBER, HOT, 0.6) * core * 3.0) * uEyes * flick * eyeKeep;

  // short flames licking up from the eyes
  float fs = 0.2;
  vec2 fL = (uv - uEyeL) * asp / fs;
  vec2 fR = (uv - uEyeR) * asp / fs;
  float fl = flame(fL + vec2(0.0, 0.03), -1.0, t, uFire) + flame(fR + vec2(0.0, 0.03), 1.0, t + 3.7, uFire);
  vec3 fireCol = mix(EMBER * 0.7, EMBER, smoothstep(0.0, 0.5, fl));
  fireCol = mix(fireCol, HOT, smoothstep(0.7, 1.0, fl));
  col += fireCol * fl * 1.3 * eyeKeep;

  // ---- rising smoke, side-lit: blue from the left, red from the right ----
  float fog = fbm3(p * 1.4 + vec2(t * 0.02, -t * 0.03));
  float rims = 0.5 * (uRimL + uRimR);
  float smokeAmt = uSmoke * max(rims, 0.35);
  vec2 flow = vec2(t * 0.012, -t * 0.075);
  float w1 = fbm3(p * 0.9 + flow * 0.6);
  float smB = fbm3(p * 1.5 + vec2(w1 * 1.9, w1 * 1.0) + flow);
  float rise = smoothstep(0.38, -0.5, p.y);
  float backSmoke = smoothstep(0.36, 0.84, smB) * (0.25 + 0.75 * rise);
  float smF = fbm3(p * vec2(1.9, 2.5) + vec2(-w1, w1) * 1.4 + flow * 1.7 + 7.3);
  float frontSmoke = smoothstep(0.44, 0.88, smF) * smoothstep(-0.04, -0.48, p.y);
  vec3 sideBlue = mix(BLUE, TEAL, 0.4);
  vec3 smokeLight = sideBlue * 1.35 * smoothstep(0.35, -0.85, p.x) * (uRimL + uEyes * 0.15)
                  + EMBER * 0.85 * smoothstep(-0.35, 0.85, p.x) * (uRimR + uEyes * 0.25)
                  + vec3(0.55, 0.58, 0.62) * 0.16 * uAmbient;
  smokeLight += boltCol * flash * 1.6 * exp(-abs(p.x - uBoltX) * 1.3);
  float silhouette = smoothstep(0.05, 0.2, d) * keep;
  col += smokeLight * backSmoke * 0.55 * smokeAmt * (1.0 - silhouette);
  // low bank of smoke along the bottom: hides where the bust is cut
  float bank = smoothstep(-0.12, -0.5, p.y) * (0.55 + 0.45 * smF);
  col = mix(col, col * 0.55 + smokeLight * 0.45, clamp(frontSmoke * 0.65 + bank * 0.7, 0.0, 0.92) * smokeAmt);

  // dust grains, lit by the side lights (and by lightning)
  float dust = dustField(p, t, F, A, scaleV, uZoom, crumble, smoothstep(0.0, 0.8, uExit));
  vec3 dustCol = mix(mix(sideBlue, EMBER, smoothstep(-0.25, 0.25, p.x)), vec3(0.85, 0.88, 0.92), 0.55) * (0.5 + 0.5 * rims);
  dustCol += boltCol * flash * 1.5;
  col += dustCol * dust * 1.7 * uReveal;

  // the bolt itself, behind the wolf (the silhouette occludes it), and the sky it lights
  if (flash > 0.001) {
    float occl = 1.0 - smoothstep(0.05, 0.2, d) * keep;
    vec2 bolt = lightning(p, uBoltX, uBoltSeed, uBoltSide);
    vec3 hot = mix(boltCol, vec3(1.0), 0.45);
    col += (hot * min(bolt.x, 2.0) + boltCol * bolt.y * 1.6) * flash * occl;
    float sky = exp(-abs(p.x - uBoltX) * 1.6) * (0.2 + fog * 1.8);
    col += boltCol * sky * flash * 0.6 * occl;
  }

  // fade the bust into black at the bottom, and on exit
  float bottom = smoothstep(-0.02 + far * 0.2, 0.24 + far * 0.24, uv.y);
  col *= mix(1.0, bottom, inside);

  // vignette (tighter while close), filmic tone, grain
  float vig = smoothstep(1.15 - far * 0.3, 0.2, length(p * vec2(0.85, 1.0)));
  col *= mix(0.3, 1.0, vig);
  col = 1.0 - exp(-col * 1.25);
  col = pow(col, vec3(0.95));
  col += (hash21(frag + fract(t) * 91.0) - 0.5) * 0.035;

  // scrolling away: the whole scene sinks to pure black
  col *= 1.0 - uFade;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;
