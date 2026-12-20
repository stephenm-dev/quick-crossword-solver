import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { staticSlugs } from "@/lib/catalogue";
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...staticSlugs.filter((s) => !s.endsWith("saved-words"))].map(
    (path) => ({ url: absolute("/" + path) }),
  );
}
