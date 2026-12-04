"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import Chapter from "./Chapter";

/** Studio numbers. Modest on purpose; keep them true. */
const FACTS = [
  { value: 4, key: "about.facts.1" },
  { value: 3, key: "about.facts.2" },
  { value: 4, key: "about.facts.3" },
  { value: 24, key: "about.facts.4" },
] as const;

const STRIP = Array.from({ length: 20 }, (_, i) => i % 10);

/** A number that counts up by rolling its digit strips (transform only) once its row is revealed.
 *  The last digit spins one full turn before it lands, the others roll straight to their value. */
function Odometer({ value, delay }: { value: number; delay: number }) {
  const digits = String(value).split("").map(Number);
  return (
    <span className="ab2-odo" aria-hidden="true">
      {digits.map((d, i) => {
        const land = i === digits.length - 1 ? 10 + d : d;
        return (
          <span className="ab2-odo__col" key={i}>
            <span
              className="ab2-odo__strip"
              style={{ ["--n" as string]: land, transitionDelay: `${delay + i * 110}ms` }}
            >
              {STRIP.map((s, k) => (
                <span key={k}>{s}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default function AboutFacts() {
  const { t } = useI18n();
  return (
    <section className="ab2-facts" id="ab2-facts" data-theme="light">
      <div className="cine-wrap">
        <Chapter n="03" titleKey="about.ch.facts" />
        <h2 className="ab2-h2 ab2-facts__title" data-reveal>
          {t("about.facts.title")}
        </h2>
        <ul className="ab2-facts__row">
          {FACTS.map((f, i) => (
            <li className="ab2-facts__cell" key={f.key} data-reveal style={{ ["--i" as string]: i }}>
              <span className="mono ab2-facts__i">{String(i + 1).padStart(2, "0")}</span>
              <span className="ab2-facts__n">
                <span className="sr-only">{f.value}</span>
                <Odometer value={f.value} delay={200 + i * 140} />
              </span>
              <span className="ab2-facts__l">{t(f.key)}</span>
            </li>
          ))}
        </ul>
        <p className="mono ab2-facts__note" data-reveal>
          {t("about.facts.note")}
        </p>
      </div>
    </section>
  );
}
