/**
 * Footer wordmark shader. The word is rasterised once into a mask (plus two blurred copies:
 * a tight one that gives the letters a bevel, a wide one for the glow around them), then a
 * fragment shader renders it as liquid chrome: bevel normals reflect a slowly flowing studio
 * horizon, with only a hint of teal and ember, the cursor is a light that also ripples the
 * metal, and the word burns in out of noise the first time it comes into view.
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform sampler2D uMask;
uniform sampler2D uBevel;
uniform sampler2D uGlow;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
uniform float uReveal;
/** the word's left and right edge in uv, so the brand colours run across the letters, not the canvas */
uniform vec2 uSpan;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 uv = vUv;
  vec2 k = vec2(aspect, 1.0);

  // the cursor ripples the metal
  vec2 d = (uv - uMouse) * k;
  float dist = length(d);
  float ripple = sin(dist * 55.0 - uTime * 7.0) * exp(-dist * 5.0) * uHover;
  uv += (d / max(dist, 1e-4)) / k * ripple * 0.0018;

  vec2 px = 1.0 / uRes;
  float mask = texture2D(uMask, uv).r;
  float bx = texture2D(uBevel, uv + vec2(px.x * 3.0, 0.0)).r - texture2D(uBevel, uv - vec2(px.x * 3.0, 0.0)).r;
  float by = texture2D(uBevel, uv + vec2(0.0, px.y * 3.0)).r - texture2D(uBevel, uv - vec2(0.0, px.y * 3.0)).r;
  vec3 n = normalize(vec3(-bx * 7.0, -by * 7.0, 1.0));

  // burn-in: noise threshold sweeps with the reveal, an ember rim on the front
  float dn = fbm(uv * k * 3.5);
  float edge = uReveal * 1.25 - dn - 0.1;
  float vis = smoothstep(0.0, 0.03, edge);
  float burn = (1.0 - smoothstep(0.0, 0.07, edge)) * step(0.0, edge) * step(uReveal, 0.999);

  // environment the bevel reflects: a studio horizon (bright sky over dark ground) that the
  // letters' curvature bends, slowly warped like liquid, with teal and ember currents in it
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  vec2 q = uv * k;
  float warp = fbm(q * 1.2 + vec2(uTime * 0.04, uTime * 0.015)) - 0.5;
  float yy = (uv.y - 0.52) * 1.5 + r.y * 1.4 + warp * 0.45 + r.x * 0.15;
  vec3 sky = mix(vec3(0.62, 0.67, 0.74), vec3(0.98, 0.99, 1.0), smoothstep(0.0, 0.55, yy));
  vec3 ground = mix(vec3(0.015, 0.017, 0.022), vec3(0.2, 0.21, 0.24), smoothstep(-0.9, 0.0, yy));
  vec3 env = mix(ground, sky, smoothstep(-0.025, 0.025, yy));
  env += exp(-pow((yy + 0.38) * 12.0, 2.0)) * 0.55;
  env += exp(-pow((yy - 0.42) * 18.0, 2.0)) * 0.25;
  vec3 teal = vec3(0.1, 0.83, 0.88);
  vec3 ember = vec3(1.0, 0.16, 0.23);
  float tint = fbm(q * 1.1 + r.xy * 0.9 - uTime * 0.03 + 3.0);
  // only a hint of the brand colours in the metal
  env = mix(env, env * mix(vec3(1.0), teal, 0.5), smoothstep(0.6, 0.75, tint) * 0.35);
  env = mix(env, env * mix(vec3(1.0), ember, 0.5), (1.0 - smoothstep(0.24, 0.38, tint)) * 0.3);

  float wx = clamp((uv.x - uSpan.x) / max(uSpan.y - uSpan.x, 1e-3), 0.0, 1.0);
  // the cursor as a light: specular on the bevel, a rim of the brand colours on the edges
  vec3 L = normalize(vec3((uMouse - uv) * k * 1.4, 0.55));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 36.0);
  float fres = pow(1.0 - n.z, 1.6);
  vec3 metal = env * (0.55 + 0.45 * n.z) + spec * (0.25 + 0.45 * uHover) + fres * mix(teal, ember, smoothstep(0.2, 0.8, wx)) * 0.4;
  // side lights: teal from the left on the first half of the word, ember from the right on the
  // second, so both brand sides read whatever the canvas width
  metal += teal * pow(max(-n.x, 0.0), 1.4) * (1.0 - smoothstep(0.3, 0.7, wx)) * 0.55;
  metal += ember * pow(max(n.x, 0.0), 1.4) * smoothstep(0.3, 0.7, wx) * 0.5;
  metal += burn * mix(vec3(1.0), ember, 0.6) * 1.2;

  // glow and a faint haze around the letters
  float g = texture2D(uGlow, uv).r;
  vec3 glowCol = mix(teal, ember, smoothstep(0.15, 0.85, wx + (fbm(uv * 3.0 + uTime * 0.05) - 0.5) * 0.4));
  // the canvas is transparent: the footer shows through, the halo fades out well before any
  // edge of the canvas so it never ends in a straight line
  float fade = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.68, vUv.y)
    * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
  float glowA = clamp(g * (1.0 - mask) * 0.22 * uReveal * fade, 0.0, 1.0);

  float a = mask * vis;
  metal += (hash(uv * uRes + fract(uTime) * 61.0) - 0.5) * 0.018;
  float outA = a + glowA * (1.0 - a);
  vec3 col = (metal * a + glowCol * glowA * (1.0 - a)) / max(outA, 1e-4);
  gl_FragColor = vec4(col, outA);
}
`;

export type FooterShader = { dispose(): void };

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}

/** a smoothly blurred copy of `src` (canvas filter, or a down-and-up scale where unsupported) */
function blurred(src: HTMLCanvasElement, radius: number) {
  const out = document.createElement("canvas");
  out.width = src.width;
  out.height = src.height;
  const octx = out.getContext("2d")!;
  if ("filter" in octx) {
    octx.filter = `blur(${radius.toFixed(1)}px)`;
    octx.drawImage(src, 0, 0);
    if (octx.filter !== "none") return out;
  }
  // no canvas filter (Safari): halve step by step, then double back up. Each bilinear step
  // smooths a little, so the round trip approximates a gaussian instead of a blocky blow-up.
  const steps = Math.max(1, Math.round(Math.log2(Math.max(2, radius))));
  let cur: HTMLCanvasElement = src;
  const chain: HTMLCanvasElement[] = [];
  for (let i = 0; i < steps; i++) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, cur.width >> 1);
    c.height = Math.max(1, cur.height >> 1);
    const cx = c.getContext("2d")!;
    cx.imageSmoothingQuality = "high";
    cx.drawImage(cur, 0, 0, c.width, c.height);
    chain.push(c);
    cur = c;
  }
  for (let i = chain.length - 2; i >= 0; i--) {
    const c = chain[i];
    const cx = c.getContext("2d")!;
    cx.imageSmoothingQuality = "high";
    cx.clearRect(0, 0, c.width, c.height);
    cx.drawImage(cur, 0, 0, c.width, c.height);
    cur = c;
  }
  octx.filter = "none";
  octx.clearRect(0, 0, out.width, out.height);
  octx.imageSmoothingQuality = "high";
  octx.drawImage(cur, 0, 0, out.width, out.height);
  return out;
}

export function createFooterShader(
  canvas: HTMLCanvasElement,
  opts: { text: string; font: { family: string; size: number }; reduced: boolean; onLost?: () => void },
): FooterShader | null {
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  if (!gl) return null;

  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uRes = u("uRes");
  const uTime = u("uTime");
  const uMouse = u("uMouse");
  const uHover = u("uHover");
  const uReveal = u("uReveal");
  const uSpan = u("uSpan");

  const textures = [gl.createTexture()!, gl.createTexture()!, gl.createTexture()!];
  ["uMask", "uBevel", "uGlow"].forEach((name, i) => gl.uniform1i(u(name), i));
  const upload = (i: number, img: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  let w = 1;
  let h = 1;
  let kick = () => {};
  const build = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1 : 1.25);
    const r = canvas.getBoundingClientRect();
    w = Math.max(2, Math.round(r.width * dpr));
    h = Math.max(2, Math.round(r.height * dpr));
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);

    // the word, white on black, sized like the CSS wordmark and cut by the bar below it
    const mask = document.createElement("canvas");
    mask.width = w;
    mask.height = h;
    const ctx = mask.getContext("2d")! as CanvasRenderingContext2D & {
      fontStretch?: string;
      letterSpacing?: string;
    };
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    // a little smaller than the CSS wordmark, centred so no letter is cut by the bar below
    let size = opts.font.size * dpr * 0.84;
    const setFont = () => {
      ctx.font = `900 ${size.toFixed(1)}px ${opts.font.family}`;
      if ("fontStretch" in ctx) ctx.fontStretch = "expanded";
      if ("letterSpacing" in ctx) ctx.letterSpacing = `${(-0.05 * size).toFixed(1)}px`;
    };
    setFont();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    let m = ctx.measureText(opts.text);
    const fit = Math.min((w * 0.92) / m.width, (h * 0.78) / Math.max(1, m.actualBoundingBoxAscent));
    if (fit < 1) {
      size *= fit;
      setFont();
      m = ctx.measureText(opts.text);
    }
    const ink = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    ctx.fillStyle = "#fff";
    ctx.fillText(opts.text, w / 2, (h - ink) / 2 + m.actualBoundingBoxAscent);
    const half = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 2 || m.width / 2;
    gl.uniform2f(uSpan, Math.max(0, 0.5 - half / w), Math.min(1, 0.5 + half / w));

    upload(0, mask);
    upload(1, blurred(mask, Math.max(3, size / 34)));
    upload(2, blurred(mask, Math.max(14, size / 6)));
    // resizing cleared the canvas; with reduced motion the loop may be asleep
    kick();
  };
  build();

  const mouse = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45 };
  let hover = 0;
  let hoverTarget = 0;
  let reveal = opts.reduced ? 1 : 0;
  let revealing = false;
  let visible = false;
  let lost = false;
  let raf = 0;
  const t0 = performance.now();

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width;
    mouse.ty = 1 - (e.clientY - r.top) / r.height;
    hoverTarget = mouse.tx >= 0 && mouse.tx <= 1 && mouse.ty >= 0 && mouse.ty <= 1 ? 1 : 0;
    if (opts.reduced) kick();
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  let last = performance.now();
  kick = () => {
    if (!visible || raf || lost) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const frame = (now: number) => {
    raf = 0;
    if (!visible || lost) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 6);
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;
    hover += (hoverTarget - hover) * (1 - Math.exp(-dt * 3));
    if (revealing) reveal = Math.min(1, reveal + dt / 2.2);
    gl.uniform1f(uTime, opts.reduced ? 0 : (now - t0) / 1000);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uHover, opts.reduced ? 0 : hover);
    gl.uniform1f(uReveal, reveal);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // reduced motion: time and hover are frozen, so once the light has settled every further
    // frame would be the same picture; sleep until the pointer moves or the size changes
    if (opts.reduced && Math.abs(mouse.tx - mouse.x) < 0.001 && Math.abs(mouse.ty - mouse.y) < 0.001) return;
    raf = requestAnimationFrame(frame);
  };

  // only animate on screen; the burn-in starts the first time a good part of it shows
  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (e.intersectionRatio > 0.35) revealing = true;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    { threshold: [0, 0.35] },
  );
  io.observe(canvas);

  // the observer also fires once on observe: rebuild only when the canvas really changed size
  let resizeTimer = 0;
  let built = `${canvas.clientWidth}x${canvas.clientHeight}`;
  const ro = new ResizeObserver(() => {
    const size = `${canvas.clientWidth}x${canvas.clientHeight}`;
    if (size === built) return;
    built = size;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 120);
  });
  ro.observe(canvas);

  // GPU reset, iOS backgrounding, too many contexts: stop and hand the stage back to the CSS
  // wordmark instead of leaving an empty canvas over it
  const onLost = () => {
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
    opts.onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
