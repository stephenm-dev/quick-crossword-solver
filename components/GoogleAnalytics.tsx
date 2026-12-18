"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { staticSlugs } from "@/lib/catalogue";
import {
  gaChoice,
  gaId,
  gaPageView,
  subscribeGA,
} from "@/lib/google-analytics";

// Only count pages published in the sitemap. Exclude saved words, archive
// queries and unknown slugs, even if the user has already opted in.
const pages = new Set([
  "",
  ...staticSlugs.filter((s) => !s.endsWith("saved-words")),
]);

export function GoogleAnalytics() {
  const pathname = usePathname();
  const allowed = useSyncExternalStore(subscribeGA, gaChoice, () => null);
  const page = allowed && pages.has(pathname.slice(1)) ? pathname : null;
  useEffect(() => gaPageView(page), [page]);
  if (!page) return null;
  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
      referrerPolicy="no-referrer"
    />
  );
}
