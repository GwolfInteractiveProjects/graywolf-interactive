"use client";

import { useEffect, useMemo, useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { markDirty, progressOf, useScrollFrame } from "@/lib/cine/scroll";
import Edge from "@/components/cine/Edge";

const clean = (w: string) => w.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** White section. Words darken one by one as a light sweep passes over them. */
export default function Manifesto() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const lastCount = useRef(-1);

  const words = useMemo(() => {
    const hl1 = clean(t("cine.manifesto.hl1"));
    const hl2 = clean(t("cine.manifesto.hl2"));
    return t("cine.manifesto")
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => {
        const c = clean(w);
        return { w, tone: c === hl1 ? "teal" : c === hl2 ? "ember" : "" };
      });
  }, [t]);

  // React rewrites className on every render, wiping the imperative `is-lit`: re-apply next frame
  useEffect(() => {
    lastCount.current = -1;
    markDirty();
  });

  useScrollFrame(
    (vh) => {
      const el = ref.current;
      const text = textRef.current;
      if (!el || !text) return;
      const p = progressOf(el, vh, "pin");
      // only the meta list reads it; setting it on the section would restyle every word
      (el.querySelector(".cine-manifesto__meta") as HTMLElement | null)?.style.setProperty("--p", p.toFixed(4));
      const count = Math.round(Math.min(1, p / 0.82) * words.length);
      if (count === lastCount.current) return;
      lastCount.current = count;
      const spans = text.children;
      for (let i = 0; i < spans.length; i++) spans[i].classList.toggle("is-lit", i < count);
    },
    [words],
  );

  return (
    <section className="cine-manifesto" id="manifesto" data-theme="light" ref={ref}>
      <Edge tone="paper" />
      <div className="cine-manifesto__sticky">
        <div className="cine-wrap">
          <p className="cine-label mono">
            <span className="cine-label__num">01</span> {t("cine.manifesto.label")}
          </p>
          <p className="sr-only">{t("cine.manifesto")}</p>
          <p className="cine-manifesto__text" ref={textRef} aria-hidden="true">
            {words.map((item, i) => (
              <span key={`${item.w}-${i}`} className={`mw${item.tone ? ` mw--${item.tone}` : ""}`} >
                {item.w}{" "}
              </span>
            ))}
          </p>
          <ul className="cine-manifesto__meta mono">
            <li>
              <span>(a)</span> {t("cine.manifesto.meta1")}
            </li>
            <li>
              <span>(b)</span> {t("cine.manifesto.meta2")}
            </li>
            <li>
              <span>(c)</span> {t("cine.manifesto.meta3")}
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
