"use client";

import { useRef } from "react";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { scrollToTarget } from "@/lib/cine/scroll";

/** Footer with a screen-wide steel wordmark that catches a light following the cursor. */
export default function SiteFooter() {
  const { t } = useI18n();
  const markRef = useRef<HTMLDivElement>(null);
  const year = new Date().getFullYear();

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = markRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };

  return (
    <footer className="cine-footer" data-theme="dark" onPointerMove={onMove}>
      <div className="cine-wrap cine-footer__top">
        <nav className="cine-footer__nav" aria-label={t("nav.footerAria")}>
          <Link href="/">{t("nav.home")}</Link>
          <Link href="/hizmetler">{t("nav.services")}</Link>
          <Link href="/projeler">{t("nav.projects")}</Link>
          <Link href="/biz-kimiz">{t("nav.about")}</Link>
          <Link href="/#iletisim">{t("nav.contact")}</Link>
        </nav>
        <div className="cine-footer__side">
          <p>{t("footer.tagline")}</p>
          <a href="mailto:hello@gwolfinteractive.com">hello@gwolfinteractive.com</a>
        </div>
      </div>

      <div className="cine-footer__mark" ref={markRef} aria-hidden="true">
        <span>G-WOLF</span>
      </div>

      <div className="cine-wrap cine-footer__bar mono">
        <span>
          © {year} {t("footer.copy")}
        </span>
        <span className="cine-footer__made">{t("cine.footer.made")}</span>
        <button type="button" onClick={() => scrollToTarget(0)}>
          {t("cine.footer.top")} ↑
        </button>
      </div>
    </footer>
  );
}
