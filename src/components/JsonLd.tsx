// The site's JSON-LD (NFR-S2, T0.7): WebSite + Person, rendered once in the root layout as a
// server-side <script>. No client JavaScript.
import { highway, site } from "#content";
import { jsonLdScript, structuredData } from "@/src/lib/seo";

export function siteStructuredData() {
  return structuredData({
    url: site.url,
    siteName: site.name,
    description: site.description,
    person: site.person,
    email: site.contact.email,
    sameAs: [site.contact.github],
    // Languages only: the short, stable list (the full skills live on /highway).
    knowsAbout: highway.skills.groups[0]?.items ?? [],
  });
}

export function JsonLd() {
  return (
    <script
      type="application/ld+json"
      // Safe: jsonLdScript escapes "<", and the data is our own content.
      dangerouslySetInnerHTML={{ __html: jsonLdScript(siteStructuredData()) }}
    />
  );
}
