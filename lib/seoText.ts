import type { Lang } from "@/lib/i18n/translations";
import { pickText, type Project } from "@/lib/projectLocale";

/** Shared by the server metadata and the client, so the title never changes after hydration. */
export const SITE_NAME = "G-Wolf Interactive";

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** Cut at a word boundary so a description fits the ~160 characters results show. */
export function clip(text: string, max = 160) {
  const s = oneLine(text);
  if (s.length <= max) return s;
  // no space to cut at (a long URL, CJK text): cut hard rather than return the whole string
  const at = s.lastIndexOf(" ", max - 1);
  const cut = s.slice(0, at > 0 ? at : max - 1);
  return `${cut.replace(/[\s,;:—–-]+$/, "")}…`;
}

export function projectTitle(p: Project, lang: Lang) {
  const name = oneLine(pickText(p.title, lang));
  const tag = oneLine(pickText(p.tag, lang));
  return tag ? `${name} — ${tag} | ${SITE_NAME}` : `${name} | ${SITE_NAME}`;
}

/** The CMS description when it says enough, otherwise the lead, which is longer and richer. */
export function projectDescription(p: Project, lang: Lang) {
  const meta = oneLine(pickText(p.metaDesc, lang));
  const lead = oneLine(pickText(p.lead, lang));
  return clip(meta.length >= 110 || !lead ? meta : lead);
}
