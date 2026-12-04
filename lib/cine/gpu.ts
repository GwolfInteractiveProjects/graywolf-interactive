"use client";

let cached: boolean | null = null;

/**
 * True when WebGL would run on the CPU or not at all: hardware acceleration switched off in the
 * browser, a blocklisted driver, a remote desktop / VM, or Windows' "Microsoft Basic Render
 * Driver". The shader stages would then crawl and take the whole page down with them, so their
 * still fallbacks are shown instead.
 *
 * localStorage "gw-gl" overrides the check: "force" always uses WebGL, "off" never does
 * (handy for QA in headless browsers, which only have a software GPU).
 */
export function weakGpu(): boolean {
  if (cached !== null) return cached;
  try {
    const pref = window.localStorage?.getItem("gw-gl");
    if (pref === "force") return (cached = false);
    if (pref === "off") return (cached = true);
  } catch {
    /* storage blocked: decide from the GPU */
  }
  try {
    const c = document.createElement("canvas");
    const opts = { failIfMajorPerformanceCaveat: true } as WebGLContextAttributes;
    const gl = (c.getContext("webgl2", opts) || c.getContext("webgl", opts)) as WebGLRenderingContext | null;
    if (!gl) return (cached = true);
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    cached = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = true;
  }
  return cached;
}

/**
 * Give a WebGL context back once its canvas has left the page. `renderer.dispose()` frees the
 * buffers but the context itself lives on until garbage collection, so route changes would pile
 * them up ("Too many active WebGL contexts"). A canvas that is still on the page is kept: an
 * effect that runs again builds its next renderer on the same canvas, and a lost context there
 * could never draw again.
 */
export function releaseContext(renderer: { forceContextLoss(): void }, canvas: HTMLCanvasElement) {
  window.setTimeout(() => {
    if (!canvas.isConnected) renderer.forceContextLoss();
  }, 0);
}
