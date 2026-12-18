import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { staticSlugs } from "@/lib/catalogue";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...staticSlugs.filter((s) => !s.endsWith("saved-words"))].map(
    (path) => ({ url: absolute("/" + path) }),
  );
}
