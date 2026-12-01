"use client";
/* eslint-disable @next/next/no-img-element -- images are unoptimized site-wide (next.config); the brand mark is a small framed plate */

import { useEffect, useRef, type ReactNode } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import Chapter from "./Chapter";

/** Splits the body copy around the marked phrases; each marked phrase is cut into words so the
 *  hairline under it can draw word by word and still wrap across lines. */
function markUp(body: string, marks: string[]): ReactNode[] {
  const found = marks
    .map((m) => m.trim())
    .filter(Boolean)
    .map((m) => ({ m, at: body.indexOf(m) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at);

  const out: ReactNode[] = [];
  let cursor = 0;
  found.forEach(({ m, at }, mi) => {
    if (at < cursor) return;
    if (at > cursor) out.push(body.slice(cursor, at));
    const words = m.split(/\s+/);
    out.push(
      <span className="ab2-u" key={`m${mi}`} data-u={mi}>
        {words.map((w, wi) => (
          <span key={wi}>
            <span className={`ab2-u__w${wi === words.length - 1 ? " ab2-u__w--end" : ""}`} style={{ transitionDelay: `${wi * 110}ms` }}>
              {w}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>,
    );
    cursor = at + m.length;
  });
  if (cursor < body.length) out.push(body.slice(cursor));
  return out;
}

export default function AboutStance() {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>(".ab2-u");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-on"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-on");
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -22% 0px", threshold: 1 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [lang]);

  return (
    <section className="ab2-stance" id="ab2-stance" data-theme="light">
      <div className="cine-wrap">
        <Chapter n="01" titleKey="about.ch.stance" />
        <div className="ab2-stance__grid">
          <aside className="ab2-stance__aside" data-reveal>
            <span className="ab2-stance__plate" aria-hidden="true">
              <img src="/cine/gwolf-g-white.webp" alt="" width={640} height={689} loading="lazy" decoding="async" />
            </span>
            <p>{t("about.body.aside")}</p>
          </aside>
          <p className="ab2-stance__p" ref={ref} key={lang}>
            {markUp(t("about.body"), t("about.body.marks").split("|"))}
          </p>
        </div>
      </div>
    </section>
  );
}
