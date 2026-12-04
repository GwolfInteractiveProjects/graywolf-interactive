"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { HOME_PROCESS } from "@/lib/home";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";
import type { LogoStage } from "@/lib/cine/logo3d";
import Edge from "@/components/cine/Edge";
import { stepAt } from "@/lib/cine/processTimeline";
import { weakGpu } from "@/lib/cine/gpu";

/** where each callout sits: the mark swings to the other side of the frame for it */
const SIDE: ("l" | "r")[] = ["l", "r", "r", "l"];

/**
 * Paper pinned section. The G-wolf mark, in chrome, keeps turning as you scroll; each half
 * turn brings its front or its back round, and that face's step draws a line to its part.
 */
export default function ProcessLogo() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<LogoStage | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGGElement | null)[]>([]);
  const nodeRefs = useRef<(SVGCircleElement | null)[]>([]);
  const stepRef = useRef(-1);
  const [step, setStep] = useState(-1);
  const [shown, setShown] = useState(false);
  const shownRef = useRef(false);
  const [ready, setReady] = useState(false);

  useScrollFrame((vh) => {
    const el = ref.current;
    if (!el) return;
    const p = progressOf(el, vh, "pin");
    // only the rail fill reads it
    (el.querySelector(".pl-rail__fill") as HTMLElement | null)?.style.setProperty("--p", p.toFixed(4));
    stageRef.current?.setProgress(p);
    const st = stepAt(p);
    if (st.step !== stepRef.current) {
      stepRef.current = st.step;
      setStep(st.step);
    }
    if (st.shown !== shownRef.current) {
      shownRef.current = st.shown;
      setShown(st.shown);
    }
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = ref.current;
    if (!canvas || !section) return;
    let disposed = false;
    let stage: LogoStage | null = null;
    const pt = { x: 0, y: 0 };
    let lastD = "";
    let lastI = -1;

    // callout lines: out of the card, along, then a 45° run into the anchor
    const draw = () => {
      const i = stepRef.current;
      if (i < 0 || !shownRef.current || !stage) return;
      const card = cardRefs.current[i];
      const line = lineRefs.current[i];
      const dot = dotRefs.current[i];
      const node = nodeRefs.current[i];
      if (!card || !line || !dot || !node) return;
      stage.project(i, pt);
      const host = section.querySelector(".pl-stage")!.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const portrait = host.width / host.height < 0.9;
      let d: string;
      let sx: number;
      let sy: number;
      if (portrait) {
        sx = r.left - host.left + Math.min(56, r.width * 0.2);
        sy = r.top - host.top;
        const ye = Math.min(sy - 18, pt.y + Math.abs(pt.x - sx));
        d = `M${sx.toFixed(1)} ${sy.toFixed(1)} V${ye.toFixed(1)} L${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      } else {
        const left = SIDE[i] === "l";
        sx = (left ? r.right : r.left) - host.left;
        sy = r.top - host.top + r.height * 0.42;
        const run = Math.abs(pt.y - sy);
        let xe = left ? pt.x - run : pt.x + run;
        xe = left ? Math.max(sx + 24, xe) : Math.min(sx - 24, xe);
        d = `M${sx.toFixed(1)} ${sy.toFixed(1)} H${xe.toFixed(1)} L${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
      // the SVG only repaints when the line really moved (a new step's line always draws)
      if (i !== lastI) {
        lastI = i;
        lastD = "";
      }
      if (d === lastD) return;
      lastD = d;
      line.setAttribute("d", d);
      dot.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      node.setAttribute("cx", sx.toFixed(1));
      node.setAttribute("cy", sy.toFixed(1));
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let inView = false;
    let started = false;
    // the scene (model, environment, shader compile) is built only as the section approaches,
    // so it never costs the hero anything
    const start = () => {
      if (started) return;
      started = true;
      // no real GPU: the flat mark stays in place
      if (weakGpu()) return;
      import("@/lib/cine/logo3d")
        .then(({ createLogoStage }) =>
          createLogoStage(canvas, { reduced, onFrame: draw, onReady: () => !disposed && setReady(true) }),
        )
        .then((s) => {
          if (disposed) {
            s.dispose();
            return;
          }
          stage = s;
          stageRef.current = s;
          const r = section.getBoundingClientRect();
          s.setProgress(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))));
          s.setActive(inView && !document.hidden);
        })
        .catch(() => {
          // no WebGL: the flat mark stays in place
        });
    };
    const near = new IntersectionObserver(([e]) => e.isIntersecting && start(), { rootMargin: "150% 0px" });
    near.observe(section);

    // only render while the section is on screen
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        stage?.setActive(inView && !document.hidden);
      },
      { rootMargin: "10% 0px" },
    );
    io.observe(section);
    const onVis = () => stage?.setActive(inView && !document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      disposed = true;
      near.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      stage?.dispose();
      stageRef.current = null;
    };
  }, []);

  return (
    <section className="cine-proc" id="surec" data-theme="light" data-step={step} ref={ref}>
      <Edge tone="paper" shape="dome" />
      <div className="pl-stage" data-ready={ready ? "true" : "false"}>
        <canvas ref={canvasRef} className="pl-canvas" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pl-fallback" src="/cine/gwolf-g.webp" alt="" width={839} height={900} aria-hidden="true" />

        <header className="pl-head cine-wrap">
          <p className="cine-label mono">
            <span className="cine-label__num">03</span> {t("cine.process.label")}
          </p>
          <h2 className="cine-h2 pl-title">{t("cine.process.title")}</h2>
          <p className="mono pl-hint">{t("cine.process.hint")}</p>
        </header>

        <svg className="pl-lines" aria-hidden="true">
          {HOME_PROCESS.map((item, i) => (
            <g key={item.step} className={`pl-link${step === i && shown ? " is-on" : ""}`}>
              <path
                ref={(el) => {
                  lineRefs.current[i] = el;
                }}
                pathLength={1}
                className="pl-link__line"
              />
              <circle
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
                r={3}
                className="pl-link__node"
              />
              <g
                ref={(el) => {
                  dotRefs.current[i] = el;
                }}
                className="pl-link__dot"
              >
                <circle r={9} className="pl-link__halo" />
                <circle r={4.5} className="pl-link__ring" />
                <circle r={1.8} className="pl-link__core" />
              </g>
            </g>
          ))}
        </svg>

        <ol className="pl-cards">
          {HOME_PROCESS.map((item, i) => (
            <li key={item.step}>
              <div
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`pl-card pl-card--${SIDE[i]}${step === i && shown ? " is-on" : ""}`}
              >
                <span className="pl-card__sheen" aria-hidden="true" />
                <span className="pl-card__num" aria-hidden="true">
                  {item.step}
                </span>
                <p className="pl-card__label mono">
                  <span className="pl-card__pulse" aria-hidden="true" />
                  {t("cine.process.step")} {item.step}
                  <span className="pl-card__count">/ 04</span>
                </p>
                <h3 className="pl-card__title">{t(item.titleKey)}</h3>
                <p className="pl-card__body">{t(item.bodyKey)}</p>
                <span className="pl-card__meter" aria-hidden="true">
                  {HOME_PROCESS.map((m, j) => (
                    <span key={m.step} className={j <= i ? "is-on" : ""} />
                  ))}
                </span>
              </div>
            </li>
          ))}
        </ol>

        <div className="pl-rail mono" aria-hidden="true">
          {HOME_PROCESS.map((item, i) => (
            <span key={item.step} className={`pl-rail__tick${step > i || (step === i && shown) ? " is-on" : ""}`}>
              {item.step}
            </span>
          ))}
          <span className="pl-rail__bar">
            <span className="pl-rail__fill" />
          </span>
        </div>
      </div>
    </section>
  );
}
