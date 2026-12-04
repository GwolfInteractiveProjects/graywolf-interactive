import { execFileSync } from "node:child_process";
import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/projects";
import { SERVICE_PAGES } from "@/lib/services";
import { DEFAULT_LANG } from "@/lib/i18n/locale";
import { SUPPORTED } from "@/lib/i18n/translations";
import { abs, url } from "@/lib/seo";

/**
 * When the page's sources last changed, from git: a file's mtime on a fresh deploy checkout is the
 * clone time, which would stamp every page "changed today" on every deploy, and search engines
 * stop trusting a lastmod that is always now. Without full history (Vercel clones shallowly) the
 * date is left out rather than guessed; set VERCEL_DEEP_CLONE=true to have it.
 */
const fullHistory = (() => {
  try {
    return execFileSync("git", ["rev-parse", "--is-shallow-repository"], { encoding: "utf8" }).trim() === "false";
  } catch {
    return false;
  }
})();

function changed(...files: string[]): Date | undefined {
  if (!fullHistory) return undefined;
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...files], {
      cwd: process.cwd(),
      encoding: "utf8",
    }).trim();
    return out ? new Date(out) : undefined;
  } catch {
    return undefined;
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const projects = getProjects();
  const copy = ["lib/i18n/translations.ts", "lib/i18n/seoCopy.ts"];
  /** one entry per language, each listing the others as hreflang alternates */
  const page = (
    p: string,
    priority: number,
    freq: "weekly" | "monthly",
    sources: string[],
    images: string[] = [],
  ): MetadataRoute.Sitemap => {
    const languages: Record<string, string> = {};
    for (const l of SUPPORTED) languages[l] = url(p, l);
    languages["x-default"] = url(p, DEFAULT_LANG);
    const lastModified = changed(...sources, ...copy);
    return SUPPORTED.map((l) => ({
      url: url(p, l),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: freq,
      priority,
      alternates: { languages },
      images: images.map(abs),
    }));
  };

  return [
    ...page("/", 1, "weekly", ["components/HomePage.tsx", "content/hizmetler", "content/projeler"], ["/og/gwolf.jpg"]),
    ...page("/hizmetler", 0.9, "monthly", ["components/ServicesHub.tsx", "lib/i18n/pages/servicesHub.ts"], ["/og/hizmetler.jpg"]),
    // SERVICE_PAGES has one key per static folder under app/[lang]/hizmetler/
    ...Object.values(SERVICE_PAGES).flatMap((s) =>
      page(`/hizmetler/${s.slug}`, 0.9, "monthly", ["lib/services.ts", "lib/i18n/serviceCopy.ts", "lib/i18n/pages/serviceDetail.ts"], [s.coverSrc]),
    ),
    ...page("/projeler", 0.8, "weekly", ["components/ProjectsHub.tsx", "content/projeler"], ["/og/projeler.jpg"]),
    ...projects.flatMap((p) => page(p.href, 0.7, "monthly", [`content/projeler/${p.slug}.md`], [p.cover, ...p.gallery])),
    ...page("/biz-kimiz", 0.6, "monthly", ["components/AboutPage.tsx", "lib/i18n/pages/about.ts"], ["/og/biz-kimiz.jpg"]),
  ];
}
