"use client";

import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useScrollFrame } from "@/lib/cine/scroll";
import Chapter from "./Chapter";

const COUNT = 5;
const STEP = 0.045; // scale lost per card stacked on top

/**
 * Five principles as paper cards that pin and stack while you scroll; every card that lands on
 * top pushes the ones beneath back a little. Below 768px (and with reduced motion) they are a
 * plain list.
 */
export default function AboutPrinciples() {
  const { t } = useI18n();
  const listRef = useRef<HTMLOListElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const stick = useRef<{ vh: number; w: number; tops: number[] }>({ vh: 0, w: 0, tops: [] });
  const last = useRef<number[]>([]);
  const reduce = useRef<MediaQueryList | null>(null);

  useScrollFrame((vh) => {
    const list = listRef.current;
    if (!list) return;
    reduce.current ??= window.matchMedia("(prefers-reduced-motion: reduce)");
    const off = window.innerWidth < 768 || reduce.current.matches;
    if (off) {
      if (last.current.length) {
        cards.current.forEach((c) => c && (c.style.transform = ""));
        last.current = [];
      }
      return;
    }
    const r = list.getBoundingClientRect();
    if (r.bottom < -vh * 0.2 || r.top > vh) return;

    // sticky tops only change with the viewport, read them once per size
    const s = stick.current;
    if (s.vh !== vh || s.w !== window.innerWidth || s.tops.length !== COUNT) {
      s.vh = vh;
      s.w = window.innerWidth;
      s.tops = items.current.map((el) => (el ? parseFloat(getComputedStyle(el).top) || 0 : 0));
    }

    const arrive: number[] = [];
    for (let j = 0; j < COUNT; j++) {
      const el = items.current[j];
      if (!el) {
        arrive.push(0);
        continue;
      }
      const top = el.getBoundingClientRect().top;
      const a = 1 - (top - s.tops[j]) / (vh * 0.75);
      arrive.push(Math.min(1, Math.max(0, a)));
    }

    let depth = 0;
    for (let i = COUNT - 1; i >= 0; i--) {
      const sc = 1 - depth * STEP;
      const card = cards.current[i];
      if (card && Math.abs((last.current[i] ?? 1) - sc) > 0.0005) {
        card.style.transform = `scale(${sc.toFixed(4)})`;
        last.current[i] = sc;
      }
      depth += arrive[i];
    }
  });

  return (
    <section className="ab2-pr" id="ab2-principles" data-theme="light">
      <div className="cine-wrap">
        <Chapter n="02" titleKey="about.ch.principles" />
        <div className="ab2-pr__grid">
          <header className="ab2-pr__head">
            <h2 className="ab2-h2" data-reveal>
              {t("about.pr.title")}
            </h2>
            <p className="ab2-pr__lead" data-reveal style={{ ["--i" as string]: 1 }}>
              {t("about.pr.lead")}
            </p>
          </header>
          <ol className="ab2-pr__list" ref={listRef}>
            {Array.from({ length: COUNT }, (_, i) => {
              const n = String(i + 1).padStart(2, "0");
              return (
                <li
                  className="ab2-pr__item"
                  key={n}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  style={{ ["--k" as string]: i }}
                >
                  <div
                    className="ab2-pr__card"
                    ref={(el) => {
                      cards.current[i] = el;
                    }}
                  >
                    <div className="ab2-pr__top mono">
                      <span>
                        {t("about.pr.of")} {n}
                      </span>
                      <span>
                        {n} / {String(COUNT).padStart(2, "0")}
                      </span>
                    </div>
                    <span className="ab2-pr__num" aria-hidden="true">
                      {n}
                    </span>
                    <div className="ab2-pr__txt">
                      <h3 className="ab2-pr__t">{t(`about.pr.${i + 1}.t`)}</h3>
                      <p className="ab2-pr__d">{t(`about.pr.${i + 1}.d`)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
