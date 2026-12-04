import type { NextConfig } from "next";

/**
 * Sent with every response. No full Content-Security-Policy: the CMS loads Decap from unpkg and
 * Next inlines its bootstrap scripts, so a strict one would need nonces everywhere; these cover
 * what matters for a site without logins.
 */
const securityHeaders = [
  // no framing by other sites (clickjacking); the CMS preview frames our own pages
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  // allow-popups: the CMS signs in through a GitHub popup that reports back to this window
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // QA builds (npm run qa:build) go to their own folder so they never clash with `next dev`
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
