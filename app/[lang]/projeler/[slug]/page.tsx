import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetailPage from "@/components/ProjectDetailPage";
import JsonLd from "@/components/JsonLd";
import { getProject, getProjectSlugs, getProjects } from "@/lib/projects";
import { pickText } from "@/lib/projectLocale";
import { abs, breadcrumbLd, graph, ogImage, pageMeta, projectLd, routeLang, url, webPageLd } from "@/lib/seo";
import { projectDescription, projectTitle } from "@/lib/seoText";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = true;

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, routeLang(params)]);
  const project = getProject(slug);
  if (!project) return {};
  return pageMeta({
    title: projectTitle(project, lang),
    description: projectDescription(project, lang),
    path: project.href,
    lang,
    // a card made for this project, else the studio card (CMS covers can be WebP, which some
    // networks do not show)
    image: ogImage(`projects/${project.slug}`),
    imageAlt: pickText(project.title, lang),
    type: "article",
  });
}

export default async function Page({ params }: Props) {
  const [{ slug }, lang] = await Promise.all([params, routeLang(params)]);
  const project = getProject(slug);
  if (!project) notFound();
  const all = getProjects();
  const i = all.findIndex((p) => p.slug === project.slug);
  const nextProject = all.length > 1 ? all[(i + 1) % all.length] : null;
  return (
    <>
      <JsonLd
        data={graph(
          lang,
          webPageLd(project.href, lang, projectTitle(project, lang), projectDescription(project, lang), "WebPage", {
            mainEntity: { "@id": `${url(project.href, lang)}#work` },
            primaryImageOfPage: abs(project.cover),
          }),
          projectLd(project, lang),
          breadcrumbLd(lang, [
            ["nav.projects", "/projeler"],
            [pickText(project.title, lang), project.href],
          ]),
        )}
      />
      <ProjectDetailPage
        project={project}
        next={
          nextProject
            ? { href: nextProject.href, title: nextProject.title, cover: nextProject.cover }
            : null
        }
      />
    </>
  );
}
