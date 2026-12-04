import type { Lang } from "@/lib/i18n/translations";
import { getProjects } from "@/lib/projects";
import { pickList, pickText, type Project } from "@/lib/projectLocale";
import { SERVICE_PAGES, type ServicePageDef } from "@/lib/services";
import { CONTACT_EMAIL, LEGAL_NAME, SITE_NAME, SITE_URL, abs, tx, url } from "@/lib/seo";

/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): the site as plain Markdown for language
 * models and AI answer engines. Built from the same copy and CMS content as the pages, so it never
 * drifts from them. English first (most assistants answer in it) with links to the English pages,
 * and a Turkish summary linking the Turkish ones. Only what the pages themselves say; no figures the site does not state.
 */

const EN: Lang = "en";
const ORDER = ["saas", "mobil-uygulama", "mobil-oyun", "web-gelistirme"];
const STATUS: Record<string, string> = { mvp: "internal MVP", concept: "studio concept", live: "live product" };

const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const en = (key: string) => flat(tx(key, EN));
/** a site path on the English pages */
const enUrl = (p: string) => url(p, EN);
const services = () =>
  Object.values(SERVICE_PAGES).sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));

function intro() {
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} (${LEGAL_NAME}) is a small, product-minded software studio based in Türkiye. It designs, builds and grows mobile apps (native iOS, Android, cross-platform), SaaS products, mobile games and websites, from discovery to launch and beyond.`,
    "",
    "Key facts:",
    "",
    "- Disciplines: SaaS applications, mobile app development, mobile game development, web development.",
    "- How engagements work: discovery first, then a fixed-scope quote; partnership at a monthly rate by team size; or a monthly support package after launch.",
    "- Ownership: the repository, design files, store and cloud accounts are set up in the client's name from day one.",
    "- After launch: a stabilisation period is part of the quote; ongoing support covers OS updates, security patches and monitoring.",
    "- Existing products: the studio starts with a written code and infrastructure review and only recommends a rewrite when it is really needed.",
    "- The team works directly with clients: no account-manager layer between the client and the people writing the code.",
    `- Site languages, each at its own address: Turkish ${SITE_URL}, English ${url("/", EN)}, German ${url("/", "de")}, Spanish ${url("/", "es")}.`,
    `- Contact: ${CONTACT_EMAIL}, or the form at ${url("/#iletisim", EN)}`,
  ];
}

function serviceLine(s: ServicePageDef) {
  return `- [${en(s.headingKey)}](${enUrl(`/hizmetler/${s.slug}`)}): ${en(s.descKey)}`;
}

function projectLine(p: Project) {
  const tag = flat(pickText(p.tag, EN));
  const status = STATUS[p.status] || p.status;
  return `- [${flat(pickText(p.title, EN))}](${enUrl(p.href)}): ${tag}, ${status}${p.year ? `, ${p.year}` : ""}. ${flat(pickText(p.lead, EN))}`;
}

function turkish() {
  return [
    "## Türkçe özet",
    "",
    `${tx("meta.description")}`,
    "",
    ...services().map((s) => `- [${tx(s.headingKey)}](${abs(`/hizmetler/${s.slug}`)}): ${flat(tx(s.descKey))}`),
    `- [Projeler](${abs("/projeler")}): ${flat(tx("projects.hub.metaDesc"))}`,
    `- [Biz Kimiz](${abs("/biz-kimiz")}): ${flat(tx("about.metaDesc"))}`,
    `- İletişim: ${CONTACT_EMAIL}`,
  ];
}

export function llmsTxt() {
  const projects = getProjects();
  return [
    ...intro(),
    "",
    "## Services",
    "",
    `- [All services and FAQ](${enUrl("/hizmetler")}): ${en("services.hub.metaDesc")}`,
    ...services().map(serviceLine),
    "",
    "## Projects",
    "",
    `- [All projects](${enUrl("/projeler")}): ${en("projects.hub.metaDesc")}`,
    ...projects.map(projectLine),
    "",
    "## Company",
    "",
    `- [About ${SITE_NAME}](${enUrl("/biz-kimiz")}): ${en("about.metaDesc")}`,
    `- [Home](${enUrl("/")}): ${en("meta.description")}`,
    "",
    ...turkish(),
    "",
    "## Optional",
    "",
    `- [Full text for language models](${abs("/llms-full.txt")}): every service, project, principle and FAQ answer in one file`,
    `- [Sitemap](${abs("/sitemap.xml")})`,
    "",
  ].join("\n");
}

function serviceFull(s: ServicePageDef) {
  const out = [
    `### ${en(s.headingKey)}`,
    "",
    `URL: ${enUrl(`/hizmetler/${s.slug}`)} (Turkish: ${tx(s.headingKey)}, ${abs(`/hizmetler/${s.slug}`)})`,
    "",
    en(s.leadKey),
    "",
    en(s.bodyKey),
  ];
  if (!tx(s.body2Key, EN).startsWith(s.body2Key)) out.push("", en(s.body2Key));
  out.push("", `#### ${en(s.offersTitleKey)}`, "");
  for (const o of s.offers) {
    out.push(`- **${en(o.titleKey)}**: ${en(o.bodyKey)} (${o.itemKeys.map(en).join("; ")})`);
  }
  out.push("", `#### ${en(s.howTitleKey)}`, "");
  s.how.forEach((h, i) => out.push(`${i + 1}. **${en(h.titleKey)}**: ${en(h.bodyKey)}`));
  if (s.techItems.length) out.push("", `Technology: ${s.techItems.join(", ")}`);
  const outcomes = s.outcomeKeys.map(en).filter((t, i) => t && !t.startsWith(s.outcomeKeys[i]));
  if (outcomes.length) out.push("", "Outcomes:", "", ...outcomes.map((t) => `- ${t}`));
  return out;
}

function projectFull(p: Project) {
  const out = [
    `### ${flat(pickText(p.title, EN))}`,
    "",
    `URL: ${enUrl(p.href)} (Turkish: ${abs(p.href)})`,
    `Type: ${flat(pickText(p.tag, EN))} · Platform: ${p.platform} · Status: ${STATUS[p.status] || p.status}${p.year ? ` · Year: ${p.year}` : ""}`,
    "",
    flat(pickText(p.lead, EN)),
  ];
  const summary = flat(pickText(p.summary, EN));
  if (summary) out.push("", summary);
  const story = flat(pickText(p.story, EN));
  if (story) out.push("", story);
  const highlights = pickList(p.highlights, EN);
  if (highlights.length) out.push("", "Highlights:", "", ...highlights.map((h) => `- ${flat(h)}`));
  if (p.tech.length) out.push("", `Technology: ${p.tech.join(", ")}`);
  const process = flat(pickText(p.process, EN));
  if (process) out.push("", `Process: ${process}`);
  return out;
}

export function llmsFullTxt() {
  const principles = [1, 2, 3, 4, 5].map((n) => `- **${en(`about.pr.${n}.t`)}**: ${en(`about.pr.${n}.d`)}`);
  const faq = [1, 2, 3, 4, 5].flatMap((n) => [`### ${en(`servicesHub.faq.q${n}`)}`, "", en(`servicesHub.faq.a${n}`), ""]);
  return [
    ...intro(),
    "",
    "## About",
    "",
    en("about.lead"),
    "",
    en("about.body"),
    "",
    en("about.body.aside"),
    "",
    `**${en("about.missionTitle")}**: ${en("about.mission")}`,
    "",
    `**${en("about.visionTitle")}**: ${en("about.vision")}`,
    "",
    `### ${en("about.pr.title")}`,
    "",
    en("about.pr.lead"),
    "",
    ...principles,
    "",
    "## Services",
    "",
    en("servicesHub.hero.lead"),
    "",
    ...services().flatMap((s) => [...serviceFull(s), ""]),
    "## Frequently asked questions",
    "",
    ...faq,
    "## Projects",
    "",
    ...getProjects().flatMap((p) => [...projectFull(p), ""]),
    ...turkish(),
    "",
  ].join("\n");
}
