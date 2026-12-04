"use client";
/* eslint-disable @next/next/no-img-element -- images are unoptimized site-wide (next.config); plain img keeps exact control of crop and transforms */

import Link from "@/components/LocaleLink";
import { useEffect, useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";
import { pickList, pickText, type Project } from "@/lib/projectLocale";
import { clamp01, easeOutCubic, pad2 } from "./shared";

/**
 * Featured work: a pinned stage where the cover opens from a small window to full bleed
 * as you scroll (outer scale + inner counter-scale, so only transforms move), its title
 * settles in over a dark veil, then the summary and highlights follow as catalogue text.
 */
export default function Spotlight({ project, no }: { project: Project; no: number }) {
  const { t, lang } = useI18n();
  const pinRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useScrollFrame((vh) => {
    const pin = pinRef.current;
    const win = windowRef.current;
    const img = imgRef.current;
    if (!pin || !win || !img || reduce.current) return;
    const r = pin.getBoundingClientRect();
    if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;

    // opening starts as the stage approaches and completes ~55% through the pin
    const enter = clamp01((vh - r.top) / vh);
    const p = progressOf(pin, vh, "pin");
    const raw = clamp01(enter * 0.2 + p * 1.35);
    const open = raw * raw * (3 - 2 * raw);
    const sx = 0.42 + 0.58 * open;
    const sy = 0.5 + 0.5 * open;
    const zoom = 1.28 - 0.28 * open;
    win.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    img.style.transform = `scale(${((1 / sx) * zoom).toFixed(4)}, ${((1 / sy) * zoom).toFixed(4)})`;

    const late = clamp01((p - 0.42) / 0.38);
    if (veilRef.current) veilRef.current.style.opacity = late.toFixed(3);
    if (capRef.current) {
      capRef.current.style.opacity = late.toFixed(3);
      capRef.current.style.transform = `translate3d(0, ${((1 - easeOutCubic(late)) * 40).toFixed(1)}px, 0)`;
    }
  });

  const title = pickText(project.title, lang);
  const highlights = pickList(project.highlights, lang);
  const summary = pickText(project.summary, lang) || pickText(project.lead, lang);

  return (
    <section className="pjh-spot" data-theme="dark" aria-label={t("projectsHub.spot.label")}>
      <div className="pjh-spot__pin" ref={pinRef}>
        <div className="pjh-spot__stage">
          <div className="pjh-spot__window" ref={windowRef}>
            <div className="pjh-spot__img" ref={imgRef}>
              <img src={project.cover} alt="" width={1376} height={768} loading="lazy" decoding="async" />
            </div>
          </div>
          <div className="pjh-spot__veil" ref={veilRef} aria-hidden="true" />
          <div className="cine-wrap pjh-spot__chrome mono" aria-hidden="true">
            <span>{t("projectsHub.spot.label")}</span>
            <span>
              {t("projectsHub.no")} {pad2(no)}
            </span>
          </div>
          <div className="cine-wrap pjh-spot__cap" ref={capRef}>
            <p className="pjh-spot__meta mono">
              <span>{pickText(project.tag, lang)}</span>
              <span lang="en">{project.platform}</span>
              <span>{project.year}</span>
              <span className="pjh-spot__status">{t(`projects.status.${project.status}`)}</span>
            </p>
            {/* project names are brand names: uppercase them without Turkish dotted capitals */}
            <h2 className="pjh-spot__title" lang="en">
              {title}
            </h2>
          </div>
        </div>
      </div>

      <div className="cine-wrap pjh-spot__body">
        <div className="pjh-spot__summary" data-reveal>
          <p className="cine-label mono">{t("projects.summaryTitle")}</p>
          <p className="pjh-spot__text">{summary}</p>
          <Link href={project.href} className="cine-btn">
            <span className="cine-btn__txt">
              <span>{t("projects.view")}</span>
              <span aria-hidden="true">{t("projects.view")}</span>
            </span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
        <div className="pjh-spot__list" data-reveal style={{ ["--i" as string]: 1 }}>
          <p className="cine-label mono">{t("projects.highlightsTitle")}</p>
          <ol>
            {highlights.map((h, i) => (
              <li key={`${h}-${i}`}>
                <span className="mono">{pad2(i + 1)}</span>
                <span>{h}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
