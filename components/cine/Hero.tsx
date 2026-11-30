"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createTimeline, type Timeline } from "animejs";
import { useI18n } from "@/components/providers/I18nProvider";
import { WOLF_DARK, WOLF_FINAL, type WolfUniforms } from "@/components/cine/WolfStage";
import { scrollToTarget, useScrollFrame } from "@/lib/cine/scroll";
import { ignite, thunder } from "@/lib/cine/sound";
import SplitLine from "@/components/cine/SplitLine";

const WolfStage = dynamic(() => import("@/components/cine/WolfStage"), { ssr: false });

const SESSION_KEY = "gw-intro-seen";

/**
 * Opening scene: darkness → two red eyes → flames curling up → teal/red rims reveal
 * the steel wolf → title, header and scroll cue. Skippable; shorter on repeat visits.
 */
export default function Hero() {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const values = useRef<WolfUniforms>({ ...WOLF_DARK });
  const tlRef = useRef<Timeline | null>(null);
  const [progress, setProgress] = useState(0);
  const [glFailed, setGlFailed] = useState(false);
  const [still, setStill] = useState(false);
  const doneRef = useRef(false);
  const readyRef = useRef(false);
  const glFailedRef = useRef(false);
  const playTimer = useRef(0);
  const unmounted = useRef(false);

  const strike = useCallback((side: number) => {
    const v = values.current;
    v.strikeSide = side;
    v.strike += 1;
    thunder(side * 0.7);
  }, []);

  // dev-only handle to fire a strike from the console while tuning
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __gwStrike?: (s: number) => void }).__gwStrike = strike;
  }, [strike]);

  // after the intro, the storm keeps going: a strike every 6–12 s while the hero is on screen
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let side = Math.random() > 0.5 ? 1 : -1;
    const loop = () => {
      timer = window.setTimeout(() => {
        if (doneRef.current && !glFailedRef.current && !document.hidden && values.current.exit < 0.85) {
          side = Math.random() > 0.3 ? -side : side;
          strike(side);
        }
        loop();
      }, 6000 + Math.random() * 6000);
    };
    loop();
    return () => window.clearTimeout(timer);
  }, [strike]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const root = document.querySelector<HTMLElement>("[data-intro]");
    if (root) root.dataset.intro = "done";
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* private mode */
    }
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(reduce);
    const root = document.querySelector<HTMLElement>("[data-intro]");
    if (root) root.dataset.intro = "playing";
    const deepLink = window.location.hash && window.location.hash !== "#anasayfa";
    if (reduce || deepLink) {
      values.current = { ...WOLF_FINAL };
      finish();
    } else {
      // a reload must replay the opening from the top, not resume mid-page
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
    }
    unmounted.current = false;
    // safety net: never trap the visitor behind the intro
    const guard = window.setTimeout(() => {
      if (!readyRef.current) {
        values.current = { ...WOLF_FINAL };
        glFailedRef.current = true;
        setGlFailed(true);
        finish();
      }
    }, 6000);
    return () => {
      unmounted.current = true;
      window.clearTimeout(guard);
      window.clearTimeout(playTimer.current);
      tlRef.current?.pause();
      if ("scrollRestoration" in history) history.scrollRestoration = "auto";
    };
  }, [finish]);

  const play = useCallback(() => {
    if (unmounted.current || doneRef.current || tlRef.current) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      /* ignore */
    }
    const u = values.current;
    const tl = createTimeline({ playbackRate: seen ? 2.8 : 1, defaults: { ease: "inOutSine" } });
    // a beat of pure darkness → eyes in the dark → lightning shows the wolf for an instant → it condenses out of smoke
    // while the camera dollies back → once the face is clear, the eyes catch fire
    tl.add(u, { eyes: [0, 1], duration: 1000, ease: "outQuad" }, 1100)
      .add(u, { zoom: [1.8, 1], duration: 6000, ease: "inOutCubic" }, 2150)
      .call(() => strike(-1), 2200)
      .add(u, { reveal: [0, 1], duration: 4400, ease: "inOutSine" }, 2350)
      .add(u, { rimL: [0, 1], duration: 1800 }, 2850)
      .add(u, { ambient: [0, 1], duration: 2600, ease: "inOutQuad" }, 3250)
      .add(u, { rimR: [0, 1], duration: 1800 }, 3450)
      .call(() => strike(1), 3800)
      .add(u, { sweep: [0, 1], duration: 2000, ease: "inOutQuad" }, 4650)
      .call(() => ignite(), 5250)
      .add(u, { fire: [0, 0.6], duration: 1000, ease: "outCubic" }, 5250)
      .add(u, { spec: [0, 1], duration: 1600 }, 5450)
      .add(u, { eyes: 0.85, duration: 1200 }, 6250)
      .call(() => finish(), 6750);
    tlRef.current = tl;
  }, [finish, strike]);

  const skip = useCallback(() => {
    const tl = tlRef.current;
    if (tl) tl.seek(tl.duration);
    values.current = {
      ...values.current,
      ...WOLF_FINAL,
      exit: values.current.exit,
      strike: values.current.strike,
      strikeSide: values.current.strikeSide,
    };
    finish();
  }, [finish]);

  const onReady = useCallback(
    (ok: boolean) => {
      readyRef.current = true;
      document.querySelector<HTMLElement>("[data-intro]")?.setAttribute("data-loaded", "true");
      if (!ok) {
        glFailedRef.current = true;
        setGlFailed(true);
        values.current = { ...WOLF_FINAL };
        window.setTimeout(finish, 900);
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      playTimer.current = window.setTimeout(play, 350);
    },
    [finish, play],
  );

  // scroll exit: the wolf recedes and darkens as the page takes over
  useScrollFrame((vh) => {
    const el = sectionRef.current;
    if (!el) return;
    // 0 at the top → 1 when the next section's dome has risen to mid-screen
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh * 0.55)));
    values.current.exit = p;
    // scrolling away mid-intro completes it, so the chrome is ready below
    if (!doneRef.current && readyRef.current && p > 0.08) skip();
    el.style.setProperty("--exit", p.toFixed(4));
  });

  return (
    <section className="cine-hero" id="anasayfa" data-theme="dark" ref={sectionRef}>
      <div className="cine-hero__stage">
        {glFailed ? (
          <div className="cine-hero__poster" aria-hidden="true" />
        ) : (
          <WolfStage
            values={values}
            still={still}
            className="cine-hero__canvas"
            onProgress={setProgress}
            onReady={onReady}
          />
        )}

        <div className="cine-hero__loader" aria-hidden="true">
          <span className="mono">{t("cine.loading")}</span>
          <span className="mono cine-hero__count">{String(Math.round(progress * 100)).padStart(3, "0")}</span>
        </div>

        <button type="button" className="cine-hero__skip mono" onClick={skip}>
          {t("cine.skip")} <span aria-hidden="true">↘</span>
        </button>

        <div className="cine-hero__ui">
          <div className="cine-hero__top mono">
            <span className="cine-hero__kicker">
              <i className="dot dot--teal" aria-hidden="true" />
              {t("cine.hero.kicker")}
            </span>
            <span>{t("cine.hero.disciplines")}</span>
          </div>

          <h1 className="cine-hero__title">
            <SplitLine text={t("cine.hero.l1")} index={0} />
            <SplitLine text={t("cine.hero.l2")} index={1} accent />
          </h1>

          <div className="cine-hero__bottom">
            <p className="cine-hero__sub">{t("hero.subtitle")}</p>
            <button type="button" className="cine-scroll" onClick={() => scrollToTarget("#manifesto")}>
              <span className="cine-scroll__line" aria-hidden="true" />
              <span className="mono">{t("cine.scroll")}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
