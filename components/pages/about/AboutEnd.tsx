"use client";
/* eslint-disable @next/next/no-img-element -- images are unoptimized site-wide (next.config); the brand mark is a small framed plate */

import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import Chapter from "./Chapter";
import { ABOUT_FOUNDED } from "./AboutHero";

/** Back page of the studio book: an open sentence that hands the next page to the reader, and a colophon. */
export default function AboutEnd() {
  const { t } = useI18n();
  return (
    <section className="ab2-end" id="ab2-end" data-theme="light">
      <div className="cine-wrap">
        <Chapter n="06" titleKey="about.ch.colophon" />
        <p className="mono ab2-end__lead" data-reveal>
          {t("about.cta")}
        </p>
        <Link href="/#iletisim" className="ab2-end__link" data-reveal>
          <span className="ab2-end__ln">{t("about.end.l1")}</span>{" "}
          <span className="ab2-end__key">{t("about.end.key")}</span>{" "}
          <span className="ab2-end__ln ab2-end__ln--nar">{t("about.end.l2")}</span>
          <span className="ab2-end__go" aria-hidden="true">
            →
          </span>
        </Link>
        <div className="ab2-end__btn" data-reveal style={{ ["--i" as string]: 1 }}>
          <Link href="/#iletisim" className="cine-btn cine-btn--dark">
            <span className="cine-btn__txt">
              <span>{t("about.end.btn")}</span>
              <span aria-hidden="true">{t("about.end.btn")}</span>
            </span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        <dl className="ab2-colo" data-reveal style={{ ["--i" as string]: 2 }}>
          <div className="ab2-colo__brand">
            <img src="/cine/gwolf-g-white.webp" alt="" width={640} height={689} loading="lazy" decoding="async" />
            <span className="mono">G-Wolf Interactive</span>
          </div>
          <div>
            <dt className="mono">{t("about.end.type")}</dt>
            <dd>{t("about.end.typeVal")}</dd>
          </div>
          <div>
            <dt className="mono">{t("about.end.place")}</dt>
            <dd>{t("about.hero.where")}</dd>
          </div>
          <div>
            <dt className="mono">{t("about.hero.est")}</dt>
            <dd>{ABOUT_FOUNDED}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
