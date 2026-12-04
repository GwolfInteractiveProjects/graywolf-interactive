"use client";

import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import { pad2 } from "./shared";

/** Closing: the empty plate reserved on the wall for the next work, and the way in. */
export default function Closing({ next }: { next: number }) {
  const { t } = useI18n();
  return (
    <section className="pjh-close" data-theme="light">
      <div className="cine-wrap pjh-close__grid">
        <div className="pjh-close__copy">
          <p className="cine-label mono" data-reveal>
            <span className="cine-label__num">{pad2(next)}</span> {t("projectsHub.close.label")}
          </p>
          <h2 className="pjh-close__title" data-reveal style={{ ["--i" as string]: 1 }}>
            {t("projectsHub.close.title")}
          </h2>
          <p className="pjh-close__lead" data-reveal style={{ ["--i" as string]: 2 }}>
            {t("projectsHub.close.lead")}
          </p>
          <div data-reveal style={{ ["--i" as string]: 3 }}>
            <Link href="/?topic=product#iletisim" className="cine-btn pjh-close__btn">
              <span className="cine-btn__txt">
                <span>{t("projectsHub.close.cta")}</span>
                <span aria-hidden="true">{t("projectsHub.close.cta")}</span>
              </span>
              <span className="cine-btn__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </div>

        <figure className="pjh-close__plate" data-reveal style={{ ["--i" as string]: 2 }} aria-hidden="true">
          <div className="pjh-close__frame">
            <span className="pjh-close__corner" data-c="tl" />
            <span className="pjh-close__corner" data-c="tr" />
            <span className="pjh-close__corner" data-c="bl" />
            <span className="pjh-close__corner" data-c="br" />
            <span className="pjh-close__reserved mono">{t("projectsHub.close.reserved")}</span>
          </div>
          <figcaption className="pjh-close__cap mono">
            <span>
              {t("projectsHub.no")} {pad2(next)}
            </span>
            <span>{t("projectsHub.close.caption")}</span>
            <span>{t("projectsHub.close.soon")}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
