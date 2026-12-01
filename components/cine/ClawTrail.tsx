"use client";

import { useEffect, useRef } from "react";
import { sliceAlong } from "@/lib/cine/slice";
import { slash } from "@/lib/cine/sound";

/**
 * Claw marks behind the pointer, drawn on one full-screen canvas.
 *
 * - A hard, fast swipe leaves 3–4 claw marks along the swipe's own path: tapered,
 *   slightly fanned cuts with a shadowed recess, a lit upper lip and light leaking
 *   through (ember halo, hot core), which close a little and fade. The dark recess
 *   reads on light sections and the light core on dark ones, so a cut shows anywhere.
 * Text and cards the tear passes through are cut along it and fall (lib/cine/slice).
 */

type Pt = { x: number; y: number; t: number };

type Scar = {
  /** one resampled path per claw */
  strokes: { pts: { x: number; y: number }[]; widths: number[]; jitter: number[] }[];
  born: number;
  life: number;
  open: number;
  /** drawn over a light section: dark ink instead of light */
  light: boolean;
};

/**
 * Speeds are px per ms, measured over the last SPEED_WINDOW ms so single jumpy samples
 * never count. Only a deliberate, hard flick tears: it has to pass TEAR_START, peak above
 * TEAR_PEAK, average at least TEAR_AVG, cover MIN_TEAR_LEN and finish within
 * MAX_TEAR_MS. Ordinary moves, even quick repositioning, leave nothing.
 */
const SPEED_WINDOW = 80;
const TEAR_START = 5.5;
const TEAR_PEAK = 8;
const TEAR_AVG = 5.5;
const MAX_TEAR_MS = 360;
/** below this the swipe ends */
const TEAR_END = 2.4;
const MIN_TEAR_LEN = 240;
const TEAR_COOLDOWN = 600;
/** claws stay sheathed until the page's opening has played, plus this long */
const AFTER_INTRO_MS = 1200;
const MAX_TEAR_LEN = 720;
const MAX_SCARS = 7;
/** how long recent pointer samples are kept to seed a tear */
const HAIR_LIFE = 400;
const STEP = 5;

function resample(pts: { x: number; y: number }[], step: number) {
  if (pts.length < 2) return pts.slice();
  const out = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (seg === 0) continue;
    let d = step - carry;
    while (d <= seg) {
      const k = d / seg;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      d += step;
    }
    carry = seg - (d - step);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function smooth(pts: { x: number; y: number }[], passes = 2) {
  let p = pts;
  for (let n = 0; n < passes; n++) {
    p = p.map((q, i) => {
      if (i === 0 || i === p.length - 1) return q;
      return { x: (p[i - 1].x + q.x * 2 + p[i + 1].x) / 4, y: (p[i - 1].y + q.y * 2 + p[i + 1].y) / 4 };
    });
  }
  return p;
}

function normals(pts: { x: number; y: number }[]) {
  return pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l };
  });
}

/** low-frequency noise: random values smoothed so edges wobble, never zig-zag */
function softNoise(len: number, amp: number, passes = 3) {
  let v = Array.from({ length: len }, () => (Math.random() - 0.5) * 2 * amp);
  for (let pass = 0; pass < passes; pass++) {
    v = v.map((_, i) => (v[Math.max(0, i - 1)] + v[i] * 2 + v[Math.min(len - 1, i + 1)]) / 4);
  }
  return v;
}

function buildScar(path: Pt[], speed: number, now: number): Scar | null {
  const base = smooth(resample(path, STEP), 4);
  if (base.length < 6) return null;
  const n = normals(base);
  const hard = Math.max(0, speed - TEAR_PEAK);
  const claws = hard > 3 ? 4 : 3;
  const spacing = 15 + Math.min(4, hard);
  const strokes: Scar["strokes"] = [];
  for (let c = 0; c < claws; c++) {
    const off = (c - (claws - 1) / 2) * spacing;
    // outer claws touch down later and lift earlier, like a real paw
    const edge = Math.abs(c - (claws - 1) / 2) / ((claws - 1) / 2 || 1);
    const startCut = Math.floor(base.length * (0.03 + edge * 0.12 + Math.random() * 0.04));
    const endCut = Math.floor(base.length * (0.02 + edge * 0.1 + Math.random() * 0.04));
    const pts: { x: number; y: number }[] = [];
    for (let i = startCut; i < base.length - endCut; i++) {
      // the claws fan out slightly as the stroke drags on
      const k = (i - startCut) / Math.max(1, base.length - endCut - startCut);
      const o = off * (0.82 + 0.26 * k);
      pts.push({ x: base[i].x + n[i].x * o, y: base[i].y + n[i].y * o });
    }
    if (pts.length < 4) continue;
    const maxW = (6.5 + Math.min(2.5, hard * 0.6)) * (1 - edge * 0.25);
    const wob = softNoise(pts.length, 0.18);
    const widths = pts.map((_, i) => {
      const t = i / (pts.length - 1);
      // bites in fast, widest just before the middle, long thinning drag-out
      return maxW * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75) * (1 + wob[i]);
    });
    // torn-fibre edge: a slow wobble plus fine grain
    const slow = softNoise(pts.length, 0.9);
    const grain = softNoise(pts.length, 0.55, 1);
    strokes.push({ pts, widths, jitter: slow.map((v, i) => v + grain[i]) });
  }
  if (!strokes.length) return null;
  // ink follows the section the cut lands on
  const mid = base[Math.floor(base.length / 2)];
  const host = document.elementFromPoint(mid.x, mid.y)?.closest?.("[data-theme]") as HTMLElement | null;
  return {
    strokes,
    born: now,
    life: 2800,
    open: 120 + 200 / Math.max(1, speed),
    light: host?.dataset.theme === "light",
  };
}

/** One edge of a stroke, following its own width (side = +1 / -1). */
function edgeLine(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  widths: number[],
  jitter: number[],
  scale: number,
  count: number,
  side: number,
) {
  const n = normals(pts.slice(0, count));
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const d = side * (widths[i] * scale * 0.5 + 0.4) + jitter[i] * scale * (side > 0 ? 1 : 0.6);
    const x = pts[i].x + n[i].x * d;
    const y = pts[i].y + n[i].y * d;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}

function tracePolygon(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  widths: number[],
  jitter: number[],
  scale: number,
  count: number,
) {
  const n = normals(pts.slice(0, count));
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const w = widths[i] * scale * 0.5;
    const j = jitter[i] * scale;
    const x = pts[i].x + n[i].x * (w + j);
    const y = pts[i].y + n[i].y * (w + j);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = count - 1; i >= 0; i--) {
    const w = widths[i] * scale * 0.5;
    const j = jitter[i] * scale * 0.6;
    ctx.lineTo(pts[i].x - n[i].x * (w - j), pts[i].y - n[i].y * (w - j));
  }
  ctx.closePath();
}

export default function ClawTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    resize();

    const hair: Pt[] = [];
    const scars: Scar[] = [];
    let swipe: Pt[] | null = null;
    let swipeLen = 0;
    let swipeStart = 0;
    let swipePeak = 0;
    let speed = 0;
    let last: Pt | null = null;
    const recent: Pt[] = [];
    let raf = 0;
    let lastScarAt = 0;

    // armed only once the page's intro (data-intro) is done, so the opening is never torn;
    // a new page with its own intro sheathes the claws again until that one is done too
    let armedAt = Infinity;
    const syncArmed = () => {
      const host = document.querySelector<HTMLElement>("[data-intro]");
      const done = !host || host.dataset.intro === "done";
      if (!done) armedAt = Infinity;
      else if (armedAt === Infinity) armedAt = performance.now() + AFTER_INTRO_MS;
    };
    syncArmed();
    const introWatch = new MutationObserver(syncArmed);
    introWatch.observe(document.body, { subtree: true, childList: true, attributeFilter: ["data-intro"] });
    const armed = (now: number) => now >= armedAt;

    const endSwipe = (now: number) => {
      // time over which swipeLen was covered (the seed points before the start don't count)
      const dur = swipe && swipe.length > 1 ? swipe[swipe.length - 1].t - swipeStart : Infinity;
      const avg = swipeLen / Math.max(1, dur);
      if (
        swipe &&
        swipeLen >= MIN_TEAR_LEN &&
        swipePeak >= TEAR_PEAK &&
        avg >= TEAR_AVG &&
        dur <= MAX_TEAR_MS &&
        now - lastScarAt > TEAR_COOLDOWN
      ) {
        const scar = buildScar(swipe, swipePeak, now);
        if (scar) {
          sliceAlong(smooth(resample(swipe, STEP), 3), scar.open);
          const vw = window.innerWidth || 1;
          slash(
            swipe[0].x / vw,
            swipe[swipe.length - 1].x / vw,
            scar.strokes.length,
            Math.min(1, (swipePeak - TEAR_PEAK) / 6),
          );
          scars.push(scar);
          if (scars.length > MAX_SCARS) scars.shift();
          lastScarAt = now;
        }
      }
      swipe = null;
      swipeLen = 0;
      swipePeak = 0;
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const addPoint = (x: number, y: number, t: number) => {
      recent.push({ x, y, t });
      while (recent.length > 2 && t - recent[0].t > SPEED_WINDOW) recent.shift();
      if (last) {
        const d = Math.hypot(x - last.x, y - last.y);
        let path = 0;
        for (let i = 1; i < recent.length; i++) {
          path += Math.hypot(recent[i].x - recent[i - 1].x, recent[i].y - recent[i - 1].y);
        }
        speed = path / Math.max(24, t - recent[0].t);
        if (!swipe && speed > TEAR_START && armed(t)) {
          swipeStart = last.t;
          // begin the tear a few samples back so it starts where the flick did
          swipe = hair
            .filter((p) => t - p.t < 60)
            .slice(-4)
            .map((p) => ({ ...p }));
          swipeLen = 0;
        }
        if (swipe) {
          swipe.push({ x, y, t });
          swipeLen += d;
          swipePeak = Math.max(swipePeak, speed);
          if (speed < TEAR_END || swipeLen > MAX_TEAR_LEN) endSwipe(t);
        }
      }
      last = { x, y, t };
      const tail = hair[hair.length - 1];
      if (!tail || Math.hypot(x - tail.x, y - tail.y) >= 3) hair.push({ x, y, t });
      if (hair.length > 240) hair.splice(0, hair.length - 240);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const list = e.getCoalescedEvents?.() ?? [];
      if (list.length) for (const c of list) addPoint(c.clientX, c.clientY, c.timeStamp);
      else addPoint(e.clientX, e.clientY, e.timeStamp);
      kick();
    };
    const onLeave = () => {
      endSwipe(performance.now());
      last = null;
      recent.length = 0;
    };

    // the recent path is kept only to seed a tear; nothing is drawn for ordinary movement
    const trimHair = (now: number) => {
      while (hair.length && now - hair[0].t > HAIR_LIFE) hair.shift();
    };

    const drawScar = (s: Scar, now: number) => {
      const age = now - s.born;
      const reveal = Math.min(1, age / s.open);
      const revealE = 1 - Math.pow(1 - reveal, 3);
      // hold, then close a little and fade
      const fade = Math.max(0, (age - 650) / (s.life - 650));
      const fadeE = fade * fade * (3 - 2 * fade);
      const alpha = 1 - fadeE;
      const scale = 1 - fadeE * 0.35;
      // light leaking through the cut: hottest as it opens, then a steady glow that fades
      // with the mark. The dark recess reads on light sections, the light on dark ones.
      const heat = (0.6 + 0.4 * Math.max(0, 1 - age / 700)) * alpha;
      const L = s.light;


      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const st of s.strokes) {
        const count = Math.max(2, Math.floor(st.pts.length * revealE));
        const flat = st.jitter.map((j) => j * 0.35);
        // light comes from above: the upper lip catches it, the lower lip is in shade
        const nn = normals(st.pts);
        const avgNy = nn.reduce((m, q) => m + q.y, 0) / nn.length;
        const lit = avgNy < 0 ? 1 : -1;

        // cast shadow + the recess itself
        ctx.save();
        ctx.shadowColor = `rgba(0,0,0,${(L ? 0.3 : 0.7) * alpha})`;
        ctx.shadowBlur = L ? 5 : 8;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = L ? `rgba(46,44,42,${0.8 * alpha})` : `rgba(16,17,20,${0.94 * alpha})`;
        tracePolygon(ctx, st.pts, st.widths, st.jitter, scale, count);
        ctx.fill();
        ctx.restore();

        // the far wall, in shade: darker towards the shaded lip
        ctx.fillStyle = L ? `rgba(12,12,12,${0.78 * alpha})` : `rgba(0,0,0,${0.92 * alpha})`;
        tracePolygon(ctx, st.pts, st.widths, flat, scale * 0.62, count);
        ctx.fill();

        // light through the cut: an ember halo around a hot, near-white core
        if (heat > 0.01) {
          const still = st.jitter.map(() => 0);
          ctx.save();
          ctx.shadowColor = `rgba(255,42,58,${0.9 * heat})`;
          ctx.shadowBlur = 12;
          ctx.fillStyle = `rgba(255,78,62,${0.85 * heat})`;
          tracePolygon(ctx, st.pts, st.widths, still, scale * 0.34, count);
          ctx.fill();
          ctx.shadowColor = `rgba(255,200,180,${0.8 * heat})`;
          ctx.shadowBlur = 5;
          ctx.fillStyle = `rgba(255,240,232,${0.95 * heat})`;
          tracePolygon(ctx, st.pts, st.widths, still, scale * 0.13, count);
          ctx.fill();
          ctx.restore();
        }

        // the near wall catches a sliver of light just inside the lit lip
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(255,255,255,${(L ? 0.22 : 0.12) * alpha})`;
        edgeLine(ctx, st.pts, st.widths, flat, scale * 0.62, count, lit);
        ctx.stroke();

        // lips: raised, lit edge with its own small shadow; a crisp dark shaded edge
        ctx.save();
        ctx.shadowColor = `rgba(0,0,0,${(L ? 0.25 : 0.5) * alpha})`;
        ctx.shadowBlur = 2;
        ctx.shadowOffsetY = 1;
        ctx.lineWidth = L ? 1.4 : 1.1;
        ctx.strokeStyle = L ? `rgba(255,255,255,${0.95 * alpha})` : `rgba(232,242,246,${0.6 * alpha})`;
        edgeLine(ctx, st.pts, st.widths, st.jitter, scale, count, lit);
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(0,0,0,${(L ? 0.45 : 0.6) * alpha})`;
        edgeLine(ctx, st.pts, st.widths, st.jitter, scale, count, -lit);
        ctx.stroke();
      }
    };

    function frame() {
      raf = 0;
      const now = performance.now();
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      // pointer stopped mid-swipe: close it out
      if (swipe && last && now - last.t > 60) endSwipe(now);
      trimHair(now);
      for (let i = scars.length - 1; i >= 0; i--) {
        if (now - scars[i].born > scars[i].life) scars.splice(i, 1);
      }
      for (const s of scars) drawScar(s, now);
      if (scars.length || swipe) kick();
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      introWatch.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas className="cine-claw" ref={ref} aria-hidden="true" />;
}
