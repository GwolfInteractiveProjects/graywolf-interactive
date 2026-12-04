"use client";

import Link from "@/components/LocaleLink";
import { useRef, useState, type PointerEvent } from "react";
import { nameLang } from "@/components/pages/projectDetail/PdOpening";

/**
 * Closing spread on ink: the next case study's title, full viewport. On a mouse the next
 * cover opens behind the title as a circle grown from the cursor; on touch it is simply shown.
 */
export default function PdNext({
  href,
  title,
  cover,
  label,
  hint,
  backHref,
  backText,
  issue,
}: {
  href: string;
  title: string;
  cover: string | null;
  label: string;
  hint: string;
  backHref: string;
  backText: string;
  issue: string;
}) {
  const coverRef = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  const [imgOk, setImgOk] = useState(true);

  const enter = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = coverRef.current;
    if (el) {
      const r = e.currentTarget.getBoundingClientRect();
      el.style.setProperty("--x", `${Math.round(e.clientX - r.left)}px`);
      el.style.setProperty("--y", `${Math.round(e.clientY - r.top)}px`);
    }
    setOn(true);
  };

  return (
    <section className="pd-next" data-theme="dark">
      <Link
        href={href}
        className={`pd-next__link${on ? " is-on" : ""}`}
       
        onPointerEnter={enter}
        onPointerLeave={() => setOn(false)}
      >
        {cover && imgOk ? (
          <span className="pd-next__cover" ref={coverRef} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt="" width={1376} height={768} loading="lazy" decoding="async" onError={() => setImgOk(false)} />
          </span>
        ) : null}
        <span className="pd-next__inner cine-wrap">
          <span className="pd-next__label mono">
            <span className="pd-next__tick" aria-hidden="true" />
            {label}
          </span>
          <span className="pd-next__title" lang={nameLang(title)}>
            {title}
          </span>
          <span className="pd-next__hint mono">
            {hint}
            <span className="pd-next__arrow" aria-hidden="true">
              →
            </span>
          </span>
        </span>
      </Link>
      <div className="pd-next__bar cine-wrap mono">
        <Link href={backHref} className="pd-next__back">
          {backText}
        </Link>
        <span>{issue}</span>
      </div>
    </section>
  );
}
