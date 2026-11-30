"use client";

import PageShell from "@/components/cine/PageShell";
import PageHero from "@/components/cine/PageHero";
import ProjectsStack from "@/components/cine/ProjectsStack";
import CtaBand from "@/components/cine/CtaBand";
import { useI18n } from "@/components/providers/I18nProvider";
import type { Project } from "@/lib/projectLocale";

export default function ProjectsHub({ projects }: { projects: Project[] }) {
  const { t } = useI18n();
  return (
    <PageShell titleKey="projects.hub.metaTitle" descKey="projects.hub.metaDesc">
      <PageHero
        label={t("projects.hub.eyebrow")}
        title={t("projects.hub.title")}
        lead={t("projects.hub.lead")}
        meta={<span>({String(projects.length).padStart(2, "0")})</span>}
      />
      <section className="ph-note" data-theme="dark">
        <div className="cine-wrap">
          <p className="ph-note__text" data-reveal>
            {t("projects.hub.body")}
          </p>
        </div>
      </section>
      <ProjectsStack projects={projects} showHead={false} showEdge={false} />
      <CtaBand text={t("projects.hub.cta")} href="/?topic=product#iletisim" />
    </PageShell>
  );
}
