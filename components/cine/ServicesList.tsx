"use client";

import { useState } from "react";
import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ServiceCard } from "@/lib/content";
import Edge from "@/components/cine/Edge";

/**
 * Black section. A big typographic index; hovering a row opens its offers.
 */
export default function ServicesList({
  services,
  showEdge = true,
  showHead = true,
}: {
  services: ServiceCard[];
  showEdge?: boolean;
  showHead?: boolean;
}) {
  const { t } = useI18n();
  const [active, setActive] = useState(-1);

  return (
    <section className="cine-services" id="hizmetler" data-theme="dark">
      {showEdge ? <Edge tone="ink" shape="shard" /> : null}
      <div className="cine-wrap">
        {showHead ? (
          <header className="cine-shead">
            <p className="cine-label mono">
              <span className="cine-label__num">02</span> {t("cine.services.label")}
            </p>
            <h2 className="cine-h2">{t("cine.services.title")}</h2>
            <p className="cine-shead__lead">{t("services.subtitle")}</p>
          </header>
        ) : null}

        <ol className="svc-list" onPointerLeave={() => setActive(-1)}>
          {services.map((s, i) => (
            <li
              key={s.slug}
              className={`svc-row${active === i ? " is-active" : ""}`}
              onPointerEnter={(e) => {
                // a finger-down also fires pointerenter: only a hovering pointer opens a row
                if (e.pointerType === "mouse" || e.pointerType === "pen") setActive(i);
              }}
            >
              <Link href={s.href} className="svc-row__link">
                <span className="svc-row__idx mono">0{i + 1}</span>
                <span className="svc-row__title">
                  <span className="svc-row__ghost" aria-hidden="true">
                    {s.titleKey ? t(s.titleKey) : s.titleFallback}
                  </span>
                  <span className="svc-row__main">{s.titleKey ? t(s.titleKey) : s.titleFallback}</span>
                </span>
                <span className="svc-row__desc">{s.descKey ? t(s.descKey) : s.descFallback}</span>
                <span className="svc-row__arrow" aria-hidden="true">
                  ↗
                </span>
                <span className="svc-row__media" aria-hidden="true">
                  <img src={s.cover} alt="" loading="lazy" width={640} height={360} />
                </span>
              </Link>
              <ul className="svc-row__offers mono">
                {s.offers.slice(0, 4).map((o) => (
                  <li key={o.id}>{t(o.titleKey)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        {showHead ? (
        <div className="cine-more">
          <Link href="/hizmetler" className="cine-btn">
            <span className="cine-btn__txt">
              <span>{t("cine.services.all")}</span>
              <span aria-hidden="true">{t("cine.services.all")}</span>
            </span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
        ) : null}
      </div>
    </section>
  );
}
