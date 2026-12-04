import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // QA builds (npm run qa:build) go to their own folder so they never clash with `next dev`
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
