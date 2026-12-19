import { highway, site } from "#content";
import { describe, expect, it } from "vitest";
import { absoluteUrl, jsonLdScript, structuredData } from "@/src/lib/seo";
import { siteStructuredData } from "@/src/components/JsonLd";

describe("absoluteUrl", () => {
  it("writes URLs the way Next writes canonicals: no trailing slash on the home page", () => {
    expect(absoluteUrl("https://x.dev", "/highway")).toBe("https://x.dev/highway");
    expect(absoluteUrl("https://x.dev/", "/")).toBe("https://x.dev");
    expect(absoluteUrl("https://x.dev", "/sitemap.xml")).toBe("https://x.dev/sitemap.xml");
  });
});

describe("structured data", () => {
  const data = siteStructuredData();
  const graph = data["@graph"];
  const byType = (t: string) => graph.find((n) => n["@type"] === t) as Record<string, unknown>;

  it("has a WebSite and a Person, linked by @id", () => {
    const website = byType("WebSite");
    const person = byType("Person");
    expect(website.author).toEqual({ "@id": person["@id"] });
    expect(website.url).toBe(site.url);
    expect(person.name).toBe(site.person.name);
  });

  it("uses only absolute https URLs and content facts", () => {
    const person = byType("Person");
    for (const u of [person.url, ...(person.sameAs as string[])]) {
      expect(u).toMatch(/^https:\/\//);
    }
    expect(person.sameAs).toContain(site.contact.github);
    expect(person.email).toBe(`mailto:${site.contact.email}`);
    expect(person.knowsAbout).toEqual(highway.skills.groups[0]!.items);
  });

  it("can never close its own script tag", () => {
    const json = jsonLdScript(
      structuredData({
        url: "https://x.dev",
        siteName: "</script><script>alert(1)</script>",
        description: "d",
        person: { name: "n", jobTitle: "j", alumniOf: "a" },
        email: "e@x.dev",
        sameAs: [],
        knowsAbout: [],
      }),
    );
    expect(json).not.toContain("</script");
    expect(JSON.parse(json)["@graph"][0].name).toBe("</script><script>alert(1)</script>");
  });
});
