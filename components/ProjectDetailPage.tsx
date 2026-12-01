"use client";

import PageShell from "@/components/cine/PageShell";
import PageHero from "@/components/cine/PageHero";
import CtaBand from "@/components/cine/CtaBand";
import Edge from "@/components/cine/Edge";
import { useI18n } from "@/components/providers/I18nProvider";
import { pickList, pickText, storyParagraphs, type Project } from "@/lib/projectLocale";

export default function ProjectDetailPage({
  project,
  next,
}: {
  project: Project;
  next?: { href: string; title: Project["title"] } | null;
}) {
  const { lang, t } = useI18n();
  const title = pickText(project.title, lang);
  const lead = pickText(project.lead, lang);
  const summary = pickText(project.summary, lang);
  const process = pickText(project.process, lang);
  const story = storyParagraphs(pickText(project.story, lang));
  const cta = pickText(project.cta, lang);
  const tag = pickText(project.tag, lang);
  const highlights = pickList(project.highlights, lang);
  const desc = pickText(project.metaDesc, lang);

  return (
    <PageShell title={`${title} | G-Wolf Interactive`} desc={desc}>
      <PageHero
        back={{ href: "/projeler", text: t("common.backProjects") }}
        label={tag || t("projects.title")}
        title={title}
        lead={lead}
        cover={project.cover}
        coverAlt={title}
        meta={
          <>
            <span className={`pj-status pj-status--${project.status}`}>
              <i aria-hidden="true" />
              {t(`projects.status.${project.status}`)}
            </span>
            {project.year ? <span>{project.year}</span> : null}
            {project.platform ? <span>{project.platform}</span> : null}
          </>
        }
      />

      {summary || highlights.length ? (
        <section className="dt-prose" data-theme="light">
          <Edge tone="paper" shape="shard" />
          <div className="cine-wrap dt-prose__grid">
            <p className="cine-label mono">
              <span className="cine-label__num">01</span> {t("projects.summaryTitle")}
            </p>
            {summary ? (
              <p className="dt-prose__big" data-reveal>
                {summary}
              </p>
            ) : null}
            {highlights.length ? (
              <div className="dt-prose__small" data-reveal>
                <p className="mono dt-offer__get">{t("projects.highlightsTitle")}</p>
                <ul className="dt-list dt-list--ink">
                  {highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {project.gallery.length ? (
        <section className="dt-gallery" data-theme="dark">
          <Edge tone="ink" shape="shard" />
          <div className="cine-wrap dt-gallery__grid">
            {project.gallery.map((src, i) => (
              <figure key={src} className="dt-gallery__item" data-reveal style={{ ["--i" as string]: i }}>
                <img src={src} alt="" width={800} height={450} loading="lazy" />
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      <section className="dt-stack" data-theme="dark">
        {project.gallery.length ? null : <Edge tone="ink" shape="dome" />}
        <div className="cine-wrap dt-stack__grid">
          {project.tech.length ? (
            <div data-reveal>
              <p className="cine-label mono">
                <span className="cine-label__num">02</span> {t("projects.techTitle")}
              </p>
              <ul className="dt-tags">
                {project.tech.map((item) => (
                  <li key={item} className="mono">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {process ? (
            <div data-reveal>
              <p className="cine-label mono">
                <span className="cine-label__num">03</span> {t("projects.processTitle")}
              </p>
              <p className="dt-stack__text">{process}</p>
            </div>
          ) : null}
          {story.length ? (
            <div className="dt-story" data-reveal>
              <p className="cine-label mono">
                <span className="cine-label__num">04</span> {t("projects.storyTitle")}
              </p>
              {story.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <CtaBand
        text={cta || t("projects.hub.cta")}
        href="/?topic=product#iletisim"
        next={next ? { href: next.href, label: pickText(next.title, lang) } : undefined}
      />
    </PageShell>
  );
}
