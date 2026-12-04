"use client";

import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import Chapter from "./Chapter";

export const ABOUT_FOCUS = [
  { key: "about.focus.mobile", href: "/hizmetler/mobil-uygulama" },
  { key: "about.focus.saas", href: "/hizmetler/saas" },
  { key: "about.focus.game", href: "/hizmetler/mobil-oyun" },
  { key: "about.focus.web", href: "/hizmetler/web-gelistirme" },
  { key: "about.focus.digital", href: "/#iletisim" },
] as const;

/** What we build: a large index of disciplines. On hover the name shifts and a small arrow travels its track. */
export default function AboutFocus() {
  const { t } = useI18n();
  return (
    <section className="ab2-focus" id="ab2-focus" data-theme="light">
      <div className="cine-wrap">
        <Chapter n="05" titleKey="about.ch.focus" />
        <div className="ab2-focus__head">
          <h2 className="ab2-h2" data-reveal>
            {t("about.focusTitle")}
          </h2>
          <p className="ab2-focus__lead" data-reveal style={{ ["--i" as string]: 1 }}>
            {t("about.focus.lead")}
          </p>
        </div>
        <ul className="ab2-focus__list">
          {ABOUT_FOCUS.map((f, i) => (
            <li key={f.key} data-reveal style={{ ["--i" as string]: i }}>
              <Link href={f.href} className="ab2-focus__row">
                <span className="mono ab2-focus__i">{String(i + 1).padStart(2, "0")}</span>
                <span className="ab2-focus__track" aria-hidden="true">
                  <span className="ab2-focus__arrow">→</span>
                </span>
                <span className="ab2-focus__name">{t(f.key)}</span>
                <span className="mono ab2-focus__path" aria-hidden="true">
                  {f.href}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
