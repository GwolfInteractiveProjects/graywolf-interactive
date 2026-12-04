"use client";

import HashScroll from "@/components/HashScroll";
import SiteHeader from "@/components/cine/SiteHeader";
import Hero from "@/components/cine/Hero";
import Manifesto from "@/components/cine/Manifesto";
import ServicesList from "@/components/cine/ServicesList";
import ProcessLogo from "@/components/cine/ProcessLogo";
import ProjectsStack from "@/components/cine/ProjectsStack";
import Studio from "@/components/cine/Studio";
import ContactFinale from "@/components/cine/ContactFinale";
import SiteFooter from "@/components/cine/SiteFooter";
import type { Announcement, ProjectCard, ServiceCard } from "@/lib/content";

type HomePageProps = {
  services: ServiceCard[];
  projects: ProjectCard[];
  announcements: Announcement[];
};

export default function HomePage({ services, projects, announcements }: HomePageProps) {
  return (
    <div className="cine" data-intro="pending" data-i18n-title="meta.title" data-i18n-desc="meta.description">
      <SiteHeader />
      <HashScroll />
      <main>
        <Hero preload={projects.map((p) => p.cover).filter(Boolean)} />
        <Manifesto />
        <ServicesList services={services} />
        <ProcessLogo />
        <ProjectsStack projects={projects} />
        <Studio announcements={announcements} />
        <ContactFinale />
      </main>
      <SiteFooter />
      <noscript>
        <style>{`.cine[data-intro] .cine-header, .cine[data-intro] .cine-hero__ui { opacity: 1 !important; transform: none !important; } .cine .split-word__in { transform: none !important; } .cine-hero__loader, .cine-hero__skip { display: none !important; }`}</style>
      </noscript>
    </div>
  );
}
