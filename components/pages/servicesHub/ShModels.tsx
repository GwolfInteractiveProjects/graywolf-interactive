"use client";

import SplitLine from "@/components/cine/SplitLine";
import { useI18n } from "@/components/providers/I18nProvider";

const MODELS = ["fixed", "partner", "retainer"] as const;
const ROWS = ["fit", "scope", "team", "duration", "pricing", "outcome"] as const;
const MARK = ["A", "B", "C"];

/**
 * Ink section: the three ways to work with the studio, set as a hairline comparison table.
 * Narrow screens get the same content regrouped per model.
 */
export default function ShModels() {
  const { t } = useI18n();
  const k = (m: string, f: string) => t(`servicesHub.models.${m}.${f}`);

  return (
    <section className="sh-models" data-theme="dark" aria-labelledby="sh-models-title">
      <div className="cine-wrap">
        <header className="sh-models__head">
          <p className="sh-label mono" data-reveal>
            <span className="sh-label__num">03</span>
            {t("servicesHub.models.label")}
          </p>
          <h2 className="sh-models__title" id="sh-models-title" data-reveal>
            <SplitLine text={t("servicesHub.models.l1")} index={0} />
            <SplitLine text={t("servicesHub.models.l2")} index={1} className="sh-dim" />
          </h2>
          <p className="sh-models__lead" data-reveal style={{ ["--i" as string]: 1 }}>
            {t("servicesHub.models.lead")}
          </p>
        </header>

        <table className="sh-table" data-reveal>
          <caption className="sr-only">{t("servicesHub.models.caption")}</caption>
          <colgroup>
            <col className="sh-table__labelCol" />
            {MODELS.map((m) => (
              <col key={m} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="sh-table__corner mono">
                {t("servicesHub.models.colHead")}
              </th>
              {MODELS.map((m, i) => (
                <th scope="col" key={m} className="sh-table__model">
                  <span className="sh-table__mark mono">{MARK[i]}</span>
                  <span className="sh-table__name">{k(m, "name")}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, ri) => (
              <tr key={r} style={{ ["--r" as string]: ri }}>
                <th scope="row" className="sh-table__row mono">
                  {t(`servicesHub.models.row.${r}`)}
                </th>
                {MODELS.map((m) => (
                  <td key={m} className={r === "duration" ? "sh-table__strong" : undefined}>
                    {k(m, r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="sh-cards">
          {MODELS.map((m, i) => (
            <article className="sh-card" key={m} data-reveal style={{ ["--i" as string]: i }}>
              <h3 className="sh-card__name">
                <span className="sh-table__mark mono">{MARK[i]}</span>
                {k(m, "name")}
              </h3>
              <dl>
                {ROWS.map((r) => (
                  <div key={r}>
                    <dt className="mono">{t(`servicesHub.models.row.${r}`)}</dt>
                    <dd>{k(m, r)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
