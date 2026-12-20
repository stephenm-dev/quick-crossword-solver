import type { NextConfig } from "next";
import { adsEnabled } from "./lib/advertising";
import { gaEnabled } from "./lib/google-analytics";
import { securityHeaders } from "./lib/security";
import { dictionaryCache, guideRedirects, workerHeaders } from "./lib/hosting";

const serverRoutes: NextConfig = {
  async redirects() {
    return guideRedirects;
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
        headers: workerHeaders,
      },
      {
        source: "/:assets(dictionary|extra)/:path*",
        headers: [
          { key: "Cache-Control", value: dictionaryCache },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
    ];
  },
};

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  // Unknown paths bypass the language-aware root layout.
  experimental: { globalNotFound: true },
  images: { unoptimized: true },
  // The separate Pages build emits its own _headers and _redirects.
  ...(process.env.CF_PAGES_PREVIEW === "1"
    ? { output: "export" }
    : serverRoutes),
};
export default config;
