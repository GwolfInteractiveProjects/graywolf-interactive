"use client";

import { useEffect, useRef } from "react";
import Link from "@/components/LocaleLink";
import SplitLine from "@/components/cine/SplitLine";
import ServiceIcon from "@/components/ServiceIcon";
import { useI18n } from "@/components/providers/I18nProvider";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";
import type { ServicePageDef } from "@/lib/services";
import { SPEC, packLines, pad2 } from "./specData";

/* The drawing sheet is 600 units square; the icon (24 units) sits in a 400 box at 100..500. */
const BOX = 100;
const SIZE = 400;
const UNIT = SIZE / 24;
const ticks = Array.from({ length: 25 }, (_, i) => i);
const grid = Array.from({ length: 25 }, (_, i) => i * 25);

/** Hero: wide title, lead and spec strip on the left; a measured drawing of the line's symbol on the right. */
export default function SpecHero({
  service,
  index,
  total,
}: {
  service: ServicePageDef;
  index: number;
  total: number;
}) {
  const { t } = useI18n();
  const spec = SPEC[service.topic];
  const ref = useRef<HTMLElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // stroke the symbol in: measure each path, hide it behind its own dash, then release
  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      art.dataset.drawn = "true";
      return;
    }
    const paths = Array.from(art.querySelectorAll<SVGPathElement>(".sd-sym--ink path"));
    paths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.transition = "none";
      p.style.strokeDasharray = `${len} ${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
    // flush the start state, then let the stylesheet's transition run
    void art.getBoundingClientRect();
    const id = window.setTimeout(() => {
      paths.forEach((p) => {
        p.style.transition = "";
        p.style.strokeDashoffset = "0";
      });
      art.dataset.drawn = "true";
    }, 380);
    return () => window.clearTimeout(id);
  }, [spec.icon]);

  // the sheet drifts up a touch slower than the page while the hero leaves
  useScrollFrame((vh) => {
    const el = ref.current;
    const sheet = sheetRef.current;
    if (!el || !sheet) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0) return;
    const p = progressOf(el, vh, "pass");
    sheet.style.transform = `translate3d(0, ${(p * 60).toFixed(1)}px, 0)`;
  });

  const title = packLines(t(service.headingKey));
  const specRows = [
    { k: t("serviceDetail.discipline"), v: t(`serviceDetail.${service.topic}.discipline`) },
    { k: t("serviceDetail.timeline"), v: t(`serviceDetail.${service.topic}.timeline`) },
    { k: t("serviceDetail.platforms"), v: t(`serviceDetail.${service.topic}.platforms`) },
  ];
  const code = `GW-${service.topic.toUpperCase()}-${pad2(index + 1)}`;

  return (
    <section className="sd-hero" data-theme="dark" ref={ref}>
      <div className="cine-wrap sd-hero__wrap">
        <div className="sd-hero__top mono">
          <Link href="/hizmetler" className="sd-hero__back">
            {t("common.backServices")}
          </Link>
          <span className="sd-hero__doc">
            {t("serviceDetail.spec")} <span className="sd-hero__sep">/</span> {code}{" "}
            <span className="sd-hero__sep">/</span> {t("serviceDetail.rev")}
          </span>
          <span className="sd-hero__count">
            {t("common.service")} {pad2(index + 1)} <span className="sd-hero__sep">/</span> {pad2(total)}
          </span>
        </div>

        <div className="sd-hero__grid">
          <div className="sd-hero__copy">
            <h1 className="sd-hero__title" style={{ ["--sd-len" as string]: title.len }}>
              {title.lines.map((line, i) => (
                <SplitLine key={`${line}-${i}`} text={line} index={i} />
              ))}
            </h1>
            <p className="sd-hero__lead">{t(service.leadKey)}</p>

            <dl className="sd-spec">
              {specRows.map((row, i) => (
                <div className="sd-spec__cell" key={row.k} style={{ ["--i" as string]: i }}>
                  <dt className="mono">
                    <span className="sd-spec__n">{pad2(i + 1)}</span> {row.k}
                  </dt>
                  <dd>{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="sd-sheet" ref={sheetRef}>
            <div className="sd-sheet__plate" ref={artRef}>
              <svg className="sd-sheet__grid" viewBox="0 0 600 600" aria-hidden="true">
                {grid.map((g) => (
                  <g key={g} className={g % 100 === 0 ? "sd-g sd-g--major" : "sd-g"}>
                    <line x1={g} y1="0" x2={g} y2="600" />
                    <line x1="0" y1={g} x2="600" y2={g} />
                  </g>
                ))}
                {/* rulers along the top and left edges, one tick per icon unit */}
                <g className="sd-ruler">
                  {ticks.map((i) => {
                    const p = BOX + i * UNIT;
                    const len = i % 4 === 0 ? 14 : 6;
                    return (
                      <g key={i}>
                        <line x1={p} y1="40" x2={p} y2={40 + len} />
                        <line x1="40" y1={p} x2={40 + len} y2={p} />
                        {i % 4 === 0 ? (
                          <>
                            <text x={p} y="30" textAnchor="middle">
                              {i}
                            </text>
                            <text x="30" y={p + 3} textAnchor="end">
                              {i}
                            </text>
                          </>
                        ) : null}
                      </g>
                    );
                  })}
                  <line x1={BOX} y1="40" x2={BOX + SIZE} y2="40" />
                  <line x1="40" y1={BOX} x2="40" y2={BOX + SIZE} />
                </g>
                {/* construction: centre lines and the bounding circle */}
                <g className="sd-construct">
                  <line x1="300" y1="70" x2="300" y2="530" />
                  <line x1="70" y1="300" x2="530" y2="300" />
                  <circle cx="300" cy="300" r="200" />
                  <rect x={BOX} y={BOX} width={SIZE} height={SIZE} />
                </g>
                {/* dimension lines */}
                <g className="sd-dim sd-dim--h">
                  <line x1={BOX} y1="548" x2={BOX + SIZE} y2="548" />
                  <line x1={BOX} y1="538" x2={BOX} y2="558" />
                  <line x1={BOX + SIZE} y1="538" x2={BOX + SIZE} y2="558" />
                  <path d={`M${BOX + 10} 543 L${BOX} 548 L${BOX + 10} 553`} />
                  <path d={`M${BOX + SIZE - 10} 543 L${BOX + SIZE} 548 L${BOX + SIZE - 10} 553`} />
                  <rect x="268" y="540" width="64" height="16" className="sd-dim__mask" />
                  <text x="300" y="552" textAnchor="middle">
                    24.00
                  </text>
                </g>
                <g className="sd-dim sd-dim--v">
                  <line x1="552" y1={BOX} x2="552" y2={BOX + SIZE} />
                  <line x1="542" y1={BOX} x2="562" y2={BOX} />
                  <line x1="542" y1={BOX + SIZE} x2="562" y2={BOX + SIZE} />
                  <path d={`M547 ${BOX + 10} L552 ${BOX} L557 ${BOX + 10}`} />
                  <path d={`M547 ${BOX + SIZE - 10} L552 ${BOX + SIZE} L557 ${BOX + SIZE - 10}`} />
                  <rect x="544" y="268" width="16" height="64" className="sd-dim__mask" />
                  <text x="552" y="300" textAnchor="middle" transform="rotate(-90 552 300)" dy="3">
                    24.00
                  </text>
                </g>
                <g className="sd-reg">
                  <path d="M12 0v24M0 12h24" transform="translate(556 20)" />
                  <path d="M12 0v24M0 12h24" transform="translate(20 556)" />
                </g>
              </svg>

              <div className="sd-sheet__art">
                <div className="sd-sym sd-sym--ghost">
                  <ServiceIcon name={spec.icon} />
                </div>
                <div className="sd-sym sd-sym--ink">
                  <ServiceIcon name={spec.icon} />
                </div>
              </div>

              <div className="sd-inset">
                <div className="sd-inset__frame">
                  {/* images are unoptimized site-wide (next.config), so a plain img is the same cost */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={service.coverSrc} alt={t(service.coverAltKey)} width={1536} height={1024} />
                </div>
                <p className="sd-inset__cap mono">
                  {t("serviceDetail.fig")} 02 · {t("serviceDetail.coverCaption")}
                </p>
              </div>
            </div>
            <figcaption className="sd-sheet__cap mono">
              {t("serviceDetail.fig")} 01 · {t("serviceDetail.drawCaption")}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
