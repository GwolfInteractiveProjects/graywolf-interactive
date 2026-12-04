"use client";

import { useRef, useState } from "react";
import ServiceIcon from "@/components/ServiceIcon";
import { useI18n } from "@/components/providers/I18nProvider";
import { useScrollFrame } from "@/lib/cine/scroll";
import type { ServicePageDef } from "@/lib/services";
import { SPEC, pad2 } from "./specData";

const SECTIONS = [
  { id: "sd-build", key: "common.whatWeBuild" },
  { id: "sd-scope", key: "common.offersKicker" },
  { id: "sd-stack", key: "common.techStack" },
  { id: "sd-process", key: "cine.process.label" },
];

/** Paper body: sticky contents with scroll-spy on the left, the spec sections on the right. */
export default function SpecBody({ service }: { service: ServicePageDef }) {
  const { t } = useI18n();
  const spec = SPEC[service.topic];
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const secRefs = useRef<(HTMLElement | null)[]>([]);
  const tocRefs = useRef<(HTMLLIElement | null)[]>([]);
  const tickRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const bodyRef = useRef<HTMLElement>(null);

  useScrollFrame((vh) => {
    const body = bodyRef.current;
    if (!body) return;
    const br = body.getBoundingClientRect();
    if (br.bottom < 0 || br.top > vh) return;

    // scroll-spy: the last section whose top has passed 40% of the viewport
    let next = 0;
    secRefs.current.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top < vh * 0.4) next = i;
    });
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
    const li = tocRefs.current[next];
    if (li && tickRef.current) {
      tickRef.current.style.transform = `translate3d(0, ${li.offsetTop + li.offsetHeight / 2}px, 0)`;
    }

    // process rail: fills as the list passes the reading line (60% of the viewport)
    const rail = railRef.current;
    const fill = fillRef.current;
    if (rail && fill) {
      const r = rail.getBoundingClientRect();
      const line = vh * 0.6;
      const p = Math.min(
        1,
        Math.max(0, (line - r.top) / Math.max(1, r.height)),
      );
      fill.style.transform = `scaleY(${p.toFixed(4)})`;
      stepRefs.current.forEach((step) => {
        if (!step) return;
        const on = step.getBoundingClientRect().top + 14 < line;
        if (on !== (step.dataset.on === "true"))
          step.dataset.on = on ? "true" : "false";
      });
    }
  });

  const stack = service.techItems.map((item, i) => {
    const vKey = `serviceDetail.${service.topic}.stackv${i + 1}`;
    const v = t(vKey);
    return {
      k: t(`serviceDetail.${service.topic}.stack${i + 1}`),
      v: v === vKey ? item : v,
    };
  });

  return (
    <section className="sd-body" data-theme="light" ref={bodyRef}>
      <div className="cine-wrap sd-body__grid">
        <aside className="sd-toc" aria-label={t("serviceDetail.contents")}>
          <div className="sd-toc__inner">
            <p className="mono sd-toc__label">{t("serviceDetail.contents")}</p>
            <div className="sd-toc__nav">
              <span className="sd-toc__tick" ref={tickRef} aria-hidden="true" />
              <ol className="sd-toc__list">
                {SECTIONS.map((s, i) => (
                  <li
                    key={s.id}
                    ref={(el) => {
                      tocRefs.current[i] = el;
                    }}
                    className={i === active ? "is-active" : undefined}
                  >
                    <a
                      href={`#${s.id}`}
                      aria-current={i === active ? "true" : undefined}
                    >
                      <span className="mono sd-toc__n">{pad2(i + 1)}</span>
                      <span className="sd-toc__t">{t(s.key)}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mono sd-toc__pos" aria-hidden="true">
              {pad2(active + 1)} / {pad2(SECTIONS.length)}
            </p>
          </div>
        </aside>

        <div className="sd-body__main">
          {/* 01 — what we build */}
          <section
            id="sd-build"
            className="sd-sec sd-build"
            ref={(el) => {
              secRefs.current[0] = el;
            }}
          >
            <header className="sd-sec__head">
              <p className="mono sd-sec__n">§ 01</p>
              <h2 className="sd-sec__title">{t("common.whatWeBuild")}</h2>
            </header>
            <p className="sd-build__big" data-reveal>
              {t(service.bodyKey)}
            </p>
            <p className="sd-build__small" data-reveal>
              {t(service.body2Key)}
            </p>
            <div className="sd-out" data-reveal>
              <p className="mono sd-out__label">{t("common.outcomes")}</p>
              <ul className="sd-out__list">
                {service.outcomeKeys.map((key, i) => (
                  <li key={key}>
                    <span className="mono">{String.fromCharCode(97 + i)}</span>
                    {t(key)}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 02 — deliverables */}
          <section
            id="sd-scope"
            className="sd-sec sd-scope"
            ref={(el) => {
              secRefs.current[1] = el;
            }}
          >
            <header className="sd-sec__head">
              <p className="mono sd-sec__n">§ 02</p>
              <h2 className="sd-sec__title">{t(service.offersTitleKey)}</h2>
            </header>
            <ol className="sd-offers">
              {service.offers.map((offer, i) => (
                <li
                  className="sd-offer"
                  id={offer.id}
                  key={offer.id}
                  data-reveal
                >
                  <div className="sd-offer__meta">
                    <span className="mono">2.{i + 1}</span>
                    <span className="sd-offer__icon">
                      <ServiceIcon name={offer.icon} />
                    </span>
                  </div>
                  <div className="sd-offer__main">
                    <h3 className="sd-offer__title">{t(offer.titleKey)}</h3>
                    <p className="sd-offer__body">{t(offer.bodyKey)}</p>
                  </div>
                  <div className="sd-offer__get">
                    <p className="mono sd-offer__getLabel">
                      {t("common.youGet")}
                    </p>
                    <ul>
                      {offer.itemKeys.map((key, j) => (
                        <li key={key}>
                          <span className="mono">
                            {String.fromCharCode(97 + j)}
                          </span>
                          <span>{t(key)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* 03 — tech stack */}
          <section
            id="sd-stack"
            className="sd-sec sd-stack"
            ref={(el) => {
              secRefs.current[2] = el;
            }}
          >
            <header className="sd-sec__head">
              <p className="mono sd-sec__n">§ 03</p>
              <h2 className="sd-sec__title">{t("common.techStack")}</h2>
            </header>
            <table className="sd-table" data-reveal>
              <thead>
                <tr className="mono">
                  <th scope="col">Ref.</th>
                  <th scope="col">{t("serviceDetail.stackLayer")}</th>
                  <th scope="col">{t("serviceDetail.stackChoice")}</th>
                </tr>
              </thead>
              <tbody>
                {stack.map((row, i) => (
                  <tr key={row.k}>
                    <td className="mono sd-table__ref">T-{pad2(i + 1)}</td>
                    <th scope="row" className="mono">
                      {row.k}
                    </th>
                    <td className="sd-table__v">{row.v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sd-stack__note">{t("serviceDetail.stackNote")}</p>
          </section>

          {/* 04 — process */}
          <section
            id="sd-process"
            className="sd-sec sd-process"
            ref={(el) => {
              secRefs.current[3] = el;
            }}
          >
            <header className="sd-sec__head">
              <p className="mono sd-sec__n">§ 04</p>
              <h2 className="sd-sec__title">{t(service.howTitleKey)}</h2>
            </header>
            <div className="sd-steps" ref={railRef}>
              <span className="sd-steps__rail" aria-hidden="true">
                <span className="sd-steps__fill" ref={fillRef} />
              </span>
              <ol className="sd-steps__list">
                {service.how.map((step, i) => (
                  <li
                    key={step.titleKey}
                    className="sd-step"
                    data-on="false"
                    ref={(el) => {
                      stepRefs.current[i] = el;
                    }}
                  >
                    <span className="sd-step__node" aria-hidden="true" />
                    <div className="sd-step__meta mono">
                      <span>
                        {t("serviceDetail.phase")} {pad2(i + 1)}
                      </span>
                      {spec.phaseWeeks[i] ? (
                        <span className="sd-step__dur">
                          {spec.phaseWeeks[i]} {t("serviceDetail.weeks")}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="sd-step__title">{t(step.titleKey)}</h3>
                    <p className="sd-step__body">{t(step.bodyKey)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
