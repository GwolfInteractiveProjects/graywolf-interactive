"use client";

import { useRef } from "react";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ProjectCard } from "@/lib/content";
import { pickText } from "@/lib/projectLocale";
import { useScrollFrame } from "@/lib/cine/scroll";
import Edge from "@/components/cine/Edge";

/**
 * Black section. Full-width project scenes stack on top of each other; the one
 * underneath sinks back (scale + dim) as the next one slides over it.
 */
export default function ProjectsStack({
  projects,
  number = "04",
  showHead = true,
  showEdge = true,
}: {
  projects: ProjectCard[];
  number?: string;
  showHead?: boolean;
  showEdge?: boolean;
}) {
  const { t, lang } = useI18n();
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  cardsRef.current.length = projects.length;

  useScrollFrame((vh) => {
    const cards = cardsRef.current;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (!card) continue;
      const next = cards[i + 1];
      let cover = 0;
      if (next) {
        const r = next.getBoundingClientRect();
        cover = Math.min(1, Math.max(0, (vh - r.top) / vh));
      }
      card.style.setProperty("--cover", cover.toFixed(4));
      const own = card.getBoundingClientRect();
      const enter = Math.min(1, Math.max(0, (vh - own.top) / vh));
      card.style.setProperty("--enter", enter.toFixed(4));
    }
  });

  return (
    <section className="cine-projects" id="projeler" data-theme="dark">
      {showEdge ? <Edge tone="ink" /> : null}
      <div className="cine-wrap">
        {showHead ? (
          <header className="cine-shead">
            <p className="cine-label mono">
              <span className="cine-label__num">{number}</span> {t("cine.projects.label")}
            </p>
            <h2 className="cine-h2">{t("cine.projects.title")}</h2>
            <p className="cine-shead__lead">{t("projects.subtitle")}</p>
          </header>
        ) : null}

        <div className="pj-stack">
          {projects.map((project, i) => {
            const title = pickText(project.title, lang);
            const tag = pickText(project.tag, lang);
            return (
              <article
                key={project.slug}
                className="pj-card"
                ref={(el) => {
                  cardsRef.current[i] = el;
                }}
                style={{ ["--i" as string]: i }}
              >
                <Link href={project.href} className="pj-card__link" data-cursor="view">
                  <div className="pj-card__media">
                    <img src={project.cover} alt={title} loading="lazy" width={1600} height={900} />
                  </div>
                  <div className="pj-card__shade" aria-hidden="true" />
                  <div className="pj-card__meta mono">
                    <span>
                      ({String(i + 1).padStart(2, "0")}/{String(projects.length).padStart(2, "0")})
                    </span>
                    <span className={`pj-status pj-status--${project.status}`}>
                      <i aria-hidden="true" />
                      {t(`projects.status.${project.status}`)}
                    </span>
                    {project.year ? <span>{project.year}</span> : null}
                    {project.platform ? <span>{project.platform}</span> : null}
                  </div>
                  <div className="pj-card__body">
                    {tag ? <p className="pj-card__tag mono">{tag}</p> : null}
                    <h3 className="pj-card__title">{title}</h3>
                    <p className="pj-card__sum">{pickText(project.summary, lang) || pickText(project.lead, lang)}</p>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>

        {showHead ? (
        <div className="cine-more">
          <Link href="/projeler" className="cine-btn">
            <span className="cine-btn__txt">{t("cine.projects.all")}</span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
        ) : null}
      </div>
    </section>
  );
}
