import type { Metadata, Viewport } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { I18nProvider } from "@/components/providers/I18nProvider";
import CineProvider from "@/components/cine/CineProvider";
import "./globals.css";
import "./styles/cine.css";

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

export const metadata: Metadata = {
  metadataBase: new URL("https://gwolfinteractive.com"),
  title: "G-Wolf Interactive | Mobil Uygulama & Oyun Teknolojileri",
  description: "G-Wolf Interactive — Mobil uygulama ve mobil oyun teknolojileri.",
  openGraph: {
    title: "G-Wolf Interactive",
    description: "Mobil uygulama ve mobil oyun teknolojileri — Gray Wolf Interactive.",
    url: "https://gwolfinteractive.com",
    siteName: "G-Wolf Interactive",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050506",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <link rel="preload" href="/cine/wolf-albedo.webp" as="image" type="image/webp" />
      </head>
      <body>
        <I18nProvider>
          <CineProvider>{children}</CineProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
