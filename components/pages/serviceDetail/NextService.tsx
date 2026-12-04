"use client";

import Link from "@/components/LocaleLink";
import { useI18n } from "@/components/providers/I18nProvider";
import type { ServicePageDef } from "@/lib/services";
import { packLines, pad2 } from "./specData";

/** Closing band: the next service set huge; hovering wipes its cover in behind the type. */
export default function NextService({
  next,
  index,
  total,
}: {
  next: ServicePageDef;
  index: number;
  total: number;
}) {
  const { t } = useI18n();
  const title = packLines(t(next.headingKey));

  return (
    <section className="sd-next" data-theme="light">
      <Link href={`/hizmetler/${next.slug}`} className="sd-next__link">
        <span className="sd-next__media" aria-hidden="true">
          {/* images are unoptimized site-wide (next.config), so a plain img is the same cost */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={next.coverSrc} alt="" width={1536} height={1024} loading="lazy" />
        </span>
        <span className="cine-wrap sd-next__inner">
          <span className="sd-next__top mono">
            <span>{t("serviceDetail.nextLabel")}</span>
            <span>
              {pad2(index + 1)} / {pad2(total)}
            </span>
          </span>
          <span className="sd-next__title" style={{ ["--sd-len" as string]: title.len }}>
            {title.lines.map((line, i) => (
              <span className="sd-next__line" key={`${line}-${i}`}>
                {line}
              </span>
            ))}
          </span>
          <span className="sd-next__foot mono">
            <span>{t(next.leadKey).split(/(?<=[.!?])\s/)[0]}</span>
            <span className="sd-next__arrow" aria-hidden="true">
              →
            </span>
          </span>
        </span>
      </Link>
    </section>
  );
}
