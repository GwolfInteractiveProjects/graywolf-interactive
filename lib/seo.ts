import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { translations, type Lang } from "@/lib/i18n/translations";
import { pickList, pickText, type Project } from "@/lib/projectLocale";
import type { ServicePageDef } from "@/lib/services";
import { DEFAULT_LANG, isLang, localizePath } from "@/lib/i18n/locale";
import { SUPPORTED } from "@/lib/i18n/translations";
import { SITE_NAME, projectDescription, projectTitle } from "@/lib/seoText";

/**
 * Search, social and AI-crawler metadata for every page: titles and descriptions (one source,
 * lib/i18n/seoCopy), canonical URLs, Open Graph / Twitter cards and schema.org JSON-LD.
 * Every page exists once per language (/hizmetler, /en/hizmetler, …); paths passed in here are
 * the unprefixed ones and come back localized, with hreflang links to the other languages.
 * Server only (reads the share images from disk).
 */

export const SITE_URL = "https://gwolfinteractive.com";
export const LEGAL_NAME = "Gray Wolf Interactive";
export const CONTACT_EMAIL = "hello@gwolfinteractive.com";
export const LOGO = "/og/logo.png";
export const DEFAULT_OG = "/og/gwolf.jpg";
const OG_LOCALES: Record<Lang, string> = { tr: "tr_TR", en: "en_US", de: "de_DE", es: "es_ES" };

export { SITE_NAME };

/** a translation, Turkish unless asked otherwise; the site renders Turkish first */
export const tx = (key: string, lang: Lang = "tr") => translations[lang][key] ?? translations.tr[key] ?? key;

export const abs = (p: string) => (/^https?:/.test(p) ? p : p === "/" ? SITE_URL : `${SITE_URL}${p}`);

/** the absolute URL of a site path in one language */
export const url = (p: string, lang: Lang) => abs(localizePath(p, lang));

/** the route's language segment, Turkish when it is anything else */
export async function routeLang(params: Promise<{ lang: string }>): Promise<Lang> {
  const { lang } = await params;
  return isLang(lang) ? lang : DEFAULT_LANG;
}

/** canonical plus one hreflang link per language; x-default is the Turkish (unprefixed) page */
export function languageAlternates(p: string, lang: Lang): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of SUPPORTED) languages[l] = localizePath(p, l);
  languages["x-default"] = localizePath(p, DEFAULT_LANG);
  return { canonical: localizePath(p, lang), languages };
}

/** a share card under public/og when one was made for this page, otherwise the studio card */
export function ogImage(name: string) {
  const file = `/og/${name}.jpg`;
  return fs.existsSync(path.join(process.cwd(), "public", file)) ? file : DEFAULT_OG;
}

export function pageMeta({
  title,
  description,
  path: p,
  lang = DEFAULT_LANG,
  image = DEFAULT_OG,
  imageAlt,
  type = "website",
}: {
  title: string;
  description: string;
  /** the unprefixed path; the language prefix is added here */
  path: string;
  lang?: Lang;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: imageAlt || title }];
  return {
    title: { absolute: title },
    description,
    alternates: languageAlternates(p, lang),
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: OG_LOCALES[lang],
      alternateLocale: SUPPORTED.filter((l) => l !== lang).map((l) => OG_LOCALES[l]),
      url: localizePath(p, lang),
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/* ------------------------------------------------------------------ JSON-LD */

type Node = Record<string, unknown>;

const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;
const orgRef = { "@id": ORG_ID };

const SERVICE_ORDER = ["saas", "mobil-uygulama", "mobil-oyun", "web-gelistirme"];

export function organizationLd(lang: Lang): Node {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    legalName: LEGAL_NAME,
    alternateName: [LEGAL_NAME, "G-Wolf", "GWolf Interactive"],
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: abs(LOGO), width: 512, height: 512 },
    image: abs(DEFAULT_OG),
    description: tx("meta.description", lang),
    email: CONTACT_EMAIL,
    address: { "@type": "PostalAddress", addressCountry: "TR" },
    areaServed: "Worldwide",
    knowsLanguage: ["tr", "en", "de", "es"],
    knowsAbout: [
      "Mobile app development",
      "iOS development",
      "Android development",
      "SaaS development",
      "Mobile game development",
      "Unity",
      "Web development",
      "Product design",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      email: CONTACT_EMAIL,
      availableLanguage: ["Turkish", "English", "German", "Spanish"],
    },
  };
}

export function websiteLd(lang: Lang): Node {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: LEGAL_NAME,
    description: tx("meta.description", lang),
    inLanguage: ["tr", "en", "de", "es"],
    publisher: orgRef,
  };
}

/** the page itself, tied to the site and the studio */
export function webPageLd(
  urlPath: string,
  lang: Lang,
  name: string,
  description: string,
  type = "WebPage",
  extra: Node = {},
): Node {
  return {
    "@type": type,
    "@id": `${url(urlPath, lang)}#webpage`,
    url: url(urlPath, lang),
    name,
    description,
    inLanguage: lang,
    isPartOf: { "@id": SITE_ID },
    about: orgRef,
    publisher: orgRef,
    ...extra,
  };
}

/** the trail after Home, as [translation key or text, unprefixed path] */
export function breadcrumbLd(lang: Lang, trail: Array<[name: string, urlPath: string]>): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["nav.home", "/"] as [string, string], ...trail].map(([name, p], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: tx(name, lang),
      item: url(p, lang),
    })),
  };
}

export function serviceLd(s: ServicePageDef, lang: Lang): Node {
  const href = url(`/hizmetler/${s.slug}`, lang);
  return {
    "@type": "Service",
    "@id": `${href}#service`,
    name: tx(s.headingKey, lang),
    serviceType: tx(s.headingKey, "en"),
    description: tx(s.descKey, lang),
    url: href,
    image: abs(s.coverSrc),
    provider: orgRef,
    areaServed: "Worldwide",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: tx(s.headingKey, lang),
      itemListElement: s.offers.map((o) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: tx(o.titleKey, lang), description: tx(o.bodyKey, lang) },
      })),
    },
  };
}

export function servicesListLd(services: ServicePageDef[], lang: Lang): Node {
  const sorted = [...services].sort((a, b) => SERVICE_ORDER.indexOf(a.slug) - SERVICE_ORDER.indexOf(b.slug));
  return {
    "@type": "ItemList",
    name: tx("services.hub.metaTitle", lang),
    itemListElement: sorted.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: url(`/hizmetler/${s.slug}`, lang),
      name: tx(s.headingKey, lang),
    })),
  };
}

export function faqLd(lang: Lang): Node {
  const items = [1, 2, 3, 4, 5]
    .map((n) => [tx(`servicesHub.faq.q${n}`, lang), tx(`servicesHub.faq.a${n}`, lang)])
    .filter(([q, a]) => !q.startsWith("servicesHub.") && !a.startsWith("servicesHub."));
  return {
    "@type": "FAQPage",
    "@id": `${url("/hizmetler", lang)}#faq`,
    inLanguage: lang,
    mainEntity: items.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

const PROJECT_GENRE: Record<string, string> = { concept: "Concept", mvp: "Internal MVP", live: "Live product" };

export function projectLd(p: Project, lang: Lang): Node {
  const href = url(p.href, lang);
  return {
    "@type": "CreativeWork",
    "@id": `${href}#work`,
    name: pickText(p.title, lang),
    headline: projectTitle(p, lang),
    description: projectDescription(p, lang),
    abstract: pickText(p.summary, lang).replace(/\s+/g, " ").trim() || undefined,
    url: href,
    image: abs(p.cover),
    genre: pickText(p.tag, lang),
    creativeWorkStatus: PROJECT_GENRE[p.status] || p.status,
    dateCreated: p.year || undefined,
    keywords: [...p.tech, p.platform].filter(Boolean).join(", "),
    creator: orgRef,
    publisher: orgRef,
    inLanguage: lang,
    about: pickList(p.highlights, lang).map((h) => ({ "@type": "Thing", name: h })),
  };
}

export function projectsListLd(projects: Project[], lang: Lang): Node {
  return {
    "@type": "ItemList",
    name: tx("projects.hub.metaTitle", lang),
    itemListElement: projects.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: url(p.href, lang),
      name: pickText(p.title, lang),
    })),
  };
}

/** one graph per page: the studio, the site and whatever the page adds */
export function graph(lang: Lang, ...nodes: Node[]) {
  return { "@context": "https://schema.org", "@graph": [organizationLd(lang), websiteLd(lang), ...nodes] };
}
