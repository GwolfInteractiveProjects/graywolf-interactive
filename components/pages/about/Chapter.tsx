"use client";

import { useI18n } from "@/components/providers/I18nProvider";

/** Running head of a brand-book spread: chapter number, chapter name, a drawn rule and the book title. */
export default function Chapter({ n, titleKey }: { n: string; titleKey: string }) {
  const { t } = useI18n();
  return (
    <div className="ab2-ch" data-reveal>
      <span className="mono ab2-ch__n">{n}</span>
      <span className="mono ab2-ch__t">{t(titleKey)}</span>
      <span className="ab2-ch__rule" aria-hidden="true" />
      <span className="mono ab2-ch__r">{t("about.book")}</span>
    </div>
  );
}
