"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Link from "@/components/LocaleLink";
import { usePathname } from "next/navigation";
import { splitLocale } from "@/lib/i18n/locale";
import { useI18n } from "@/components/providers/I18nProvider";
import { SUPPORTED } from "@/lib/i18n/translations";
import { getLenis, useScrollFrame } from "@/lib/cine/scroll";
import { isSoundOn, onSoundChange, setSound } from "@/lib/cine/sound";

const NAV = [
  { key: "nav.services", href: "/hizmetler" },
  { key: "nav.projects", href: "/projeler" },
  { key: "nav.about", href: "/biz-kimiz" },
  { key: "nav.contact", href: "/#iletisim" },
] as const;

/**
 * Hover glide: a soft capsule that slides between the items of a group, following the
 * pointer, and a marker that rests under the active item. Positions are written as CSS
 * vars on the group (--hx/--hw/--ho for hover, --ax/--aw/--ao for active).
 */
function useGlide(ref: RefObject<HTMLElement | null>, activeKey: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const moveTo = (item: HTMLElement) => {
      el.style.setProperty("--hx", `${item.offsetLeft}px`);
      el.style.setProperty("--hw", `${item.offsetWidth}px`);
      el.style.setProperty("--ho", "1");
    };
    const onOver = (e: PointerEvent) => {
      const item = (e.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-glide]");
      if (!item || !el.contains(item)) return;
      // the first hover appears in place instead of sliding in from 0
      if (el.style.getPropertyValue("--ho") !== "1") {
        el.dataset.glideJump = "true";
        moveTo(item);
        requestAnimationFrame(() => {
          delete el.dataset.glideJump;
        });
      } else moveTo(item);
    };
    const onLeave = () => el.style.setProperty("--ho", "0");
    el.addEventListener("pointerover", onOver);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerover", onOver);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [ref]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      const active = el.querySelector<HTMLElement>("[data-glide].is-active");
      if (!active) {
        el.style.setProperty("--ao", "0");
        return;
      }
      el.style.setProperty("--ax", `${active.offsetLeft}px`);
      el.style.setProperty("--aw", `${active.offsetWidth}px`);
      el.style.setProperty("--ao", "1");
    };
    place();
    // fonts swap in after first paint and change the widths
    void document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [ref, activeKey]);
}

/**
 * Fixed header. Hides on scroll down, returns on scroll up, and flips its ink
 * to match the theme of the section underneath (data-theme on sections).
 */
export default function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  // the page without its language prefix, so /en/hizmetler marks "services" like /hizmetler
  const pathname = splitLocale(usePathname()).path;
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [sound, setSoundState] = useState(false);
  const last = useRef(0);
  const navRef = useRef<HTMLElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  useGlide(navRef, `${pathname}|${lang}`);
  useGlide(langRef, lang);

  useEffect(() => {
    setSoundState(isSoundOn());
    return onSoundChange(setSoundState);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const wasOpen = useRef(false);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("menu-open", open);
    // while the sheet shrinks back the bar keeps its menu look (no floor, light type) until the
    // circle has left it, otherwise the two overlap for a moment
    let closing = 0;
    if (!open && wasOpen.current) {
      root.classList.add("menu-closing");
      closing = window.setTimeout(() => root.classList.remove("menu-closing"), 950);
    } else if (open) {
      root.classList.remove("menu-closing");
    }
    wasOpen.current = open;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);

    // while the sheet covers the page: the page behind can neither scroll nor take focus, and
    // keyboard focus starts inside the menu; on close it goes back to the burger
    const behind = open ? Array.from(document.querySelectorAll<HTMLElement>("main, .cine-footer")) : [];
    let held = false;
    if (open) {
      behind.forEach((n) => n.setAttribute("inert", ""));
      const lenis = getLenis();
      if (lenis && !lenis.isStopped) {
        lenis.stop();
        held = true;
      }
      // the first control that is actually laid out (the language row is hidden on desktop)
      Array.from(document.querySelectorAll<HTMLElement>("#cine-menu a, #cine-menu button"))
        .find((n) => n.getClientRects().length > 0)
        ?.focus({ preventScroll: true });
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(closing);
      if (open) {
        behind.forEach((n) => n.removeAttribute("inert"));
        if (held) getLenis()?.start();
        if (document.activeElement?.closest("#cine-menu")) {
          document.querySelector<HTMLElement>(".cine-burger")?.focus({ preventScroll: true });
        }
      }
    };
  }, [open]);

  const probedAt = useRef(-100);
  // a new page can sit at the same scroll position with a different theme under the bar
  useEffect(() => {
    probedAt.current = -100;
  }, [pathname]);
  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const y = window.scrollY;
    const down = y > last.current + 2;
    const up = y < last.current - 2;
    if (down && y > 160) el.dataset.hidden = "true";
    else if (up || y < 160) el.dataset.hidden = "false";
    last.current = y;
    // once the page has moved, the bar gets a frosted floor so it never sits on loose text
    const solid = y > 24 ? "true" : "false";
    if (el.dataset.solid !== solid) el.dataset.solid = solid;

    // theme probe just under the header: a hit test forces layout, so only every few pixels
    if (Math.abs(y - probedAt.current) < 12) return;
    probedAt.current = y;
    const probe = document.elementsFromPoint(window.innerWidth / 2, 36);
    const host = probe.find((n) => (n as HTMLElement).dataset?.theme && !el.contains(n)) as
      | HTMLElement
      | undefined;
    const theme = host?.dataset.theme || "dark";
    if (el.dataset.theme !== theme) el.dataset.theme = theme;
  });

  const homeHref = pathname === "/" ? "#anasayfa" : "/";

  return (
    <>
      <header className="cine-header" ref={ref} data-theme="dark" data-hidden="false" data-solid="false">
        <Link href={homeHref} className="cine-header__brand" aria-label={t("logo.aria")}>
          <img src="/cine/gwolf-g-104.webp" alt="" width={39} height={42} />
          <span className="cine-header__word">
            G-WOLF<em>Interactive</em>
          </span>
        </Link>

        <nav className="cine-header__nav cine-glide" ref={navRef} aria-label={t("nav.mainAria")}>
          <span className="cine-glide__pill" aria-hidden="true" />
          <span className="cine-glide__mark" aria-hidden="true" />
          {NAV.map((item, i) => (
            <Link
              key={item.key}
              href={item.href}
              data-glide=""
              className={`cine-link${pathname.startsWith(item.href) && item.href !== "/#iletisim" ? " is-active" : ""}`}
            >
              <span className="cine-link__idx">0{i + 1}</span>
              <span className="cine-link__txt">
                <span className="cine-link__roll" data-text={t(item.key)}>
                  {t(item.key)}
                </span>
              </span>
            </Link>
          ))}
        </nav>

        <div className="cine-header__tools">
          <div className="cine-lang cine-glide" ref={langRef} role="group" aria-label={t("nav.langAria")}>
            <span className="cine-glide__pill" aria-hidden="true" />
            <span className="cine-glide__mark" aria-hidden="true" />
            {SUPPORTED.map((code) => (
              <button
                key={code}
                type="button"
                data-glide=""
                className={`cine-lang__btn${lang === code ? " is-active" : ""}`}
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`cine-sound${sound ? " is-on" : ""}`}
            aria-pressed={sound}
            aria-label={`${t("cine.sound")}: ${sound ? t("cine.soundOn") : t("cine.soundOff")}`}
            onClick={() => setSound(!sound)}
          >
            {/* a live trace: two waves run while the sound is on and flatten to a line when off */}
            <span className="cine-sound__osc" aria-hidden="true">
              <svg viewBox="0 0 28 14">
                <g className="cine-sound__amp">
                  <path
                    className="cine-sound__trace cine-sound__trace--back"
                    d="M0 7 Q3.5 3.6 7 7 T14 7 T21 7 T28 7 T35 7 T42 7 T49 7 T56 7"
                  />
                  <path className="cine-sound__trace" d="M0 7 Q3.5 0.6 7 7 T14 7 T21 7 T28 7 T35 7 T42 7 T49 7 T56 7" />
                </g>
              </svg>
            </span>
            <span className="cine-sound__label">{t("cine.sound")}</span>
          </button>
          <button
            type="button"
            className="cine-burger"
            aria-expanded={open}
            aria-controls="cine-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="cine-burger__lines" aria-hidden="true">
              <i />
              <i />
            </span>
            <span className="cine-burger__label">{open ? t("cine.close") : t("cine.menu")}</span>
          </button>
        </div>
      </header>

      <div className="cine-menu" id="cine-menu" data-open={open} aria-hidden={!open}>
        {/* phones have no room for the language switch in the header, so it lives here */}
        <div className="cine-menu__head" role="group" aria-label={t("nav.langAria")}>
          <span className="cine-menu__label">{t("nav.langAria")}</span>
          <span className="cine-menu__langs">
            {SUPPORTED.map((code) => (
              <button
                key={code}
                type="button"
                className={`cine-menu__lang${lang === code ? " is-active" : ""}`}
                aria-pressed={lang === code}
                tabIndex={open ? 0 : -1}
                onClick={() => setLang(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </span>
        </div>
        <nav className="cine-menu__nav" aria-label={t("nav.mainAria")}>
          <Link
            href={homeHref}
            className={`cine-menu__link${pathname === "/" ? " is-here" : ""}`}
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
          >
            <span className="cine-menu__idx">00</span>
            <span className="cine-menu__txt">{t("nav.home")}</span>
            <span className="cine-menu__go" aria-hidden="true">
              ↗
            </span>
          </Link>
          {NAV.map((item, i) => (
            <Link
              key={item.key}
              href={item.href}
              className={`cine-menu__link${
                item.href !== "/#iletisim" && pathname.startsWith(item.href) ? " is-here" : ""
              }`}
              tabIndex={open ? 0 : -1}
              style={{ ["--i" as string]: i + 1 }}
              onClick={() => setOpen(false)}
            >
              <span className="cine-menu__idx">0{i + 1}</span>
              <span className="cine-menu__txt">{t(item.key)}</span>
              <span className="cine-menu__go" aria-hidden="true">
                ↗
              </span>
            </Link>
          ))}
        </nav>
        <div className="cine-menu__note">
          <span className="cine-menu__label">{t("cine.contact.label")}</span>
          <p className="cine-menu__pitch">
            {t("cine.contact.l1")} <span>{t("cine.contact.l2")}</span>
          </p>
          <a className="cine-menu__mail" href="mailto:hello@gwolfinteractive.com" tabIndex={open ? 0 : -1}>
            <span>hello@gwolfinteractive.com</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="cine-menu__foot">
          <span>{t("cine.hero.disciplines")}</span>
          <a className="cine-menu__footmail" href="mailto:hello@gwolfinteractive.com" tabIndex={open ? 0 : -1}>
            hello@gwolfinteractive.com
          </a>
        </div>
      </div>
    </>
  );
}
