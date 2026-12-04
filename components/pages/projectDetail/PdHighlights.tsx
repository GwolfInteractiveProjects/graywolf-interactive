"use client";

import { useEffect, useRef } from "react";
import { markDirty, progressOf, useScrollFrame } from "@/lib/cine/scroll";

/**
 * Highlights on ink: on wide screens the section pins and a strip of numbered panels runs
 * sideways with the scroll. On phones, and with reduced motion, it is a staggered list.
 */
export default function PdHighlights({
  num,
  label,
  lead,
  items,
}: {
  num: string;
  label: string;
  lead: string;
  items: string[];
}) {
  const secRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const st = useRef({ on: false, dist: 0, last: -1 });

  useEffect(() => {
    const sec = secRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!sec || !stage || !track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia("(min-width: 900px)");
    const measure = () => {
      const on = !reduce && wide.matches;
      const dist = on ? Math.max(0, track.scrollWidth - stage.clientWidth) : 0;
      st.current = { on, dist, last: -1 };
      sec.dataset.pin = on ? "true" : "false";
      sec.style.height = on ? `${Math.round(dist + window.innerHeight * 1.15)}px` : "";
      if (!on) {
        track.style.transform = "";
        if (barRef.current) barRef.current.style.transform = "";
      }
      markDirty();
    };
    measure();
    // measuring sets the section height: do it on the next frame, not inside the observer
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(stage);
    ro.observe(track);
    wide.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      wide.removeEventListener("change", measure);
    };
  }, [items.length]);

  useScrollFrame((vh) => {
    const s = st.current;
    const sec = secRef.current;
    const track = trackRef.current;
    if (!s.on || !sec || !track) return;
    const r = sec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const p = progressOf(sec, vh, "pin");
    if (Math.abs(p - s.last) < 0.0004) return;
    s.last = p;
    track.style.transform = `translate3d(${(-p * s.dist).toFixed(2)}px, 0, 0)`;
    if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
  });

  const total = String(items.length).padStart(2, "0");

  return (
    <section className="pd-hl" data-theme="dark" ref={secRef} data-pin="false">
      <div className="pd-hl__stage" ref={stageRef}>
        <div className="pd-hl__track" ref={trackRef}>
          <header className="pd-hl__head">
            <p className="cine-label mono">
              <span className="cine-label__num">{num}</span> {label}
            </p>
            <h2 className="pd-hl__title">{label}</h2>
            <p className="pd-hl__lead">{lead}</p>
            <p className="pd-hl__count mono">
              {total} <span aria-hidden="true">/</span> {label}
            </p>
          </header>
          <ol className="pd-hl__list">
            {items.map((item, i) => (
              <li className="pd-hl__panel" key={item} data-reveal style={{ ["--i" as string]: i % 2 }}>
                <span className="pd-hl__n mono">{String(i + 1).padStart(2, "0")}</span>
                <span className="pd-hl__big" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="pd-hl__text">{item}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="pd-hl__rail cine-wrap" aria-hidden="true">
          <span className="pd-hl__railTrack">
            <span className="pd-hl__bar" ref={barRef} />
          </span>
        </div>
      </div>
    </section>
  );
}
