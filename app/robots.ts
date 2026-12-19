import type { MetadataRoute } from "next";
import { site } from "#content";
import { absoluteUrl, PRIVATE_PATHS } from "@/src/lib/seo";

// NFR-S3: everything is crawlable except the build-and-review pages.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] },
    sitemap: absoluteUrl(site.url, "/sitemap.xml"),
  };
}
