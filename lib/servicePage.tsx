import type { Metadata } from "next";
import ServiceDetailPage from "@/components/ServiceDetailPage";
import JsonLd from "@/components/JsonLd";
import { SERVICE_PAGES } from "@/lib/services";
import { breadcrumbLd, graph, ogImage, pageMeta, routeLang, serviceLd, tx, url, webPageLd } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };

/**
 * The four service pages share one shape; each app/[lang]/hizmetler/<slug>/page.tsx is a static
 * folder that picks its entry here.
 */
export function servicePage(slug: keyof typeof SERVICE_PAGES & string) {
  const service = SERVICE_PAGES[slug];
  const path = `/hizmetler/${slug}`;

  async function generateMetadata({ params }: Props): Promise<Metadata> {
    const lang = await routeLang(params);
    return pageMeta({
      title: tx(service.titleKey, lang),
      description: tx(service.descKey, lang),
      path,
      lang,
      image: ogImage(`hizmetler-${slug}`),
      imageAlt: tx(service.headingKey, lang),
    });
  }

  async function Page({ params }: Props) {
    const lang = await routeLang(params);
    return (
      <>
        <JsonLd
          data={graph(
            lang,
            webPageLd(path, lang, tx(service.titleKey, lang), tx(service.descKey, lang), "WebPage", {
              mainEntity: { "@id": `${url(path, lang)}#service` },
            }),
            serviceLd(service, lang),
            breadcrumbLd(lang, [
              ["nav.services", "/hizmetler"],
              [service.headingKey, path],
            ]),
          )}
        />
        <ServiceDetailPage service={service} />
      </>
    );
  }

  return { generateMetadata, Page };
}
