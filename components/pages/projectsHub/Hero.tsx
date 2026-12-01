"use client";
/* eslint-disable @next/next/no-img-element -- images are unoptimized site-wide (next.config); plain img keeps exact control of crop and transforms */

import Link from "next/link";
import { useEffect, useRef } from "react";
import SplitLine from "@/components/cine/SplitLine";
import { useI18n } from "@/components/providers/I18nProvider";
import { markDirty, useScrollFrame } from "@/lib/cine/scroll";
import { pickText, type Project } from "@/lib/projectLocale";
import { pad2, yearSpan } from "./shared";

/** how many times the plate set repeats on the drifting wall (the track loops at -50%) */
const COPIES = 4;
/** pointer parallax depth per plate in a set, in px at the pointer's full throw */
const DEPTH = [16, 30, 22, 12, 26];

/**
 * Exhibition hero: a catalogue bar, the giant title with its work counter, and a wall of
 * framed plates drifting slowly sideways. On a fine pointer the plates shift by depth.
 */
export default function Hero({ projects }: { projects: Project[] }) {
  const { t, lang } = useI18n();
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const depthRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const st = useRef({ on: false, visible: true, tx: 0, ty: 0, x: 0, y: 0 });

  const count = pad2(projects.length);
  const years = yearSpan(projects);

  // parallax only with a fine pointer and motion allowed; the drift pauses off-screen
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([e]) => {
      st.current.visible = e.isIntersecting;
      root.dataset.run = e.isIntersecting ? "true" : "false";
    });
    io.observe(root);

    const fine = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMove = (e: PointerEvent) => {
      const s = st.current;
      if (!s.on || !s.visible) return;
      s.tx = (e.clientX / window.innerWidth) * 2 - 1;
      s.ty = (e.clientY / window.innerHeight) * 2 - 1;
      markDirty();
    };
    const sync = () => {
      st.current.on = fine.matches && !reduce.matches;
      if (!st.current.on) {
        st.current.tx = 0;
        st.current.ty = 0;
        markDirty();
      }
    };
    sync();
    fine.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      io.disconnect();
      fine.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  useScrollFrame(() => {
    const s = st.current;
    if (!s.visible) return;
    const dx = s.tx - s.x;
    const dy = s.ty - s.y;
    if (Math.abs(dx) < 0.0005 && Math.abs(dy) < 0.0005) return;
    s.x += dx * 0.06;
    s.y += dy * 0.06;
    depthRefs.current.forEach((el, i) => {
      if (!el) return;
      const d = DEPTH[i % DEPTH.length];
      el.style.transform = `translate3d(${(s.x * d).toFixed(2)}px, ${(s.y * d * 0.55).toFixed(2)}px, 0)`;
    });
    if (titleRef.current) {
      titleRef.current.style.transform = `translate3d(${(-s.x * 8).toFixed(2)}px, ${(-s.y * 5).toFixed(2)}px, 0)`;
    }
    markDirty();
  }, [projects.length]);

  const plates = Array.from({ length: COPIES }, (_, c) => projects.map((p, i) => ({ p, i, c }))).flat();

  return (
    <section className="pjh-hero" data-theme="dark" ref={rootRef} data-run="true">
      <div className="cine-wrap pjh-hero__inner">
        <div className="pjh-hero__bar mono">
          <span>{t("projectsHub.hero.label")}</span>
          <span className="pjh-hero__barMid">
            {t("projectsHub.hero.edition")} {years}
          </span>
          <span>
            ({count}) {t("projectsHub.hero.works")}
          </span>
        </div>

        <div
          className="pjh-hero__titleWrap"
          ref={titleRef}
          style={{ ["--chars" as string]: Math.max(6, t("projects.hub.title").length) }}
        >
          <h1 className="pjh-hero__title">
            <SplitLine text={t("projects.hub.title")} />
          </h1>
          <span className="pjh-hero__count" aria-hidden="true">
            ({count})
          </span>
        </div>

        <div className="pjh-hero__foot">
          <p className="pjh-hero__lead">{t("projects.hub.lead")}</p>
          <a href="#dizin" className="pjh-hero__down mono">
            <span>{t("projectsHub.hero.down")}</span>
            <span className="pjh-hero__downArrow" aria-hidden="true">
              ↓
            </span>
          </a>
        </div>
      </div>

      <div className="pjh-wall" aria-label={t("projectsHub.hero.wall")} role="group">
        <div className="pjh-wall__track">
          {plates.map(({ p, i, c }) => {
            const title = pickText(p.title, lang);
            const k = c * projects.length + i;
            return (
              <Link
                key={`${p.slug}-${c}`}
                href={p.href}
                className="pjh-plate"
               
                tabIndex={c === 0 ? undefined : -1}
                aria-hidden={c === 0 ? undefined : true}
                aria-label={c === 0 ? title : undefined}
                data-v={i % 3}
              >
                <span
                  className="pjh-plate__depth"
                  ref={(el) => {
                    depthRefs.current[k] = el;
                  }}
                >
                  <span className="pjh-plate__frame">
                    <img src={p.cover} alt="" width={1376} height={768} decoding="async" />
                  </span>
                  <span className="pjh-plate__cap mono">
                    <span>
                      {t("projectsHub.no")} {pad2(i + 1)}
                    </span>
                    <span className="pjh-plate__capTitle" lang="en">
                      {title}
                    </span>
                    <span>{p.year}</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
