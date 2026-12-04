"use client";

import Link from "@/components/LocaleLink";
import PageShell from "@/components/cine/PageShell";
import { useI18n } from "@/components/providers/I18nProvider";
import type { Lang } from "@/lib/i18n/locale";

/** a missing page in the visitor's language, inside the site's own frame */
const COPY: Record<Lang, { title: string; line: string; home: string; services: string }> = {
  tr: { title: "Sayfa bulunamadı", line: "Aradığın sayfa taşınmış ya da hiç olmamış.", home: "Anasayfa", services: "Hizmetler" },
  en: { title: "Page not found", line: "The page you are looking for has moved or never existed.", home: "Home", services: "Services" },
  de: { title: "Seite nicht gefunden", line: "Die gesuchte Seite wurde verschoben oder hat nie existiert.", home: "Startseite", services: "Leistungen" },
  es: { title: "Página no encontrada", line: "La página que buscas se ha movido o nunca existió.", home: "Inicio", services: "Servicios" },
};

export default function NotFound() {
  const { lang } = useI18n();
  const c = COPY[lang];
  return (
    <PageShell title={`${c.title} | G-Wolf Interactive`}>
      <section className="cine-404" data-theme="dark">
        <p className="cine-404__code mono">404</p>
        <h1 className="cine-404__title">{c.title}</h1>
        <p className="cine-404__line">{c.line}</p>
        <div className="cine-404__links">
          <Link href="/" className="cine-btn">
            {c.home}
          </Link>
          <Link href="/hizmetler" className="cine-404__alt">
            {c.services} →
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
