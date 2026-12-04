"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ServiceCard } from "@/lib/content";
import { SERVICE_PAGES } from "@/lib/services";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";
import { SH_META, SH_TRACK_ID, pad2, progressToStop, scrollToPanel, shPanelId } from "./data";

/** Horizontal only where there is room for it and motion is welcome. */
const H_QUERY = "(min-width: 960px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)";
const LETTERS = "abcdefgh";

/**
 * Pinned horizontal track: while the page scrolls down, the disciplines slide across as
 * full-height panels, each stop holding for a beat. On narrow screens and with reduced
 * motion the same panels simply stack.
 */
export default function ShTrack({ services }: { services: ServiceCard[] }) {
  const { t } = useI18n();
  const n = services.length;
  const [mode, setMode] = useState<"h" | "v">("v");

  const secRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const medias = useRef<(HTMLDivElement | null)[]>([]);
  const nums = useRef<(HTMLSpanElement | null)[]>([]);
  const ticks = useRef<(HTMLButtonElement | null)[]>([]);
  const active = useRef(-1);
  const hintOn = useRef(true);
  const warmed = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia(H_QUERY);
    const apply = () => setMode(mq.matches ? "h" : "v");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // leaving horizontal mode: drop every inline transform the frame loop wrote
  useEffect(() => {
    active.current = -1;
    if (mode === "h") return;
    if (rowRef.current) rowRef.current.style.transform = "";
    medias.current.forEach((m) => m && (m.style.transform = ""));
    nums.current.forEach((m) => m && (m.style.transform = ""));
    panels.current.forEach((p) => p && p.removeAttribute("data-active"));
  }, [mode]);

  useScrollFrame(
    (vh) => {
      if (mode !== "h") return;
      const sec = secRef.current;
      const stage = stageRef.current;
      const row = rowRef.current;
      if (!sec || !stage || !row) return;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh * 0.25 || r.top > vh * 1.25) return;

      if (!warmed.current) {
        // lazy loading misses covers that arrive sideways; fetch them as the track approaches
        warmed.current = true;
        sec.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
      }

      const p = progressOf(sec, vh, "pin");
      const f = progressToStop(p, n);
      const w = stage.clientWidth;
      row.style.transform = `translate3d(${(-f * w).toFixed(2)}px,0,0)`;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${(n > 1 ? f / (n - 1) : 1).toFixed(4)})`;

      for (let i = 0; i < n; i++) {
        const rel = Math.max(-1, Math.min(1, i - f));
        if (Math.abs(i - f) > 1.05) continue;
        const m = medias.current[i];
        if (m) m.style.transform = `translate3d(${(rel * -8).toFixed(3)}%,0,0) scale(1.2)`;
        const num = nums.current[i];
        if (num) num.style.transform = `translate3d(${(rel * w * 0.18).toFixed(2)}px,0,0)`;
      }

      const a = Math.round(f);
      if (a !== active.current) {
        active.current = a;
        panels.current.forEach((el, i) => el?.setAttribute("data-active", String(i === a)));
        ticks.current.forEach((el, i) => el?.setAttribute("aria-current", i === a ? "step" : "false"));
        if (countRef.current) countRef.current.textContent = pad2(a + 1);
      }
      const hint = f < n - 1.5;
      if (hint !== hintOn.current && hintRef.current) {
        hintOn.current = hint;
        hintRef.current.style.opacity = hint ? "" : "0";
      }
    },
    [mode, n],
  );

  return (
    <section
      id={SH_TRACK_ID}
      className="sh-track"
      data-theme="light"
      data-mode={mode}
      ref={secRef}
      style={{ ["--n" as string]: n }}
      aria-labelledby="sh-track-title"
    >
      <h2 className="sr-only" id="sh-track-title">
        {t("servicesHub.track.label")}
      </h2>
      <div className="sh-track__stage" ref={stageRef}>
        <div className="sh-track__row" ref={rowRef}>
          {services.map((s, i) => {
            const meta = SH_META[s.slug];
            const title = s.titleKey ? t(s.titleKey) : s.titleFallback;
            const altKey = SERVICE_PAGES[s.slug]?.coverAltKey;
            return (
              <article
                key={s.slug}
                id={shPanelId(s.slug)}
                className="sh-panel"
                ref={(el) => {
                  panels.current[i] = el;
                }}
                aria-labelledby={`${shPanelId(s.slug)}-t`}
                onFocusCapture={(e) => {
                  if (mode !== "h" || active.current === i) return;
                  if (e.target instanceof HTMLElement && e.target.matches(":focus-visible")) {
                    scrollToPanel(i, n, s.slug);
                  }
                }}
              >
                <div className="sh-panel__inner cine-wrap">
                  <p className="sh-panel__meta mono">
                    <span>
                      {t("servicesHub.track.discipline")} {pad2(i + 1)} / {pad2(n)}
                    </span>
                    {meta ? (
                      <span className="sh-panel__plat" lang="en">
                        {meta.platform.join(" · ")}
                      </span>
                    ) : null}
                  </p>

                  <span
                    className="sh-panel__num"
                    aria-hidden="true"
                    ref={(el) => {
                      nums.current[i] = el;
                    }}
                  >
                    {pad2(i + 1)}
                  </span>

                  <h3 className="sh-panel__title" id={`${shPanelId(s.slug)}-t`}>
                    {title}
                  </h3>

                  <div className="sh-panel__lede">
                    <p className="sh-panel__pitch">{s.descKey ? t(s.descKey) : s.descFallback}</p>
                    <Link href={s.href} className="sh-panel__more">
                      <span>{t("servicesHub.track.more")}</span>
                      <span className="sh-panel__moreArrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>

                  <div className="sh-panel__specs">
                    <p className="sh-panel__specHead mono">{t("servicesHub.track.scope")}</p>
                    <ol className="sh-panel__list">
                      {s.offers.map((o, k) => (
                        <li key={o.id}>
                          <span className="mono" aria-hidden="true">
                            {LETTERS[k] ?? k + 1}
                          </span>
                          {t(o.titleKey)}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {meta ? (
                    <div className="sh-panel__stack">
                      <p className="sh-panel__specHead mono">{t("servicesHub.track.stack")}</p>
                      <ul className="sh-panel__tags mono" lang="en">
                        {meta.stack.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <figure className="sh-panel__frame">
                    <div className="sh-panel__clip">
                      <div
                        className="sh-panel__media"
                        ref={(el) => {
                          medias.current[i] = el;
                        }}
                      >
                        <img
                          className="sh-panel__img sh-panel__img--mono"
                          src={s.cover}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          width={1536}
                          height={1024}
                        />
                        <img
                          className="sh-panel__img sh-panel__img--color"
                          src={s.cover}
                          alt={altKey ? t(altKey) : title}
                          loading="lazy"
                          decoding="async"
                          width={1536}
                          height={1024}
                        />
                      </div>
                    </div>
                    <figcaption className="mono">
                      <span>Fig. {pad2(i + 1)}</span>
                      <span>{title}</span>
                    </figcaption>
                  </figure>
                </div>
              </article>
            );
          })}
        </div>

        <div className="sh-track__hud cine-wrap" aria-hidden={mode !== "h"}>
          <span className="sh-track__count mono">
            <span ref={countRef}>01</span> / {pad2(n)}
          </span>
          <div className="sh-track__bar" role="group" aria-label={t("servicesHub.track.progress")}>
            <span className="sh-track__fill" ref={fillRef} />
            {services.map((s, i) => (
              <button
                key={s.slug}
                type="button"
                className="sh-track__tick mono"
                style={{ left: `${n > 1 ? (i / (n - 1)) * 100 : 0}%` }}
                tabIndex={mode === "h" ? 0 : -1}
                ref={(el) => {
                  ticks.current[i] = el;
                }}
                onClick={() => scrollToPanel(i, n, s.slug)}
              >
                <span className="sh-track__tickLabel">
                  {pad2(i + 1)}
                  <span className="sh-track__tickName"> — {s.titleKey ? t(s.titleKey) : s.titleFallback}</span>
                </span>
              </button>
            ))}
          </div>
          <span className="sh-track__hint mono" ref={hintRef}>
            {t("servicesHub.track.hint")} →
          </span>
        </div>
      </div>
    </section>
  );
}
