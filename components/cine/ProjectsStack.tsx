"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ProjectCard } from "@/lib/content";
import { pickText } from "@/lib/projectLocale";
import { markDirty, progressOf, useScrollFrame } from "@/lib/cine/scroll";
import Edge from "@/components/cine/Edge";
import { nameLang } from "@/components/pages/projectDetail/PdOpening";

/** degrees between neighbouring projects around the cylinder */
const STEP = 70;
/** each project sits this much of the viewport lower than the one before: a spiral stair */
const RISE = 0.34;
/** extra turn before the first and after the last project, in steps */
const SLACK = 0.35;
/** vertical strips per card: enough that the face reads as part of the cylinder */
const STRIPS = 12;
/** beyond this angle from the front a card only shows its back, so its face is not rendered */
const FACE_LIMIT = 112;

/**
 * Black section. The projects stand on a spiral staircase around a cylinder as wide as
 * the screen, upright and seen square from the front. Each card is bent onto the cylinder:
 * it is cut into vertical strips, each turned to its own angle and showing its slice of
 * the face. Scrolling turns the cylinder and steps down it, bringing each project round
 * to the front; the ones beside it curve away and the ones behind show their backs.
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
  const wheelRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  cardsRef.current.length = projects.length;
  // per strip: the dimming layer over the face and the back panel, written directly each frame
  const dimRefs = useRef<(HTMLSpanElement | null)[][]>([]);
  const backRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const lastD = useRef<number[]>([]);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const nearRef = useRef("0");
  const [near, setNear] = useState<Set<number>>(() => new Set([0]));
  const [flat, setFlat] = useState(true);
  const n = projects.length;

  // freshly mounted faces only carry their curvature shading: run a frame to add depth dimming
  useEffect(() => {
    markDirty();
  }, [near]);

  // the 3D stair needs room and motion; small screens and reduced motion get the flat list
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 720px), (prefers-reduced-motion: reduce)");
    const sync = () => setFlat(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useScrollFrame(
    (vh) => {
      const wheel = wheelRef.current;
      const ring = ringRef.current;
      if (!wheel || !ring || flat) return;
      const p = progressOf(wheel, vh, "pin");
      // continuous position along the stair, in projects
      const at = -SLACK + p * (n - 1 + SLACK * 2);
      // written as a plain transform: a custom property here would restyle every strip below it
      ring.style.transform =
        `translateZ(calc(var(--R) * -1)) translateY(${(-at * RISE * vh).toFixed(1)}px) ` +
        `rotateY(${(-at * STEP).toFixed(3)}deg)`;
      const nearNow: number[] = [];
      for (let i = 0; i < n; i++) {
        const deg = (i - at) * STEP;
        if (Math.abs(deg) < FACE_LIMIT) nearNow.push(i);
        // 1 square on, 0 side-on, negative behind
        const d = Math.cos((deg * Math.PI) / 180);
        if (Math.abs(d - (lastD.current[i] ?? 9)) < 0.004) continue;
        lastD.current[i] = d;
        const face = 0.78 * (1 - Math.max(0, d));
        const back = (0.2 + 0.55 * Math.max(0, -d)).toFixed(3);
        const dims = dimRefs.current[i] || [];
        for (let j = 0; j < dims.length; j++) {
          const sj = ((j + 0.5) / STRIPS) * 2 - 1;
          const el = dims[j];
          if (el) el.style.opacity = (face + 0.26 * sj * sj).toFixed(3);
        }
        for (const el of backRefs.current[i] || []) if (el) el.style.opacity = back;
      }
      const key = nearNow.join(",");
      if (key !== nearRef.current) {
        nearRef.current = key;
        setNear(new Set(nearNow));
      }
      const next = Math.max(0, Math.min(n - 1, Math.round(at)));
      if (next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
      }
    },
    [flat, n],
  );

  return (
    <section className="cine-projects" id="projeler" data-theme="dark">
      {showEdge ? <Edge tone="ink" shape="shard" /> : null}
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
      </div>

      <div
        className={`pj-wheel${flat ? " is-flat" : ""}`}
        ref={wheelRef}
        style={{ ["--n" as string]: n }}
      >
        <div className="pj-wheel__stage">
          <div className="pj-ring" ref={ringRef}>
            {projects.map((project, i) => (
              <span
                key={`rail-${project.slug}`}
                className="pj-rail"
                aria-hidden="true"
                style={{ ["--i" as string]: i }}
              />
            ))}
            {projects.map((project, i) => {
              const title = pickText(project.title, lang);
              const tag = pickText(project.tag, lang);
              const hidden = !flat && active !== i;
              // the card's face; on the cylinder it is repeated in every strip, each showing its slice
              const face = (focusable: boolean) => (
                <Link
                  href={project.href}
                  className="pj-card__link"
                  data-cursor="view"
                  tabIndex={focusable && !hidden ? undefined : -1}
                  aria-hidden={focusable ? undefined : true}
                >
                  <div className="pj-card__media">
                    <img src={project.cover} alt={focusable ? title : ""} loading="lazy" width={1600} height={900} />
                  </div>
                  <div className="pj-card__shade" aria-hidden="true" />
                  <div className="pj-card__meta mono">
                    <span>
                      ({String(i + 1).padStart(2, "0")}/{String(n).padStart(2, "0")})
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
                    <h3 className="pj-card__title" lang={nameLang(title)}>
                      {title}
                    </h3>
                    <p className="pj-card__sum">{pickText(project.summary, lang) || pickText(project.lead, lang)}</p>
                  </div>
                </Link>
              );
              return (
                <article
                  key={project.slug}
                  className={`pj-card${active === i ? " is-active" : ""}`}
                  ref={(el) => {
                    cardsRef.current[i] = el;
                  }}
                  style={{ ["--i" as string]: i, ["--step" as string]: `${STEP}deg` }}
                  aria-hidden={hidden ? true : undefined}
                >
                  {flat
                    ? face(true)
                    : Array.from({ length: STRIPS }, (_, j) => (
                        <div
                          key={j}
                          className="pj-strip"
                          style={{ ["--j" as string]: j, ["--s" as string]: ((j + 0.5) / STRIPS) * 2 - 1 }}
                        >
                          {near.has(i) ? (
                            <div className="pj-strip__front">
                              <div className="pj-strip__inner">{face(j === STRIPS >> 1)}</div>
                              <span
                                className="pj-strip__dim"
                                aria-hidden="true"
                                ref={(el) => {
                                  (dimRefs.current[i] ||= [])[j] = el;
                                  lastD.current[i] = 9;
                                }}
                              />
                            </div>
                          ) : null}
                          <div
                            className="pj-strip__back"
                            aria-hidden="true"
                            ref={(el) => {
                              (backRefs.current[i] ||= [])[j] = el;
                            }}
                          />
                        </div>
                      ))}
                </article>
              );
            })}
          </div>

          <div className="pj-wheel__count mono" aria-hidden="true">
            <span className="pj-wheel__now">{String(active + 1).padStart(2, "0")}</span>
            <span className="pj-wheel__bar" />
            <span>{String(n).padStart(2, "0")}</span>
          </div>
        </div>
      </div>

      {showHead ? (
        <div className="cine-wrap">
          <div className="cine-more">
            <Link href="/projeler" className="cine-btn">
              <span className="cine-btn__txt">
              <span>{t("cine.projects.all")}</span>
              <span aria-hidden="true">{t("cine.projects.all")}</span>
            </span>
              <span className="cine-btn__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}
