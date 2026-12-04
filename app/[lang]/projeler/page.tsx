import type { Metadata } from "next";
import ProjectsHub from "@/components/ProjectsHub";
import JsonLd from "@/components/JsonLd";
import { getProjects } from "@/lib/projects";
import { breadcrumbLd, graph, ogImage, pageMeta, projectsListLd, routeLang, tx, webPageLd } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };
const path = "/projeler";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await routeLang(params);
  return pageMeta({
    title: tx("projects.hub.metaTitle", lang),
    description: tx("projects.hub.metaDesc", lang),
    path,
    lang,
    image: ogImage("projeler"),
  });
}

export default async function Page({ params }: Props) {
  const lang = await routeLang(params);
  const projects = getProjects();
  return (
    <>
      <JsonLd
        data={graph(
          lang,
          webPageLd(path, lang, tx("projects.hub.metaTitle", lang), tx("projects.hub.metaDesc", lang), "CollectionPage", {
            mainEntity: projectsListLd(projects, lang),
          }),
          breadcrumbLd(lang, [["nav.projects", path]]),
        )}
      />
      <ProjectsHub projects={projects} />
    </>
  );
}
