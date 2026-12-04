"use client";

import SplitLine from "@/components/cine/SplitLine";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ServiceCard } from "@/lib/content";
import { pad2, scrollToPanel, shPanelId } from "./data";

/**
 * Paper hero. A wide two-line headline on a strict 12-column grid, a hairline that draws in
 * on load, and a mono index of the disciplines that jumps to their panels.
 */
export default function ShHero({ services }: { services: ServiceCard[] }) {
  const { t } = useI18n();
  const n = services.length;

  return (
    <section className="sh-hero" data-theme="light" aria-labelledby="sh-hero-title">
      <div className="sh-hero__grid" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ ["--c" as string]: i }} />
        ))}
      </div>

      <div className="cine-wrap sh-hero__inner">
        <div className="sh-hero__top mono">
          <span className="sh-hero__kicker">
            <span className="sh-hero__range">01—{pad2(n)}</span>
            {t("servicesHub.hero.kicker")}
          </span>
          <span className="sh-hero__place">{t("servicesHub.hero.place")}</span>
        </div>

        <h1 className="sh-hero__title" id="sh-hero-title">
          <SplitLine text={t("servicesHub.hero.l1")} index={0} />
          <SplitLine text={t("servicesHub.hero.l2")} index={1} />
        </h1>

        <div className="sh-hero__rule" aria-hidden="true" />

        <div className="sh-hero__foot">
          <div className="sh-hero__intro">
            <p className="sh-hero__lead">{t("servicesHub.hero.lead")}</p>
            <dl className="sh-hero__meta">
              <div>
                <dt className="mono">{t("servicesHub.hero.metaDisc")}</dt>
                <dd>{pad2(n)}</dd>
              </div>
              <div>
                <dt className="mono">{t("servicesHub.hero.metaModels")}</dt>
                <dd>03</dd>
              </div>
            </dl>
          </div>

          <nav className="sh-index" aria-label={t("servicesHub.hero.index")}>
            <p className="sh-index__head mono">{t("servicesHub.hero.index")}</p>
            <ol>
              {services.map((s, i) => (
                <li key={s.slug} style={{ ["--i" as string]: i }}>
                  <a
                    href={`#${shPanelId(s.slug)}`}
                    className="sh-index__link"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToPanel(i, n, s.slug);
                    }}
                  >
                    <span className="sh-index__num mono">{pad2(i + 1)}</span>
                    <span className="sh-index__name">{s.titleKey ? t(s.titleKey) : s.titleFallback}</span>
                    <span className="sh-index__arrow" aria-hidden="true">
                      ↓
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <p className="sh-hero__scroll mono" aria-hidden="true">
          <span className="sh-hero__scrollLine" />
          {t("servicesHub.hero.scroll")}
        </p>
      </div>
    </section>
  );
}
