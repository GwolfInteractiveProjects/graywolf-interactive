"use client";

import { useRef } from "react";
import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import type { Announcement } from "@/lib/content";
import Edge from "@/components/cine/Edge";

/** White section. The steel emblem catches a light that follows the cursor. */
export default function Studio({ announcements }: { announcements: Announcement[] }) {
  const { t, lang } = useI18n();
  const emblemRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = emblemRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
  };

  const formatDate = (value: string) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(lang, { year: "numeric", month: "short", day: "2-digit", timeZone: "Europe/Istanbul" });
  };

  return (
    <section className="cine-studio" id="studio" data-theme="light">
      <Edge tone="paper" shape="dome" />
      <div className="cine-wrap cine-studio__grid">
        <div className="cine-studio__copy">
          <p className="cine-label mono">
            <span className="cine-label__num">05</span> {t("cine.studio.label")}
          </p>
          <h2 className="cine-h2 cine-studio__title">{t("cine.studio.title")}</h2>
          <p className="cine-studio__body">{t("cine.studio.body")}</p>
          <Link href="/biz-kimiz" className="cine-btn cine-btn--dark">
            <span className="cine-btn__txt">
              <span>{t("cine.studio.cta")}</span>
              <span aria-hidden="true">{t("cine.studio.cta")}</span>
            </span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        <div
          className="cine-emblem"
          ref={emblemRef}
          onPointerMove={onMove}
          onPointerLeave={() => {
            emblemRef.current?.style.setProperty("--rx", "0deg");
            emblemRef.current?.style.setProperty("--ry", "0deg");
          }}
          aria-hidden="true"
        >
          <div className="cine-emblem__tilt">
            <img src="/cine/gwolf-g.webp" alt="" width={839} height={900} loading="lazy" />
            <span className="cine-emblem__sheen" />
          </div>
        </div>

        {announcements.length ? (
          <div className="cine-news">
            <p className="cine-label mono">{t("cine.news.label")}</p>
            <ul>
              {announcements.slice(0, 3).map((a) => (
                <li key={`${a.title}-${a.date}`}>
                  {a.date ? (
                    <time className="mono" dateTime={a.date}>
                      {formatDate(a.date)}
                    </time>
                  ) : null}
                  <span className="cine-news__title">{a.title}</span>
                  {a.summary ? <span className="cine-news__sum">{a.summary}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
