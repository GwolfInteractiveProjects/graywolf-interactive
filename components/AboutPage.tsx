"use client";

import Link from "next/link";
import PageShell from "@/components/cine/PageShell";
import PageHero from "@/components/cine/PageHero";
import CtaBand from "@/components/cine/CtaBand";
import Edge from "@/components/cine/Edge";
import { useI18n } from "@/components/providers/I18nProvider";

const FOCUS = [
  { key: "about.focus.mobile", href: "/hizmetler/mobil-uygulama" },
  { key: "about.focus.saas", href: "/hizmetler/saas" },
  { key: "about.focus.game", href: "/hizmetler/mobil-oyun" },
  { key: "about.focus.web", href: "/hizmetler/web-gelistirme" },
  { key: "about.focus.digital", href: "/#iletisim" },
] as const;

export default function AboutPage() {
  const { t } = useI18n();
  return (
    <PageShell titleKey="about.metaTitle" descKey="about.metaDesc">
      <PageHero label={t("about.eyebrow")} title={t("about.title")} lead={t("about.lead")} />

      <section className="ab-body" data-theme="light">
        <Edge tone="paper" shape="shard" />
        <div className="cine-wrap ab-body__grid">
          <p className="cine-label mono">
            <span className="cine-label__num">01</span> {t("cine.studio.label")}
          </p>
          <p className="ab-body__text" data-reveal>
            {t("about.body")}
          </p>
          <div className="ab-emblem" data-reveal aria-hidden="true">
            <img src="/cine/gwolf-g.webp" alt="" width={839} height={900} loading="lazy" />
          </div>
        </div>
      </section>

      <section className="ab-mv" data-theme="dark">
        <Edge tone="ink" shape="shard" />
        <div className="cine-wrap ab-mv__grid">
          <article className="ab-mv__card" data-reveal>
            <span className="mono ab-mv__k">
              <i className="dot dot--teal" aria-hidden="true" /> 01
            </span>
            <h2 className="cine-h2 ab-mv__title">{t("about.missionTitle")}</h2>
            <p>{t("about.mission")}</p>
          </article>
          <article className="ab-mv__card" data-reveal>
            <span className="mono ab-mv__k">
              <i className="dot dot--ember" aria-hidden="true" /> 02
            </span>
            <h2 className="cine-h2 ab-mv__title">{t("about.visionTitle")}</h2>
            <p>{t("about.vision")}</p>
          </article>
        </div>
      </section>

      <section className="ab-focus" data-theme="dark">
        <div className="cine-wrap">
          <p className="cine-label mono">
            <span className="cine-label__num">03</span> {t("about.focusTitle")}
          </p>
          <ul className="ab-focus__list">
            {FOCUS.map((item, i) => (
              <li key={item.key} data-reveal>
                <Link href={item.href} className="ab-focus__link">
                  <span className="mono">0{i + 1}</span>
                  <span className="ab-focus__txt">{t(item.key)}</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand text={t("about.cta")} />
    </PageShell>
  );
}
