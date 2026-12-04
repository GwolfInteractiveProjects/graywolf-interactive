"use client";

import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import Edge from "@/components/cine/Edge";

/** Closing band for inner pages: one giant link to the contact finale, plus an optional "next" link. */
export default function CtaBand({
  text,
  href = "/#iletisim",
  next,
}: {
  text: string;
  href?: string;
  next?: { href: string; label: string };
}) {
  const { t } = useI18n();
  return (
    <section className="cta-band" data-theme="light">
      <Edge tone="paper" />
      <div className="cine-wrap">
        <p className="cine-label mono">{t("cine.contact.label")}</p>
        <Link href={href} className="cta-band__link">
          <span className="cta-band__text">{text}</span>
          <span className="cta-band__arrow" aria-hidden="true">
            →
          </span>
        </Link>
        {next ? (
          <Link href={next.href} className="cta-band__next">
            <span className="mono">{t("cine.next")}</span>
            <span className="cta-band__nextTitle">{next.label}</span>
            <span aria-hidden="true">↗</span>
          </Link>
        ) : null}
      </div>
    </section>
  );
}
