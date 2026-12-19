import { highway, site } from "#content";
import { expect, test } from "@playwright/test";
import { absoluteUrl, INDEXED_PATHS, PRIVATE_PATHS } from "@/src/lib/seo";

// T0.7: metadata, sitemap, robots and JSON-LD, as served by the built site.

const abs = (path: string) => absoluteUrl(site.url, path);

test("each indexed page has its title, description, canonical and Open Graph tags", async ({
  page,
}) => {
  const expected = {
    "/": { title: site.title, description: site.description },
    "/highway": { title: highway.title, description: highway.description },
  } as const;
  for (const path of INDEXED_PATHS) {
    await page.goto(path);
    const { title, description } = expected[path];
    await expect(page).toHaveTitle(title);
    const head = page.locator("head");
    await expect(head.locator('meta[name="description"]')).toHaveAttribute("content", description);
    await expect(head.locator('link[rel="canonical"]')).toHaveAttribute("href", abs(path));
    await expect(head.locator('meta[property="og:url"]')).toHaveAttribute("content", abs(path));
    await expect(head.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
    await expect(head.locator('meta[property="og:site_name"]')).toHaveAttribute(
      "content",
      site.name,
    );
    await expect(head.locator('meta[name="robots"]')).toHaveCount(0);
  }
});

test("private pages are noindex and have no canonical", async ({ page }) => {
  for (const path of PRIVATE_PATHS) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  }
});

test("robots.txt allows the site, blocks private pages and points to the sitemap", async ({
  request,
}) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toMatch(/User-Agent: \*/i);
  for (const path of PRIVATE_PATHS) expect(body).toContain(`Disallow: ${path}`);
  expect(body).toContain(`Sitemap: ${abs("/sitemap.xml")}`);
});

test("the sitemap lists exactly the indexed pages", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.headers()["content-type"]).toContain("xml");
  const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toEqual(INDEXED_PATHS.map(abs));
});

test("JSON-LD on every page parses, with a WebSite authored by the Person", async ({ page }) => {
  for (const path of [...INDEXED_PATHS, ...PRIVATE_PATHS]) {
    await page.goto(path);
    const scripts = page.locator('script[type="application/ld+json"]');
    await expect(scripts).toHaveCount(1);
    const data = JSON.parse((await scripts.textContent())!);
    const graph = data["@graph"] as { "@type": string; "@id": string; author?: unknown }[];
    const person = graph.find((n) => n["@type"] === "Person")!;
    const website = graph.find((n) => n["@type"] === "WebSite")!;
    expect(data["@context"]).toBe("https://schema.org");
    expect(website.author).toEqual({ "@id": person["@id"] });
  }
});
