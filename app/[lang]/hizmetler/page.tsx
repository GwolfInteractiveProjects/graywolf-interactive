import type { Metadata } from "next";
import ServicesHub from "@/components/ServicesHub";
import JsonLd from "@/components/JsonLd";
import { getServices } from "@/lib/content";
import { SERVICE_PAGES } from "@/lib/services";
import { breadcrumbLd, faqLd, graph, ogImage, pageMeta, routeLang, servicesListLd, tx, webPageLd } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };
const path = "/hizmetler";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await routeLang(params);
  return pageMeta({
    title: tx("services.hub.metaTitle", lang),
    description: tx("services.hub.metaDesc", lang),
    path,
    lang,
    image: ogImage("hizmetler"),
  });
}

export default async function Page({ params }: Props) {
  const lang = await routeLang(params);
  return (
    <>
      <JsonLd
        data={graph(
          lang,
          webPageLd(path, lang, tx("services.hub.metaTitle", lang), tx("services.hub.metaDesc", lang), "CollectionPage", {
            mainEntity: servicesListLd(Object.values(SERVICE_PAGES), lang),
          }),
          faqLd(lang),
          breadcrumbLd(lang, [["nav.services", path]]),
        )}
      />
      <ServicesHub services={getServices()} />
    </>
  );
}
