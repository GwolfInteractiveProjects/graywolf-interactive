"use client";

import { useRef } from "react";
import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import { markDirty, useScrollFrame } from "@/lib/cine/scroll";
import type { ServicePageDef } from "@/lib/services";
import { SPEC, pad2 } from "./specData";

const DURATION = 1800;

/** Ink band: four key figures that count up once, then the contact line. */
export default function SpecFigures({ service }: { service: ServicePageDef }) {
  const { t, lang } = useI18n();
  const figures = SPEC[service.topic].figures;
  const ref = useRef<HTMLElement>(null);
  const numRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const startRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const zeroRef = useRef(false);

  const fmt = (v: number, decimals: number) =>
    new Intl.NumberFormat(lang, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(v);

  // runs on the shared frame loop; while counting it keeps the loop awake with markDirty()
  useScrollFrame(
    (vh) => {
      const el = ref.current;
      if (!el || doneRef.current) return;
      if (startRef.current === null) {
        // reduced motion: the markup already holds the final values
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          doneRef.current = true;
          return;
        }
        const r = el.getBoundingClientRect();
        if (r.top > vh * 0.78 || r.bottom < 0) {
          if (!zeroRef.current) {
            zeroRef.current = true;
            figures.forEach((f, i) => {
              const n = numRefs.current[i];
              if (n) n.textContent = fmt(0, f.decimals);
            });
          }
          return;
        }
        startRef.current = performance.now();
      }
      const k = Math.min(1, (performance.now() - startRef.current) / DURATION);
      const e = 1 - Math.pow(1 - k, 4);
      figures.forEach((f, i) => {
        const n = numRefs.current[i];
        if (n) n.textContent = fmt(f.value * e, f.decimals);
      });
      if (k < 1) markDirty();
      else doneRef.current = true;
    },
    [lang],
  );

  return (
    <section className="sd-figs" data-theme="dark" ref={ref}>
      <div className="cine-wrap">
        <header className="sd-figs__head">
          <p className="mono sd-figs__label">
            <span className="sd-figs__rule" aria-hidden="true" />
            {t("serviceDetail.figuresLabel")}
          </p>
          <h2 className="sd-figs__title">{t("serviceDetail.figuresTitle")}</h2>
        </header>

        <dl className="sd-figs__grid">
          {figures.map((f, i) => (
            <div className="sd-fig" key={i} data-reveal style={{ ["--i" as string]: i }}>
              <dt className="sd-fig__label">
                <span className="mono">{pad2(i + 1)}</span>
                {t(`serviceDetail.${service.topic}.fig${i + 1}.label`)}
              </dt>
              <dd className="sd-fig__val">
                <span
                  key={lang}
                  className="sd-fig__num"
                  ref={(el) => {
                    numRefs.current[i] = el;
                  }}
                >
                  {fmt(f.value, f.decimals)}
                </span>
                <span className="sd-fig__unit">{t(`serviceDetail.${service.topic}.fig${i + 1}.unit`)}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mono sd-figs__note">* {t("serviceDetail.figuresNote")}</p>

        <div className="sd-cta">
          <p className="sd-cta__text">{t(service.ctaKey)}</p>
          <Link href={`/?topic=${service.topic}#iletisim`} className="cine-btn">
            <span className="cine-btn__txt">
              <span>{t("common.contactCta")}</span>
              <span aria-hidden="true">{t("common.contactCta")}</span>
            </span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
