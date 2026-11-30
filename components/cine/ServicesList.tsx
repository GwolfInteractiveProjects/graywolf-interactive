"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ServiceCard } from "@/lib/content";
import Edge from "@/components/cine/Edge";

/**
 * Black section. A big typographic index; hovering a row brings up a floating image
 * that follows the cursor and splits into teal / red channels with its velocity.
 */
export default function ServicesList({
  services,
  showEdge = true,
  showHead = true,
}: {
  services: ServiceCard[];
  showEdge?: boolean;
  showHead?: boolean;
}) {
  const { t } = useI18n();
  const floatRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const el = floatRef.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const cur = { ...pos };
    let v = 0;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
    };
    const loop = () => {
      const dx = pos.x - cur.x;
      cur.x += dx * 0.12;
      cur.y += (pos.y - cur.y) * 0.12;
      v += (dx * 0.05 - v) * 0.15;
      const clamped = Math.max(-1, Math.min(1, v / 18));
      el.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) rotate(${clamped * 6}deg)`;
      el.style.setProperty("--split", `${(clamped * 14).toFixed(2)}px`);
      el.style.setProperty("--skew", `${(clamped * -8).toFixed(2)}deg`);
      el.style.setProperty("--amt", Math.min(1, Math.abs(clamped) * 2.2).toFixed(3));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <section className="cine-services" id="hizmetler" data-theme="dark">
      {showEdge ? <Edge tone="ink" /> : null}
      <div className="cine-wrap">
        {showHead ? (
          <header className="cine-shead">
            <p className="cine-label mono">
              <span className="cine-label__num">02</span> {t("cine.services.label")}
            </p>
            <h2 className="cine-h2">{t("cine.services.title")}</h2>
            <p className="cine-shead__lead">{t("services.subtitle")}</p>
          </header>
        ) : null}

        <ol className="svc-list" onPointerLeave={() => setActive(-1)}>
          {services.map((s, i) => (
            <li
              key={s.slug}
              className={`svc-row${active === i ? " is-active" : ""}`}
              onPointerEnter={() => setActive(i)}
            >
              <Link href={s.href} className="svc-row__link">
                <span className="svc-row__idx mono">0{i + 1}</span>
                <span className="svc-row__title">
                  <span className="svc-row__ghost" aria-hidden="true">
                    {s.titleKey ? t(s.titleKey) : s.titleFallback}
                  </span>
                  <span className="svc-row__main">{s.titleKey ? t(s.titleKey) : s.titleFallback}</span>
                </span>
                <span className="svc-row__desc">{s.descKey ? t(s.descKey) : s.descFallback}</span>
                <span className="svc-row__arrow" aria-hidden="true">
                  ↗
                </span>
                <span className="svc-row__media" aria-hidden="true">
                  <img src={s.cover} alt="" loading="lazy" width={640} height={360} />
                </span>
              </Link>
              <ul className="svc-row__offers mono">
                {s.offers.slice(0, 4).map((o) => (
                  <li key={o.id}>{t(o.titleKey)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        {showHead ? (
        <div className="cine-more">
          <Link href="/hizmetler" className="cine-btn">
            <span className="cine-btn__txt">{t("cine.services.all")}</span>
            <span className="cine-btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
        ) : null}
      </div>

      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <filter id="fx-teal" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 0  0.17 0.6 0.06 0 0  0.19 0.63 0.06 0 0  0 0 0 1 0" />
        </filter>
        <filter id="fx-ember" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.21 0.72 0.07 0 0  0.03 0.09 0.01 0 0  0.04 0.14 0.01 0 0  0 0 0 1 0" />
        </filter>
      </svg>
      <div className={`svc-float${active >= 0 ? " is-on" : ""}`} ref={floatRef} aria-hidden="true">
        <div className="svc-float__inner">
          {services.map((s, i) => (
            <div key={s.slug} className={`svc-float__img${active === i ? " is-active" : ""}`}>
              <img src={s.cover} alt="" className="svc-float__base" loading="lazy" />
              <img src={s.cover} alt="" className="svc-float__teal" loading="lazy" />
              <img src={s.cover} alt="" className="svc-float__ember" loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
