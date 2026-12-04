import { scrollToTarget } from "@/lib/cine/scroll";

/** Language-neutral platform and stack names per service line (proper nouns, not copy). */
export const SH_META: Record<string, { platform: string[]; stack: string[] }> = {
  saas: {
    platform: ["Web", "API"],
    stack: ["Node.js", "NestJS", "FastAPI", "PostgreSQL", "Redis", "Stripe", "AWS"],
  },
  "mobil-uygulama": {
    platform: ["iOS", "Android"],
    stack: ["Swift", "SwiftUI", "Kotlin", "Compose", "Flutter", "Firebase", "Fastlane"],
  },
  "mobil-oyun": {
    platform: ["iOS", "Android"],
    stack: ["Unity", "C#", "URP", "Addressables", "PlayFab", "Adjust"],
  },
  "web-gelistirme": {
    platform: ["Web", "PWA"],
    stack: ["Next.js", "React", "TypeScript", "Node.js", "PostgreSQL", "Vercel"],
  },
};

export const SH_TRACK_ID = "sh-track";

export function shPanelId(slug: string) {
  return `sh-${slug}`;
}

export function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/**
 * Scroll to discipline `i`. When the track runs horizontally the panel's anchor is inside a
 * pinned stage, so the target is the matching point of the pinned scroll range instead.
 */
export function scrollToPanel(i: number, count: number, slug: string) {
  const track = document.getElementById(SH_TRACK_ID);
  if (track && track.dataset.mode === "h") {
    const top = track.getBoundingClientRect().top + window.scrollY;
    const range = Math.max(0, track.offsetHeight - window.innerHeight);
    const f = count > 1 ? i / (count - 1) : 0;
    scrollToTarget(top + range * stopToProgress(f, count));
    return;
  }
  const el = document.getElementById(shPanelId(slug));
  if (el) scrollToTarget(el);
}

/** Dwell: each stop holds for a stretch of scroll before the next slide begins. */
const DWELL = 0.35;

/** Maps pinned progress (0..1) to a fractional panel position (0..count-1) with dwell at each stop. */
export function progressToStop(p: number, count: number) {
  const segs = Math.max(1, count - 1);
  // total = segs slides + count dwells, laid out as dwell, slide, dwell, slide ... dwell
  const unit = 1 / (segs + DWELL * count);
  const dwell = unit * DWELL;
  let t = p;
  for (let k = 0; k < segs; k++) {
    if (t <= dwell) return k;
    t -= dwell;
    if (t <= unit) {
      const x = t / unit;
      // ease-in-out (cubic) for a settled, deliberate slide
      const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      return k + e;
    }
    t -= unit;
  }
  return segs;
}

/** Inverse of progressToStop for whole stops: the progress at the middle of stop `f*(count-1)`. */
function stopToProgress(f: number, count: number) {
  const segs = Math.max(1, count - 1);
  const k = Math.round(f * segs);
  const unit = 1 / (segs + DWELL * count);
  const dwell = unit * DWELL;
  return Math.min(1, k * (dwell + unit) + dwell / 2);
}
