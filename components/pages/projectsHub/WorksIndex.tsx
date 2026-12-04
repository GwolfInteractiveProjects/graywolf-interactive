"use client";
/* eslint-disable @next/next/no-img-element -- images are unoptimized site-wide (next.config); plain img keeps exact control of crop and transforms */

import Link from "@/components/LocaleLink";
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { markDirty, useScrollFrame } from "@/lib/cine/scroll";
import { pickText, type Project } from "@/lib/projectLocale";
import { kindOf, pad2 } from "./shared";

type Filter = "all" | "product" | "concept";
type Phase = "idle" | "out" | "in";

/** ms the rows take to leave before the filtered set comes in */
const OUT_MS = 340;

/**
 * The catalogue index: a strict table of works with hairlines. On desktop a floating
 * preview of the hovered work follows the cursor inside the table's empty lane, so it
 * never covers text; previews swap with a short wipe. Filter chips turn the page.
 * Below 1024px every row becomes a stacked card with its cover inline.
 */
export default function WorksIndex({ projects }: { projects: Project[] }) {
  const { t, lang } = useI18n();

  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState<Filter>("all");
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);
  const frames = useRef<number[]>([]);

  const [active, setActive] = useState<string | null>(null);
  const [prev, setPrev] = useState<string | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const st = useRef({
    enabled: false,
    reduce: false,
    on: false,
    snap: true,
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    laneL: 0,
    laneR: 0,
  });

  const counts = useMemo(() => {
    const product = projects.filter((p) => kindOf(p.status) === "product").length;
    return { all: projects.length, product, concept: projects.length - product };
  }, [projects]);

  const chips = (["all", "product", "concept"] as Filter[]).filter((f) => counts[f] > 0);
  const rows = projects
    .map((p, i) => ({ p, no: i + 1 }))
    .filter(({ p }) => shown === "all" || kindOf(p.status) === shown);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      st.current.enabled = fine.matches;
      st.current.reduce = reduce.matches;
      if (!fine.matches) hide();
    };
    sync();
    fine.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
      clearPending();
    };
  }, []);

  function measure() {
    const s = st.current;
    const lane = laneRef.current?.getBoundingClientRect();
    const card = previewRef.current;
    if (!lane || !card) return;
    s.laneL = lane.left;
    s.laneR = lane.right;
    // the preview takes most of the empty lane, leaving a little room to follow the cursor
    const w = Math.round(Math.min(440, Math.max(200, lane.width * 0.8)));
    card.style.width = `${w}px`;
    s.w = w;
    s.h = card.offsetHeight;
  }

  function show(slug: string) {
    const s = st.current;
    if (!s.enabled) return;
    if (!s.on) {
      s.on = true;
      s.snap = true;
      measure();
      previewRef.current?.setAttribute("data-on", "true");
    }
    if (slug !== active) {
      setPrev(active);
      setActive(slug);
    }
    markDirty();
  }

  function hide() {
    const s = st.current;
    s.on = false;
    previewRef.current?.setAttribute("data-on", "false");
  }

  function onMove(e: React.PointerEvent) {
    const s = st.current;
    if (!s.enabled) return;
    s.tx = e.clientX;
    s.ty = e.clientY;
    // back over a row after the preview was put away (scrolled off, filtered)
    if (!s.on) {
      const row = (e.target as HTMLElement).closest<HTMLElement>("[data-slug]");
      if (row?.dataset.slug) show(row.dataset.slug);
    }
    markDirty();
  }

  useScrollFrame(() => {
    const s = st.current;
    const el = previewRef.current;
    if (!el || !s.on) return;
    // the list scrolled out from under a resting pointer: put the preview away
    const list = listRef.current?.getBoundingClientRect();
    if (list && (s.ty < list.top || s.ty > list.bottom)) {
      hide();
      return;
    }
    const vh = window.innerHeight;
    const lo = s.laneL;
    const hi = Math.max(lo, s.laneR - s.w);
    const gx = Math.min(hi, Math.max(lo, s.tx + 36));
    const gy = Math.min(vh - s.h - 16, Math.max(16, s.ty - s.h * 0.5));
    if (s.snap || s.reduce) {
      s.x = gx;
      s.y = gy;
      s.snap = false;
    }
    const dx = gx - s.x;
    const dy = gy - s.y;
    s.x += dx * 0.14;
    s.y += dy * 0.14;
    const tilt = Math.max(-3, Math.min(3, dx * 0.025));
    el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
    if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) markDirty();
  });

  // the lane moves with the layout; re-measure on resize while shown
  useEffect(() => {
    const onResize = () => {
      if (st.current.on) measure();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /** Cancels queued filter timeouts and frames. The arrays are emptied in place, never replaced. */
  function clearPending() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current.length = 0;
    frames.current.forEach((id) => cancelAnimationFrame(id));
    frames.current.length = 0;
  }

  function choose(next: Filter) {
    if (next === filter) return;
    setFilter(next);
    hide();
    clearPending();
    if (st.current.reduce) {
      setShown(next);
      markDirty();
      return;
    }
    setPhase("out");
    timers.current.push(
      window.setTimeout(() => {
        setShown(next);
        setPhase("in");
        // two frames so the entering rows paint in their start state before transitioning
        frames.current.push(
          requestAnimationFrame(() => {
            frames.current.push(
              requestAnimationFrame(() => {
                setPhase("idle");
                markDirty();
              }),
            );
          }),
        );
      }, OUT_MS),
    );
  }

  const statusTone = (p: Project) => (kindOf(p.status) === "product" ? "product" : "concept");

  return (
    <section className="pjh-index" id="dizin" data-theme="dark">
      <div className="cine-wrap">
        <header className="pjh-index__top">
          <div className="pjh-index__heading" data-reveal>
            <p className="cine-label mono">
              <span className="cine-label__num">01</span> {t("projectsHub.index.label")}
            </p>
            <h2 className="pjh-index__title">{t("projectsHub.index.title")}</h2>
          </div>
          <div className="pjh-index__aside" data-reveal style={{ ["--i" as string]: 1 }}>
            <p className="pjh-index__lead">{t("projectsHub.index.lead")}</p>
            <div className="pjh-chips" role="group" aria-label={t("projectsHub.filter.label")}>
              <span className="pjh-chips__label mono" aria-hidden="true">
                {t("projectsHub.filter.label")}
              </span>
              {chips.map((f) => (
                <button
                  key={f}
                  type="button"
                  className="pjh-chip mono"
                  aria-pressed={filter === f}
                  onClick={() => choose(f)}
                >
                  <span>{t(`projectsHub.filter.${f}`)}</span>
                  <span className="pjh-chip__n">{pad2(counts[f])}</span>
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="pjh-table" data-reveal style={{ ["--i" as string]: 2 }}>
          <div className="pjh-table__head mono" aria-hidden="true">
            <span>{t("projectsHub.col.no")}</span>
            <span>{t("projectsHub.col.work")}</span>
            <span className="pjh-table__lane" ref={laneRef} />
            <span>{t("projectsHub.col.kind")}</span>
            <span>{t("projectsHub.col.platform")}</span>
            <span>{t("projectsHub.col.year")}</span>
            <span>{t("projectsHub.col.status")}</span>
          </div>

          <ol
            className="pjh-rows"
            ref={listRef}
            data-phase={phase}
            onPointerMove={onMove}
            onPointerLeave={hide}
          >
            {rows.map(({ p, no }, i) => {
              const title = pickText(p.title, lang);
              return (
                <li key={p.slug} className="pjh-row" style={{ ["--i" as string]: i }}>
                  <Link
                    href={p.href}
                    className="pjh-row__link"
                   
                    data-slug={p.slug}
                    data-active={active === p.slug ? "true" : undefined}
                    onPointerEnter={() => show(p.slug)}
                    onFocus={() => setActive(p.slug)}
                  >
                    <span className="pjh-row__no mono">{pad2(no)}</span>
                    <span className="pjh-row__media" aria-hidden="true">
                      <img src={p.cover} alt="" width={1376} height={768} loading="lazy" decoding="async" />
                    </span>
                    <span className="pjh-row__title">{title}</span>
                    <span className="pjh-row__lane" aria-hidden="true" />
                    <span className="pjh-row__cell" data-col="kind">
                      <span className="pjh-row__k mono">{t("projectsHub.col.kind")}</span>
                      {pickText(p.tag, lang)}
                    </span>
                    <span className="pjh-row__cell" data-col="platform">
                      <span className="pjh-row__k mono">{t("projectsHub.col.platform")}</span>
                      {p.platform}
                    </span>
                    <span className="pjh-row__cell" data-col="year">
                      <span className="pjh-row__k mono">{t("projectsHub.col.year")}</span>
                      {p.year}
                    </span>
                    <span className="pjh-row__status mono" data-tone={statusTone(p)}>
                      <span className="pjh-row__tick" aria-hidden="true" />
                      {t(`projects.status.${p.status}`)}
                    </span>
                    <span className="pjh-row__arrow" aria-hidden="true">
                      ↗
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="pjh-preview" ref={previewRef} data-on="false" aria-hidden="true">
        <div className="pjh-preview__card">
          <div className="pjh-preview__frame">
            {projects.map((p) => (
              <span
                key={p.slug}
                className="pjh-preview__img"
                data-state={p.slug === active ? "on" : p.slug === prev ? "prev" : "off"}
              >
                <img src={p.cover} alt="" width={1376} height={768} decoding="async" />
              </span>
            ))}
          </div>
          <div className="pjh-preview__cap mono">
            {projects.map((p, i) =>
              p.slug === active ? (
                <span key={p.slug} className="pjh-preview__capIn">
                  <span>
                    {t("projectsHub.no")} {pad2(i + 1)}
                  </span>
                  <span lang="en">{pickText(p.title, lang)}</span>
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
