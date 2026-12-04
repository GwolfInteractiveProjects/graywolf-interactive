import type { Metadata, Viewport } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { I18nProvider } from "@/components/providers/I18nProvider";
import CineProvider from "@/components/cine/CineProvider";
import LangHint from "@/components/cine/LangHint";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n/locale";
import { SUPPORTED } from "@/lib/i18n/translations";
import { SITE_NAME, SITE_URL, pageMeta, tx } from "@/lib/seo";
import "../globals.css";
import "../styles/cine.css";

const display = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--ff-display",
  display: "swap",
});

const body = Geist({
  subsets: ["latin", "latin-ext"],
  variable: "--ff-body",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--ff-mono",
  display: "swap",
});

const verification: Metadata["verification"] = {
  // Search Console / Bing / Yandex ownership tokens, set in the deploy environment when ready
  google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  yandex: process.env.YANDEX_VERIFICATION || undefined,
  other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
};

const fallback = pageMeta({ title: tx("meta.title"), description: tx("meta.description"), path: "/" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // every page sets its own title, canonical and card (lib/seo pageMeta); these are the fallback,
  // without a URL or canonical so a page that forgets its own never claims to be the home page
  ...fallback,
  alternates: undefined,
  openGraph: { ...fallback.openGraph, url: undefined },
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "technology",
  keywords: [
    "mobil uygulama geliştirme",
    "iOS uygulama geliştirme",
    "Android uygulama geliştirme",
    "SaaS geliştirme",
    "mobil oyun geliştirme",
    "web geliştirme",
    "yazılım stüdyosu",
    "G-Wolf Interactive",
    "Gray Wolf Interactive",
  ],
  formatDetection: { telephone: false, email: false, address: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  verification,
};

export const viewport: Viewport = {
  themeColor: "#050506",
  colorScheme: "dark",
  // draw under the notch / home bar so env(safe-area-inset-*) reports real values
  viewportFit: "cover",
};

/** every page is built once per language: / (Turkish), /en, /de, /es */
export function generateStaticParams() {
  return SUPPORTED.map((lang) => ({ lang }));
}

export const dynamicParams = false;

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <link rel="preload" href="/cine/wolf-albedo.webp" as="image" type="image/webp" />
      </head>
      <body>
        <I18nProvider lang={lang}>
          <CineProvider>{children}</CineProvider>
          <LangHint />
        </I18nProvider>
      </body>
    </html>
  );
}
