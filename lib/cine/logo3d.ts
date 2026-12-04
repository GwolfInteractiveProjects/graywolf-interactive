import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { INTRO_END, STEP_LEN, isBack, stepAt } from "@/lib/cine/processTimeline";
import { releaseContext } from "@/lib/cine/gpu";

/**
 * The 3D G-wolf mark for the process section. The mesh is built in Blender from the
 * traced logo (brand/gwolf-logo/3d): seven extruded pieces on one plane, one thickness,
 * plus the eye, set into a carved socket. Front and back faces carry the logo artwork as a planar
 * map over chrome. Scroll keeps it turning; as each callout comes up a thin scan of light
 * passes down the metal. It is rendered straight to a transparent canvas over the paper
 * section, like a studio product shot, with a soft floor shadow. The renderer keeps its
 * own frame budget: it draws at a lower rate while nothing moves and steps its pixel ratio
 * down (or back up) to hold the frame rate.
 */

const MODEL_URL = "/cine/gwolf-g.glb";
const TEX_URL = "/cine/gwolf-g-tex.webp";
// how the traced logo maps back onto its 1538px artwork (see brand/gwolf-logo/3d/trace.py)
const ART = { size: 1538, cx: 768, cy: 779, scale: 2 / 1240 };

/** points the step callouts attach to, in model space: 01/03 on the front, 02/04 on the back */
export const ANCHORS: [number, number, number][] = [
  [-0.84, -0.192, 0.062], // 01 the crescent (front)
  [-0.46, 0.006, -0.062], // 02 the mane (back)
  [0.306, 0.237, 0.052], // 03 the eye, set into its carved socket (front)
  [0.673, 0.773, -0.062], // 04 the star (back)
];

/** the turn's resting angle: a three-quarter view, never flat on */
const RY0 = 0.32;
type Frame = { x: number; y: number; rx: number; z: number };
// framing at the intro and at the middle of each step; the card side decides the offset
const FRAMES: Frame[] = [
  { x: 0.62, y: -0.05, rx: 0.06, z: 6.6 },
  { x: 0.5, y: 0.06, rx: -0.04, z: 5.7 },
  { x: -0.48, y: -0.02, rx: 0.06, z: 5.6 },
  { x: -0.5, y: -0.06, rx: -0.05, z: 5.5 },
  { x: 0.45, y: -0.12, rx: 0.16, z: 5.8 },
];

const damp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** framing for a continuous step position f (-intro .. 4) */
function frameAt(f: number): Frame {
  // keyframes sit at the intro start and at each step's middle
  const keys = [-INTRO_END / STEP_LEN, 0.5, 1.5, 2.5, 3.5];
  if (f <= keys[0]) return FRAMES[0];
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i]) {
      const k = smooth((f - keys[i - 1]) / (keys[i] - keys[i - 1]));
      const a = FRAMES[i - 1];
      const b = FRAMES[i];
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, rx: a.rx + (b.rx - a.rx) * k, z: a.z + (b.z - a.z) * k };
    }
  }
  return FRAMES[FRAMES.length - 1];
}

/** half a revolution per step, square on at each step's middle */
const spinAt = (f: number) => RY0 + Math.PI * (f - 0.5);

export type LogoStage = {
  /** scroll progress through the pinned section, 0..1 */
  setProgress(p: number): void;
  setActive(on: boolean): void;
  /** anchor i in stage pixels, written into out */
  project(i: number, out: { x: number; y: number }): void;
  dispose(): void;
};

export async function createLogoStage(
  canvas: HTMLCanvasElement,
  opts: { reduced: boolean; onFrame?: () => void; onReady?: () => void },
): Promise<LogoStage> {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "default" });
  // phones and tablets: fewer pixels and no MSAA; the chrome still reads sharp at this size
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const maxRatio = Math.min(window.devicePixelRatio, coarse ? 1.25 : 1.5);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 5.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.75;

  const teal = new THREE.DirectionalLight(0x19d3e0, 2.4);
  teal.position.set(-4.5, 1.4, -2.2);
  const ember = new THREE.DirectionalLight(0xff2a3a, 1.7);
  ember.position.set(4.5, -1.2, -2.2);
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(1, 3, 4);
  const sweep = new THREE.PointLight(0xffffff, 0, 6, 2);
  scene.add(teal, ember, key, sweep);

  // dust drifting through the beam
  const DUST = coarse ? 90 : 260;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 9;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.6;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0x3a3d44,
    size: 0.014,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  let gltf: Awaited<ReturnType<GLTFLoader["loadAsync"]>>;
  let tex: THREE.Texture;
  try {
    [gltf, tex] = await Promise.all([
      new GLTFLoader().loadAsync(MODEL_URL),
      new THREE.TextureLoader().loadAsync(TEX_URL),
    ]);
  } catch (err) {
    // model or texture missing: give the context back, the flat mark stays
    dustGeo.dispose();
    dustMat.dispose();
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
    releaseContext(renderer, canvas);
    throw err;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const metal = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tex,
    metalness: 1,
    roughness: 0.27,
    clearcoat: 0.25,
    clearcoatRoughness: 0.18,
  });
  const starMat = metal.clone();
  starMat.emissive = new THREE.Color(0xff2a3a);
  starMat.emissiveIntensity = 0;
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x062024,
    emissive: new THREE.Color(0x19d3e0),
    emissiveIntensity: 1.2,
    roughness: 0.3,
  });

  // the scan: a bright line travelling down the chrome in world space, with a soft wake
  const scan = {
    uScanY: { value: -10 },
    uScanAmt: { value: 0 },
    uScanColor: { value: new THREE.Color(0x19d3e0) },
  };
  const withScan = (m: THREE.Material) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, scan);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vScanY;")
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvScanY = (modelMatrix * vec4(transformed, 1.0)).y;",
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vScanY;\nuniform float uScanY;\nuniform float uScanAmt;\nuniform vec3 uScanColor;",
        )
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
          float dy = vScanY - uScanY;
          float beam = exp(-dy * dy * 1400.0) + 0.22 * exp(-dy * dy * 30.0) * step(0.0, dy);
          gl_FragColor.rgb += uScanColor * beam * uScanAmt;`,
        );
    };
  };
  withScan(metal);
  withScan(starMat);

  const logo = new THREE.Group();
  const spin = new THREE.Group();
  spin.add(logo);
  scene.add(spin);

  type Piece = { mesh: THREE.Mesh; base: THREE.Vector3; scatter: THREE.Vector3; twist: THREE.Euler };
  const pieces: Piece[] = [];
  const meshes: THREE.Mesh[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  for (const mesh of meshes) {
    const g = mesh.geometry;
    // planar map: model xy back onto the logo artwork
    const pos = g.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) / ART.scale + ART.cx) / ART.size;
      uv[i * 2 + 1] = 1 - (-pos.getY(i) / ART.scale + ART.cy) / ART.size;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const name = mesh.name || mesh.parent?.name || "";
    mesh.material = name.startsWith("eye") ? eyeMat : name.includes("part_2") ? starMat : metal;
    const base = new THREE.Vector3();
    mesh.getWorldPosition(base);
    mesh.removeFromParent();
    mesh.position.copy(base);
    mesh.rotation.set(0, 0, 0);
    logo.add(mesh);
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3());
    const dir = new THREE.Vector3(c.x, c.y, 0).normalize();
    pieces.push({
      mesh,
      base,
      scatter: new THREE.Vector3(dir.x * 1.6 + (Math.random() - 0.5) * 0.8, dir.y * 1.2 + (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 1.1),
      twist: new THREE.Euler((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 1.6),
    });
  }

  // soft contact shadow on the floor under the mark
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext("2d")!;
  const grad = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(5,5,6,0.55)");
  grad.addColorStop(0.45, "rgba(5,5,6,0.18)");
  grad.addColorStop(1, "rgba(5,5,6,0)");
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false });
  const shadowGeo = new THREE.PlaneGeometry(2.6, 0.9);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  let w = 1;
  let h = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width);
    h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // resizing clears the drawing buffer: draw again now, or the cleared canvas reaches the
    // screen for a frame (a mobile toolbar sliding in and out did exactly that)
    if (drawn) renderer.render(scene, camera);
  };
  let drawn = false;
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (!coarse) window.addEventListener("pointermove", onPointer, { passive: true });

  let progress = 0;
  let step = -1;
  let shown = false;
  // stays idle until the section says it is on screen
  let active = false;
  let raf = 0;
  let scanT = 1;
  let scanPeak = 1;
  let nextIdle = 9 + Math.random() * 5;
  let landed = false;
  let star = 0;
  let assemble = 0;
  const cur = { ...FRAMES[0], ry: spinAt(-INTRO_END / STEP_LEN) };
  const clock = new THREE.Clock();
  const tilt = { x: 0, y: 0 };
  const v = new THREE.Vector3();
  // frame budget: idle frames are drawn at a third of the rate; the pixel ratio adapts
  let idleSkip = 0;
  let slowFrames = 0;
  let fastFrames = 0;
  let ratioAt = 0;
  let lastPointer = { x: 0, y: 0 };
  const motion = { x: 0, y: 0, rx: 0, ry: 0, z: 0 };

  const frame = () => {
    raf = 0;
    if (!active) return;
    const dt = Math.min(0.05, clock.getDelta());
    const time = clock.elapsedTime;

    // framing follows scroll; portrait screens centre the mark above the cards
    const st = stepAt(progress);
    const portrait = w / h < 0.9;
    const goal = frameAt(st.f);
    const k = 1 - Math.exp(-dt * 5);
    cur.x = damp(cur.x, portrait ? 0 : goal.x, k);
    cur.y = damp(cur.y, portrait ? 0.55 : goal.y, k);
    cur.rx = damp(cur.rx, goal.rx, k);
    cur.ry = damp(cur.ry, spinAt(Math.min(st.f, 4)), 1 - Math.exp(-dt * 6));
    cur.z = damp(cur.z, portrait ? Math.max(goal.z, 5.2 / (w / h)) : goal.z, k);
    tilt.x = damp(tilt.x, pointer.y * 0.08, k);
    tilt.y = damp(tilt.y, pointer.x * 0.12, k);

    spin.position.set(cur.x, cur.y + Math.sin(time * 0.6) * 0.03, 0);
    spin.rotation.set(cur.rx + tilt.x, cur.ry + tilt.y + Math.sin(time * 0.35) * 0.03, 0);
    // the shadow stays on the floor and tightens as the mark faces square on
    const edge = Math.abs(Math.sin(cur.ry));
    shadow.position.set(cur.x, cur.y - 1.32, 0);
    shadow.scale.set(0.55 + (1 - edge) * 0.45, 1, 1);
    shadowMat.opacity = 0.75 * assemble;
    camera.position.set(0, 0, cur.z);
    camera.lookAt(0, 0, 0);

    // pieces drift in from the dark as the section arrives
    const target = smooth(clamp01(progress / (INTRO_END * 0.85)));
    assemble = damp(assemble, opts.reduced ? 1 : target, 1 - Math.exp(-dt * 4));
    const s = 1 - assemble;
    for (const pc of pieces) {
      pc.mesh.position.set(
        pc.base.x + pc.scatter.x * s,
        pc.base.y + pc.scatter.y * s,
        pc.base.z + pc.scatter.z * s,
      );
      pc.mesh.rotation.set(pc.twist.x * s, pc.twist.y * s, pc.twist.z * s);
    }

    // a scan runs down the metal as each callout comes up (teal on the front, ember on the back)
    const fire = (peak: number, color: number) => {
      if (opts.reduced) return;
      scanT = 0;
      scanPeak = peak;
      scan.uScanColor.value.setHex(color);
    };
    step = st.step;
    if (st.shown && !shown) fire(1.3, isBack(step) ? 0xff2a3a : 0x19d3e0);
    shown = st.shown;
    if (!landed && s < 0.02) {
      landed = true;
      fire(1, 0xdfe6ee);
    }
    nextIdle -= dt;
    if (nextIdle <= 0 && scanT >= 1) {
      fire(0.5, 0xdfe6ee);
      nextIdle = 9 + Math.random() * 6;
    }
    scanT = Math.min(1, scanT + dt / 1.25);
    const e = 1 - Math.pow(1 - scanT, 2);
    scan.uScanY.value = spin.position.y + 1.35 - e * 2.7;
    scan.uScanAmt.value = scanT < 1 ? Math.sin(Math.PI * scanT) * scanPeak : 0;

    // the last step lights the star; the eye breathes, brighter on its own step
    star = damp(star, step === 3 && shown ? 1 : 0, 1 - Math.exp(-dt * 3));
    starMat.emissiveIntensity = star * (0.38 + Math.sin(time * 2.2) * 0.08);
    eyeMat.emissiveIntensity = (step === 2 && shown ? 2.6 : 1.3) + Math.sin(time * 1.7) * 0.25;

    // a glint travels across the chrome with the scroll
    const g = (progress * 3.2) % 1;
    sweep.position.set(-3 + g * 6, 1.4, 3.2);
    sweep.intensity = 0.6 * assemble * Math.sin(g * Math.PI);

    dust.rotation.y = time * 0.02;
    dust.position.y = Math.sin(time * 0.2) * 0.1;

    // is anything really moving? scroll-driven pose, the assembly, a scan, the star, the pointer
    const moved =
      Math.abs(cur.x - motion.x) + Math.abs(cur.y - motion.y) + Math.abs(cur.rx - motion.rx) +
      Math.abs(cur.ry - motion.ry) + Math.abs(cur.z - motion.z);
    motion.x = cur.x;
    motion.y = cur.y;
    motion.rx = cur.rx;
    motion.ry = cur.ry;
    motion.z = cur.z;
    const pointerMoved = pointer.x !== lastPointer.x || pointer.y !== lastPointer.y;
    lastPointer = { x: pointer.x, y: pointer.y };
    const busy =
      moved > 2e-4 || pointerMoved || scanT < 1 || Math.abs(target - assemble) > 1e-3 || Math.abs(star - (step === 3 && shown ? 1 : 0)) > 1e-3;
    // while idle only the slow sway, the bob and the eye move: a third of the frames is plenty
    if (!busy && ++idleSkip % 3 !== 0) {
      raf = requestAnimationFrame(frame);
      return;
    }

    renderer.render(scene, camera);
    drawn = true;
    opts.onFrame?.();

    // hold the frame rate: step the pixel ratio down when frames run long, back up when easy
    if (busy) {
      const ms = dt * 1000;
      slowFrames = ms > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      fastFrames = ms < 13 ? fastFrames + 1 : 0;
      // a change of ratio resizes (and so clears) the canvas: redraw at once, and let a few
      // seconds pass between changes so busy and calm frames cannot bounce it up and down
      const now = performance.now();
      const settle = now - ratioAt > 4000;
      if (slowFrames > 40 && ratio > 1 && now - ratioAt > 1500) {
        ratio = Math.max(1, ratio - 0.25);
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        renderer.render(scene, camera);
        slowFrames = 0;
        ratioAt = now;
      } else if (fastFrames > 300 && settle && ratio < maxRatio) {
        ratio = Math.min(maxRatio, ratio + 0.25);
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        renderer.render(scene, camera);
        fastFrames = 0;
        ratioAt = now;
      }
    }
    raf = requestAnimationFrame(frame);
  };
  // compile every material up front so the first visible frame does not stall
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    // older drivers: shaders compile on first draw instead
  }
  opts.onReady?.();

  return {
    setProgress(p) {
      progress = p;
    },
    setActive(on) {
      if (on === active) return;
      active = on;
      if (on && !raf) {
        clock.getDelta();
        raf = requestAnimationFrame(frame);
      }
    },
    project(i, out) {
      const a = ANCHORS[i];
      v.set(a[0], a[1], a[2]);
      logo.localToWorld(v);
      v.project(camera);
      out.x = (v.x * 0.5 + 0.5) * w;
      out.y = (-v.y * 0.5 + 0.5) * h;
    },
    dispose() {
      cancelAnimationFrame(raf);
      active = false;
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      meshes.forEach((m) => m.geometry.dispose());
      dustGeo.dispose();
      dustMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      metal.dispose();
      starMat.dispose();
      eyeMat.dispose();
      tex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      releaseContext(renderer, canvas);
    },
  };
}
