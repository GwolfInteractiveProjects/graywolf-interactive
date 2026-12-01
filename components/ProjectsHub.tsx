"use client";

import PageShell from "@/components/cine/PageShell";
import Hero from "@/components/pages/projectsHub/Hero";
import WorksIndex from "@/components/pages/projectsHub/WorksIndex";
import Spotlight from "@/components/pages/projectsHub/Spotlight";
import Closing from "@/components/pages/projectsHub/Closing";
import { pickFeatured } from "@/components/pages/projectsHub/shared";
import type { Project } from "@/lib/projectLocale";
import "@/app/styles/pages/projectsHub.css";

/** /projeler as an exhibition index: wall of plates, catalogue table, one featured work, an empty frame. */
export default function ProjectsHub({ projects }: { projects: Project[] }) {
  const featured = pickFeatured(projects);
  return (
    <PageShell titleKey="projects.hub.metaTitle" descKey="projects.hub.metaDesc">
      <Hero projects={projects} />
      <WorksIndex projects={projects} />
      {featured ? <Spotlight project={featured} no={projects.indexOf(featured) + 1} /> : null}
      <Closing next={projects.length + 1} />
    </PageShell>
  );
}
