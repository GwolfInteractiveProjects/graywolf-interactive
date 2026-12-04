"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import Chapter from "./Chapter";

/** The one ink spread of the book: mission and vision side by side, split by a drawn hairline. */
export default function AboutPurpose() {
  const { t } = useI18n();
  const blocks = [
    { k: "M", title: "about.missionTitle", body: "about.mission" },
    { k: "V", title: "about.visionTitle", body: "about.vision" },
  ];
  return (
    <section className="ab2-pv" id="ab2-purpose" data-theme="dark">
      <div className="cine-wrap">
        <Chapter n="04" titleKey="about.ch.purpose" />
        <div className="ab2-pv__grid">
          {blocks.map((b, i) => (
            <article className="ab2-pv__block" key={b.k} data-reveal style={{ ["--i" as string]: i * 2 }}>
              <span className="mono ab2-pv__k">
                {b.k} <i aria-hidden="true">/</i> {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="ab2-pv__t">{t(b.title)}</h2>
              <p className="ab2-pv__p">{t(b.body)}</p>
            </article>
          ))}
          <span className="ab2-pv__rule" data-reveal aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
