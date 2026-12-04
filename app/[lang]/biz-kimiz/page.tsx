import type { Metadata } from "next";
import AboutPage from "@/components/AboutPage";
import JsonLd from "@/components/JsonLd";
import { breadcrumbLd, graph, ogImage, pageMeta, routeLang, tx, webPageLd } from "@/lib/seo";

type Props = { params: Promise<{ lang: string }> };
const path = "/biz-kimiz";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await routeLang(params);
  return pageMeta({
    title: tx("about.metaTitle", lang),
    description: tx("about.metaDesc", lang),
    path,
    lang,
    image: ogImage("biz-kimiz"),
  });
}

export default async function Page({ params }: Props) {
  const lang = await routeLang(params);
  return (
    <>
      <JsonLd
        data={graph(
          lang,
          webPageLd(path, lang, tx("about.metaTitle", lang), tx("about.metaDesc", lang), "AboutPage"),
          breadcrumbLd(lang, [["nav.about", path]]),
        )}
      />
      <AboutPage />
    </>
  );
}
