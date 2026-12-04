"use client";

import "@/app/styles/pages/projectDetail.css";
import { projectDescription, projectTitle } from "@/lib/seoText";
import PageShell from "@/components/cine/PageShell";
import PdOpening from "@/components/pages/projectDetail/PdOpening";
import PdStory from "@/components/pages/projectDetail/PdStory";
import PdHighlights from "@/components/pages/projectDetail/PdHighlights";
import PdProcess from "@/components/pages/projectDetail/PdProcess";
import PdNext from "@/components/pages/projectDetail/PdNext";
import { useI18n } from "@/components/providers/I18nProvider";
import { pickList, pickText, storyParagraphs, type Project } from "@/lib/projectLocale";

/** Cover of the next project: explicit when given, otherwise the covers' naming convention. */
function nextCover(next: { href: string; cover?: string }) {
  if (next.cover) return next.cover;
  const slug = next.href.split("/").filter(Boolean).pop();
  return slug ? `/assets/projects/${slug}-cover.webp` : null;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Case study, set like a magazine feature. */
export default function ProjectDetailPage({
  project,
  next,
}: {
  project: Project;
  next?: { href: string; title: Project["title"]; cover?: string } | null;
}) {
  const { lang, t } = useI18n();
  const title = pickText(project.title, lang);
  const lead = pickText(project.lead, lang).trim();
  const summary = storyParagraphs(pickText(project.summary, lang));
  const process = pickText(project.process, lang).trim();
  const story = storyParagraphs(pickText(project.story, lang));
  const cta = pickText(project.cta, lang).trim();
  const tag = pickText(project.tag, lang);
  const highlights = pickList(project.highlights, lang);
  const pageTitle = projectTitle(project, lang);
  const desc = projectDescription(project, lang);
  const issue = `${t("projectDetail.case")} · ${t("projectDetail.no")} ${pad(project.order || 1)}`;

  let n = 0;
  const chapters = [
    summary.length ? { num: pad(++n), label: t("projects.summaryTitle"), paras: summary } : null,
    story.length ? { num: pad(++n), label: t("projects.storyTitle"), paras: story } : null,
  ].filter((c): c is { num: string; label: string; paras: string[] } => Boolean(c));
  const hlNum = highlights.length ? pad(++n) : "";
  const procNum = process ? pad(++n) : "";
  const techNum = project.tech.length ? pad(++n) : "";

  type Meta = { label: string; value: string; status?: string };
  const meta = ([
    tag ? { label: t("projectDetail.meta.type"), value: tag } : null,
    project.platform ? { label: t("projectDetail.meta.platform"), value: project.platform } : null,
    project.year ? { label: t("projectDetail.meta.year"), value: project.year } : null,
    {
      label: t("projectDetail.meta.status"),
      value: t(`projects.status.${project.status}`),
      status: project.status,
    },
    { label: t("projectDetail.meta.role"), value: t("projectDetail.roleValue") },
  ] as (Meta | null)[]).filter((m): m is Meta => Boolean(m));

  const backText = t("common.backProjects");

  return (
    <PageShell title={pageTitle} desc={desc}>
      <PdOpening
        title={title}
        kicker={issue}
        backHref="/projeler"
        backText={backText}
        meta={meta}
        cover={project.cover}
        coverAlt={title}
        caption={`${t("projectDetail.fig")} 01 — ${t("projectDetail.figCover")} · ${title}${project.year ? `, ${project.year}` : ""}`}
      />

      <PdStory
        lead={lead}
        quoteBy={t("projectDetail.quoteBy")}
        chapters={chapters}
        plate={project.cover}
        plateCaption={`${t("projectDetail.fig")} 02 — ${t("projectDetail.figPlate")}${tag ? ` · ${tag}` : ""}`}
      />

      {highlights.length ? (
        <PdHighlights num={hlNum} label={t("projects.highlightsTitle")} lead={t("projectDetail.hlLead")} items={highlights} />
      ) : null}

      {process || project.tech.length || cta ? (
        <PdProcess
          num={procNum}
          label={t("projects.processTitle")}
          process={process}
          techNum={techNum}
          techLabel={t("projects.techTitle")}
          tech={project.tech}
          cta={cta}
          ctaText={t("common.contactCta")}
          ctaHref="/?topic=product#iletisim"
        />
      ) : null}

      <PdNext
        href={next ? next.href : "/projeler"}
        title={next ? pickText(next.title, lang) : t("projects.more")}
        cover={next ? nextCover(next) : null}
        label={next ? t("projectDetail.next") : t("projectDetail.end")}
        hint={next ? t("projectDetail.nextHint") : t("projects.more")}
        backHref="/projeler"
        backText={backText}
        issue={issue}
      />
    </PageShell>
  );
}
