"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { MARK_PATHS, MARK_VIEW } from "@/lib/cine/markPaths";

/** never shorter than this, so the drawing reads as a deliberate gesture rather than a flash */
const MIN_MS = 2600;
const MIN_MS_REPEAT = 1300;
/** give up waiting and open anyway: the hero has its own fallbacks */
const MAX_MS = 15000;
/** chrome settling over the finished engraving before the curtain opens */
const SETTLE_MS = 1150;
const LEAVE_MS = 1250;
/** the big shapes start first; the last, smallest cuts start this far into the progress */
const LAST_START = 0.44;
const PART_SPAN = 0.52;

type Group = "wolf" | "model" | "images" | "fonts";
const GROUPS: Group[] = ["wolf", "model", "images", "fonts"];
const WEIGHT: Record<Group, number> = { wolf: 0.55, model: 0.2, images: 0.17, fonts: 0.08 };

function loadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

function loadFile(url: string, onBytes: (f: number) => void) {
  return fetch(url)
    .then(async (res) => {
      const total = Number(res.headers.get("content-length")) || 0;
      if (!res.body || !total) {
        await res.arrayBuffer();
        return;
      }
      const reader = res.body.getReader();
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        got += value.byteLength;
        onBytes(Math.min(1, got / total));
      }
    })
    .catch(() => undefined)
    .finally(() => onBytes(1));
}

/**
 * First-load curtain for the home page. The G-wolf mark is engraved line by line, part by
 * part, as the wolf, the 3D mark, the images and the fonts arrive; when everything is in, the
 * white emblem rises into the engraving and a light crosses it. Then it opens by itself or, on a
 * first visit with sound on, asks to enter (that click is what lets the opening's audio play).
 */
export default function Preloader({
  wolf,
  files,
  images,
  repeat,
  needGate,
  onEnter,
  onGone,
}: {
  /** 0..1, reported by the wolf stage */
  wolf: number;
  files: string[];
  images: string[];
  repeat: boolean;
  needGate: () => boolean;
  /** null: opened by itself; true / false: entered with / without sound */
  onEnter: (withSound: boolean | null) => void;
  onGone: () => void;
}) {
  const { t } = useI18n();
  const [phase, setPhase] = useState<"load" | "full" | "gate" | "leave">("load");
  const strokeRefs = useRef<(SVGPathElement | null)[]>([]);
  const barRef = useRef<HTMLElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const prog = useRef<Record<Group, number>>({ wolf: 0, model: 0, images: 0, fonts: 0 });
  const wolfRef = useRef(wolf);
  wolfRef.current = wolf;
  const left = useRef(false);
  const cb = useRef({ needGate, onEnter, onGone });
  cb.current = { needGate, onEnter, onGone };

  // start every download once
  useEffect(() => {
    const p = prog.current;
    const parts = new Map<string, number>();
    files.forEach((url) =>
      loadFile(url, (f) => {
        parts.set(url, f);
        let sum = 0;
        parts.forEach((v) => (sum += v));
        p.model = files.length ? sum / files.length : 1;
      }),
    );
    if (!files.length) p.model = 1;
    // images already in the page count too: the ones further down are lazy, so ask for them now
    const all = Array.from(new Set([...images, ...Array.from(document.images, (i) => i.currentSrc || i.src)])).filter(
      (s) => s && !s.startsWith("data:"),
    );
    let got = 0;
    if (!all.length) p.images = 1;
    all.forEach((src) =>
      loadImage(src).then(() => {
        got += 1;
        p.images = got / all.length;
      }),
    );
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      p.fonts = 1;
    });
  }, [files, images]);

  const leave = (withSound: boolean | null) => {
    if (left.current) return;
    left.current = true;
    setPhase("leave");
    cb.current.onEnter(withSound);
    window.setTimeout(() => cb.current.onGone(), LEAVE_MS);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;

  // the parent learns about a repeat visit only after mounting: read it live so the loop is not
  // torn down (and the engraving restarted from 0) when it flips
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;

  // one loop while the curtain is up: ease the shown value toward the real one and engrave
  useEffect(() => {
    const start = performance.now();
    let shown = 0;
    let lastPct = -1;
    let raf = 0;
    let timer = 0;
    const tick = (now: number) => {
      const p = prog.current;
      p.wolf = Math.max(p.wolf, wolfRef.current);
      const elapsed = now - start;
      const real = elapsed > MAX_MS ? 1 : GROUPS.reduce((s, g) => s + WEIGHT[g] * Math.min(1, p[g]), 0);
      // never ahead of the clock, so even a warm cache gets the whole gesture
      const minMs = repeatRef.current ? MIN_MS_REPEAT : MIN_MS;
      const target = Math.min(real, Math.min(1, elapsed / minMs));
      shown += (target - shown) * 0.07;
      if (target >= 0.9995 && shown > 0.997) shown = 1;

      const last = Math.max(1, strokeRefs.current.length - 1);
      strokeRefs.current.forEach((el, i) => {
        if (!el) return;
        const local = Math.min(1, Math.max(0, (shown - (i / last) * LAST_START) / PART_SPAN));
        // ease each stroke so it starts and lands softly
        const e = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
        el.style.strokeDashoffset = (1 - e).toFixed(4);
      });
      const bar = barRef.current;
      if (bar) bar.style.transform = `scaleX(${shown.toFixed(4)})`;
      const pct = Math.floor(shown * 100);
      if (pct !== lastPct && countRef.current) {
        lastPct = pct;
        countRef.current.textContent = String(pct).padStart(3, "0");
      }
      if (shown >= 1) {
        setPhase("full");
        timer = window.setTimeout(() => {
          if (cb.current.needGate()) setPhase("gate");
          else leaveRef.current(null);
        }, SETTLE_MS);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- repeat is read through repeatRef
  }, []);

  // while asking, Enter / Space enter with sound and Escape enters quietly
  useEffect(() => {
    if (phase !== "gate") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leaveRef.current(false);
      // a focused button (enter / quiet) decides for itself through its own click
      else if ((e.target as HTMLElement | null)?.closest?.("button")) return;
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        leaveRef.current(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  return (
    <div className="cine-pre" data-phase={phase} role="status" aria-label={t("cine.loading")}>
      <div className="cine-pre__top mono" aria-hidden="true">
        <span className="cine-pre__roll">
          <span>G-Wolf Interactive</span>
        </span>
        <span className="cine-pre__roll">
          <span>{t("cine.hero.disciplines")}</span>
        </span>
      </div>

      <div className="cine-pre__center">
        <div className="cine-pre__mark" aria-hidden="true">
          {/* the engraving: a faint guide of the whole mark, then each part drawn over it */}
          <svg className="cine-pre__svg" viewBox={MARK_VIEW} preserveAspectRatio="xMidYMid meet">
            <g className="cine-pre__guide">
              {MARK_PATHS.map((d, i) => (
                <path key={i} d={d} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
            <g className="cine-pre__lines">
              {MARK_PATHS.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                  ref={(el) => {
                    strokeRefs.current[i] = el;
                  }}
                />
              ))}
            </g>
          </svg>
          {/* the white emblem, the same crop as the drawing, rising into it once everything is in */}
          <div className="cine-pre__chrome">
            <img src="/cine/gwolf-g-white.webp" alt="" width={640} height={689} />
            <span className="cine-pre__sheen" />
          </div>
        </div>

        <div className="cine-pre__gate" aria-hidden={phase !== "gate"}>
          <button
            type="button"
            className="cine-pre__enter"
            tabIndex={phase === "gate" ? 0 : -1}
            onClick={() => leave(true)}
          >
            <span className="cine-pre__ring" aria-hidden="true" />
            <span className="mono">{t("cine.gate.enter")}</span>
          </button>
          <button
            type="button"
            className="cine-pre__quiet mono"
            tabIndex={phase === "gate" ? 0 : -1}
            onClick={() => leave(false)}
          >
            {t("cine.gate.mute")}
          </button>
        </div>
      </div>

      <div className="cine-pre__bottom mono" aria-hidden="true">
        <span className="cine-pre__roll">
          <span>{t("cine.loading")}</span>
        </span>
        <span className="cine-pre__track">
          <i ref={barRef} />
        </span>
        <span className="cine-pre__roll cine-pre__count">
          <span>
            <span ref={countRef}>000</span>
            <em> / 100</em>
          </span>
        </span>
      </div>
    </div>
  );
}
