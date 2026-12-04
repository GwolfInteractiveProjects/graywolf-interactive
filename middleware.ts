import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LANG, splitLocale } from "@/lib/i18n/locale";

/**
 * Turkish pages keep their unprefixed URLs (/hizmetler) and are served from app/[lang] as "tr";
 * /en, /de and /es reach it directly. /tr/... is not a URL of its own: it redirects to the
 * unprefixed one, so every page has exactly one address per language.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/")[1];
  if (first === DEFAULT_LANG) {
    const url = req.nextUrl.clone();
    url.pathname = splitLocale(pathname).path;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }
  if (splitLocale(pathname).lang !== DEFAULT_LANG) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/${DEFAULT_LANG}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // pages only: not the API, the CMS, Next's own files or anything with a file extension
  // (robots.txt, sitemap.xml, llms.txt, images, the manifest)
  matcher: ["/((?!(?:api|admin|_next)(?:/|$)|.*\\.[a-zA-Z0-9]+$).*)"],
};
