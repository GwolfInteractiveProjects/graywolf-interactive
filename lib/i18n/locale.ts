/**
 * Language in the URL. Turkish, the default, has no prefix (/hizmetler); the others live under
 * their code (/en/hizmetler). The middleware maps the unprefixed paths onto app/[lang] as "tr".
 * Client-safe and free of the translations, so the middleware stays small: used by links, the
 * language switch, the server metadata and the sitemap.
 */
export const SUPPORTED = ["tr", "en", "de", "es"] as const;
export type Lang = (typeof SUPPORTED)[number];

export const DEFAULT_LANG: Lang = "tr";
export const PREFIXED = SUPPORTED.filter((l) => l !== DEFAULT_LANG) as Lang[];

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (SUPPORTED as readonly string[]).includes(v);

/** "/en/hizmetler" → { lang: "en", path: "/hizmetler" }; "/hizmetler" → { lang: "tr", path: "/hizmetler" } */
export function splitLocale(pathname: string): { lang: Lang; path: string } {
  const m = /^\/([a-z]{2})(?=\/|$)(.*)$/.exec(pathname);
  if (m && isLang(m[1])) return { lang: m[1], path: m[2] || "/" };
  return { lang: DEFAULT_LANG, path: pathname || "/" };
}

/**
 * A site path in the given language: "/hizmetler" → "/en/hizmetler", "/#iletisim" → "/en#iletisim",
 * "/?topic=x#iletisim" → "/en?topic=x#iletisim". Hashes, external URLs, mailto: and the
 * non-page paths (API, CMS, files) are returned as they are.
 */
export function localizePath(href: string, lang: Lang): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const cut = href.search(/[?#]/);
  const pathname = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  if (/^\/(api|admin|_next)(\/|$)/.test(pathname) || /\.[a-z0-9]+$/i.test(pathname)) return href;
  const { path } = splitLocale(pathname);
  if (lang === DEFAULT_LANG) return path + rest;
  return (path === "/" ? `/${lang}` : `/${lang}${path}`) + rest;
}
