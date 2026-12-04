"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createTimeline, type Timeline } from "animejs";
import { useI18n } from "@/components/providers/I18nProvider";
import { WOLF_DARK, WOLF_FINAL, type WolfUniforms } from "@/components/cine/WolfStage";
import { getLenis, scrollToTarget, useScrollFrame } from "@/lib/cine/scroll";
import {
  HOWL_MIN_GAP_MS,
  howl,
  ignite,
  isAudioRunning,
  isSoundOn,
  primeAudio,
  setSound,
  sinceLastHowl,
  thunder,
} from "@/lib/cine/sound";
import SplitLine from "@/components/cine/SplitLine";
import Preloader from "@/components/cine/Preloader";

const WolfStage = dynamic(() => import("@/components/cine/WolfStage"), { ssr: false });

const FADE_POWER = 2.4;
const SESSION_KEY = "gw-intro-seen";
/** first visit plays the opening a little faster than authored; repeat visits much faster */
const SPEED_FIRST = 1.4;
const SPEED_REPEAT = 2.8;
/** the preloader only greets a fresh document load; client navigation back home skips it */
let booted = false;
/** fetched by the preloader so the 3D process mark opens instantly further down */
const BOOT_FILES = ["/cine/gwolf-g.glb", "/cine/gwolf-g-tex.webp"];

/**
 * Opening scene: darkness → two red eyes → flames curling up → teal/red rims reveal
 * the steel wolf → title, header and scroll cue. Skippable; shorter on repeat visits.
 */
export default function Hero({ preload = [] }: { preload?: string[] }) {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const values = useRef<WolfUniforms>({ ...WOLF_DARK });
  const tlRef = useRef<Timeline | null>(null);
  const [progress, setProgress] = useState(0);
  const [glFailed, setGlFailed] = useState(false);
  const [still, setStill] = useState(false);
  /** first visit with sound on: hold the dark opening until the visitor lets audio in */
  const [gate, setGate] = useState(false);
  const gateRef = useRef(false);
  const doneRef = useRef(false);
  const readyRef = useRef(false);
  const glFailedRef = useRef(false);
  const playTimer = useRef(0);
  const unmounted = useRef(false);
  const mountedAt = useRef(0);
  /** the first-load preloader is up; the opening waits for it */
  const [boot, setBoot] = useState(() => !booted);
  const bootRef = useRef(!booted);
  const bootRepeat = useRef(false);
  /** the visitor has passed the preloader, so the opening may start as soon as the wolf is ready */
  const enteredRef = useRef(false);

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
        const v = values.current;
        if (doneRef.current && !glFailedRef.current && !document.hidden && v.zoom >= 0.999 && v.exit < 0.85) {
          side = Math.random() > 0.3 ? -side : side;
          strike(side);
        }
        loop();
      }, 6000 + Math.random() * 6000);
    };
    loop();
    return () => window.clearTimeout(timer);
  }, [strike]);

  // a rare howl while the wolf is on screen: ~1.5–3 min apart, and never right after a
  // reload (the gap is remembered across page loads)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const loop = () => {
      timer = window.setTimeout(() => {
        const v = values.current;
        if (doneRef.current && !document.hidden && v.exit < 0.6 && sinceLastHowl() > HOWL_MIN_GAP_MS) howl();
        loop();
      }, 90000 + Math.random() * 90000);
    };
    loop();
    return () => window.clearTimeout(timer);
  }, []);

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
    // an effect that runs again (dev strict mode, fast refresh) must not reopen a finished intro
    if (root) root.dataset.intro = doneRef.current ? "done" : "playing";
    const deepLink = window.location.hash && window.location.hash !== "#anasayfa";
    booted = true;
    try {
      bootRepeat.current = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      /* private mode */
    }
    if (reduce || deepLink) {
      bootRef.current = false;
      setBoot(false);
      values.current = { ...WOLF_FINAL };
      finish();
    } else {
      // a reload must replay the opening from the top, not resume mid-page
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
    }
    unmounted.current = false;
    mountedAt.current = performance.now();
    // safety net: never trap the visitor behind the intro (the preloader already waits up to 15 s)
    const guard = window.setTimeout(() => {
      if (!readyRef.current) {
        values.current = { ...WOLF_FINAL };
        glFailedRef.current = true;
        setGlFailed(true);
        finish();
      }
    }, bootRef.current ? 16000 : 6000);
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
    const u = values.current;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      /* private mode */
    }
    // only the first opening of a visit howls with the eyes; reloads open quietly
    const withHowl = !seen;
    const tl = createTimeline({ playbackRate: seen ? SPEED_REPEAT : SPEED_FIRST, defaults: { ease: "inOutSine" } });
    // a beat of pure darkness → eyes in the dark → it condenses out of smoke
    // while the camera slowly closes in from afar → once the face is clear, the eyes catch fire
    tl.add(u, { eyes: [0, 1], duration: 1000, ease: "outQuad" }, 1100)
      // the howl rises with the eyes and peaks as they reach full glow
      .call(() => {
        if (withHowl) howl();
      }, 1000)
      // the eyes hold alone in the dark for a beat before anything moves
      .add(u, { zoom: [0.5, 1], duration: 6400, ease: "inOutQuart" }, 2700)
      .add(u, { reveal: [0, 1], duration: 4400, ease: "inOutSine" }, 3000)
      .add(u, { rimL: [0, 1], duration: 1800 }, 3500)
      .add(u, { ambient: [0, 1], duration: 2600, ease: "inOutQuad" }, 3900)
      .add(u, { rimR: [0, 1], duration: 1800 }, 4100)
      .add(u, { sweep: [0, 1], duration: 2000, ease: "inOutQuad" }, 5300)
      .add(u, { spec: [0, 1], duration: 1600 }, 6100)
      .call(() => ignite(), 6400)
      .add(u, { fire: [0, 0.6], duration: 1000, ease: "outCubic" }, 6400)
      .add(u, { eyes: 0.85, duration: 1200 }, 7000)
      .call(() => finish(), 7300)
      // smoke rises in once the wolf has settled
      .add(u, { smoke: [0, 1], duration: 2600, ease: "inOutQuad" }, 8700)
      // the storm only breaks once the wolf has fully arrived
      .call(() => strike(-1), 9150);
    tlRef.current = tl;
  }, [finish, strike]);

  const closeGate = useCallback(() => {
    gateRef.current = false;
    setGate(false);
  }, []);

  const enter = useCallback(
    (withSound: boolean) => {
      if (!gateRef.current) return;
      closeGate();
      if (!withSound) {
        setSound(false);
        window.setTimeout(play, 250);
        return;
      }
      // the click itself unlocks audio; start once it is running so the howl lands on the eyes
      void primeAudio().then(() => window.setTimeout(play, 250));
    },
    [closeGate, play],
  );

  // while the gate is up, any click or key enters with sound
  useEffect(() => {
    if (!gate) return;
    const onDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest?.(".cine-gate__mute, .cine-hero__skip, .cine-header")) return;
      enter(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter(false);
      // a focused button (mute, skip, header) decides for itself through its own click
      else if ((e.target as HTMLElement | null)?.closest?.("button, a")) return;
      else if (e.key === "Enter" || e.key === " ") enter(true);
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [gate, enter]);

  const skip = useCallback(() => {
    if (gateRef.current) closeGate();
    const tl = tlRef.current;
    if (tl) tl.seek(tl.duration);
    values.current = {
      ...values.current,
      ...WOLF_FINAL,
      exit: values.current.exit,
      fade: values.current.fade,
      strike: values.current.strike,
      strikeSide: values.current.strikeSide,
    };
    finish();
  }, [finish, closeGate]);

  const onReady = useCallback(
    (ok: boolean) => {
      readyRef.current = true;
      document.querySelector<HTMLElement>("[data-intro]")?.setAttribute("data-loaded", "true");
      if (!ok) {
        setProgress(1);
        glFailedRef.current = true;
        setGlFailed(true);
        values.current = { ...WOLF_FINAL };
        window.setTimeout(finish, 900);
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // the preloader owns the start: it opens (or asks to enter) once everything is in
      if (bootRef.current && !enteredRef.current) return;
      if (enteredRef.current) {
        playTimer.current = window.setTimeout(play, 250);
        return;
      }
      // start at the same moment whether the art came from the network or the cache
      const since = performance.now() - mountedAt.current;
      let seen = false;
      try {
        seen = sessionStorage.getItem(SESSION_KEY) === "1";
      } catch {
        /* private mode */
      }
      // browsers keep audio locked until a gesture: on a first visit with sound on, wait
      // for the visitor in the dark so the howl can arrive with the eyes
      if (!seen && isSoundOn() && !isAudioRunning()) {
        playTimer.current = window.setTimeout(() => {
          if (doneRef.current || unmounted.current) return;
          gateRef.current = true;
          setGate(true);
        }, Math.max(350, 1000 - since));
        return;
      }
      playTimer.current = window.setTimeout(play, Math.max(350, 1200 - since));
    },
    [finish, play],
  );

  // the preloader is leaving: start the opening under it (its first second is pure darkness)
  const bootEnter = useCallback(
    (withSound: boolean | null) => {
      enteredRef.current = true;
      if (doneRef.current) return;
      if (withSound === false) setSound(false);
      const go = () => {
        if (readyRef.current && !glFailedRef.current) playTimer.current = window.setTimeout(play, 250);
      };
      if (withSound) void primeAudio().then(go);
      else go();
    },
    [play],
  );

  const bootGone = useCallback(() => {
    bootRef.current = false;
    setBoot(false);
  }, []);

  const needGate = useCallback(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      /* private mode */
    }
    return !seen && isSoundOn() && !isAudioRunning();
  }, []);

  // no scrolling under the preloader. The page keeps its scrollbar (hiding it would shift the
  // layout when it comes back); wheel, touch and scroll keys are swallowed instead.
  useEffect(() => {
    if (!boot) return;
    const root = document.querySelector<HTMLElement>("[data-intro]");
    root?.setAttribute("data-boot", "");
    // the smooth scroller is created after this effect on a first load: stop it a frame later
    const id = requestAnimationFrame(() => getLenis()?.stop());
    const KEYS = new Set([" ", "PageDown", "PageUp", "End", "Home", "ArrowDown", "ArrowUp"]);
    const block = (e: Event) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => {
      // Space and Enter belong to the preloader's own buttons while it asks to enter
      if ((e.target as HTMLElement | null)?.closest?.("button")) return;
      if (KEYS.has(e.key)) e.preventDefault();
    };
    // a drag on the scrollbar itself still moves the page: hold it at the top
    const onScroll = () => {
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      getLenis()?.start();
      root?.removeAttribute("data-boot");
    };
  }, [boot]);

  // scroll exit: the wolf recedes and darkens as the page takes over
  useScrollFrame((vh) => {
    const el = sectionRef.current;
    if (!el) return;
    // 0 at the top → 1 when the next section's dome has risen to mid-screen
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh * 0.55)));
    values.current.exit = p;
    // darkness: starts with the first scroll, ends when only a sliver of the hero is left at
    // the top; eased 1-(1-x)^n so it darkens quickly at first and slows towards the end
    const f = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh * 0.12)));
    values.current.fade = 1 - Math.pow(1 - f, FADE_POWER);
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

        {boot ? (
          <Preloader
            wolf={progress}
            files={BOOT_FILES}
            images={preload}
            repeat={bootRepeat.current}
            needGate={needGate}
            onEnter={bootEnter}
            onGone={bootGone}
          />
        ) : null}

        <div className="cine-hero__loader" aria-hidden="true">
          <span className="mono">{t("cine.loading")}</span>
          <span className="mono cine-hero__count">{String(Math.round(progress * 100)).padStart(3, "0")}</span>
        </div>

        <div className="cine-gate" data-open={gate} aria-hidden={!gate}>
          <button
            type="button"
            className="cine-gate__enter"
            tabIndex={gate ? 0 : -1}
            onClick={() => enter(true)}
          >
            <span className="cine-gate__ring" aria-hidden="true" />
            <span className="cine-sound__bars is-live" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="mono">{t("cine.gate.enter")}</span>
          </button>
          <button
            type="button"
            className="cine-gate__mute mono"
            tabIndex={gate ? 0 : -1}
            onClick={() => enter(false)}
          >
            {t("cine.gate.mute")}
          </button>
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
            <div className="cine-hero__lead">
              <p className="cine-hero__sub">{t("hero.subtitle")}</p>
              {/* only where there is a cursor to flick; the claw marks are off on touch and with reduced motion */}
              <p className="cine-hero__hint mono">
                <svg viewBox="0 0 14 12" aria-hidden="true">
                  <path d="M3.5 1 1 11M7.5 1 5 11M11.5 1 9 11" />
                </svg>
                {t("cine.clawHint")}
              </p>
            </div>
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
