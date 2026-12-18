import type { NextConfig } from "next";
import { adsEnabled } from "./lib/advertising";
import { gaEnabled } from "./lib/google-analytics";
import { securityHeaders } from "./lib/security";

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  // Unknown paths bypass the language-aware root layout.
  experimental: { globalNotFound: true },
  // All artwork is bundled. The site has no need for an image proxy.
  images: { unoptimized: true },
  // Preserve the existing canonical addresses of the original guides.
  async redirects() {
    return ["shade-or-hue", "very-happy"].map((slug) => ({
      source: "/crossword-clue/" + slug,
      destination: "/clue/" + slug,
      permanent: true,
    }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders(
          process.env.NODE_ENV === "development",
          adsEnabled,
          gaEnabled,
        ),
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, must-revalidate" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
          },
        ],
      },
      {
        source: "/:assets(dictionary|extra)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
    ];
  },
};
export default config;
