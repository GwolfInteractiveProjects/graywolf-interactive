"use client";

import Link from "@/components/LocaleLink";
import { useEffect, useLayoutEffect, useRef } from "react";
import SplitLine from "@/components/cine/SplitLine";
import { markDirty, useScrollFrame } from "@/lib/cine/scroll";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Product names are mostly English: uppercase them as English unless they carry Turkish letters. */
export const nameLang = (name: string) => (/[çğıöşüÇĞİÖŞÜ]/.test(name) ? undefined : "en");

type MetaItem = { label: string; value: string; status?: string };

/**
 * Editorial opening: the title set across the full measure (fitted to the column width),
 * a mono meta strip, then the cover. The cover starts as an inset plate and opens to full
 * bleed as you scroll. The "inset" is a transform clip: the frame is scaled to the window
 * size and the image inside is counter-scaled, so the picture stays put on screen while
 * the window grows (compositor-only, no per-frame paint).
 */
export default function PdOpening({
  title,
  kicker,
  backHref,
  backText,
  meta,
  cover,
  coverAlt,
  caption,
}: {
  title: string;
  kicker: string;
  backHref: string;
  backText: string;
  meta: MetaItem[];
  cover: string;
  coverAlt: string;
  caption: string;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const fitRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const capRef = useRef<HTMLParagraphElement>(null);
  const geo = useRef({ top0: 0, pin: 1, W: 1, H: 1, gx: 0, live: false, last: -1 });

  const words = title.split(/\s+/).filter(Boolean);

  // Fit the title to the column: one line on wide screens, one word per line on phones.
  useIsoLayoutEffect(() => {
    const h = titleRef.current;
    const fit = fitRef.current;
    if (!h || !fit) return;
    const run = () => {
      const box = h.clientWidth;
      const narrow = window.matchMedia("(max-width: 767px)").matches;
      const fs = parseFloat(getComputedStyle(h).fontSize) || 100;
      let w = 0;
      if (narrow) {
        fit.querySelectorAll<HTMLElement>(".pd-title__word").forEach((el) => {
          w = Math.max(w, el.offsetWidth);
        });
      } else {
        w = fit.offsetWidth;
      }
      if (!w || !box) return;
      const cap = narrow ? 200 : Math.max(96, window.innerHeight * 0.34);
      const next = Math.min((fs * box) / w, cap);
      if (Math.abs(next - fs) > 0.5) h.style.fontSize = `${next.toFixed(2)}px`;
      markDirty();
    };
    run();
    // the fit resizes the very element it watches: refit on the next frame, never inside the
    // observer callback (Safari reports that as a "ResizeObserver loop" error)
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    });
    ro.observe(h);
    let alive = true;
    document.fonts?.ready.then(() => alive && run());
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [title]);

  // Measure the cover track once per resize; the frame callback only reads the rect.
  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    if (!wrap || !stage) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      const r = wrap.getBoundingClientRect();
      geo.current.top0 = r.top + window.scrollY;
      geo.current.pin = Math.max(1, wrap.offsetHeight - stage.offsetHeight);
      geo.current.W = stage.clientWidth;
      geo.current.H = stage.clientHeight;
      geo.current.gx = parseFloat(getComputedStyle(stage).paddingLeft) || 0;
      geo.current.live = !reduce;
      geo.current.last = -1;
      markDirty();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  useScrollFrame((vh) => {
    const g = geo.current;
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!g.live || !wrap || !stage || !frame || !img) return;
    const r = wrap.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const span = g.top0 + g.pin * 0.62;
    const raw = Math.min(1, Math.max(0, (g.top0 - r.top) / Math.max(1, span)));
    if (Math.abs(raw - g.last) < 0.0004) return;
    g.last = raw;
    const e = raw * raw * (3 - 2 * raw);

    const { W, H, gx } = g;
    const left = gx * (1 - e);
    const top = 0;
    const w = W - 2 * left;
    const h = H - H * 0.28 * (1 - e);
    const sx = w / W;
    const sy = h / H;
    const k = 1.14 - 0.14 * e;

    frame.dataset.live = "true";
    frame.style.transform = `translate3d(${left.toFixed(2)}px, ${top}px, 0) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
    img.style.transform = `scale(${(1 / sx).toFixed(5)}, ${(1 / sy).toFixed(5)}) translate3d(${(-left).toFixed(2)}px, 0, 0) translate3d(${W / 2}px, ${H / 2}px, 0) scale(${k.toFixed(4)}) translate3d(${-W / 2}px, ${-H / 2}px, 0)`;
    if (capRef.current) capRef.current.style.opacity = Math.max(0, (e - 0.72) / 0.28).toFixed(3);
  });

  return (
    <>
      <section className="pd-open" data-theme="light">
        <div className="cine-wrap">
          <div className="pd-open__top mono">
            <Link href={backHref} className="pd-open__back">
              {backText}
            </Link>
            <span className="pd-open__kicker">{kicker}</span>
          </div>
          <h1 className="pd-title" ref={titleRef} aria-label={title} lang={nameLang(title)}>
            <span className="pd-title__fit" ref={fitRef} aria-hidden="true">
              {words.map((word, i) => (
                <span className="pd-title__word" key={`${word}-${i}`}>
                  <SplitLine text={word} index={i} />
                </span>
              ))}
            </span>
          </h1>
          <dl className="pd-meta mono">
            {meta.map((m) => (
              <div className="pd-meta__cell" key={m.label}>
                <dt>{m.label}</dt>
                <dd>
                  {m.status ? <i className={`pd-meta__state pd-meta__state--${m.status}`} aria-hidden="true" /> : null}
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="pd-cover" data-theme="dark" ref={wrapRef}>
        <div className="pd-cover__stage" ref={stageRef}>
          <div className="pd-cover__frame" ref={frameRef}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              className="pd-cover__img"
              src={cover}
              alt={coverAlt}
              width={1376}
              height={768}
              fetchPriority="high"
            />
          </div>
          <p className="pd-cover__cap mono" ref={capRef}>
            {caption}
          </p>
        </div>
      </section>
    </>
  );
}
