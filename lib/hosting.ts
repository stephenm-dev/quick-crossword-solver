// Preserve the canonical addresses of the original guides on both hosts.
export const guideRedirects = ["shade-or-hue", "very-happy"].map((slug) => ({
  source: "/crossword-clue/" + slug,
  destination: "/clue/" + slug,
  permanent: true as const,
}));

export const workerHeaders = [
  { key: "Cache-Control", value: "no-cache, must-revalidate" },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'none'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
  },
];

export const dictionaryCache =
  "public, max-age=86400, stale-while-revalidate=604800";
