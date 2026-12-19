import type { MetadataRoute } from "next";
import { site } from "#content";
import { absoluteUrl, INDEXED_PATHS } from "@/src/lib/seo";

// NFR-S3: every indexed page. Project story pages join in T6.1.
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXED_PATHS.map((path) => ({
    url: absoluteUrl(site.url, path),
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.8,
  }));
}
