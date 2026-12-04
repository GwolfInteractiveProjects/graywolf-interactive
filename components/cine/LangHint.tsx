"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { isLang, type Lang } from "@/lib/i18n/locale";
import { STORAGE_KEY } from "@/lib/i18n/translations";

/**
 * A quiet offer, never a redirect: a visitor whose browser speaks another of the site's languages
 * is told, in that language, that the page exists in it. Choosing it goes through the normal
 * switch (which remembers the choice); closing it hides the offer for good. Nothing shows once a
 * language has been picked. Crawlers are never moved, so every language stays indexable.
 */
const HIDDEN_KEY = "gw-lang-hint";

const COPY: Record<Lang, { line: string; go: string; close: string }> = {
  tr: { line: "Bu sayfanın Türkçesi de var.", go: "Türkçe'ye geç", close: "Kapat" },
  en: { line: "This page is also available in English.", go: "Switch to English", close: "Close" },
  de: { line: "Diese Seite gibt es auch auf Deutsch.", go: "Auf Deutsch lesen", close: "Schließen" },
  es: { line: "Esta página también está en español.", go: "Ver en español", close: "Cerrar" },
};

/** the first of the browser's languages the site has, if it is not the page's */
function browserLang(page: Lang): Lang | null {
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of list) {
    const code = tag?.slice(0, 2).toLowerCase();
    if (isLang(code)) return code === page ? null : code;
  }
  return null;
}

export default function LangHint() {
  const { lang, setLang } = useI18n();
  const [offer, setOffer] = useState<Lang | null>(null);

  useEffect(() => {
    setOffer(null);
    try {
      if (localStorage.getItem(STORAGE_KEY) || localStorage.getItem(HIDDEN_KEY)) return;
    } catch {
      return;
    }
    const want = browserLang(lang);
    if (!want) return;
    // after the opening (preloader, hero entrance) has had the screen to itself
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => {
        if (document.querySelector(".cine-pre")) wait();
        else setOffer(want);
      }, 1400);
    };
    wait();
    return () => window.clearTimeout(timer);
  }, [lang]);

  if (!offer) return null;
  const c = COPY[offer];

  const hide = () => {
    try {
      localStorage.setItem(HIDDEN_KEY, "1");
    } catch {
      /* private mode */
    }
    setOffer(null);
  };

  return (
    <aside className="cine-langhint" lang={offer} role="region" aria-label={c.line}>
      <p className="cine-langhint__line">{c.line}</p>
      <button type="button" className="cine-langhint__go" onClick={() => setLang(offer)}>
        {c.go} <span aria-hidden="true">→</span>
      </button>
      <button type="button" className="cine-langhint__x" onClick={hide} aria-label={c.close}>
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  );
}
