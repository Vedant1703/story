// Metadata helpers shared by pages (NFR-S1, T0.7). Next replaces a page's openGraph and twitter
// objects instead of merging them with the layout's, so every page builds them from here.
import type { Metadata } from "next";
import { site } from "#content";

export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  /** The page's own path; leave out for layout defaults (no canonical, so no page inherits one). */
  path?: string;
}): Metadata {
  return {
    title,
    description,
    ...(path && { alternates: { canonical: path } }),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_GB",
      ...(path && { url: path }),
      title,
      description,
    },
    twitter: { card: "summary", title, description },
  };
}
