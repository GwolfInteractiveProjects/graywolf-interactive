"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { HOME_PROCESS } from "@/lib/home";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";
import Edge from "@/components/cine/Edge";

// Crescent: outer circle (420,500,r300) minus inner circle (500,500,r240), opening right.
const CRESCENT = "M662.5 323.4 A300 300 0 1 0 662.5 676.6 A240 240 0 1 1 662.5 323.4 Z";
const STAR_C = { x: 795, y: 500 };

function starPoints(cx: number, cy: number, R: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + (i * Math.PI) / 5; // first point faces the crescent
    const rad = i % 2 === 0 ? R : r;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}
const STAR = starPoints(STAR_C.x, STAR_C.y, 92, 37);

// marker positions along the outer arc (phi from -36deg, travelling through the left side)
const MARKS = [0.14, 0.38, 0.62, 0.86].map((s) => {
  const phi = ((-36 - s * 288) * Math.PI) / 180;
  return { x: 420 + 300 * Math.cos(phi), y: 500 + 300 * Math.sin(phi) };
});

/** White pinned section. The four steps trace a crescent; the launch completes it with a star. */
export default function ProcessArc() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const stepRef = useRef(0);

  useScrollFrame((vh) => {
    const el = ref.current;
    if (!el) return;
    const p = progressOf(el, vh, "pin");
    el.style.setProperty("--p", p.toFixed(4));
    const draw = Math.min(1, p / 0.78);
    el.style.setProperty("--draw", draw.toFixed(4));
    el.style.setProperty("--star", Math.max(0, Math.min(1, (p - 0.78) / 0.14)).toFixed(4));
    const next = Math.min(3, Math.floor(draw * 4));
    if (next !== stepRef.current) {
      stepRef.current = next;
      setStep(next);
    }
  });

  return (
    <section className="cine-process" id="surec" data-theme="light" ref={ref}>
      <Edge tone="paper" />
      <div className="cine-process__sticky">
        <div className="cine-wrap cine-process__grid">
          <header className="cine-process__head">
            <p className="cine-label mono">
              <span className="cine-label__num">03</span> {t("cine.process.label")}
            </p>
            <h2 className="cine-h2">{t("cine.process.title")}</h2>
            <p className="mono cine-process__hint">{t("cine.process.hint")}</p>
          </header>

          <div className="cine-process__art" aria-hidden="true">
            <svg viewBox="0 0 1000 1000" className="cine-arc">
              <defs>
                <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="var(--teal)" />
                  <stop offset="55%" stopColor="var(--ink)" />
                  <stop offset="100%" stopColor="var(--ember)" />
                </linearGradient>
              </defs>
              <path d={CRESCENT} className="cine-arc__ghost" />
              <path d={CRESCENT} className="cine-arc__line" pathLength={1} />
              <polygon points={STAR} className="cine-arc__star" />
              {MARKS.map((m, i) => (
                <g key={i} className={`cine-arc__mark${step >= i ? " is-on" : ""}`}>
                  <circle cx={m.x} cy={m.y} r={13} />
                  <text x={m.x < 420 ? m.x - 30 : m.x + 30} y={m.y + 8} textAnchor={m.x < 420 ? "end" : "start"}>
                    {HOME_PROCESS[i].step}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <ol className="cine-steps">
            {HOME_PROCESS.map((item, i) => (
              <li key={item.step} className={`cine-step${step === i ? " is-active" : ""}${step > i ? " is-past" : ""}`}>
                <span className="cine-step__num mono">{item.step}</span>
                <div>
                  <h3 className="cine-step__title">{t(item.titleKey)}</h3>
                  <p className="cine-step__body">{t(item.bodyKey)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
