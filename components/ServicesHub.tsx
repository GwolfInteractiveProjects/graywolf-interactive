"use client";

import PageShell from "@/components/cine/PageShell";
import PageHero from "@/components/cine/PageHero";
import ServicesList from "@/components/cine/ServicesList";
import CtaBand from "@/components/cine/CtaBand";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ServiceCard } from "@/lib/content";

export default function ServicesHub({ services }: { services: ServiceCard[] }) {
  const { t } = useI18n();
  return (
    <PageShell titleKey="services.hub.metaTitle" descKey="services.hub.metaDesc">
      <PageHero
        label={t("services.hub.eyebrow")}
        title={t("services.hub.title")}
        lead={t("services.hub.lead")}
        meta={<span>{t("cine.hero.disciplines")}</span>}
      />
      <section className="ph-note" data-theme="dark">
        <div className="cine-wrap">
          <p className="ph-note__text" data-reveal>
            {t("services.hub.body")}
          </p>
        </div>
      </section>
      <ServicesList services={services} showEdge={false} showHead={false} />
      <CtaBand text={t("services.hub.cta")} />
    </PageShell>
  );
}
