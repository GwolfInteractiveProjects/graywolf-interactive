"use client";

import Link from "@/components/LocaleLink";
import SplitLine from "@/components/cine/SplitLine";
import { useI18n } from "@/components/providers/I18nProvider";
import { pad2 } from "./data";

/**
 * Ink close. The atlas continues: after disciplines 01–04 comes entry 05, the visitor's
 * own product, set like one more index row.
 */
export default function ShClosing({ count }: { count: number }) {
  const { t } = useI18n();
  const next = pad2(count + 1);

  return (
    <section className="sh-close" data-theme="dark" aria-labelledby="sh-close-title">
      <div className="cine-wrap">
        <p className="sh-close__top mono" data-reveal>
          <span>
            {next} — {t("servicesHub.cta.kicker")}
          </span>
          <span className="sh-close__range">01—{pad2(count)}</span>
        </p>

        <div className="sh-close__row" data-reveal>
          <span className="sh-close__rule" aria-hidden="true" />
          <span className="sh-close__num" aria-hidden="true">
            {next}
          </span>
          <h2 className="sh-close__title" id="sh-close-title">
            <SplitLine text={t("servicesHub.cta.l1")} index={0} />
            <SplitLine text={t("servicesHub.cta.l2")} index={1} className="sh-dim" />
          </h2>
          <span className="sh-close__rule sh-close__rule--b" aria-hidden="true" />
        </div>

        <div className="sh-close__foot">
          <p className="sh-close__lead" data-reveal>
            {t("servicesHub.cta.lead")}
          </p>
          <div className="sh-close__actions" data-reveal style={{ ["--i" as string]: 1 }}>
            <Link href="/#iletisim" className="cine-btn">
              <span className="cine-btn__txt">
                <span>{t("servicesHub.cta.btn")}</span>
                <span aria-hidden="true">{t("servicesHub.cta.btn")}</span>
              </span>
              <span className="cine-btn__arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link href="/projeler" className="sh-close__alt">
              <span>{t("servicesHub.cta.alt")}</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
