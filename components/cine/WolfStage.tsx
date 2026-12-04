"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { wolfFragment, wolfVertex } from "@/components/cine/wolfShader";
import { releaseContext, weakGpu } from "@/lib/cine/gpu";

/** Plain numbers animated by the intro timeline and copied into the shader every frame. */
export type WolfUniforms = {
  /** increment to fire a lightning strike */
  strike: number;
  /** -1 left (blue), +1 right (red) */
  strikeSide: number;
  zoom: number;
  reveal: number;
  eyes: number;
  fire: number;
  rimL: number;
  rimR: number;
  ambient: number;
  spec: number;
  sweep: number;
  exit: number;
  /** eased darkness of the hero while scrolling away (0..1) */
  fade: number;
  /** smoke bank, rises in after the wolf settles */
  smoke: number;
};

export const WOLF_FINAL: WolfUniforms = {
  strike: 0,
  strikeSide: 1,
  zoom: 1,
  reveal: 1,
  eyes: 0.85,
  fire: 0.6,
  rimL: 1,
  rimR: 1,
  ambient: 1,
  spec: 1,
  sweep: 1,
  exit: 0,
  fade: 0,
  smoke: 1,
};

export const WOLF_DARK: WolfUniforms = {
  strike: 0,
  strikeSide: 1,
  zoom: 0.5,
  reveal: 0,
  eyes: 0,
  fire: 0,
  rimL: 0,
  rimR: 0,
  ambient: 0,
  spec: 0,
  sweep: 0,
  exit: 0,
  fade: 0,
  smoke: 0,
};

const IMG_ASPECT = 1216 / 1294;
const EYE_L: [number, number] = [0.414, 0.666];
const EYE_R: [number, number] = [0.598, 0.666];

type Props = {
  values: MutableRefObject<WolfUniforms>;
  /** Called with 0..1 while textures load, then once with 1. */
  onProgress?: (p: number) => void;
  onReady?: (ok: boolean) => void;
  /** Freeze time (reduced motion). */
  still?: boolean;
  className?: string;
};

export default function WolfStage({ values, onProgress, onReady, still = false, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cbRef = useRef({ onProgress, onReady });
  cbRef.current = { onProgress, onReady };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    (async () => {
      // no real GPU (acceleration off, software driver): the still poster stands in
      if (weakGpu()) {
        cbRef.current.onReady?.(false);
        return;
      }
      let THREE: typeof import("three");
      try {
        THREE = await import("three");
      } catch {
        cbRef.current.onReady?.(false);
        return;
      }
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          alpha: false,
          // "default" keeps dual-GPU laptops on the integrated GPU (cooler, quieter)
          powerPreference: "default",
          stencil: false,
          depth: false,
        });
      } catch {
        cbRef.current.onReady?.(false);
        return;
      }

      const coarse = window.matchMedia("(pointer: coarse)").matches;
      // the source art is 1216px wide, so rendering above ~1.1x adds heat, not detail
      const maxRatio = Math.min(window.devicePixelRatio || 1, coarse ? 0.9 : 1.1);
      let pixelRatio = maxRatio;
      renderer.setPixelRatio(pixelRatio);
      renderer.setClearColor(0x000000, 1);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const loader = new THREE.TextureLoader();
      let loaded = 0;
      const total = 2;
      const report = () => cbRef.current.onProgress?.(loaded / total);
      const load = (url: string) =>
        new Promise<import("three").Texture>((resolve, reject) => {
          loader.load(
            url,
            (tex) => {
              loaded += 1;
              report();
              resolve(tex);
            },
            undefined,
            reject,
          );
        });

      let albedo: import("three").Texture;
      let depth: import("three").Texture;
      try {
        [albedo, depth] = await Promise.all([
          load("/cine/wolf-albedo.webp"),
          load("/cine/wolf-depth.webp"),
        ]);
      } catch {
        renderer.dispose();
        releaseContext(renderer, canvas);
        cbRef.current.onReady?.(false);
        return;
      }
      if (disposed) {
        albedo.dispose();
        depth.dispose();
        renderer.dispose();
        releaseContext(renderer, canvas);
        return;
      }
      albedo.colorSpace = THREE.NoColorSpace;
      [albedo, depth].forEach((tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
      });
      // albedo gets mipmaps: the shader biases into them for the distant, out-of-focus start
      albedo.generateMipmaps = true;
      albedo.minFilter = THREE.LinearMipmapLinearFilter;
      albedo.needsUpdate = true;

      const uniforms = {
        uAlbedo: { value: albedo },
        uDepth: { value: depth },
        uRes: { value: new THREE.Vector2(1, 1) },
        uImgAspect: { value: IMG_ASPECT },
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uScale: { value: 1 },
        uYOffset: { value: 0 },
        uZoom: { value: 0.5 },
        uReveal: { value: 0 },
        uEyes: { value: 0 },
        uFire: { value: 0 },
        uRimL: { value: 0 },
        uRimR: { value: 0 },
        uAmbient: { value: 0 },
        uSpec: { value: 0 },
        uSweep: { value: 0 },
        uExit: { value: 0 },
        uFade: { value: 0 },
        uSmoke: { value: 0 },
        uBoltStart: { value: -10 },
        uBoltSeed: { value: 1 },
        uBoltX: { value: 0.6 },
        uBoltSide: { value: 1 },
        uEyeL: { value: new THREE.Vector2(...EYE_L) },
        uEyeR: { value: new THREE.Vector2(...EYE_R) },
      };

      const material = new THREE.ShaderMaterial({
        vertexShader: wolfVertex,
        fragmentShader: wolfFragment,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      scene.add(mesh);

      const resize = () => {
        const w = canvas.clientWidth || window.innerWidth;
        const h = canvas.clientHeight || window.innerHeight;
        renderer.setSize(w, h, false);
        uniforms.uRes.value.set(w * pixelRatio, h * pixelRatio);
        const aspect = w / h;
        // portrait: crop to the face and lift it; landscape: full bust
        // the bust runs past the bottom edge so its faded base never shows
        if (aspect < 0.8) {
          uniforms.uScale.value = 1.05;
          uniforms.uYOffset.value = -0.08;
        } else {
          uniforms.uScale.value = 1.18;
          uniforms.uYOffset.value = -0.12;
        }
        // setSize cleared the canvas: draw now so the empty buffer never reaches the screen
        if (drawn) renderer.render(scene, camera);
      };
      let drawn = false;
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      // pointer → light direction / parallax
      const target = { x: 0, y: 0 };
      const mouse = { x: 0, y: 0 };
      let lastPointer = 0;
      const onMove = (e: PointerEvent) => {
        lastPointer = performance.now();
        target.x = (e.clientX / window.innerWidth) * 2 - 1;
        target.y = -((e.clientY / window.innerHeight) * 2 - 1);
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      // touch: a finger dragged across the hero turns the light and the depth with it. Touch
      // events (passive) rather than pointer events, so they keep coming while the page also
      // scrolls and the browser never has to choose between the two
      let touchAt = -1e9;
      let drag: { x: number; y: number; tx: number; ty: number } | null = null;
      const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      const onTouchStart = (e: TouchEvent) => {
        const t = e.touches[0];
        if (!t || e.touches.length > 1) return;
        const r = canvas.getBoundingClientRect();
        if (t.clientX < r.left || t.clientX > r.right || t.clientY < r.top || t.clientY > r.bottom) return;
        drag = { x: t.clientX, y: t.clientY, tx: target.x, ty: target.y };
        touchAt = lastPointer = performance.now();
        if (!raf) raf = requestAnimationFrame(frame);
      };
      const onTouchMove = (e: TouchEvent) => {
        const t = e.touches[0];
        if (!drag || !t) return;
        target.x = clamp(drag.tx + ((t.clientX - drag.x) / window.innerWidth) * 2.6, 1.3);
        target.y = clamp(drag.ty - ((t.clientY - drag.y) / window.innerHeight) * 0.8, 0.7);
        touchAt = lastPointer = performance.now();
      };
      const onTouchEnd = () => {
        drag = null;
      };
      window.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: true });
      window.addEventListener("touchend", onTouchEnd, { passive: true });
      window.addEventListener("touchcancel", onTouchEnd, { passive: true });

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      });
      io.observe(canvas);

      const onVis = () => {
        if (!document.hidden && visible && !raf) raf = requestAnimationFrame(frame);
      };
      document.addEventListener("visibilitychange", onVis);

      // adaptive quality + thermal budget:
      //  - full rate while something moves (intro, pointer, scroll, lightning), 30 fps when idle
      //  - nothing is drawn once the hero has sunk to black, or when it is off screen / hidden
      //  - frame cost is watched continuously and resolution steps down (and slowly back up)
      let lastStrike = values.current.strike;
      let strikeAt = -1e9;
      let lastExit = -1;
      let lastFade = -1;
      let lastRender = 0;
      let samples = 0;
      let acc = 0;
      let calm = 0;
      const start = performance.now();

      const setRatio = (r: number) => {
        pixelRatio = r;
        renderer.setPixelRatio(pixelRatio);
        resize();
      };

      function frame(now: number) {
        raf = 0;
        if (disposed || !visible || document.hidden) return;
        const v = values.current;
        const exitMoved = Math.abs(v.exit - lastExit) > 0.0005 || Math.abs(v.fade - lastFade) > 0.0005;
        const intro = v.reveal < 0.999 || v.zoom < 0.999 || v.fire < 0.59 || v.smoke < 0.999;
        const active =
          intro || exitMoved || now - lastPointer < 1500 || now - strikeAt < 1400 || v.strike !== lastStrike;

        // fully black and not moving: keep the last (black) frame, draw nothing
        if (v.fade >= 0.999 && !exitMoved && v.strike === lastStrike) {
          raf = requestAnimationFrame(frame);
          return;
        }
        // reduced motion: time is frozen, so an idle frame would only redraw the same picture
        const settled = Math.abs(target.x - mouse.x) < 0.002 && Math.abs(target.y - mouse.y) < 0.002;
        if (still && !active && settled && lastRender > 0) {
          raf = requestAnimationFrame(frame);
          return;
        }
        if (!active && now - lastRender < 31) {
          raf = requestAnimationFrame(frame);
          return;
        }
        const dt = now - lastRender;
        lastRender = now;
        lastExit = v.exit;
        lastFade = v.fade;

        if (active && dt < 100) {
          acc += dt;
          samples += 1;
          if (samples >= 60) {
            const avg = acc / samples;
            if (avg > 21 && pixelRatio > 0.6) {
              setRatio(Math.max(0.6, pixelRatio - 0.15));
              calm = 0;
            } else if (avg < 14 && pixelRatio < maxRatio) {
              calm += 1;
              if (calm >= 4) {
                setRatio(Math.min(maxRatio, pixelRatio + 0.1));
                calm = 0;
              }
            }
            samples = 0;
            acc = 0;
          }
        }

        // on touch screens the light drifts by itself, except while (and shortly after) a finger
        // has hold of it
        if (coarse && !still && !drag && now - touchAt > 2600) {
          const tt = (now - start) / 1000;
          target.x = Math.sin(tt * 0.4) * 0.35;
          target.y = Math.cos(tt * 0.3) * 0.2;
        }
        const follow = drag ? 0.14 : 0.05;
        mouse.x += (target.x - mouse.x) * follow;
        mouse.y += (target.y - mouse.y) * follow;
        uniforms.uMouse.value.set(mouse.x, mouse.y);

        let shaderTime = still ? 4.2 : (now - start) / 1000;
        if (process.env.NODE_ENV !== "production") {
          // dev-only: inspect a single frame (window.__gwFreeze = seconds)
          const w = window as unknown as { __gwFreeze?: number; __gwTime?: number };
          if (typeof w.__gwFreeze === "number") shaderTime = w.__gwFreeze;
          else w.__gwTime = shaderTime;
        }
        if (v.strike !== lastStrike) {
          lastStrike = v.strike;
          const asp = (renderer.domElement.clientWidth || 1) / (renderer.domElement.clientHeight || 1);
          const side = v.strikeSide < 0 ? -1 : 1;
          uniforms.uBoltStart.value = shaderTime;
          uniforms.uBoltSeed.value = 1 + Math.random() * 97;
          uniforms.uBoltSide.value = side;
          uniforms.uBoltX.value = side * (0.27 + Math.random() * 0.17) * asp;
          strikeAt = now;
        }
        uniforms.uZoom.value = v.zoom;
        uniforms.uReveal.value = v.reveal;
        uniforms.uEyes.value = v.eyes;
        uniforms.uFire.value = v.fire;
        uniforms.uRimL.value = v.rimL;
        uniforms.uRimR.value = v.rimR;
        uniforms.uAmbient.value = v.ambient;
        uniforms.uSpec.value = v.spec;
        uniforms.uSweep.value = v.sweep;
        uniforms.uExit.value = v.exit;
        uniforms.uFade.value = v.fade;
        uniforms.uSmoke.value = v.smoke;
        uniforms.uTime.value = shaderTime;

        renderer.render(scene, camera);
        drawn = true;
        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);
      cbRef.current.onProgress?.(1);
      cbRef.current.onReady?.(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("touchstart", onTouchStart);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("touchend", onTouchEnd);
        window.removeEventListener("touchcancel", onTouchEnd);
        document.removeEventListener("visibilitychange", onVis);
        material.dispose();
        mesh.geometry.dispose();
        albedo.dispose();
        depth.dispose();
        renderer.dispose();
        releaseContext(renderer, canvas);
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [values, still]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
