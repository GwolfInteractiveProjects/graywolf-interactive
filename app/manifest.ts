import type { MetadataRoute } from "next";
import { SITE_NAME, tx } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Gray Wolf Interactive`,
    short_name: "G-Wolf",
    description: tx("meta.description"),
    start_url: "/",
    scope: "/",
    display: "browser",
    lang: "tr",
    dir: "ltr",
    background_color: "#050506",
    theme_color: "#050506",
    categories: ["business", "productivity", "technology"],
    icons: [
      { src: "/icon.png", sizes: "256x256", type: "image/png" },
      { src: "/og/logo.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
