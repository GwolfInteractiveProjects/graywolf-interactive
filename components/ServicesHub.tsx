"use client";

import PageShell from "@/components/cine/PageShell";
import type { ServiceCard } from "@/lib/content";
import ShHero from "@/components/pages/servicesHub/ShHero";
import ShTrack from "@/components/pages/servicesHub/ShTrack";
import ShModels from "@/components/pages/servicesHub/ShModels";
import ShFaq from "@/components/pages/servicesHub/ShFaq";
import ShClosing from "@/components/pages/servicesHub/ShClosing";
import "@/app/styles/pages/servicesHub.css";

/** /hizmetler — the capabilities atlas: index hero, pinned discipline track, models, FAQ, close. */
export default function ServicesHub({ services }: { services: ServiceCard[] }) {
  return (
    <PageShell titleKey="services.hub.metaTitle" descKey="services.hub.metaDesc">
      <div className="sh">
        <ShHero services={services} />
        <ShTrack services={services} />
        <ShModels />
        <ShFaq />
        <ShClosing count={services.length} />
      </div>
    </PageShell>
  );
}
