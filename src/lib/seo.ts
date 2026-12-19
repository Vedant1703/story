// Search basics (T0.7, NFR-S1..S3): which pages are indexed, their absolute URLs, and the JSON-LD
// graph (WebSite + Person) that describes the site and Vedant. Pure, so tests can check it.

/** Pages search engines should index, in sitemap order. Everything else is noindex. */
export const INDEXED_PATHS = ["/", "/highway"] as const;
/** Pages that exist only for building and review: kept out of search (robots.txt + noindex). */
export const PRIVATE_PATHS = ["/tokens"] as const;

/** Absolute URL for a site path, written the way Next writes canonical links, so the sitemap,
 *  JSON-LD and <link rel="canonical"> agree: "/" -> "https://x.dev", "/highway" ->
 *  "https://x.dev/highway". */
export function absoluteUrl(base: string, path: string): string {
  const root = base.replace(/\/+$/, "");
  return path === "/" ? root : `${root}${path.startsWith("/") ? path : `/${path}`}`;
}

export interface StructuredDataInput {
  url: string;
  siteName: string;
  description: string;
  person: { name: string; jobTitle: string; alumniOf: string };
  email: string;
  sameAs: readonly string[];
  knowsAbout: readonly string[];
}

/** The JSON-LD graph: a WebSite authored by a Person, linked by @id. */
export function structuredData(input: StructuredDataInput) {
  const home = absoluteUrl(input.url, "/");
  const personId = `${home}/#person`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${home}/#website`,
        url: home,
        name: input.siteName,
        description: input.description,
        inLanguage: "en",
        author: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: input.person.name,
        url: home,
        jobTitle: input.person.jobTitle,
        email: `mailto:${input.email}`,
        alumniOf: { "@type": "CollegeOrUniversity", name: input.person.alumniOf },
        sameAs: [...input.sameAs],
        knowsAbout: [...input.knowsAbout],
      },
    ],
  };
}

/** JSON for an inline <script type="application/ld+json">, with "<" escaped so no string in the
 *  data can close the script tag (the Next.js JSON-LD guide's advice). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
