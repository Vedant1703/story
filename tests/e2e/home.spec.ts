import { expect, test } from "@playwright/test";
import { site, stops } from "#content";

test("the homepage is the drive, without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/");

  await expect(page).toHaveTitle(site.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  // Ignition's title is the page's only h1, and every stop is in the HTML (NFR-S3).
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(stops[0]!.title);
  await expect(page.locator("[data-stop-panel]")).toHaveCount(stops.length);
  // The homepage is indexable now (the /drive preview was noindex).
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  if (site.wipNote) await expect(page.getByText(site.wipNote)).toBeVisible();
  expect(errors).toEqual([]);
});
