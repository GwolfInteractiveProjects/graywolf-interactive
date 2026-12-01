"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { markDirty } from "@/lib/cine/scroll";

const ITEMS = [1, 2, 3, 4, 5];

/** Paper section: a short accordion; one answer open at a time, height eased open. */
export default function ShFaq() {
  const { t } = useI18n();
  const [open, setOpen] = useState(0);

  return (
    <section className="sh-faq" data-theme="light" aria-labelledby="sh-faq-title">
      <div className="cine-wrap sh-faq__grid">
        <header className="sh-faq__head">
          <p className="sh-label mono" data-reveal>
            <span className="sh-label__num">04</span>
            {t("servicesHub.faq.label")}
          </p>
          <h2 className="sh-faq__title" id="sh-faq-title" data-reveal>
            {t("servicesHub.faq.title")}
          </h2>
          <p className="sh-faq__lead" data-reveal style={{ ["--i" as string]: 1 }}>
            {t("servicesHub.faq.lead")}
          </p>
        </header>

        <ol className="sh-acc">
          {ITEMS.map((n, i) => {
            const isOpen = open === i;
            return (
              <li
                key={n}
                className="sh-acc__item"
                data-open={isOpen}
                data-reveal
                style={{ ["--i" as string]: i }}
              >
                <h3 className="sh-acc__h">
                  <button
                    type="button"
                    className="sh-acc__btn"
                    id={`sh-faq-q${n}`}
                    aria-expanded={isOpen}
                    aria-controls={`sh-faq-a${n}`}
                    onClick={() => {
                      setOpen(isOpen ? -1 : i);
                      // the page height changes over the transition; let scroll listeners re-measure
                      window.setTimeout(markDirty, 750);
                    }}
                  >
                    <span className="sh-acc__num mono">{String(n).padStart(2, "0")}</span>
                    <span className="sh-acc__q">{t(`servicesHub.faq.q${n}`)}</span>
                    <span className="sh-acc__icon" aria-hidden="true">
                      <span />
                      <span />
                    </span>
                  </button>
                </h3>
                <div
                  className="sh-acc__panel"
                  id={`sh-faq-a${n}`}
                  role="region"
                  aria-labelledby={`sh-faq-q${n}`}
                  inert={!isOpen}
                >
                  <div className="sh-acc__clip">
                    <p className="sh-acc__a">{t(`servicesHub.faq.a${n}`)}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
