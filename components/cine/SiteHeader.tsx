"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { SUPPORTED } from "@/lib/i18n/translations";
import { useScrollFrame } from "@/lib/cine/scroll";
import { isSoundOn, onSoundChange, setSound } from "@/lib/cine/sound";

const NAV = [
  { key: "nav.services", href: "/hizmetler" },
  { key: "nav.projects", href: "/projeler" },
  { key: "nav.about", href: "/biz-kimiz" },
  { key: "nav.contact", href: "/#iletisim" },
] as const;

/**
 * Fixed header. Hides on scroll down, returns on scroll up, and flips its ink
 * to match the theme of the section underneath (data-theme on sections).
 */
export default function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [sound, setSoundState] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    setSoundState(isSoundOn());
    return onSoundChange(setSoundState);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const y = window.scrollY;
    const down = y > last.current + 2;
    const up = y < last.current - 2;
    if (down && y > 160) el.dataset.hidden = "true";
    else if (up || y < 160) el.dataset.hidden = "false";
    last.current = y;

    // theme probe just under the header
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
      <header className="cine-header" ref={ref} data-theme="dark" data-hidden="false">
        <Link href={homeHref} className="cine-header__brand" aria-label={t("logo.aria")}>
          <img src="/cine/gwolf-mark-96.webp" alt="" width={44} height={35} />
          <span className="cine-header__word">
            G-WOLF<em>Interactive</em>
          </span>
        </Link>

        <nav className="cine-header__nav" aria-label={t("nav.mainAria")}>
          {NAV.map((item, i) => (
            <Link
              key={item.key}
              href={item.href}
              className={`cine-link${pathname.startsWith(item.href) && item.href !== "/#iletisim" ? " is-active" : ""}`}
            >
              <span className="cine-link__idx">0{i + 1}</span>
              <span className="cine-link__txt" data-text={t(item.key)}>
                {t(item.key)}
              </span>
            </Link>
          ))}
        </nav>

        <div className="cine-header__tools">
          <div className="cine-lang" role="group" aria-label={t("nav.langAria")}>
            {SUPPORTED.map((code) => (
              <button
                key={code}
                type="button"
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
            <span className="cine-sound__bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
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
        <nav className="cine-menu__nav" aria-label={t("nav.mainAria")}>
          <Link href={homeHref} className="cine-menu__link" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
            <span className="cine-menu__idx">00</span>
            <span className="cine-menu__txt">{t("nav.home")}</span>
          </Link>
          {NAV.map((item, i) => (
            <Link
              key={item.key}
              href={item.href}
              className="cine-menu__link"
              tabIndex={open ? 0 : -1}
              style={{ ["--i" as string]: i + 1 }}
              onClick={() => setOpen(false)}
            >
              <span className="cine-menu__idx">0{i + 1}</span>
              <span className="cine-menu__txt">{t(item.key)}</span>
            </Link>
          ))}
        </nav>
        <div className="cine-menu__foot">
          <span>{t("cine.hero.disciplines")}</span>
          <a href="mailto:hello@gwolfinteractive.com" tabIndex={open ? 0 : -1}>
            hello@gwolfinteractive.com
          </a>
        </div>
      </div>
    </>
  );
}
