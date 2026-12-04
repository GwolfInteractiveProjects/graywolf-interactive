"use client";

import { useRef, type ReactNode } from "react";
import Link from "@/components/LocaleLink";
import SplitLine from "@/components/cine/SplitLine";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";

/** Inner-page opening: back link, label, giant split title, lead and an optional cover. */
export default function PageHero({
  label,
  title,
  lead,
  back,
  meta,
  cover,
  coverAlt = "",
}: {
  label: string;
  title: string;
  lead?: string;
  back?: { href: string; text: string };
  meta?: ReactNode;
  cover?: string;
  coverAlt?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useScrollFrame((vh) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--p", progressOf(el, vh, "pass").toFixed(4));
  });

  const words = title.split(/\s+/);
  // break long titles into two balanced lines
  const mid = words.length > 2 ? Math.ceil(words.length / 2) : words.length;
  const l1 = words.slice(0, mid).join(" ");
  const l2 = words.slice(mid).join(" ");

  return (
    <section className={`ph${cover ? " ph--cover" : ""}`} data-theme="dark" ref={ref}>
      <div className="cine-wrap ph__inner">
        <div className="ph__top mono">
          {back ? (
            <Link href={back.href} className="ph__back">
              {back.text}
            </Link>
          ) : (
            <span />
          )}
          <span className="ph__label">
            <i className="dot dot--teal" aria-hidden="true" /> {label}
          </span>
        </div>
        <h1 className="ph__title">
          <SplitLine text={l1} index={0} />
          {l2 ? <SplitLine text={l2} index={1} accent /> : null}
        </h1>
        <div className="ph__foot">
          {lead ? <p className="ph__lead">{lead}</p> : <span />}
          {meta ? <div className="ph__meta mono">{meta}</div> : null}
        </div>
      </div>
      {cover ? (
        <div className="ph__cover" aria-hidden={coverAlt ? undefined : true}>
          <img src={cover} alt={coverAlt} width={1600} height={900} />
        </div>
      ) : null}
    </section>
  );
}
