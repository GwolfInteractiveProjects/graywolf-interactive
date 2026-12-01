"use client";

import PageShell from "@/components/cine/PageShell";
import SpecHero from "@/components/pages/serviceDetail/SpecHero";
import SpecBody from "@/components/pages/serviceDetail/SpecBody";
import SpecFigures from "@/components/pages/serviceDetail/SpecFigures";
import NextService from "@/components/pages/serviceDetail/NextService";
import { ORDER } from "@/components/pages/serviceDetail/specData";
import { SERVICE_PAGES, type ServicePageDef } from "@/lib/services";
import "@/app/styles/pages/serviceDetail.css";

/**
 * Service detail as a technical spec sheet: a measured drawing in the hero, a paper body with
 * contents and scroll-spy, an ink band of key figures, and the next line as a closing link.
 */
export default function ServiceDetailPage({ service }: { service: ServicePageDef }) {
  const idx = Math.max(0, ORDER.indexOf(service.slug));
  const nextIdx = (idx + 1) % ORDER.length;
  const next = SERVICE_PAGES[ORDER[nextIdx]];

  return (
    <PageShell titleKey={service.titleKey} descKey={service.descKey}>
      <div className="sd-page">
        <SpecHero service={service} index={idx} total={ORDER.length} />
        <SpecBody service={service} />
        <SpecFigures service={service} />
        {next ? <NextService next={next} index={nextIdx} total={ORDER.length} /> : null}
      </div>
    </PageShell>
  );
}
