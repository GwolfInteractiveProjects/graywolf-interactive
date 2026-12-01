"use client";

import { useEffect, useRef } from "react";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";

type Chapter = { num: string; label: string; paras: string[] };

/**
 * The read: the lead as a pull quote, then the text in a magazine layout (a narrow sticky
 * column holds the chapter number and label, the copy runs on the right). A full-bleed
 * plate re-uses the cover with a tighter crop and an ink-on-paper duotone in CSS.
 */
export default function PdStory({
  lead,
  quoteBy,
  chapters,
  plate,
  plateCaption,
}: {
  lead: string;
  quoteBy: string;
  chapters: Chapter[];
  plate: string;
  plateCaption: string;
}) {
  const plateRef = useRef<HTMLElement>(null);
  const plateImg = useRef<HTMLImageElement>(null);
  const last = useRef(-1);
  const still = useRef(true);

  useEffect(() => {
    still.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useScrollFrame((vh) => {
    const el = plateRef.current;
    const img = plateImg.current;
    if (still.current || !el || !img) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const p = progressOf(el, vh, "pass");
    if (Math.abs(p - last.current) < 0.0005) return;
    last.current = p;
    img.style.transform = `translate3d(0, ${((0.5 - p) * 14).toFixed(3)}%, 0) scale(1.3)`;
  });

  const [first, ...rest] = chapters;

  return (
    <section className="pd-read" data-theme="light">
      {lead ? (
        <div className="cine-wrap pd-quote">
          <figure className="pd-quote__fig" data-reveal>
            <span className="pd-quote__mark" aria-hidden="true">
              <svg viewBox="0 0 64 48" width="64" height="48">
                <path d="M27 4C14 9 5 19 5 32c0 7 4 12 10 12s10-4 10-10-4-10-10-10c-1 0-2 0-3 1 1-8 7-14 16-18" />
                <path d="M59 4C46 9 37 19 37 32c0 7 4 12 10 12s10-4 10-10-4-10-10-10c-1 0-2 0-3 1 1-8 7-14 16-18" />
              </svg>
            </span>
            <blockquote className="pd-quote__text">
              <p>{lead}</p>
            </blockquote>
            <figcaption className="pd-quote__by mono">— {quoteBy}</figcaption>
          </figure>
        </div>
      ) : null}

      {first ? <PdChapter chapter={first} dropCap /> : null}

      <figure className="pd-plate" ref={plateRef}>
        <div className="pd-plate__crop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={plateImg} src={plate} alt="" width={1376} height={768} loading="lazy" decoding="async" />
        </div>
        <figcaption className="pd-plate__cap cine-wrap mono">{plateCaption}</figcaption>
      </figure>

      {rest.map((c) => (
        <PdChapter key={c.num} chapter={c} />
      ))}
    </section>
  );
}

function PdChapter({ chapter, dropCap = false }: { chapter: Chapter; dropCap?: boolean }) {
  return (
    <div className="cine-wrap pd-chap">
      <aside className="pd-chap__side">
        <div className="pd-chap__stick">
          <span className="pd-chap__num">{chapter.num}</span>
          <span className="pd-chap__label mono">{chapter.label}</span>
        </div>
      </aside>
      <div className={`pd-chap__body${dropCap ? " pd-chap__body--cap" : ""}`}>
        {chapter.paras.map((para, i) => (
          <p key={`${i}-${para.slice(0, 12)}`} data-reveal style={{ ["--i" as string]: Math.min(i, 3) }}>
            {para}
          </p>
        ))}
      </div>
    </div>
  );
}
