"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { localizePath, splitLocale } from "@/lib/i18n/locale";
import {
  FLAG_SVG,
  LANG_LABELS,
  STORAGE_KEY,
  SUPPORTED,
  translations,
  type Lang,
} from "@/lib/i18n/translations";

type I18nContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

/** the language the visitor picked earlier with the switch, if any */
function savedLang(): Lang | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && (SUPPORTED as readonly string[]).includes(saved)) return saved as Lang;
  } catch {
    /* ignore */
  }
  return null;
}

/** the remembered language is applied once per page load, not on every remount of the tree */
let savedChecked = false;

/** the current page in another language: same path, query and hash under that language's prefix */
function pageIn(lang: Lang) {
  const { path } = splitLocale(window.location.pathname);
  return localizePath(path, lang) + window.location.search + window.location.hash;
}

function applyDomI18n(t: (key: string) => string, lang: Lang) {
  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (!key) return;
    const value = t(key);
    if (el.hasAttribute("data-i18n-html")) {
      el.innerHTML = value;
    } else {
      el.textContent = value;
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key));
  });

  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const key = el.getAttribute("data-i18n-aria");
    if (key) el.setAttribute("aria-label", t(key));
  });

  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    const key = el.getAttribute("data-i18n-alt");
    if (key) el.setAttribute("alt", t(key));
  });

  const titleHost = document.querySelector("[data-i18n-title]");
  const titleKey = titleHost?.getAttribute("data-i18n-title");
  if (titleKey) document.title = t(titleKey);

  // Only pages that opt in with a [data-i18n-desc] host get their description
  // rewritten; otherwise each page keeps the description it set itself.
  const descHost = document.querySelector("[data-i18n-desc]");
  const descKey = descHost?.getAttribute("data-i18n-desc");
  const metaDesc = document.querySelector('meta[name="description"]');
  if (descKey && metaDesc) {
    metaDesc.setAttribute("content", t(descKey));
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    const active = btn.getAttribute("data-lang") === lang;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  document.querySelectorAll(".lang-switcher").forEach((el) => {
    el.setAttribute("aria-label", t("nav.langAria"));
  });

  document.dispatchEvent(
    new CustomEvent("gw:langchange", { detail: { lang } }),
  );
}

/**
 * The language is the URL's (/en/..., unprefixed for Turkish), so the server renders the page in
 * it and crawlers see every language at its own address. The switch navigates to the same page
 * in the other language and remembers the choice; a later visit that lands on another language's
 * page (a shared link, a search result) is taken to the remembered one once, on load.
 * The browser language is not used for this: crawlers render with an English browser, and they
 * must be able to read the Turkish pages.
 */
export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const router = useRouter();

  const t = useCallback(
    (key: string) => {
      const pack = translations[lang] || translations.tr;
      return pack[key] ?? translations.tr[key] ?? key;
    },
    [lang],
  );

  const setLang = useCallback(
    (next: Lang) => {
      if (!(SUPPORTED as readonly string[]).includes(next)) return;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
      if (next !== lang) router.push(pageIn(next), { scroll: false });
    },
    [lang, router],
  );

  useEffect(() => {
    // on load only: after that the URL is the choice. The provider remounts when the language
    // segment changes (the switch, Back), and a page reached with Back/Forward is where the
    // visitor chose to go, so neither moves them.
    if (savedChecked) return;
    savedChecked = true;
    const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === "back_forward") return;
    const saved = savedLang();
    if (saved && saved !== lang) router.replace(pageIn(saved), { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyDomI18n(t, lang);
  }, [lang, t, children]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export { FLAG_SVG, LANG_LABELS, SUPPORTED };
export type { Lang };
