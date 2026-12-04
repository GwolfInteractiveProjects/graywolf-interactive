import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import JsonLd from "@/components/JsonLd";
import { getAnnouncements, getProjects, getServices } from "@/lib/content";
import { SERVICE_PAGES } from "@/lib/services";
import { graph, pageMeta, routeLang, servicesListLd, tx, webPageLd } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await routeLang(params);
  return pageMeta({ title: tx("meta.title", lang), description: tx("meta.description", lang), path: "/", lang });
}

export default async function Page({ params }: Props) {
  const lang = await routeLang(params);
  return (
    <>
      <JsonLd
        data={graph(
          lang,
          webPageLd("/", lang, tx("meta.title", lang), tx("meta.description", lang), "WebPage", {
            mainEntity: servicesListLd(Object.values(SERVICE_PAGES), lang),
          }),
        )}
      />
      <HomePage services={getServices()} projects={getProjects()} announcements={getAnnouncements()} />
    </>
  );
}
