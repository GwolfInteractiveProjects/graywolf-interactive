"use client";

import { useEffect, useRef, useState } from "react";
import { weakGpu } from "@/lib/cine/gpu";
import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import { scrollToTarget } from "@/lib/cine/scroll";
import type { FooterShader } from "@/lib/cine/footerShader";

/**
 * Footer with a screen-wide wordmark in liquid chrome, drawn by a WebGL shader
 * (lib/cine/footerShader): bevelled letters reflect flowing steel with teal and ember
 * currents, the cursor lights and ripples them, and the word burns in on first sight.
 * Without WebGL the CSS chrome wordmark stays.
 */
export default function SiteFooter() {
  const { t } = useI18n();
  const markRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gl, setGl] = useState(false);
  const year = new Date().getFullYear();

  useEffect(() => {
    const canvas = canvasRef.current;
    const word = markRef.current?.querySelector<HTMLElement>(".cine-footer__chrome");
    if (!canvas || !word) return;
    let shader: FooterShader | null = null;
    let gone = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // built only when the footer is about a screen away
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        // no real GPU: the CSS wordmark stays
        if (weakGpu()) return;
        Promise.all([import("@/lib/cine/footerShader"), document.fonts.ready])
          .then(([{ createFooterShader }]) => {
            if (gone) return;
            const cs = getComputedStyle(word);
            shader = createFooterShader(canvas, {
              text: "G-WOLF",
              font: { family: cs.fontFamily, size: parseFloat(cs.fontSize) },
              reduced,
              onLost: () => !gone && setGl(false),
            });
            if (shader) setGl(true);
          })
          .catch(() => {
            // the CSS wordmark stays
          });
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(canvas);
    return () => {
      gone = true;
      near.disconnect();
      shader?.dispose();
    };
  }, []);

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
        <div className="cine-footer__brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/cine/gwolf-g-104.webp" alt="" width={44} height={47} />
          <p className="cine-footer__tag">{t("footer.tagline")}</p>
          <p className="cine-footer__status mono">
            <i aria-hidden="true" />
            {t("cine.footer.status")}
          </p>
        </div>
        <nav className="cine-footer__col cine-footer__nav" aria-label={t("nav.footerAria")}>
          <p className="cine-footer__h mono">{t("cine.footer.explore")}</p>
          <Link href="/">{t("nav.home")}</Link>
          <Link href="/hizmetler">{t("nav.services")}</Link>
          <Link href="/projeler">{t("nav.projects")}</Link>
          <Link href="/biz-kimiz">{t("nav.about")}</Link>
          <Link href="/#iletisim">{t("nav.contact")}</Link>
        </nav>
        <div className="cine-footer__col">
          <p className="cine-footer__h mono">{t("cine.footer.contact")}</p>
          <a className="cine-footer__mail" href="mailto:hello@gwolfinteractive.com">
            hello@gwolfinteractive.com
          </a>
          <Link href="/#iletisim" className="cine-footer__cta">
            <span>{t("cine.footer.start")}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <div className="cine-footer__mark" ref={markRef} aria-hidden="true" data-gl={gl ? "on" : undefined}>
        <canvas className="cine-footer__canvas" ref={canvasRef} />
        <span className="cine-footer__glow">G-WOLF</span>
        <span className="cine-footer__chrome">G-WOLF</span>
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
