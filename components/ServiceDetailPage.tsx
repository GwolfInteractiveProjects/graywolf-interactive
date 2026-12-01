"use client";

import PageShell from "@/components/cine/PageShell";
import PageHero from "@/components/cine/PageHero";
import CtaBand from "@/components/cine/CtaBand";
import Edge from "@/components/cine/Edge";
import ServiceIcon from "@/components/ServiceIcon";
import { useI18n } from "@/components/providers/I18nProvider";
import { SERVICE_PAGES, type ServicePageDef } from "@/lib/services";

const ORDER = ["saas", "mobil-uygulama", "mobil-oyun", "web-gelistirme"];

export default function ServiceDetailPage({ service }: { service: ServicePageDef }) {
  const { t } = useI18n();
  const idx = ORDER.indexOf(service.slug);
  const nextSlug = ORDER[(idx + 1) % ORDER.length];
  const next = SERVICE_PAGES[nextSlug];

  return (
    <PageShell titleKey={service.titleKey} descKey={service.descKey}>
      <PageHero
        back={{ href: "/hizmetler", text: t("common.backServices") }}
        label={t("common.service")}
        title={t(service.headingKey)}
        lead={t(service.leadKey)}
        cover={service.coverSrc}
        coverAlt={t(service.coverAltKey)}
      />

      <section className="dt-prose" data-theme="light">
        <Edge tone="paper" shape="shard" />
        <div className="cine-wrap dt-prose__grid">
          <p className="cine-label mono">
            <span className="cine-label__num">01</span> {t("common.whatWeBuild")}
          </p>
          <p className="dt-prose__big" data-reveal>
            {t(service.bodyKey)}
          </p>
          <p className="dt-prose__small" data-reveal>
            {t(service.body2Key)}
          </p>
        </div>
      </section>

      <section className="dt-offers" data-theme="dark">
        <Edge tone="ink" shape="shard" />
        <div className="cine-wrap">
          <header className="cine-shead">
            <p className="cine-label mono">
              <span className="cine-label__num">02</span> {t("common.offersKicker")}
            </p>
            <h2 className="cine-h2">{t(service.offersTitleKey)}</h2>
          </header>
          <div className="dt-offers__grid">
            {service.offers.map((offer, i) => (
              <article className="dt-offer" id={offer.id} key={offer.id} data-reveal>
                <div className="dt-offer__top">
                  <span className="dt-offer__icon">
                    <ServiceIcon name={offer.icon} />
                  </span>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="dt-offer__title">{t(offer.titleKey)}</h3>
                <p className="dt-offer__body">{t(offer.bodyKey)}</p>
                <p className="mono dt-offer__get">{t("common.youGet")}</p>
                <ul className="dt-list">
                  {offer.itemKeys.map((key) => (
                    <li key={key}>{t(key)}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="dt-how" data-theme="light">
        <Edge tone="paper" shape="dome" />
        <div className="cine-wrap">
          <header className="cine-shead">
            <p className="cine-label mono">
              <span className="cine-label__num">03</span> {t("cine.process.label")}
            </p>
            <h2 className="cine-h2">{t(service.howTitleKey)}</h2>
          </header>
          <ol className="dt-how__list">
            {service.how.map((step, i) => (
              <li key={step.titleKey} className="dt-how__item" data-reveal>
                <span className="dt-how__num">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{t(step.titleKey)}</h3>
                  <p>{t(step.bodyKey)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="dt-stack" data-theme="dark">
        <Edge tone="ink" shape="shard" />
        <div className="cine-wrap dt-stack__grid">
          <div data-reveal>
            <p className="cine-label mono">
              <span className="cine-label__num">04</span> {t("common.techStack")}
            </p>
            <ul className="dt-tags">
              {service.techItems.map((item) => (
                <li key={item} className="mono">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div data-reveal>
            <p className="cine-label mono">
              <span className="cine-label__num">05</span> {t("common.outcomes")}
            </p>
            <ul className="dt-list dt-list--big">
              {service.outcomeKeys.map((key) => (
                <li key={key}>{t(key)}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <CtaBand
        text={t(service.ctaKey)}
        href={`/?topic=${service.topic}#iletisim`}
        next={next ? { href: `/hizmetler/${next.slug}`, label: t(next.headingKey) } : undefined}
      />
    </PageShell>
  );
}
